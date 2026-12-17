/*
name: Nanurluk
description: Completes the quest chain in /nanurluk.
tags: nanurluk, story, quests, nanurluk
*/
// Port of Scripts/Seasonal/Frostvale/Nanurluk.cs.

import { Core } from "../../core/CoreBots";
import { CoreStory } from "../../core/CoreStory";

const Story = new CoreStory();

export class Nanurluk {
    storyline(): void {
        if (Core.isCompletedBefore(10973) || !Core.isSeasonalMapActive("nanurluk")) {
            return;
        }

        Story.preLoad(this.storyline);

        const UseableMonsters = ["Nanurluk", "Ursice Ranger", "Ursice Warrior"];

        // 10971 | Bear’s Necessities
        if (!Story.questProgression(10971)) {
            Story.killQuest(10971, "nanurluk", UseableMonsters[2]);
            // Picanick Basket x12
        }

        // 10972 | Flare Bear Scare
        if (!Story.questProgression(10972)) {
            Story.killQuest(10972, "nanurluk", UseableMonsters[1]);
            // Bear Flare x6
        }

        // 10973 | Nab the Nanurluk!
        if (!Story.questProgression(10973)) {
            Story.killQuest(10973, "nanurluk", UseableMonsters[0]);
            // Nanurluk Claw x1
        }
    }
}

export default function main(): void {
    const script = new Nanurluk();
    Core.setOptions();
    script.storyline();
    Core.setOptions(false);
}
