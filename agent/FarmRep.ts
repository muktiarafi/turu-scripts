/*
name: Farm Reputation
description: Raises a faction's reputation to a rank with CoreFarms' reputation farms. Made for an AI agent playing through Turu's MCP server (run_script), and fine by hand. Fails for a faction with no farm, and when it stops below the rank (some reputations need a quest unlocked first: the log says which).
tags: agent, reputation, rep, faction, rank, farm
*/

import { bot, defineScriptOptions, option } from "turu";
import { CoreAdvanced } from "../core/CoreAdvanced";
import { Core } from "../core/CoreBots";

export const scriptOptions = defineScriptOptions("AgentFarmRep", [
    option.text("faction", "Faction", 'The faction\'s name, as the game shows it ("Glacera", "Blade of Awe")', ""),
    option.int("rank", "Rank", "The rank to reach (1 to 10)", 10),
]);

/** Your rank in `faction`, its name compared as `farmRep` does (spaces and case don't matter). */
function rankIn(faction: string): number {
    const key = (name: string) => name.replace(/ /g, "").toLowerCase();
    const wanted = key(faction);
    return bot.reputation.factionList.find((f) => key(f.name) === wanted)?.rank ?? 0;
}

export default function main(): void {
    const faction = bot.config.get<string>("faction").trim();
    const rank = bot.config.get<number>("rank");
    if (!faction) throw new Error("Give the faction's name.");
    if (!Number.isInteger(rank) || rank < 1 || rank > 10) throw new Error(`The rank is 1 to 10, not ${rank}.`);
    const now = rankIn(faction);
    if (now >= rank) {
        Core.logger(`${faction} is already rank ${now}.`);
        return;
    }
    Core.setOptions();
    new CoreAdvanced().farmRep(faction, rank);
    const reached = rankIn(faction);
    Core.setOptions(false);
    if (reached < rank) throw new Error(`${faction} stopped at rank ${reached}, below ${rank}.`);
    Core.logger(`${faction} is rank ${reached}.`);
}
