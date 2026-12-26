/*
name: Capellas Wardrobe Merge
description: Farms the Capellas Wardrobe Merge [2825] in /capellapeak.
tags: capellapeak, merge, capellas, wardrobe, merge
*/
// Port of Scripts/Seasonal/Frostvale/CapellasWardrobeShop.cs.

import { bot, defineScriptOptions, option } from "turu";
import { CoreAdvanced, type mergeOptionsEnum } from "../../core/CoreAdvanced";
import { ClassType, Core } from "../../core/CoreBots";
import { CoreFrostvale } from "./story/CoreFrostvale";

const Adv = new CoreAdvanced();
const Frost = new CoreFrostvale();

export class CapellasWardrobeShop {
    private dontStopMissingIng = false;

    buyAllMerge(buyOnlyThis: string | null = null, buyMode: mergeOptionsEnum | null = null): void {
        const findIngredients = (): void => {
            const req = Adv.externalItem;
            const quant = Adv.externalQuant;
            if (req == null) {
                return;
            }

            switch (req.name) {
                case "Amalthea Moonstone":
                    Core.farmingLogger(req.name, quant);
                    Core.registerQuests(Core.isMember ? 10997 : 10996);
                    while (!bot.shouldExit && !Core.checkInventory(req.id, quant)) {
                        Core.equipClass(ClassType.Farm);
                        Core.killMonster("capellapeak", "r10", "Bottom", "*", "Black Ice Spine", 5);
                        Core.killMonster("capellapeak", "r10", "Bottom", "*", "Auriga's Lance", 1);
                        bot.wait.forPickup(req.name);
                    }
                    Core.cancelRegisteredQuests();
                    break;
                case "Hyonix's Azure Wave":

                case "Hyonix's Horns":

                case "Hyonix's Lacia Sacra":

                case "Hyonix's Veil":
                    Core.equipClass(ClassType.Farm);
                    Core.killMonster("capellapeak", "r10", "Bottom", "*", req.name, quant, { isTemp: req.temp });
                    break;
                case "Stille Weiss Axe":
                    // Farm class because whichever of the 2 you hit, both attack you.
                    Core.equipClass(ClassType.Farm);
                    Core.addDrop(req.id);
                    // C# loops while the axe *is* in the inventory: it never farmed it, and never stopped
                    // once it was there.
                    while (!bot.shouldExit && !Core.checkInventory(req.id, quant)) {
                        Core.killMonster("capellapeak", "r9", "Bottom", "*", undefined, undefined, { log: false });
                    }
                    break;
                case "Stille Weiss Blade":

                case "Stille Weiss Rapier":
                    Core.equipClass(ClassType.Solo);
                    Core.huntMonster("capellapeak", "Dragonlord", req.name, quant, { isTemp: req.temp });
                    break;
                default: {
                    const shouldStop = !Adv.matsOnly || !this.dontStopMissingIng;
                    Core.logger(`The bot hasn't been taught how to get ${req.name}.`, undefined, {
                        messageBox: shouldStop,
                        stopBot: shouldStop,
                    });
                    break;
                }
            }
        };
        if (!Core.isSeasonalMapActive("capellapeak")) {
            Core.logger("Map is not in season", undefined, { messageBox: true });
            return;
        }

        Frost.capellaPeak();
        Adv.startBuyAllMerge("capellapeak", 2825, findIngredients, buyOnlyThis, { buyMode });
    }

    static readonly select = [
        option.bool(
            "106133",
            "Hyonix's Azure Rainfall",
            'Mode: [select] only\nShould the bot buy "Hyonix\'s Azure Rainfall" ?',
            false,
        ),
        option.bool(
            "106139",
            "Hyonix's Tail and Cloak",
            'Mode: [select] only\nShould the bot buy "Hyonix\'s Tail and Cloak" ?',
            false,
        ),
        option.bool(
            "106140",
            "Hyonix's Azure Bell",
            'Mode: [select] only\nShould the bot buy "Hyonix\'s Azure Bell" ?',
            false,
        ),
        option.bool(
            "106142",
            "Hyonix's Dual Lacia Sacra",
            'Mode: [select] only\nShould the bot buy "Hyonix\'s Dual Lacia Sacra" ?',
            false,
        ),
        option.bool(
            "105629",
            "Stille Weiss Rapiers",
            'Mode: [select] only\nShould the bot buy "Stille Weiss Rapiers" ?',
            false,
        ),
        option.bool(
            "105631",
            "Stille Weiss Blades",
            'Mode: [select] only\nShould the bot buy "Stille Weiss Blades" ?',
            false,
        ),
        option.bool(
            "105643",
            "Stille Weiss Axes",
            'Mode: [select] only\nShould the bot buy "Stille Weiss Axes" ?',
            false,
        ),
        option.bool(
            "105645",
            "Stille Weiss Battleaxes",
            'Mode: [select] only\nShould the bot buy "Stille Weiss Battleaxes" ?',
            false,
        ),
        option.bool("106136", "Hyonix Visage", 'Mode: [select] only\nShould the bot buy "Hyonix Visage" ?', false),
        option.bool(
            "97591",
            "Stella Reale Guardia",
            'Mode: [select] only\nShould the bot buy "Stella Reale Guardia" ?',
            false,
        ),
        option.bool(
            "99189",
            "Dragon's Horn Spear",
            'Mode: [select] only\nShould the bot buy "Dragon\'s Horn Spear" ?',
            false,
        ),
        option.bool("97592", "Stella Salvatore", 'Mode: [select] only\nShould the bot buy "Stella Salvatore" ?', false),
    ];
}

export const scriptOptions = defineScriptOptions(Adv.optionsStorage, [], true, {
    Generic: Adv.mergeOptions,
    Select: CapellasWardrobeShop.select,
});

export default function main(): void {
    const script = new CapellasWardrobeShop();
    Core.bankingBlackList.push(
        "Amalthea Moonstone",
        "Hyonix's Azure Wave",
        "Hyonix's Horns",
        "Hyonix's Lacia Sacra",
        "Hyonix's Veil",
        "Stille Weiss Axe",
        "Stille Weiss Blade",
        "Stille Weiss Rapier",
    );
    Core.setOptions();
    script.buyAllMerge();
    Core.setOptions(false);
}
