/*
name: Donated ACs Checker
description: This will check all of the accounts you provided that stored locally for ACs recieved from the event.
tags: donated-acs-checker, seasonal, frostvale
*/
// Port of Scripts/Seasonal/Frostvale/CheckForDonatedACs.cs.
// Turu: C#'s FrostvaleDonationLog.txt and TotalACsLog.txt in Skua's options folder are
// `bot.army` shared logs of the same names.

import { bot, type EventMap } from "turu";
import { CoreArmyLite } from "../../army/CoreArmyLite";
import { Core, randomInt } from "../../core/CoreBots";
import { CoreDailies } from "../../core/CoreDailies";
import { CoreFarms } from "../../core/CoreFarms";
import { ChillysQuest } from "./ChillysParticipation";

const Army = new CoreArmyLite();
const CQ = new ChillysQuest();
const Daily = new CoreDailies();
const Farm = new CoreFarms();

/**
 * The AC amount of the server's donation line. Its exact wording is unverified, so lines that
 * don't match are logged.
 */
const donationRegex = /([\d,]+)\s+AdventureCoins\s+from other players/i;

/** The name of a log entry ("name:total"). */
const nameOf = (entry: string): string => entry.split(":")[0];
/** The total of a log entry ("name:total"), 0 when it has none. */
const totalOf = (entry: string): number => parseInt(entry.split(":").at(-1)!) || 0;

export class CheckForDonatedACs {
    private readonly months: Map<string, number> = new Map([
        ["Jan", 1],
        ["Feb", 2],
        ["Mar", 3],
        ["Apr", 4],
        ["May", 5],
        ["Jun", 6],
        ["Jul", 7],
        ["Aug", 8],
        ["Sep", 9],
        ["Oct", 10],
        ["Nov", 11],
        ["Dec", 12],
    ]);

