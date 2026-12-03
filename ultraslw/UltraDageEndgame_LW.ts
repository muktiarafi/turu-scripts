/*
name: Ultra Dage Endgame
description: Four-player CoreLoneWolf Army script for Ultra Dage (CAV / VHL / AF / VDK).
tags: ultra, dage, endgame, army, corelonewolf
*/
// Based on UltraDage_LW.ts (CoreLoneWolf Army). Fixed endgame party: Chaos Avenger / Void Highlord
// / ArchFiend / Verus DoomKnight in seats 1 to 4. Chaos Avenger solo-taunts Dage (Flux, else a
// Scroll of Enrage, each time his Focus runs out); Verus DoomKnight's Unleash Doom keeps Decay on
// him through his Legion call's heal, in place of Decay and Mystify scrolls. No seat signals
// another, so none waits on one.

import { type Ref, ref } from "./LWRef";
import { bot, defineScriptOptions, type EventMap, option } from "turu";
import { CapeSpecial, HelmSpecial, WeaponSpecial } from "../core/CoreAdvanced";
import { Core } from "../core/CoreBots";
import { type ClassPreset, CoreLoneWolf, SkillEngineMode, UltraRunResult } from "./CoreLoneWolf";

const LoneWolf = new CoreLoneWolf();

export enum FightResult {
    Continue = "Continue",
    Defeated = "Defeated",
    Reset = "Reset",
    Stopped = "Stopped",
}

/** The seats, in the roster's order (`player1`..`player4`). */
export const DAGE_SEATS = ["Chaos Avenger", "Void Highlord", "ArchFiend", "Verus DoomKnight"] as const;

/** Chaos Avenger's Flux: a 4 s Focus, 15 s cooldown. */
export const FLUX_SKILL = 2;
/** Verus DoomKnight's Unleash Doom: Decay on the target for 3 s, 10 s cooldown. */
export const UNLEASH_DOOM_SKILL = 4;
/** How long before the Focus on Dage runs out the next taunt goes out (it lands ~0.5 s after). */
export const TAUNT_LEAD_MILLISECONDS = 750;
/** How long a taunt is given to land (a new Focus on Dage) before another is tried. */
export const TAUNT_LANDS_WITHIN_MILLISECONDS = 2000;
/**
 * How long after a Legion call Unleash Doom goes out whenever it's ready: Dage charges 10 s, then
 * heals himself with Legionnaire for 14 s (aqwwiki's Dage the Dark Lord), and Decay lasts 3 s of
 * its 10 s cooldown, so one cast can't cover the heal.
 */
export const LEGION_WINDOW_MILLISECONDS = 24_000;

/** Flux's cooldown, before haste ({@link hasted}). */
export const FLUX_COOLDOWN_MILLISECONDS = 15_000;
/** Unleash Doom's cooldown, before haste ({@link hasted}). */
export const UNLEASH_DOOM_COOLDOWN_MILLISECONDS = 10_000;
/** The longest the rotation is held back for a due skill blocked only by the global cooldown. */
export const HOLD_ROTATION_MILLISECONDS = 1500;

/**
 * A skill's cooldown under the player's haste (shortened by haste, at most by half; none read,
 * the base cooldown).
 */
export function hasted(baseMilliseconds: number): number {
    const haste = Number(bot.player.stats?.haste ?? 0);
    return baseMilliseconds * (1 - Math.min(0.5, Math.max(0, Number.isFinite(haste) ? haste : 0)));
}

/**
 * The Chaos Avenger's next taunt: none while Dage's Focus has more than the lead left; then
 * Flux when it's ready, else a Scroll of Enrage when that is (so Flux, Enrage, Enrage, Flux...:
 * Flux's 4 s and Enrage's 6 s leave Flux 5 s short of ready, and Enrage covers it again). Flux
 * off its cooldown (`fluxDue`) but not castable yet (the global cooldown) is waited for while the
 * Focus lasts, so no scroll goes in its place.
 */
