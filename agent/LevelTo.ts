/*
name: Level To
description: Levels the character to a level with CoreFarms' experience farm. Made for an AI agent playing through Turu's MCP server (run_script), and fine by hand. Fails when it stops below the level.
tags: agent, level, levelling, experience, xp, farm
*/

import { bot, defineScriptOptions, option } from "turu";
import { Core } from "../core/CoreBots";
import { CoreFarms } from "../core/CoreFarms";

export const scriptOptions = defineScriptOptions("AgentLevelTo", [
    option.int("level", "Level", "The level to reach (1 to 100)", 100),
]);

export default function main(): void {
    const level = bot.config.get<number>("level");
    if (!Number.isInteger(level) || level < 1 || level > 100) throw new Error(`The level is 1 to 100, not ${level}.`);
    if (bot.player.level >= level) {
        Core.logger(`Already level ${bot.player.level}.`);
        return;
    }
    Core.setOptions();
    new CoreFarms().experience(level);
    const reached = bot.player.level;
    Core.setOptions(false);
    if (reached < level) throw new Error(`Stopped at level ${reached}, below ${level}.`);
    Core.logger(`Reached level ${reached}.`);
}
