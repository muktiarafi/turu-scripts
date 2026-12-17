/*
name: April Fools 2019 War Merge
description: Farms the April Fools 2019 War Merge [1709] in /pal9001.
tags: pal9001, merge, april, fools, 2019, war, merge
*/
// Port of Scripts/Seasonal/AprilFools/AprilFools2019WarMergeShop.cs.

import { defineScriptOptions, option } from "turu";
import { CoreAdvanced, type mergeOptionsEnum } from "../../core/CoreAdvanced";
import { ClassType, Core } from "../../core/CoreBots";

const Adv = new CoreAdvanced();

export class AprilFools2019WarMergeShop {
    private dontStopMissingIng = false;

    buyAllMerge(buyOnlyThis: string | null = null, buyMode: mergeOptionsEnum | null = null): void {
        const findIngredients = (): void => {
            const req = Adv.externalItem;
            const quant = Adv.externalQuant;
            if (req == null) {
                return;
            }

            switch (req.name) {
                case "Punadin Badge":
                    Core.equipClass(ClassType.Farm);
                    Core.huntMonster("pal9001", "Baby SharkCaster", req.name, quant, { isTemp: req.temp });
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
        Adv.startBuyAllMerge("pal9001", 1709, findIngredients, buyOnlyThis, { buyMode });
    }

    static readonly select = [
        option.bool("48035", "Nekomancer", 'Mode: [select] only\nShould the bot buy "Nekomancer" ?', false),
        option.bool(
            "48049",
            "Nekomancer Deadly Empress Cape",
            'Mode: [select] only\nShould the bot buy "Nekomancer Deadly Empress Cape" ?',
            false,
        ),
        option.bool("48044", "Nekomancer Tail", 'Mode: [select] only\nShould the bot buy "Nekomancer Tail" ?', false),
        option.bool(
            "48042",
            "Nekomancer Morph Locks",
            'Mode: [select] only\nShould the bot buy "Nekomancer Morph Locks" ?',
            false,
        ),
        option.bool("48040", "Nekomancer Locks", 'Mode: [select] only\nShould the bot buy "Nekomancer Locks" ?', false),
        option.bool(
            "48041",
            "Nekomancer Hood Locks",
            'Mode: [select] only\nShould the bot buy "Nekomancer Hood Locks" ?',
            false,
        ),
        option.bool(
            "48043",
            "Nekomancer Morph Hood Locks",
            'Mode: [select] only\nShould the bot buy "Nekomancer Morph Hood Locks" ?',
            false,
        ),
        option.bool(
            "48038",
            "Nekomancer Morph Hair",
            'Mode: [select] only\nShould the bot buy "Nekomancer Morph Hair" ?',
            false,
        ),
        option.bool(
            "48037",
            "Nekomancer Hood Hair",
            'Mode: [select] only\nShould the bot buy "Nekomancer Hood Hair" ?',
            false,
        ),
        option.bool(
            "48039",
            "Nekomancer Morph Hood Hair",
            'Mode: [select] only\nShould the bot buy "Nekomancer Morph Hood Hair" ?',
            false,
        ),
        option.bool("48036", "Nekomancer Hair", 'Mode: [select] only\nShould the bot buy "Nekomancer Hair" ?', false),
        option.bool("48045", "Nekosmasher Mace", 'Mode: [select] only\nShould the bot buy "Nekosmasher Mace" ?', false),
        option.bool(
            "48046",
            "Neko Spindle Staff",
            'Mode: [select] only\nShould the bot buy "Neko Spindle Staff" ?',
            false,
        ),
    ];
}

export const scriptOptions = defineScriptOptions(Adv.optionsStorage, [], true, {
    Generic: Adv.mergeOptions,
    Select: AprilFools2019WarMergeShop.select,
});

export default function main(): void {
    const script = new AprilFools2019WarMergeShop();
    Core.bankingBlackList.push("Punadin Badge");
    Core.setOptions();
    script.buyAllMerge();
    Core.setOptions(false);
}