export function nextTaunt(
    focusLeftMilliseconds: number | null,
    fluxReady: boolean,
    fluxDue: boolean,
    enrageReady: boolean,
): "flux" | "enrage" | "" {
    if (focusLeftMilliseconds !== null && focusLeftMilliseconds > TAUNT_LEAD_MILLISECONDS) {
        return "";
    }

    if (fluxReady) {
        return "flux";
    }

    if (fluxDue && focusLeftMilliseconds !== null && focusLeftMilliseconds > 0) {
        return "";
    }

    return enrageReady ? "enrage" : "";
}

export class UltraDageEndgame_LW {
    private static readonly logPrefix = "Ultra Dage Endgame";
    private static readonly syncFileName = "UltraDageEndgame_LW.sync";
    private static readonly mapName = "ultradage";
    private static readonly safeCell = "Enter";
    private static readonly safePad = "Spawn";
    private static readonly bossCell = "Boss";
    private static readonly bossPad = "Right";
    private static readonly enrageScroll = "Scroll of Enrage";
    private static readonly dauntlessAura = "Dauntless";
    private static readonly focusAura = "Focus";
    /** Dage's heal after a Legion call (aqwwiki's name; while he shows it, Unleash Doom goes out). */
    private static readonly legionnaireAura = "Legionnaire";
    private static readonly decayMessage = "I possess the full power of the Legion at my disposal.";
    private static readonly ultraQuestId = 8547;
    private static readonly prerequisiteQuestId = 793;
    private static readonly prerequisiteQuestName = "Fail to the King";
    private static readonly minimumLevel = 80;
    private static readonly dageMapId = 1;
    private static readonly fightPollDelay = 150;
    /** The Chaos Avenger's and Verus DoomKnight's loops: their skills are cast from them. */
    private static readonly tauntPollDelay = 100;
    private static readonly respawnPollDelay = 500;
    private static readonly maxFightAttempts = 3;

    private readonly pendingZones: string[] = [];
    private playerAlias: string = "";
    private privateRoomNumber: number = 0;
    private masterMode: boolean = false;
    private runResult: UltraRunResult = UltraRunResult.Failed;
    private dauntlessConfirmed: boolean = false;

    runFromMaster(): UltraRunResult {
        this.masterMode = true;
        this.runResult = UltraRunResult.Failed;
        bot.skills.stop();
        bot.options.infiniteRange = true;

        try {
            this.run();
        } finally {
            this.stopAttemptSystems();
            this.masterMode = false;
        }

        return this.runResult;
    }

    run(): void {
        this.privateRoomNumber = this.getSetupOption("PrivateRoomNumber");
        if (!LoneWolf.validatePrivateRoomNumber(this.privateRoomNumber)) {
            return;
        }

        if (!LoneWolf.startArmySync(UltraDageEndgame_LW.syncFileName, 4, this.masterMode ? "Setup" : null)) {
            return;
        }

        if (
            !LoneWolf.validateUltraAccess(
                UltraDageEndgame_LW.ultraQuestId,
                UltraDageEndgame_LW.prerequisiteQuestId,
                UltraDageEndgame_LW.prerequisiteQuestName,
                UltraDageEndgame_LW.minimumLevel,
                UltraDageEndgame_LW.logPrefix,
                this.getClassPreset().className,
            )
        ) {
            return;
        }

        this.playerAlias = this.getPlayerAlias();
        const preset = this.getClassPreset();

        Core.logger(`${UltraDageEndgame_LW.logPrefix} started as ${this.playerAlias}, the ${preset.className}.`);
        LoneWolf.acceptUltraQuest(UltraDageEndgame_LW.ultraQuestId);

        if (!this.prepare(preset) || !this.sync("SETUP_DONE")) {
            return;
        }

        if (!this.runFightAttempts(preset) || !this.sync("BOSS_DEFEATED")) {
            return;
        }

        LoneWolf.completeUltraQuest(UltraDageEndgame_LW.ultraQuestId);

        if (bot.shouldExit || !this.sync("FINISH")) {
            return;
        }

        this.stopArmy();
        this.runResult = UltraRunResult.Completed;
    }

