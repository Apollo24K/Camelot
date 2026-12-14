import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from "discord.js";
import { expeditionButton } from "./core";

// ---------------------------------------------------------------------------
// In-dashboard guide
// ---------------------------------------------------------------------------

export interface ExpeditionHelpPage {
    title: string;
    description: string;
};

/**
 * The whole guide lives here so it can be edited (and translated) in one place
 * without touching the UI layer. Keep every description under Discord's 4096
 * character embed limit.
 */
export const HELP_PAGES: ExpeditionHelpPage[] = [
    {
        title: "The basics",
        description: [
            "Expedition sends your characters into the wilds for coins, class XP, fish, materials, chests and can also help you finish quests.",
            "",
            "<:exped:1580956940731682990> **Explore** — pick an area and fight floor by floor with 1 main + up to 5 supports. **3** runs per day, and **1** victory is enough for progression.",
            "<:dispatch:1580956915322585128> **Dispatch** — send **1**–**8** characters away on their own. They are locked until you claim, and can't explore while away. Trips last **1**–**24** hours depending on your Duration level.",
            "",
            "**Area** — contains **70** floors. Higher progress unlocks higher tier chests and success rate, but also implies tougher enemies.",
            "**Characters** — a character can only be busy with one thing at a time (exploring, dispatched, dungeon). Set rosters with `/expedition team mode:exploration|dispatch`.",
        ].join("\n"),
    },
    {
        title: "Levels & upgrades",
        description: [
            "Four traits level from **0** to **1000**. Each has two meters: an **XP bar** that fills just from playing, and materials you must spend to level up when it's full.",
            "",
            "⏳ **Duration** — longer dispatches, 1h → 24h. Costs crafting + level-up materials.",
            "🎣 **Water** — more and rarer fish, 20% → 100% catch chance, 1 → 10 fish. Costs fish only.",
            "🥾 **Land** — more and rarer area loot, 25% → 100% chance, 2 → 20 items. Costs level-up materials.",
            "🛡️ **Resistance** — less gear wear, up to 50% off. Costs ascension materials.",
            "",
            "**Points by rarity:** normal 1 · special 3 · rare 9 · unique 27 · legendary 81 · mythical 243 · genesis 729. Water levels cost half. The Level Up button picks the combination that wastes the fewest points.",
        ].join("\n"),
    },
    {
        title: "Actions",
        description: [
            "**<:dispatch:1580956915322585128> Dispatch** — the team generates one action per character-hour (e.g. 8 characters × 12h = 96 actions), then you claim everything at once by clicking on the claim button in `/expedition view` once it's ready:",
            "> · 🎣 Fishing trips (fish)",
            "> · 🗝️ Ruin scouting (area loot)",
            "> · <:LuminousPsssh:1071574041116295328> Arena spars (completes fight Camelot quests)",
            "> · 🔎 Hero identification (completes guess character quests)",
            "> · <:guild:1580956934218195114> Guild deliveries (250–749 coins donated by the expedition)",
            "> · <a:encounter:1580958473364176936> Boss encounters (Rare, drops chests)",
            "",
            "**<:exped:1580956940731682990> Explore** — a manual battle on the next floor. Your main character will be on-field, while the rest of your exploration team provides their party or expediiton abilities. Every **10th** floor is a boss and rewards **2** <a:ex:1542903901320122368> pulls upon clear.",
        ].join("\n"),
    },
    {
        title: "Expedition abilities",
        description: [
            "Some characters have an **expedition ability** on top of their normal kit, helping with combat or rewards, which can stack on top of their original party abilities.",
            "",
            "**Team interactions** — abilities can check who else is on the team, so some are stronger or more synergistic with specific allies. Your team screen lists the expedition abilities of everyone selected.",
            "**Looking them up** — `/ability filter:expedition` lists characters with an expedition ability, and `/ability character:<name>` shows it alongside their normal kit.",
        ].join("\n"),
    },
    {
        title: "Rewards details",
        description: [
            "> <:coins:1030580480782893197> **Coins** — clearing a floor pays a large lump that grows with progress.",
            "> 🎣 **Fish** — Water XP (2 per fish) and Water level-up material. Floors roll fish twice.",
            "> 🥾 **Area loot** — mats and scrolls, gated by floors cleared in that area. Floors roll loot twice, and Land doubles the base amount.",
            "> 🧠 **Trait XP** — Progress towards the **4** traits.",
            "> <:master_template:966385447880261672> **Class** — Class XP and may drop potions.",
            "> <a:chest:1570088895389900901> **Chests** — rare boss encounters only: Common → Sublime (floor 10) up to Glorious/Luxurious/Royal (floor 50+). **25%** chest chance while the boss's floor is uncleared, **100%** once you clear it.",
            "> <:guild:1580956934218195114> **Guild donations** — the expedition pays for your donations.",
            "",
            "**Bonus:** dispatch claims also progress several daily quests",
        ].join("\n"),
    },
];

export const HELP_PAGE_COUNT = HELP_PAGES.length;

/** Tolerates missing, garbage or stale custom IDs by clamping to a valid page. */
export function clampHelpPage(raw?: string): number {
    const parsed = raw === undefined ? Number.NaN : parseInt(raw);
    return Number.isFinite(parsed) ? Math.max(1, Math.min(HELP_PAGE_COUNT, parsed)) : 1;
};

export function helpEmbed(page: number): EmbedBuilder {
    const entry = HELP_PAGES[page - 1];
    return new EmbedBuilder()
        .setColor(0x6ec6b8)
        .setTitle(`<:exped:1580956940731682990> Expedition Guide — ${entry.title}`)
        .setDescription(entry.description)
        .setFooter({ text: `Page ${page} / ${HELP_PAGE_COUNT} · use ◀ ▶, or Back to return` });
};

export function helpComponents(page: number, userId?: string): ActionRowBuilder<ButtonBuilder>[] {
    return [new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
            .setCustomId(expeditionButton(`help-${page - 1}`, userId))
            .setEmoji("◀")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(page <= 1),
        new ButtonBuilder()
            .setCustomId(expeditionButton(`help-${page + 1}`, userId))
            .setEmoji("▶")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(page >= HELP_PAGE_COUNT),
        new ButtonBuilder()
            .setCustomId(expeditionButton("back", userId))
            .setLabel("Back")
            .setStyle(ButtonStyle.Primary),
    )];
};