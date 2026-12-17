/*
name: EbilcorpIB Merge
description: Farms the EbilcorpIB Merge [2815] in /ebilcorpib.
tags: ebilcorpib, merge, ebilcorpib, merge
*/
// Port of Scripts/Seasonal/BlackFriday/EbilcorpIBShop.cs.

import { bot, defineScriptOptions, option } from "turu";
import { CoreAdvanced, type mergeOptionsEnum } from "../../core/CoreAdvanced";
import { ClassType, Core } from "../../core/CoreBots";
import { EbilCorpIB } from "./EbilCorpIB";

const Adv = new CoreAdvanced();
const EbilCorp = new EbilCorpIB();

export class EbilcorpIBShop {
    private dontStopMissingIng = false;

    buyAllMerge(buyOnlyThis: string | null = null, buyMode: mergeOptionsEnum | null = null): void {
        const findIngredients = (): void => {
            const req = Adv.externalItem;
            const quant = Adv.externalQuant;
            if (req == null) {
                return;
            }

            switch (req.name) {
                case "Broken RAM Stick":
                    Core.farmingLogger(req.name, quant);
                    Core.registerQuests(10969);
                    while (!bot.shouldExit && !Core.checkInventory(req.id, quant)) {
                        Core.equipClass(ClassType.Solo);
                        Core.huntMonster("ebilcorpib", "IB Printer", "Corrupted Hardware", 5);
                        Core.huntMonster("ebilcorpib", "Ebilcorp IB Drone", "Corrupted Headsets", 12);
                        bot.wait.forPickup(req.name);
                    }
                    Core.cancelRegisteredQuests();
                    break;
                case "Casual Minion Hair":
                    Core.equipClass(ClassType.Farm);
                    Core.huntMonster("ebilcorpib", "Ebilcorp IB Drone", req.name, quant, { isTemp: req.temp });
                    break;
                case "Casual Minion Locks":
                    Core.equipClass(ClassType.Farm);
                    Core.huntMonster("ebilcorpib", "Ebilcorp IB Drone II", req.name, quant, { isTemp: req.temp });
                    break;
                case "Casual Minion Skelewings":

                case "Dark Cost Cutter Scythe":

                case "Dark Cost Cutter Scythes":

                case "V01d @ur@ ver7.5k":
                    Core.equipClass(ClassType.Solo);
                    Core.huntMonster("ebilcorpib", "IB Printer", req.name, quant, { isTemp: req.temp });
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
        if (!Core.isSeasonalMapActive("ebilcorpib")) {
            Core.logger("Map is not in season", undefined, { messageBox: true });
            return;
        }

        EbilCorp.storyline();
        Adv.startBuyAllMerge("ebilcorpib", 2815, findIngredients, buyOnlyThis, { buyMode });
    }

    static readonly select = [
        option.bool(
            "104382",
            "Business Casual Minion",
            'Mode: [select] only\nShould the bot buy "Business Casual Minion" ?',
            false,
        ),
        option.bool(
            "104388",
            "Casual Minion Wings",
            'Mode: [select] only\nShould the bot buy "Casual Minion Wings" ?',
            false,
        ),
        option.bool(
            "104391",
            "Cost Cutter Scythes",
            'Mode: [select] only\nShould the bot buy "Cost Cutter Scythes" ?',
            false,
        ),
        option.bool(
            "104383",
            "Casual Minion Morph",
            'Mode: [select] only\nShould the bot buy "Casual Minion Morph" ?',
            false,
        ),
        option.bool(
            "104384",
            "Casual Minion Visage",
            'Mode: [select] only\nShould the bot buy "Casual Minion Visage" ?',
            false,
        ),
        option.bool(
            "104387",
            "Casual Minion Hood",
            'Mode: [select] only\nShould the bot buy "Casual Minion Hood" ?',
            false,
        ),
        option.bool(
            "104390",
            "Cost Cutter Scythe",
            'Mode: [select] only\nShould the bot buy "Cost Cutter Scythe" ?',
            false,
        ),
        option.bool(
            "104971",
            "Half-Off Necrotic Sword of Doom",
            'Mode: [select] only\nShould the bot buy "Half-Off Necrotic Sword of Doom" ?',
            false,
        ),
    ];
}

export const scriptOptions = defineScriptOptions(Adv.optionsStorage, [], true, {
    Generic: Adv.mergeOptions,
    Select: EbilcorpIBShop.select,
});

export default function main(): void {
    const script = new EbilcorpIBShop();
    Core.bankingBlackList.push(
        "Broken RAM Stick",
        "Casual Minion Hair",
        "Casual Minion Locks",
        "Casual Minion Skelewings",
        "Dark Cost Cutter Scythe",
        "Dark Cost Cutter Scythes",
        "V01d @ur@ ver7.5k",
    );
    Core.setOptions();
    script.buyAllMerge();
    Core.setOptions(false);
}
