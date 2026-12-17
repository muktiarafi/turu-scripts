/*
name: Celestimas Market Merge
description: Farms the Celestimas Market Merge [2818] in /dragonfrostval.
tags: dragonfrostval, merge, celestimas, market, merge
*/
// Port of Scripts/Seasonal/Frostvale/CelestimasMarketShop.cs.

import { bot, defineScriptOptions, option } from "turu";
import { CoreAdvanced, type mergeOptionsEnum } from "../../core/CoreAdvanced";
import { ClassType, Core } from "../../core/CoreBots";
import { CoreFrostvale } from "./story/CoreFrostvale";

const Adv = new CoreAdvanced();
const Frost = new CoreFrostvale();

export class CelestimasMarketShop {
    private dontStopMissingIng = false;

    buyAllMerge(buyOnlyThis: string | null = null, buyMode: mergeOptionsEnum | null = null): void {
        const findIngredients = (): void => {
            const req = Adv.externalItem;
            const quant = Adv.externalQuant;
            if (req == null) {
                return;
            }

            switch (req.name) {
                case "Black Ice Dragonslayer Armet":

                case "Black Ice Dragonslayer Helm":
                    Core.equipClass(ClassType.Solo);
                    Core.huntMonster("dragonfrostval", "DragonMaster Auriga", req.name, quant, { isTemp: req.temp });
                    break;
                case "Netherfell Dragonsbane":
                    Core.farmingLogger(req.name, quant);
                    Core.registerQuests(Core.isMember ? 10985 : 10984);
                    while (!bot.shouldExit && !Core.checkInventory(req.id, quant)) {
                        Core.equipClass(ClassType.Farm);
                        Core.huntMonster("dragonfrostval", "DragonMaster Auriga", "Auriga's Pendant", 1);
                        Core.huntMonster("dragonfrostval", "Black Ice Dragon", "Black Ice Scale", 2);
                        bot.wait.forPickup(req.name);
                    }
                    Core.cancelRegisteredQuests();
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
        if (!Core.isSeasonalMapActive("dragonfrostval")) {
            Core.logger("Map is not in season", undefined, { messageBox: true });
            return;
        }

        Frost.dragonFrostval();
        Adv.startBuyAllMerge("dragonfrostval", 2818, findIngredients, buyOnlyThis, { buyMode });
    }

    static readonly select = [
        option.bool(
            "105802",
            "Dragonwill's Celeste",
            'Mode: [select] only\nShould the bot buy "Dragonwill\'s Celeste" ?',
            false,
        ),
        option.bool(
            "105809",
            "Black Ice Dragonslayer",
            'Mode: [select] only\nShould the bot buy "Black Ice Dragonslayer" ?',
            false,
        ),
        option.bool(
            "105815",
            "Black Ice Crystals",
            'Mode: [select] only\nShould the bot buy "Black Ice Crystals" ?',
            false,
        ),
        option.bool(
            "105806",
            "Galanoth's Festive Fur",
            'Mode: [select] only\nShould the bot buy "Galanoth\'s Festive Fur" ?',
            false,
        ),
        option.bool(
            "105817",
            "Winter Solstice Dragonblades",
            'Mode: [select] only\nShould the bot buy "Winter Solstice Dragonblades" ?',
            false,
        ),
        option.bool(
            "105848",
            "Vintage Holly Bush",
            'Mode: [select] only\nShould the bot buy "Vintage Holly Bush" ?',
            false,
        ),
        option.bool(
            "105849",
            "Vintage Street Lamp",
            'Mode: [select] only\nShould the bot buy "Vintage Street Lamp" ?',
            false,
        ),
        option.bool(
            "105850",
            "Vintage Lamp and Holly",
            'Mode: [select] only\nShould the bot buy "Vintage Lamp and Holly" ?',
            false,
        ),
        option.bool(
            "105803",
            "Dragonwill's Celeste Helm",
            'Mode: [select] only\nShould the bot buy "Dragonwill\'s Celeste Helm" ?',
            false,
        ),
        option.bool(
            "105804",
            "Dragonwill's Celeste Hood",
            'Mode: [select] only\nShould the bot buy "Dragonwill\'s Celeste Hood" ?',
            false,
        ),
        option.bool(
            "105811",
            "Black Ice Dragonslayer Visor",
            'Mode: [select] only\nShould the bot buy "Black Ice Dragonslayer Visor" ?',
            false,
        ),
        option.bool(
            "105813",
            "Black Ice Dragonslayer Helmet",
            'Mode: [select] only\nShould the bot buy "Black Ice Dragonslayer Helmet" ?',
            false,
        ),
        option.bool(
            "105816",
            "Winter Solstice Dragonblade",
            'Mode: [select] only\nShould the bot buy "Winter Solstice Dragonblade" ?',
            false,
        ),
    ];
}

export const scriptOptions = defineScriptOptions(Adv.optionsStorage, [], true, {
    Generic: Adv.mergeOptions,
    Select: CelestimasMarketShop.select,
});

export default function main(): void {
    const script = new CelestimasMarketShop();
    Core.bankingBlackList.push("Black Ice Dragonslayer Armet", "Black Ice Dragonslayer Helm", "Netherfell Dragonsbane");
    Core.setOptions();
    script.buyAllMerge();
    Core.setOptions(false);
}
