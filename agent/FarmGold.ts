/*
name: Farm Gold
description: Farms gold up to an amount with CoreFarms' gold farm. Below level 61 that is Berserker Bunny, which sells the drop. Made for an AI agent playing through Turu's MCP server (run_script), and fine by hand. Fails when it stops below the amount.
tags: agent, gold, money, farm
*/

import { bot, defineScriptOptions, option } from "turu";
import { Core } from "../core/CoreBots";
import { CoreFarms } from "../core/CoreFarms";

export const scriptOptions = defineScriptOptions("AgentFarmGold", [
    option.int("gold", "Gold", "The gold to have (at most 100,000,000)", 1000000),
]);

/** The game's gold cap. */
const MAX_GOLD = 100_000_000;

export default function main(): void {
    const gold = bot.config.get<number>("gold");
    if (!Number.isInteger(gold) || gold < 1 || gold > MAX_GOLD)
        throw new Error(`The gold is 1 to ${MAX_GOLD}, not ${gold}.`);
    if (bot.player.gold >= gold) {
        Core.logger(`Already ${bot.player.gold} gold.`);
        return;
    }
    Core.setOptions();
    new CoreFarms().gold(gold);
    const reached = bot.player.gold;
    Core.setOptions(false);
    if (reached < gold) throw new Error(`Stopped at ${reached} gold, below ${gold}.`);
    Core.logger(`Reached ${reached} gold.`);
}