    private runFightAttempts(preset: ClassPreset): boolean {
        for (
            let fightAttempt = 1;
            fightAttempt <= UltraDageEndgame_LW.maxFightAttempts && !bot.shouldExit;
            fightAttempt++
        ) {
            Core.join(
                `${UltraDageEndgame_LW.mapName}-${this.privateRoomNumber}`,
                UltraDageEndgame_LW.safeCell,
                UltraDageEndgame_LW.safePad,
            );

            if (!this.prepareSafeRoom(preset)) {
                return false;
            }

            this.startZoneListener();

            try {
                if ((this.isDecayCaster() && !this.startDecayDetector()) || !this.sync("FIGHT_READY")) {
                    return false;
                }

                this.startSkillEngine(preset);
                Core.jump(UltraDageEndgame_LW.bossCell, UltraDageEndgame_LW.bossPad);

                const result = this.isTaunter()
                    ? this.fightTaunter(fightAttempt)
                    : this.fightDamageDealer(fightAttempt);
                if (result === FightResult.Defeated) {
                    Core.jump(UltraDageEndgame_LW.safeCell, UltraDageEndgame_LW.safePad);
                    Core.logger(`${UltraDageEndgame_LW.logPrefix} ${this.playerAlias} confirmed Ultra Dage defeated.`);
                    return true;
                }

                if (result !== FightResult.Reset) {
                    return false;
                }
            } finally {
                this.stopAttemptSystems();
            }

            if (!this.handleFightReset(fightAttempt)) {
                return false;
            }

            if (fightAttempt >= UltraDageEndgame_LW.maxFightAttempts) {
                this.stopArmyAfterFailedAttempts();
                this.runResult = UltraRunResult.AttemptsExhausted;
                return false;
            }
        }

        return false;
    }

    private startDecayDetector(): boolean {
        if (!LoneWolf.startPacketDetector("ct", UltraDageEndgame_LW.decayMessage)) {
            Core.logger("The Legion packet detector could not be started.", "RunFightAttempts", {
                messageBox: true,
                stopBot: true,
            });
            return false;
        }

        return true;
    }

    private prepare(preset: ClassPreset): boolean {
        Core.logger(`${UltraDageEndgame_LW.logPrefix} ${this.playerAlias} starting setup.`);

        LoneWolf.equipClass(preset);
        if (bot.shouldExit) {
            return false;
        }

        if (this.getSetupOption("UseEnhancements")) {
            LoneWolf.prepareEnhancements(
                preset.baseEnhancement,
                preset.capeEnhancement,
                preset.helmEnhancement,
                preset.weaponEnhancement,
                undefined,
                preset.weaponEnhancementFallbacks,
            );
        }

        this.detectDauntless(preset);

        if (this.getSetupOption("UsePotions")) {
            LoneWolf.preparePotions(preset.tonic, preset.elixir, preset.combatPotion);
        }

        if (this.isTaunter()) {
            LoneWolf.prepareScrolls(UltraDageEndgame_LW.enrageScroll);
        }

        if (bot.shouldExit) {
            return false;
        }

        Core.logger(`${UltraDageEndgame_LW.logPrefix} ${this.playerAlias} finished setup.`);
        return true;
    }

    /**
     * UltrasLW's Pay2Win rule for ArchFiend and Verus DoomKnight: with a Dauntless weapon worn
     * (or its aura up), every skill; without it, ArchFiend heals nothing and Verus DoomKnight
     * casts no Life Carve. Verus DoomKnight's rotation is simple, without Unleash Doom, which its
     * fight loop casts ({@link fightDamageDealer}): UltrasLW's strict order would stall on an
     * Unleash Doom cast outside it.
     */
    private detectDauntless(preset: ClassPreset): void {
        if (!this.isArchFiend() && !this.isDecayCaster()) {
            return;
        }

        // The equipped weapon's proc (the aura shows only once it procs in a fight).
        this.dauntlessConfirmed =
            bot.inventory.items.some(
                (item) =>
                    item.equipped &&
                    item.equipSlot?.toLowerCase() === "weapon" &&
                    item.procId === WeaponSpecial.Dauntless,
            ) || bot.self.hasActiveAura(UltraDageEndgame_LW.dauntlessAura);
        if (this.isArchFiend()) {
            preset.skills = this.dauntlessConfirmed ? [3, 4, 1, 2] : [4, 1, 2];
            preset.skillMode = this.dauntlessConfirmed ? SkillEngineMode.Simple : SkillEngineMode.ArchFiendNoHealing;
        } else {
            preset.skills = this.dauntlessConfirmed ? [1, 2, 3] : [1, 3];
            preset.skillMode = SkillEngineMode.Simple;
        }

        Core.logger(
            this.dauntlessConfirmed
                ? `${UltraDageEndgame_LW.logPrefix} ${this.playerAlias} confirmed ${UltraDageEndgame_LW.dauntlessAura}; every skill is on.`
                : `${UltraDageEndgame_LW.logPrefix} ${this.playerAlias} wears no ${UltraDageEndgame_LW.dauntlessAura} weapon; its healing skill stays off.`,
        );
    }