    checkACs(): void {
        const ACsListener = (packet: EventMap["extensionPacket"]): void => {
            const data = packet.params.dataObj;
            if (packet.params.type !== "str" || data?.[0] !== "server" || data[2] == null) return;

            const text = String(data[2]);
            if (!text.toLowerCase().includes("from other players")) return;

            const user = Core.username();
            const match = donationRegex.exec(text);
            if (!match) {
                Core.logger(`Could not parse donation line for ${user}: ${text}`);
                return;
            }
            const ac = parseInt(match[1].replaceAll(",", ""));

            // Build on this run's total if the account already has one, otherwise on the stored total
            const previous = newACs.find((x) => nameOf(x) === user) ?? oldACs.find((x) => nameOf(x) === user);
            const acLog = (previous === undefined ? 0 : totalOf(previous)) + ac;

            // One entry per account, so the "accounts received" count stays accurate
            newACs = newACs.filter((x) => nameOf(x) !== user);
            newACs.push(`${user}:${acLog}`);
            ACs.push(`${user}: +${ac} (received ${acLog} ACs total)`);
            Core.logger(`${user} has received ${ac} ACs!`);
        };
        Core.oneTimeMessage(
            "Donated ACs Checker",
            "*Warning* this will (wether started from the manager, or from an already logged in account ingame), 100% miss the first acc. as from the manager it will log you into the game, before it compiles and starts the script (non-changeable), or from an already logged in account, well that parts obvious.\n\n" +
                "TLDR: First Acc's checked acs will 99% of the time be missed and theres nothing we can do about it.",
        );

        bot.options.reloginServer = "Twilly";

        // C# keeps these files in %appdata%/skua/options; they are shared logs here.
        const logPath = "FrostvaleDonationLog";
        const totalACsLogPath = "TotalACsLog";

        const firstTime = bot.army.readLog(logPath).length === 0;
        const firstTimeTotal = bot.army.readLog(totalACsLogPath).length === 0;
        const ACs: string[] = [];
        let oldACs: string[] = [];
        let newACs: string[] = [];
        const warnings: string[] = [];
        let totalACsLog: string[] = [];
        let TotalAcsChecked = 0;

        if (!firstTime) {
            oldACs = bot.army.readLog(logPath);
        }

        if (!firstTimeTotal) {
            // Without last run's grand total, or they pile up across runs
            totalACsLog = bot.army.readLog(totalACsLogPath).filter((x) => !/^\s*\d+\s*$/.test(x));
        }

        bot.events.on("extensionPacket", ACsListener);
        while (Army.doForAll()) {
            while (!bot.shouldExit && !bot.player.loaded) {
                Core.sleep(1000);
                if (bot.wait.forMapLoad("battleon")) {
                    break;
                }
            }

            if (!bot.house.items.some((x) => x.equipped)) {
                Core.join("whitemap-100000");
            } else {
                bot.send.packet(`%xt%zm%house%1%${bot.player.username}%`);
                bot.wait.forMapLoad("house");
            }

            Daily.wheelofDoom(false);
            Daily.monthlyTreasureChestKeys(false);

            //Requierments:
            // Level 30
            Farm.experience(30);

            const user = Core.username();

            // Two week old account
            // C# reads the JSON text and drops its quotes; bot.flash.get returns the string itself.
            const _output = String(bot.flash.get("world.myAvatar.objData.dCreated"));
            const output = _output.replace(/^"|"$/g, "").split(" ");
            const time = output[3].split(":");
            const creationDate = new Date(
                parseInt(output[5]),
                [...this.months].find((x) => x[0] === output[1])![1] - 1,
                parseInt(output[2]),
                parseInt(time[0]),
                parseInt(time[1]),
                parseInt(time[2]),
            ).getTime();
            const accountAgeInDays = (Date.now() - creationDate) / 86400000;
            if (accountAgeInDays < 14) {
                Core.logger(`Account too young: ${user} (${accountAgeInDays.toFixed(1)}/14 days) - Skipping`);
                warnings.push(`- ${user}: account is too young (${accountAgeInDays.toFixed(1)}/14 days)`);
                continue;
            }

            // Verified Email
            if (!bot.flash.callGameFunction<boolean>("world.myAvatar.isEmailVerified")) {
                const email = bot.flash.get<string>("world.myAvatar.objData.strEmail") ?? "unknown";
                Core.logger(`Unverified Email: ${user} - Skipping`);
                warnings.push(`- ${user}: email is unverified (${email})`);
                continue;
            }

            // Participation Quest: ChillysParticipation.ts has this year's ID.
            CQ.chillysParticipation();

            // Log total ACs owned
            const totalACs = parseInt(String(bot.flash.get("world.myAvatar.objData.intCoins"))) || 0;
            Core.logger(`${user}; ACs:${totalACs}`);

            // Check if they *could* join the Legion (1200+ ACs) only if they haven't joined yet.
            const joinedLegion = Core.isCompletedBefore(793, false);
            const canJoinLegion = !joinedLegion && totalACs > 1200;
            const logEntry =
                `${user}:${totalACs}: ` +
                `| JoinedLegion: ${joinedLegion ? "YES" : canJoinLegion ? "CAN JOIN" : "NO"} ` +
                `| Legion Rev. Owned: ${Core.checkInventory(["Legion Revenant", "Legion Revenant (IoDA)"], undefined, { any: true })}`;
            TotalAcsChecked += totalACs;

            // Replace old entry if exists, otherwise add new
            const existingIndex = totalACsLog.findIndex((x) => x.startsWith(`${user}:`));
            if (existingIndex >= 0) totalACsLog[existingIndex] = logEntry;
            else totalACsLog.push(logEntry);

            // Save after each account so progress survives a crash or stop
            bot.army.writeLog(totalACsLogPath, totalACsLog);
        }
        totalACsLog.push(`${TotalAcsChecked}`);
        bot.events.off("extensionPacket", ACsListener);

        const writeACs: string[] = [];
        writeACs.push(...newACs);
        for (const p of oldACs) {
            const name = nameOf(p);
            if (!writeACs.some((x) => nameOf(x) === name)) {
                writeACs.push(p);
            }
        }
        bot.army.writeLog(logPath, writeACs);
        bot.army.writeLog(totalACsLogPath, totalACsLog);

        if (newACs.length === 0) {
            bot.showMessageBox(
                `We checked ${Army.doForAllAccountDetails?.length ?? 0} accounts, but none of them have gained any ${firstTime ? "ACs" : "more ACs since last time"}.` +
                    `${warnings.length > 0 ? "\n\nPlease be aware of the following things:\n" + warnings.join("\n") : ""}`,
                randomInt(1, 100) === 100 ? "No Maidens" : "No ACs",
            );
        } else {
            bot.showMessageBox(
                `${newACs.length} out of ${Army.doForAllAccountDetails?.length ?? 0} accounts received ACs! Below you will find more details:\n\n` +
                    ACs.join("\n") +
                    `${warnings.length > 0 ? "\n\nPlease be aware of the following things:\n" + warnings.join("\n") : ""}`,
                "Got ACs!",
            );
        }
    }
}

export default function main(): void {
    const script = new CheckForDonatedACs();
    Core.setOptions();

    script.checkACs();

    Core.setOptions(false);
}
