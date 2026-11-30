/*
name: Rank Class
description: Ranks a class to 10 with CoreAdvanced's class farm. It enhances an unenhanced class with gold first, even when CoreBots Options turn auto-enhance off, so the farm doesn't give up on it. Made for an AI agent playing through Turu's MCP server (run_script), and fine by hand. Fails when the class isn't rank 10 at the end.
tags: agent, class, rank, rank up, class points, farm
*/

import { bot, defineScriptOptions, option } from "turu";
import type { InventoryItem } from "turu";
import { CoreAdvanced, EnhancementType } from "../core/CoreAdvanced";
import { Core, sameName } from "../core/CoreBots";

export const scriptOptions = defineScriptOptions("AgentRankClass", [
    option.text("class", "Class", "The class's name, as the inventory lists it", ""),
]);

/** Class points at rank 10. */
const RANK_10 = 302500;

const isClass = (name: string) => (i: InventoryItem | null) => !!i && i.category === "Class" && sameName(i.name, name);

export default function main(): void {
    const name = bot.config.get<string>("class").trim();
    if (!name) throw new Error("Give the class's name.");
    // Logged in and the bank loaded before looking for the class.
    Core.setOptions(undefined, { disableClassSwap: true });
    const owned = [...bot.inventory.items, ...bot.bank.items].find(isClass(name));
    if (!owned) {
        Core.setOptions(false);
        throw new Error(`You don't own a class named "${name}".`);
    }
    if (owned.quantity >= RANK_10) {
        Core.setOptions(false);
        Core.logger(`"${owned.name}" is already rank 10.`);
        return;
    }
    const Adv = new CoreAdvanced();
    if (!bot.inventory.contains(owned.id)) Core.unbank(owned.id);
    const level = () => bot.inventory.items.find(isClass(name))?.enhancementLevel ?? 0;
    // `rankUpClass` gives up on an unenhanced class, and its `smartEnhance` enhances nothing while
    // CBO's DisableAutoEnhance is on (nor a class outside its library): enhance it first, with the
    // library's type when it can, else a gold Lucky enhancement past that switch.
    if (level() <= 0) Adv.smartEnhance(owned.name, { forceEnh: true });
    if (level() <= 0) Adv.enhanceItem(owned.name, EnhancementType.Lucky, { bypassDisableAutoEnhance: true });
    Adv.rankUpClass(owned.name);
    const after = bot.inventory.items.find(isClass(name)) ?? bot.bank.items.find(isClass(name));
    Core.setOptions(false);
    if (!after || after.quantity < RANK_10) {
        throw new Error(`"${owned.name}" isn't rank 10 yet (${after?.quantity ?? 0} of ${RANK_10} class points).`);
    }
    Core.logger(`"${owned.name}" is rank 10.`);
}
