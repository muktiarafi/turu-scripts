/*
name: Crypt Feast Merge
description: Farms the Crypt Feast Merge [2814] in /cryptfeast.
tags: cryptfeast, merge, crypt, feast, merge
*/
// Port of Scripts/Seasonal/HarvestDay/MergeShops/CryptFeastShop.cs.

import { bot, defineScriptOptions, option } from "turu";
import { CoreAdvanced, type mergeOptionsEnum } from "../../../core/CoreAdvanced";
import { ClassType, Core } from "../../../core/CoreBots";
import { CoreHarvestDay } from "../CoreHarvestDay";
import { HarvestMenuShop } from "./HarvestMenuShop";

const Adv = new CoreAdvanced();
const HarvestDay = new CoreHarvestDay();
const HarvestMenu = new HarvestMenuShop();

export class CryptFeastShop {
    private dontStopMissingIng = false;

    buyAllMerge(buyOnlyThis: string | null = null, buyMode: mergeOptionsEnum | null = null): void {
        const findIngredients = (): void => {
            const req = Adv.externalItem;
            const quant = Adv.externalQuant;
            if (req == null) {
                return;
            }

            switch (req.name) {
                case "Autumnal Wonder Blade":

                case "Autumnal Wonder Bow":

                case "Autumnal Wonder Sword":
                    Core.equipClass(ClassType.Solo);
                    Core.huntMonster("cryptfeast", "Fall Unseelie Queen", req.name, quant, { isTemp: req.temp });
                    break;
                case "Bone Harvester Eye":
                    Core.equipClass(ClassType.Solo);
                    Core.huntMonster("charityfeast", "Fall Fae Queen", req.name, quant, { isTemp: req.temp });
                    break;
                case "Bone Harvester Gaze":
                    Core.equipClass(ClassType.Solo);
                    Core.huntMonster("charityfeast", "Sluagh King", req.name, quant, { isTemp: req.temp });
                    break;
                case "Bone Harvester":

                case "Bone Harvester Jaw":

                case "Bone Harvester Mask":

                case "Bone Harvester Skull":

                case "Bone Harvester's Stare":

                case "Bone Meridian":
                    HarvestMenu.buyAllMerge(req.name);
                    break;
                case "Undying Slasher Hair":

                case "Undying Slasher Locks":
                    Core.equipClass(ClassType.Solo);
                    Core.huntMonster("cryptfeast", "The Last Lady", req.name, quant, { isTemp: req.temp });
                    break;
                case "Va[]tr[][]h Bones":
                    Core.farmingLogger(req.name, quant);
                    Core.registerQuests(Core.isMember ? 10963 : 10962);
                    while (!bot.shouldExit && !Core.checkInventory(req.id, quant)) {
                        Core.equipClass(ClassType.Solo);
                        Core.huntMonster("cryptfeast", "The Last Lady", "Last Lady's Mask", 1);
                        Core.huntMonster("cryptfeast", "Sluagh Warrior", "Sluagh's Core", 6);
                        Core.huntMonster("cryptfeast", "Masked Warriors", "Warrior's Carving", 6);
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
        HarvestDay.charityFeast();
        HarvestDay.cryptFeast();
        Adv.startBuyAllMerge("cryptfeast", 2814, findIngredients, buyOnlyThis, { buyMode });
    }

    static readonly select = [
        option.bool(
            "100059",
            "Enchanted Bone Harvester",
            'Mode: [select] only\nShould the bot buy "Enchanted Bone Harvester" ?',
            false,
        ),
        option.bool("105180", "Undying Slasher", 'Mode: [select] only\nShould the bot buy "Undying Slasher" ?', false),
        option.bool(
            "100074",
            "Enchanted Bone Meridian",
            'Mode: [select] only\nShould the bot buy "Enchanted Bone Meridian" ?',
            false,
        ),
        option.bool(
            "100075",
            "Enchanted Bone Meridians",
            'Mode: [select] only\nShould the bot buy "Enchanted Bone Meridians" ?',
            false,
        ),
        option.bool(
            "104398",
            "Autumnal Wonder Blades",
            'Mode: [select] only\nShould the bot buy "Autumnal Wonder Blades" ?',
            false,
        ),
        option.bool(
            "104402",
            "Autumnal Wonder Swords",
            'Mode: [select] only\nShould the bot buy "Autumnal Wonder Swords" ?',
            false,
        ),
        option.bool(
            "104409",
            "Autumnal Wonder Bow and Arrows",
            'Mode: [select] only\nShould the bot buy "Autumnal Wonder Bow and Arrows" ?',
            false,
        ),
        option.bool(
            "105183",
            "Undying Slasher Morph",
            'Mode: [select] only\nShould the bot buy "Undying Slasher Morph" ?',
            false,
        ),
        option.bool(
            "105184",
            "Undying Slasher Visage",
            'Mode: [select] only\nShould the bot buy "Undying Slasher Visage" ?',
            false,
        ),
        option.bool(
            "100060",
            "Enchanted Harvester Eye",
            'Mode: [select] only\nShould the bot buy "Enchanted Harvester Eye" ?',
            false,
        ),
        option.bool(
            "100061",
            "Enchanted Harvester Skull",
            'Mode: [select] only\nShould the bot buy "Enchanted Harvester Skull" ?',
            false,
        ),
        option.bool(
            "100062",
            "Enchanted Harvester Mouth",
            'Mode: [select] only\nShould the bot buy "Enchanted Harvester Mouth" ?',
            false,
        ),
        option.bool(
            "100063",
            "Enchanted Harvester Visor",
            'Mode: [select] only\nShould the bot buy "Enchanted Harvester Visor" ?',
            false,
        ),
        option.bool(
            "100064",
            "Enchanted Harvester Stare",
            'Mode: [select] only\nShould the bot buy "Enchanted Harvester Stare" ?',
            false,
        ),
        option.bool(
            "100065",
            "Enchanted Harvester Gaze",
            'Mode: [select] only\nShould the bot buy "Enchanted Harvester Gaze" ?',
            false,
        ),
        option.bool(
            "100066",
            "Enchanted Harvester Jaw",
            'Mode: [select] only\nShould the bot buy "Enchanted Harvester Jaw" ?',
            false,
        ),
        option.bool(
            "100067",
            "Enchanted Harvester Mandible",
            'Mode: [select] only\nShould the bot buy "Enchanted Harvester Mandible" ?',
            false,
        ),
        option.bool(
            "100068",
            "Enchanted Harvester Disguise",
            'Mode: [select] only\nShould the bot buy "Enchanted Harvester Disguise" ?',
            false,
        ),
        option.bool(
            "100069",
            "Enchanted Harvester Mask",
            'Mode: [select] only\nShould the bot buy "Enchanted Harvester Mask" ?',
            false,
        ),
    ];
}

export const scriptOptions = defineScriptOptions(Adv.optionsStorage, [], true, {
    Generic: Adv.mergeOptions,
    Select: CryptFeastShop.select,
});

export default function main(): void {
    const script = new CryptFeastShop();
    Core.bankingBlackList.push(
        "Autumnal Wonder Blade",
        "Autumnal Wonder Bow",
        "Autumnal Wonder Sword",
        "Bone Harvester",
        "Bone Harvester Eye",
        "Bone Harvester Gaze",
        "Bone Harvester Jaw",
        "Bone Harvester Mask",
        "Bone Harvester Skull",
        "Bone Harvester's Stare",
        "Bone Meridian",
        "Undying Slasher Hair",
        "Undying Slasher Locks",
        "Va[]tr[][]h Bones",
    );
    Core.setOptions();
    script.buyAllMerge();
    Core.setOptions(false);
}
