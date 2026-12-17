/*
name: CryptFeast
description: Completes the quest chain in /cryptfeast.
tags: cryptfeast, story, quests, cryptfeast
*/
// Port of Scripts/Seasonal/HarvestDay/22CryptFeast.cs.

import { Core } from "../../core/CoreBots";
import { CoreHarvestDay } from "./CoreHarvestDay";

const HarvestDay = new CoreHarvestDay();

export class CryptFeast {}

export default function main(): void {
    Core.setOptions();

    HarvestDay.charityFeast();
    HarvestDay.cryptFeast();

    Core.setOptions(false);
}
