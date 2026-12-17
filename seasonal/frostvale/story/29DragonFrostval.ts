/*
name: DragonFrostval
description: Completes the quest chain in /dragonfrostval.
tags: dragonfrostval, story, quests, dragonfrostval
*/
// Port of Scripts/Seasonal/Frostvale/Story/29DragonFrostval.cs.

import { Core } from "../../../core/CoreBots";
import { CoreFrostvale } from "./CoreFrostvale";

const Frost = new CoreFrostvale();

export class DragonFrostval {}

export default function main(): void {
    Core.setOptions();
    Frost.dragonFrostval();
    Core.setOptions(false);
}
