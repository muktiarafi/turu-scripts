/*
name: Purgatorio Charade
description: Completes Zazul's Purgatorio Charade quest and optionally farms all of its rewards.
tags: zazul, darkcarnival, friday the 13th, quest rewards
*/
// Port of Scripts/Seasonal/Friday13th/PurgatorioCharade.cs.

import { bot, defineScriptOptions, option } from "turu";
import { Core } from "../../core/CoreBots";

export class PurgatorioCharade {
    farmRewards(): void {
        if (!Core.isSeasonalMapActive("darkcarnival")) {
            return;
        }

        const infiniteFarm = bot.config?.get<boolean>("InfiniteFarm") === true;
        const rewardIds = Core.ensureLoad(4103).rewards.map((reward) => reward.id);
        bot.drops.add(...rewardIds);

        while (!bot.shouldExit && (!infiniteFarm || !Core.checkInventory(rewardIds, undefined, { toInv: false }))) {
            Core.ensureAccept(4103);
            Core.huntMonster("fotia", "Amia the Cult Leader", "Amia's Limbo Token");
            Core.huntMonster("mercutio", "Mercutio", "Mercutio's 2nd Circle Token");
            Core.huntMonster("styx", "Cerberus", "Cerberus' 3rd Circle Token");
            Core.huntMonster("styx", "Wrathful Soul", "Wrathful Soul's 5th Circle Token");
            Core.huntMonster("poisonforest", "Bandit", "Mercenary's 4th Circle Token");
            Core.huntMonster("grimskullannex", "Grim Mage", "Grim Mage's 6th Circle Token");
            Core.huntMonster("bloodtitan", "Blood Titan", "Blood Titan's 7th Circle Token", undefined, {
                publicRoom: true,
            });
            Core.huntMonster("oaklore", "Undead Thief", "Undead Thief's 8th Circle Token");
            Core.huntMonster("dreamnexus", "Khasaanda", "Khasaanda's 9th Circle Token");
            Core.ensureComplete(4103);
            bot.wait.forPickup("*");

            if (!infiniteFarm) {
                break;
            }
        }
    }
}

export const scriptOptions = defineScriptOptions(
    "PurgatorioCharade",
    [
        option.bool(
            "InfiniteFarm",
            "Infinite Farm",
            "Repeat until you own every quest reward. If off, complete the quest once.",
            false,
        ),
        Core.skipOptions,
    ],
    true,
);

export default function main(): void {
    const script = new PurgatorioCharade();
    Core.setOptions();
    try {
        script.farmRewards();
    } finally {
        Core.setOptions(false);
    }
}
