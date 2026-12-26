/*
name: CapellaPeak
description: Completes the quest chain in /capellapeak.
tags: capellapeak, story, quests, capellapeak
*/
// Port of Scripts/Seasonal/Frostvale/Story/30CapellaPeak.cs.

import { Core } from "../../../core/CoreBots";
import { CoreFrostvale } from "./CoreFrostvale";

const Frost = new CoreFrostvale();

export class CapellaPeak {}

export default function main(): void {
    Core.setOptions();
    Frost.capellaPeak();
    Core.setOptions(false);
}