    private prepareSafeRoom(preset: ClassPreset): boolean {
        // Drinking the Felicitous Philtre here also puts it in the item slot, where the skill
        // engine keeps it up in the fight (its maintained potion).
        if (this.getSetupOption("UsePotions")) {
            LoneWolf.usePotions(preset.tonic, preset.elixir, preset.combatPotion);
        }

        // After the potions: the taunter's item slot holds its scrolls for the fight.
        if (this.isTaunter()) {
            LoneWolf.equipScroll(UltraDageEndgame_LW.enrageScroll);
        }

        return !bot.shouldExit;
    }

    /**
     * The Chaos Avenger holds Dage alone: each time his Focus is about to run out, Flux when it's
     * ready, else a Scroll of Enrage ({@link nextTaunt}), cast here with Dage targeted (not queued
     * on the skill engine, where a cast that can't go out would hold the rest back); then it waits
     * for that taunt's Focus before trying again.
     */
    private fightTaunter(fightAttempt: number): FightResult {
        let bossObserved = LoneWolf.isMonsterAlive(UltraDageEndgame_LW.dageMapId);
        let tauntedAt = 0;
        let focusBaseline = 0;
        let fluxCastAt = 0;
        let holdingSince = 0;
        /** Holds the rotation (or lets it go), the hold timed from its start. */
        const hold = (on: boolean): void => {
            if (!on) {
                holdingSince = 0;
            } else if (holdingSince === 0) {
                holdingSince = Date.now();
            }
            LoneWolf.setOrdinarySkillsSuppressed(on && Date.now() - holdingSince < HOLD_ROTATION_MILLISECONDS);
        };

        Core.logger(`${UltraDageEndgame_LW.logPrefix} ${this.playerAlias} started fighting.`);

        while (!bot.shouldExit) {
            let result = this.getFightResult(
                fightAttempt,
                ref(
                    () => bossObserved,
                    (v) => (bossObserved = v),
                ),
            );
            if (result !== FightResult.Continue) {
                return result;
            }

            let recovered: boolean = undefined!;
            result = this.recoverFromDeath(
                fightAttempt,
                ref(
                    () => bossObserved,
                    (v) => (bossObserved = v),
                ),
                ref(
                    () => recovered,
                    (v) => (recovered = v),
                ),
            );
            if (result !== FightResult.Continue) {
                return result;
            }

            if (recovered) {
                tauntedAt = 0;
                hold(false);
            }

            // A hold set last look stays on through this one's game calls (the skill engine can run
            // during any of them), until it is decided again below.
            this.drainZoneEvents(true);
            LoneWolf.maintainTarget(UltraDageEndgame_LW.dageMapId);

            // Dage's Focus is read, and a taunt cast, only with him targeted (maintainTarget's
            // attack may not have landed yet).
            if (!this.targetsDage()) {
                hold(false);
                bot.sleep(UltraDageEndgame_LW.tauntPollDelay);
                continue;
            }

            const focus = bot.target.getAura(UltraDageEndgame_LW.focusAura);
            const now = Date.now();
            if (tauntedAt > 0) {
                if (focus != null && focus.expiresAt > focusBaseline) {
                    tauntedAt = 0;
                } else if (now - tauntedAt < TAUNT_LANDS_WITHIN_MILLISECONDS) {
                    hold(false);
                    bot.sleep(UltraDageEndgame_LW.tauntPollDelay);
                    continue;
                } else {
                    tauntedAt = 0;
                    Core.logger(
                        `${UltraDageEndgame_LW.logPrefix} ${this.playerAlias} saw no Focus from its taunt; trying again.`,
                    );
                }
            }

            const focusLeft = focus == null ? null : focus.expiresAt - now;
            // Nothing to decide (and no game call to make) while the Focus has more than the lead.
            if (focusLeft !== null && focusLeft > TAUNT_LEAD_MILLISECONDS) {
                hold(false);
                bot.sleep(UltraDageEndgame_LW.tauntPollDelay);
                continue;
            }

            const fluxReady = bot.skills.canUseSkill(FLUX_SKILL);
            const fluxDue = now - fluxCastAt >= hasted(FLUX_COOLDOWN_MILLISECONDS);
            const enrageReady = bot.inventory.isEquipped(UltraDageEndgame_LW.enrageScroll) && bot.skills.canUseSkill(5);
            // A taunt due: the rotation holds so no skill of its takes the global cooldown first,
            // only while one can go out and for HOLD_ROTATION_MILLISECONDS at most (no mana for
            // Flux and no scroll ready mustn't stop the rotation).
            hold((focusLeft === null || focusLeft <= TAUNT_LEAD_MILLISECONDS) && (fluxReady || fluxDue || enrageReady));

            const taunt = nextTaunt(focusLeft, fluxReady, fluxDue, enrageReady);
            // Counted only once it went out: one that didn't is tried again next look.
            const cast =
                taunt === "flux"
                    ? bot.skills.useSkill(FLUX_SKILL)
                    : taunt === "enrage"
                      ? bot.skills.useSkill(5)
                      : false;
            if (cast) {
                hold(false);
                tauntedAt = now;
                focusBaseline = focus?.expiresAt ?? 0;
                if (taunt === "flux") {
                    fluxCastAt = now;
                }

                Core.logger(
                    `${UltraDageEndgame_LW.logPrefix} ${this.playerAlias} taunted Dage with ${taunt === "flux" ? "Flux" : "Enrage"}.`,
                );
            }

            bot.sleep(UltraDageEndgame_LW.tauntPollDelay);
        }

        return FightResult.Stopped;
    }

