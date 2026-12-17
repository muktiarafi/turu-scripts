/*
name: Nanurklurk Merge
description: Farms the Nanurklurk Merge [2816] in /nanurluk.
tags: nanurluk, merge, nanurklurk, merge
*/
// Port of Scripts/Seasonal/Frostvale/NanurklurkShop.cs.

import { bot, defineScriptOptions, option } from "turu";
import { CoreAdvanced, type mergeOptionsEnum } from "../../core/CoreAdvanced";
import { ClassType, Core } from "../../core/CoreBots";
import { Nanurluk } from "./Nanurluk";

const Adv = new CoreAdvanced();
const Nanurklurk = new Nanurluk();

export class NanurklurkShop {
    private dontStopMissingIng = false;

    buyAllMerge(buyOnlyThis: string | null = null, buyMode: mergeOptionsEnum | null = null): void {
        const findIngredients = (): void => {
            const req = Adv.externalItem;
            const quant = Adv.externalQuant;
            if (req == null) {
                return;
            }

            switch (req.name) {
                case "Nanurluk Fur":
                    Core.farmingLogger(req.name, quant);
                    Core.registerQuests(10973);
                    while (!bot.shouldExit && !Core.checkInventory(req.id, quant)) {
                        Core.equipClass(ClassType.Solo);
                        Core.huntMonster("nanurluk", "Nanurluk", "Nanurluk Claw", 1);
                        bot.wait.forPickup(req.name);
                    }
                    Core.cancelRegisteredQuests();
                    break;
                case "Nanurluk's Will Bow":

                case "Nanurluk's Will Hood":

                case "Snow Moon Aura":

                case "Ursine Guardian Cape":
                    Core.equipClass(ClassType.Solo);
                    Core.huntMonster("nanurluk", "Nanurluk", req.name, quant, { isTemp: req.temp });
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
        if (!Core.isSeasonalMapActive("nanurluk")) {
            Core.logger("Map is not in season", undefined, { messageBox: true });
            return;
        }

        Nanurklurk.storyline();
        Adv.startBuyAllMerge("nanurluk", 2816, findIngredients, buyOnlyThis, { buyMode });
    }

    static readonly select = [
        option.bool("105482", "Ursine Guardian", 'Mode: [select] only\nShould the bot buy "Ursine Guardian" ?', false),
        option.bool(
            "105486",
            "Snow Moon Quiver",
            'Mode: [select] only\nShould the bot buy "Snow Moon Quiver" ?',
            false,
        ),
        option.bool(
            "105489",
            "Nanurluk's Will Bow and Arrow",
            'Mode: [select] only\nShould the bot buy "Nanurluk\'s Will Bow and Arrow" ?',
            false,
        ),
        option.bool(
            "105491",
            "Nanurluk's Will Bows",
            'Mode: [select] only\nShould the bot buy "Nanurluk\'s Will Bows" ?',
            false,
        ),
        option.bool(
            "105483",
            "Nanurluk's Will Morph",
            'Mode: [select] only\nShould the bot buy "Nanurluk\'s Will Morph" ?',
            false,
        ),
        option.bool(
            "105485",
            "Nanurluk's Will Locks",
            'Mode: [select] only\nShould the bot buy "Nanurluk\'s Will Locks" ?',
            false,
        ),
    ];
}

export const scriptOptions = defineScriptOptions(Adv.optionsStorage, [], true, {
    Generic: Adv.mergeOptions,
    Select: NanurklurkShop.select,
});

export default function main(): void {
    const script = new NanurklurkShop();
    Core.bankingBlackList.push(
        "Nanurluk Fur",
        "Nanurluk's Will Bow",
        "Nanurluk's Will Hood",
        "Snow Moon Aura",
        "Ursine Guardian Cape",
    );
    Core.setOptions();
    script.buyAllMerge();
    Core.setOptions(false);
}
