/*
name: Dead Ringer... Master
description: Completes Zazul's Dead Ringer... Master quest and optionally farms all of its rewards.
tags: zazul, darkcarnival, friday the 13th, quest rewards
*/
// Port of Scripts/Seasonal/Friday13th/DeadRingerMaster.cs.

import { bot, defineScriptOptions, option } from "turu";
import { Core } from "../../core/CoreBots";

export class DeadRingerMaster {
    farmRewards(): void {
        if (!Core.isSeasonalMapActive("darkcarnival")) {
            return;
        }

        const infiniteFarm = bot.config?.get<boolean>("InfiniteFarm") === true;
        const rewardIds = Core.ensureLoad(4104).rewards.map((reward) => reward.id);
        bot.drops.add(...rewardIds);

        while (!bot.shouldExit && (!infiniteFarm || !Core.checkInventory(rewardIds, undefined, { toInv: false }))) {
            Core.ensureAccept(4104);
            Core.huntMonster("underrealm", "Death", "Dante's Divine Tragedy");
            Core.ensureComplete(4104);
            bot.wait.forPickup("*");

            if (!infiniteFarm) {
                break;
            }
        }
    }
}

export const scriptOptions = defineScriptOptions(
    "DeadRingerMaster",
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
    const script = new DeadRingerMaster();
    Core.setOptions();
    try {
        script.farmRewards();
    } finally {
        Core.setOptions(false);
    }
}