    /**
     * The other three fight. The Verus DoomKnight casts Unleash Doom here, never in its rotation:
     * whenever it's ready, with Dage targeted, all fight. Through each Legion call's charge and
     * heal ({@link LEGION_WINDOW_MILLISECONDS} after the call, and while Dage shows Legionnaire)
     * the rotation also holds, up to {@link HOLD_ROTATION_MILLISECONDS} at a time, once Unleash
     * Doom is off its cooldown, so the global cooldown can't keep it waiting.
     */
    private fightDamageDealer(fightAttempt: number): FightResult {
        let nextDecayDetection = 1;
        let legionUntil = 0;
        let doomCastAt = 0;
        let holdingSince = 0;
        let bossObserved = LoneWolf.isMonsterAlive(UltraDageEndgame_LW.dageMapId);

        Core.logger(`${UltraDageEndgame_LW.logPrefix} ${this.playerAlias} started fighting.`);

        while (!bot.shouldExit) {
            let result = this.getFightResult(
                fightAttempt,
                ref(
                    () => bossObserved,
                    (v) => (bossObserved = v),
                ),
            );
            if (result !== FightResult.Continue) {
                return result;
            }

            result = this.recoverFromDeath(
                fightAttempt,
                ref(
                    () => bossObserved,
                    (v) => (bossObserved = v),
                ),
                ref(
                    () => false,
                    (v) => {
                        // Back from a death: a hold from before it starts over.
                        if (v) {
                            holdingSince = 0;
                        }
                    },
                ),
                ref(
                    () => nextDecayDetection,
                    (v) => (nextDecayDetection = v),
                ),
            );
            if (result !== FightResult.Continue) {
                return result;
            }

            this.drainZoneEvents(true);
            LoneWolf.maintainTarget(UltraDageEndgame_LW.dageMapId);

            if (this.isDecayCaster()) {
                while (LoneWolf.hasPacketDetection(nextDecayDetection)) {
                    const cycle = nextDecayDetection++;
                    legionUntil = Date.now() + LEGION_WINDOW_MILLISECONDS;
                    Core.logger(
                        `${UltraDageEndgame_LW.logPrefix} ${this.playerAlias} heard Legion call ${cycle}: Unleash Doom whenever ready.`,
                    );
                }

                const now = Date.now();
                const onDage = this.targetsDage();
                const healing =
                    now < legionUntil || (onDage && bot.target.getAura(UltraDageEndgame_LW.legionnaireAura) != null);
                if (onDage && bot.skills.canUseSkill(UNLEASH_DOOM_SKILL) && bot.skills.useSkill(UNLEASH_DOOM_SKILL)) {
                    doomCastAt = now;
                    holdingSince = 0;
                    LoneWolf.setOrdinarySkillsSuppressed(false);
                    if (healing) {
                        Core.logger(
                            `${UltraDageEndgame_LW.logPrefix} ${this.playerAlias} cast Unleash Doom on Dage's heal.`,
                        );
                    }
                } else if (healing && onDage && now - doomCastAt >= hasted(UNLEASH_DOOM_COOLDOWN_MILLISECONDS)) {
                    // Off its cooldown but not castable: the global cooldown, or mana. Held a while.
                    if (holdingSince === 0) {
                        holdingSince = now;
                    }
                    LoneWolf.setOrdinarySkillsSuppressed(now - holdingSince < HOLD_ROTATION_MILLISECONDS);
                } else {
                    holdingSince = 0;
                    LoneWolf.setOrdinarySkillsSuppressed(false);
                }
            }

            bot.sleep(this.isDecayCaster() ? UltraDageEndgame_LW.tauntPollDelay : UltraDageEndgame_LW.fightPollDelay);
        }

        return FightResult.Stopped;
    }

