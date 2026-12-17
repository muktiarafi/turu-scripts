/*
name: Pal9001
description: Completes the quest chain in /pal9001.
tags: pal9001, story, quests, pal9001
*/
// Port of Scripts/Seasonal/AprilFools/Pal9001.cs.

import { Core } from "../../core/CoreBots";
import { CoreStory } from "../../core/CoreStory";

const Story = new CoreStory();

export class Pal9001 {
    storyline(): void {
        if (Core.isCompletedBefore(2907)) {
            return;
        }

        Story.preLoad(this.storyline);

        // 2902 | Slay the Necromancer's Soldiers
        if (!Story.questProgression(2902)) {
            Core.ensureAccept(2902);
            Core.huntMonster("ravenscar", "Restless Undead", "Crumpled Book Page", 1);
            Core.huntMonster("ravenscar", "Restless Undead", "Undead Slain", 6);
            Core.ensureComplete(2902);
        }

        // 2903 | The Book of Portals
        if (!Story.questProgression(2903)) {
            Core.ensureAccept(2903);
            Core.getMapItem(1768, 1, "ravenscar");
            // Missing Spellbook
            Core.ensureComplete(2903);
        }

        // 2904 | Battle for a Lost Love
        if (!Story.questProgression(2904)) {
            Core.ensureAccept(2904);
            Core.huntMonster("ravenscar", "Restless Undead", "Photo Found", 1);
            Core.ensureComplete(2904);
        }

        // 2905 | Into the Blight
        if (!Story.questProgression(2905)) {
            Core.ensureAccept(2905);
            Core.huntMonster("ravenscar", "Undead Soldier", "Undead Slain", 3);
            Core.ensureComplete(2905);
        }

        // 2906 | Gateway Guardian
        if (!Story.questProgression(2906)) {
            Core.ensureAccept(2906);
            Core.huntMonster("ravenscar", "Shadowman", "Gate Key", 1);
            Core.ensureComplete(2906);
        }

        // 2907 | Blightbringer's Doom
        if (!Story.questProgression(2907)) {
            Core.ensureAccept(2907);
            Core.getMapItem(1769, 1, "ravenscar");
            // Gate Opened
            Core.ensureComplete(2907);
        }
    }
}

export default function main(): void {
    const script = new Pal9001();
    Core.setOptions();
    script.storyline();
    Core.setOptions(false);
}
