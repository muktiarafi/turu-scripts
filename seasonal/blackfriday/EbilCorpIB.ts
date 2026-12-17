/*
name: EbilCorpIB
description: Completes the quest chain in /ebilcorpib.
tags: ebilcorpib, story, quests, ebilcorpib
*/
// Port of Scripts/Seasonal/BlackFriday/EbilCorpIB.cs.

import { Core } from "../../core/CoreBots";
import { CoreStory } from "../../core/CoreStory";

const Story = new CoreStory();

export class EbilCorpIB {
    storyline(): void {
        if (Core.isCompletedBefore(10968) || !Core.isSeasonalMapActive("ebilcorpib")) {
            return;
        }

        Story.preLoad(this.storyline);

        const UseableMonsters = ["Ebilcorp IB Drone", "IB Printer"];

        // 10965 | Build a Roadmap
        if (!Story.questProgression(10965)) {
            Core.ensureAccept(10965);
            // C# asks for each item with MapItemQuest, which completes the quest itself, and completes it again.
            Core.getMapItem(16451, 1, "ebilcorpib");
            Core.getMapItem(16452, 1, "ebilcorpib");
            Core.ensureComplete(10965);
        }

        // 10966 | Hard Stop
        if (!Story.questProgression(10966)) {
            Story.killQuest(10966, "ebilcorpib", UseableMonsters[0]);
            // Worker Drones Cleared x15, Worker Drone's Headset x5
        }

        // 10967 | Next Steps
        if (!Story.questProgression(10967)) {
            Story.killQuest(10967, "ebilcorpib", UseableMonsters[0]);
            // Server Room Key x1
        }

        // 10968 | End of Day
        if (!Story.questProgression(10968)) {
            Story.killQuest(10968, "ebilcorpib", UseableMonsters[1]);
            // IB Defeated x1
        }
    }
}

export default function main(): void {
    const script = new EbilCorpIB();
    Core.setOptions();
    script.storyline();
    Core.setOptions(false);
}