    /**
     * Waits out a death (a reset counts meanwhile; Legion calls heard while dead are passed over),
     * then back to the boss cell.
     */
    private recoverFromDeath(
        fightAttempt: number,
        bossObserved: Ref<boolean>,
        recovered: Ref<boolean>,
        nextDecayDetection?: Ref<number>,
    ): FightResult {
        recovered.value = false;

        if (bot.player.alive) {
            return FightResult.Continue;
        }

        Core.logger(`${UltraDageEndgame_LW.logPrefix} ${this.playerAlias} died.`);

        while (!bot.shouldExit && !bot.player.alive) {
            this.drainZoneEvents(false);
            if (nextDecayDetection !== undefined) {
                while (LoneWolf.hasPacketDetection(nextDecayDetection.value)) {
                    nextDecayDetection.value++;
                }
            }

            if (LoneWolf.shouldResetFight(fightAttempt)) {
                return FightResult.Reset;
            }

            bot.sleep(UltraDageEndgame_LW.respawnPollDelay);
        }

        if (bot.shouldExit) {
            return FightResult.Stopped;
        }

        const result = this.getFightResult(fightAttempt, bossObserved);
        if (result !== FightResult.Continue) {
            return result;
        }

        Core.logger(`${UltraDageEndgame_LW.logPrefix} ${this.playerAlias} respawned.`);

        if (!this.isInBossRoom()) {
            Core.jump(UltraDageEndgame_LW.bossCell, UltraDageEndgame_LW.bossPad);
        }

        LoneWolf.maintainTarget(UltraDageEndgame_LW.dageMapId);
        recovered.value = true;
        return FightResult.Continue;
    }

    private targetsDage(): boolean {
        const target = bot.player.target;
        return bot.player.hasTarget && target?.mapId === UltraDageEndgame_LW.dageMapId && (target?.hp ?? 0) > 0;
    }

    private getFightResult(fightAttempt: number, bossObserved: Ref<boolean>): FightResult {
        if (LoneWolf.isMonsterAlive(UltraDageEndgame_LW.dageMapId)) {
            bossObserved.value = true;
        } else if (bossObserved.value) {
            return FightResult.Defeated;
        }

        return LoneWolf.shouldResetFight(fightAttempt) ? FightResult.Reset : FightResult.Continue;
    }

    private startSkillEngine(preset: ClassPreset): void {
        LoneWolf.startSkillEngine(
            preset.skills,
            this.playerAlias,
            this.isTaunter(),
            UltraDageEndgame_LW.logPrefix,
            preset.skillMode,
            true,
            this.getSetupOption("UsePotions") ? preset.combatPotion : null,
        );
    }

    private startZoneListener(): void {
        this.pendingZones.splice(0);
        bot.events.off("runToArea", this.onRunToArea);
        bot.events.on("runToArea", this.onRunToArea);
    }

    private stopZoneListener(): void {
        bot.events.off("runToArea", this.onRunToArea);
        this.pendingZones.splice(0);
    }

    private onRunToArea = ({ zone }: EventMap["runToArea"]): void => {
        if (zone !== "A" && zone !== "B" && zone.length !== 0) {
            return;
        }

        this.pendingZones.push(zone);
    };

    private drainZoneEvents(move: boolean): void {
        while (this.pendingZones.length > 0) {
            const zone = this.pendingZones.shift()!;

            if (!move || !bot.player.alive) {
                continue;
            }

            if (zone === "A") {
                bot.player.walkTo(122, 420);
            } else if (zone === "B") {
                bot.player.walkTo(856, 420);
            } else {
                bot.player.walkTo(500, 420);
            }
        }
    }

    stopAttemptSystems(): void {
        LoneWolf.stopSkillEngine();
        LoneWolf.stopPacketDetector();
        this.stopZoneListener();
    }

    private handleFightReset(fightAttempt: number): boolean {
        bot.combat.cancelTarget();

        while (!bot.shouldExit && !bot.player.alive) {
            LoneWolf.shouldResetFight(fightAttempt);
            bot.sleep(UltraDageEndgame_LW.respawnPollDelay);
        }

        if (bot.shouldExit) {
            return false;
        }

        LoneWolf.shouldResetFight(fightAttempt);
        Core.jump(UltraDageEndgame_LW.safeCell, UltraDageEndgame_LW.safePad);

        if (!this.isInSafeRoom()) {
            Core.logger(
                `${UltraDageEndgame_LW.logPrefix} ${this.playerAlias} could not reach the safe room after reset.`,
                "HandleFightReset",
                { messageBox: true, stopBot: true },
            );
            return false;
        }

        return this.sync(`FIGHT_RESET_${fightAttempt}_SAFE`);
    }

    private stopArmyAfterFailedAttempts(): void {
        if (LoneWolf.isArmyPlayer(1)) {
            LoneWolf.stopArmySync("ATTEMPTS_EXHAUSTED");
        } else {
            LoneWolf.syncArmy("STOP_CHECK");
        }

        const message = `${UltraDageEndgame_LW.logPrefix} failed after ${UltraDageEndgame_LW.maxFightAttempts} fight attempts.`;
        if (this.masterMode) {
            Core.logger(message, "RunFightAttempts");
            return;
        }

        Core.logger(message, "RunFightAttempts", { messageBox: true, stopBot: true });
    }

    private getSetupOption<T extends string | number | boolean>(optionName: string): T {
        return (this.masterMode ? bot.config!.get<T>("Setup", optionName) : bot.config!.get<T>(optionName))!;
    }

    private isInBossRoom(): boolean {
        return bot.player.cell === UltraDageEndgame_LW.bossCell && bot.player.pad === UltraDageEndgame_LW.bossPad;
    }

    private isInSafeRoom(): boolean {
        return bot.player.cell?.toLowerCase() === UltraDageEndgame_LW.safeCell?.toLowerCase();
    }

    /**
     * Loadouts: Lucky everywhere, Dauntless weapons (Health Vamp the fallback), Vainglory capes,
     * Anima helms on Chaos Avenger and Void Highlord and Forge on the other two; Might Tonic on
     * Chaos Avenger and Fate Tonic on the other three, Potent Battle Elixir, and a Felicitous
     * Philtre where the item slot isn't the taunter's scrolls.
     */
    private getClassPreset(): ClassPreset {
        let preset: ClassPreset;

        if (this.isTaunter()) {
            preset = LoneWolf.chaosAvenger(false);
            // Flux (2) is the taunt loop's, never the rotation's. Chaos Bulwark (3) is never cast:
            // its heal over time sets off Dage's Decay on the Chaos Avenger.
            preset.skills = [4, 1];
            preset.helmEnhancement = HelmSpecial.Anima;
            preset.tonic = "Might Tonic";
            preset.combatPotion = null;
        } else if (LoneWolf.isArmyPlayer(2)) {
            preset = LoneWolf.voidHighlord();
            preset.helmEnhancement = HelmSpecial.Anima;
            preset.tonic = "Fate Tonic";
            preset.combatPotion = "Felicitous Philtre";
        } else if (this.isArchFiend()) {
            preset = LoneWolf.archFiend();
            preset.helmEnhancement = HelmSpecial.Forge;
            preset.tonic = "Fate Tonic";
            preset.combatPotion = "Felicitous Philtre";
        } else {
            preset = LoneWolf.verusDoomKnight();
            preset.helmEnhancement = HelmSpecial.Forge;
            preset.tonic = "Fate Tonic";
            preset.combatPotion = "Felicitous Philtre";
        }

        preset.weaponEnhancement = WeaponSpecial.Dauntless;
        preset.weaponEnhancementFallbacks = [WeaponSpecial.Health_Vamp];
        preset.capeEnhancement = CapeSpecial.Vainglory;
        preset.elixir = "Potent Battle Elixir";
        return preset;
    }

    private isTaunter(): boolean {
        return LoneWolf.isArmyPlayer(1);
    }

    private isArchFiend(): boolean {
        return LoneWolf.isArmyPlayer(3);
    }

    private isDecayCaster(): boolean {
        return LoneWolf.isArmyPlayer(4);
    }

    private getPlayerAlias(): string {
        for (let seat = 1; seat <= DAGE_SEATS.length; seat++) {
            if (LoneWolf.isArmyPlayer(seat)) {
                return DAGE_SEATS[seat - 1].replace(/ /g, "");
            }
        }

        return "playerUnknown";
    }

    private sync(step: string): boolean {
        Core.logger(`${UltraDageEndgame_LW.logPrefix} ${this.playerAlias} entering ${step}.`);

        if (!LoneWolf.syncArmy(step)) {
            return false;
        }

        Core.logger(`${UltraDageEndgame_LW.logPrefix} ${this.playerAlias} continued from ${step}.`);
        return true;
    }

    private stopArmy(): void {
        if (LoneWolf.isArmyPlayer(1)) {
            bot.sleep(2000);

            if (bot.shouldExit) {
                return;
            }

            if (LoneWolf.stopArmySync("COMPLETE")) {
                Core.logger(`${UltraDageEndgame_LW.logPrefix} ${this.playerAlias} published COMPLETE.`);
            } else {
                Core.logger(`${UltraDageEndgame_LW.logPrefix} ${this.playerAlias} could not publish COMPLETE.`);
            }

            return;
        }

        if (LoneWolf.syncArmy("STOP_CHECK")) {
            Core.logger(`${UltraDageEndgame_LW.logPrefix} ${this.playerAlias} unexpectedly passed STOP_CHECK.`);
        } else {
            Core.logger(`${UltraDageEndgame_LW.logPrefix} ${this.playerAlias} detected COMPLETE.`);
        }
    }
}

export const scriptOptions = defineScriptOptions(
    "UltraDageEndgame_LW",
    [
        LoneWolf.player1,
        LoneWolf.player2,
        LoneWolf.player3,
        LoneWolf.player4,
        option.int("PrivateRoomNumber", "Private Room Number", "Private room number from 1001 through 99999.", 0),
        option.bool("UsePotions", "Use Potions", "Prepare and use the assigned potion loadout.", true),
        option.bool("UseEnhancements", "Use Enhancements", "Prepare the assigned enhancement loadout.", true),
    ],
    true,
);

export default function main(): void {
    const script = new UltraDageEndgame_LW();
    bot.skills.stop();
    bot.options.infiniteRange = true;
    LoneWolf.setAntiLag();
    bot.config?.configure();

    try {
        script.run();
    } finally {
        script.stopAttemptSystems();
    }
}
