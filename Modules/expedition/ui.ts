import {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonInteraction,
    ButtonStyle,
    ChatInputCommandInteraction,
    ComponentType,
    EmbedBuilder,
    StringSelectMenuBuilder,
} from "discord.js";
import { CompactUserSchema, ExpeditionState, ExpeditionTrait } from "../../types";
import { collectComponentUpdates } from "../buttonInteractions";
import { dailies } from "../dailyQuests";
import { characters } from "../chars";
import { items } from "../items";
import { getAscensionRank } from "../ascensions";
import { addGuildDonation, getExpeditionUserSchema, getOwnedCharacterIds } from "../queries";
import { areas, areaLootPool, ExpeditionArea, getArea, getAreaProgress, isAreaExpired } from "./areas";
import { expeditionAbilities, ExpeditionMode } from "./expeditionAbilities";
import { clampHelpPage, helpComponents, helpEmbed } from "./help";
import {
    ExpeditionError,
    ExpeditionInteraction,
    EXPEDITION_TRAITS,
    expeditionButton,
    MANUAL_RUNS_PER_DAY,
    MAX_AREA_PROGRESS,
    MAX_DISPATCH_MEMBERS,
    MAX_SUPPORTS,
    MAX_TRAIT_LEVEL,
    MAX_WEAR,
    TRAIT_EMOJIS,
    TRAIT_NAMES,
} from "./core";
import {
    assertDispatchStartAllowed,
    assertExploreStartAllowed,
    claimDispatch,
    DispatchClaimRewards,
    runFloorBattle,
    startDispatchInLock,
} from "./runs";
import {
    durationHours,
    formatWear,
    hasReadyTrait,
    isTraitReady,
    landAmount,
    landChance,
    levelUpCost,
    rarityBias,
    repairCost,
    resourceAmount,
    wearFromDispatch,
    wearFromFloor,
    wearReduction,
    waterChance,
    xpForNext,
} from "./traits";
import {
    eligiblePointsByTrait,
    ExpeditionStalePlanError,
    formatStackList,
    ItemStack,
    levelUpErrorMessage,
    LevelUpPlan,
    levelUpTrait,
    planLevelUp,
    planSignature,
    progressBar,
    repairExpeditionGear,
} from "./rewards";
import {
    acquireManualLock,
    busyCharacterIds,
    getExpeditionState,
    getManualLock,
    manualRunsRemaining,
    releaseManualLock,
    withExpeditionAccount,
    withStartLock,
} from "./state";

// ---------------------------------------------------------------------------
// Views
// ---------------------------------------------------------------------------

function formatCountdown(ms: number): string {
    const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    if (hours > 0) return `${hours}h ${minutes}m`;
    if (minutes > 0) return `${minutes}m ${seconds}s`;
    return `${seconds}s`;
}

function formatHours(hours: number): string {
    const totalMinutes = Math.round(hours * 60);
    const wholeHours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (wholeHours <= 0) return `${minutes}m`;
    return minutes === 0 ? `${wholeHours}h` : `${wholeHours}h ${minutes}m`;
}

function traitEffectLine(trait: ExpeditionTrait, level: number): string {
    const chance = (value: number) => value.toFixed(1);
    const percent = (value: number) => (value * 100).toFixed(1);
    switch (trait) {
        case "duration":
            return `Dispatch lasts for **${formatHours(durationHours(level))}**`;
        case "water":
            return `Fish chance: **${chance(waterChance(level))}%** · Amount: **${chance(resourceAmount(level))}**x · Rarity boost: **+${percent(rarityBias(level))}%**`;
        case "land":
            return `Loot chance: **${chance(landChance(level))}%** · Amount: **${chance(landAmount(level))}**x · Rarity boost: **+${percent(rarityBias(level))}%**`;
        case "resistance":
            return `Wear reduction **${percent(wearReduction(level))}%** · Dispatch wear: **${formatWear(wearFromDispatch(level))}** · Explore wear: **${formatWear(wearFromFloor(level))}**`;
    };
}

function traitLine(state: ExpeditionState, trait: ExpeditionTrait): string {
    const info = state.traits[trait];
    const need = xpForNext(info.level);
    const xp = info.level >= MAX_TRAIT_LEVEL ? "MAX" : `${Math.floor(Math.min(info.xp, need))}/${need} XP`;
    return `${TRAIT_EMOJIS[trait]} **${TRAIT_NAMES[trait]}** — Lv. **${info.level}**${progressBar(info.level >= MAX_TRAIT_LEVEL ? 1 : info.xp / Math.max(1, need), 1)} \`${xp}\`\n> ${traitEffectLine(trait, info.level)}`;
}

function mainEmbed(user: Pick<CompactUserSchema, "name" | "expedition_state" | "expedition_attempts">, userId: string): EmbedBuilder {
    const state = user.expedition_state;
    const dispatch = state.dispatch;
    const area = dispatch ? getArea(dispatch.areaId) : undefined;
    const lock = getManualLock(userId);

    const parts = [
        "Dispatch a team into the wilds, or lead a party yourself. Characters sent on dispatch cannot explore, and explorers cannot be dispatched.",
        "",
        "**Traits**",
        ...EXPEDITION_TRAITS.map((trait) => traitLine(state, trait)),
        "",
        `**Wear**${progressBar(state.wear, MAX_WEAR)} **${formatWear(state.wear)}**`,
        state.wear >= MAX_WEAR
            ? "> ⛔ Your gear is worn out. Repair it before dispatching or exploring."
            : "> Wear occurs as you dispatch and explore. It is repaired with Bronze, Iron, and Gold.",
        "",
        `**Manual runs** **${manualRunsRemaining(user.expedition_attempts)}/${MANUAL_RUNS_PER_DAY}** left today${lock ? ` · currently exploring **${getArea(lock.areaId)?.name ?? lock.areaId}**` : ""}`,
    ];

    if (dispatch) {
        const ready = Date.now() >= dispatch.readyAt;
        const team = dispatch.characterIds.map((id) => characters[id]?.name ?? `#${id}`).join(", ");
        const destination = area ? `${area.emoji} **${area.name}**` : `**Area #${dispatch.areaId}** *(no longer available)*`;
        parts.push(
            "",
            `**Active dispatch** ${destination}`,
            `> Team: ${team}`,
            `> ${ready ? "**Ready to claim!**" : `Ready <t:${Math.floor(dispatch.readyAt / 1000)}:R>`}`,
        );
    };

    return new EmbedBuilder()
        .setColor(0x6ec6b8)
        .setTitle(`<:exped:1580956940731682990> ${user.name}'s Expedition`)
        .setDescription(parts.join("\n"))
        .setFooter({ text: "Expedition rewards increase the higher your trait levels and area progress!" });
}

/** Complete main dashboard payload, shared by `/expedition view` and button navigation. */
export function mainView(user: Pick<CompactUserSchema, "name" | "expedition_state" | "expedition_attempts">, userId: string) {
    return {
        embeds: [mainEmbed(user, userId)],
        components: mainComponents(user.expedition_state, userId),
    };
}

function mainComponents(state: ExpeditionState, userId?: string): ActionRowBuilder<ButtonBuilder>[] {
    const dispatch = state.dispatch;
    const ready = dispatch ? Date.now() >= dispatch.readyAt : false;

    const dispatchButton = dispatch
        ? new ButtonBuilder()
            .setCustomId(expeditionButton("claim", userId))
            .setLabel(ready ? "Claim" : `⏳ ${formatCountdown(dispatch.readyAt - Date.now())}`)
            .setStyle(ready ? ButtonStyle.Success : ButtonStyle.Secondary)
            .setDisabled(!ready)
        : new ButtonBuilder()
            .setCustomId(expeditionButton("dispatch", userId))
            .setLabel("Dispatch")
            .setStyle(ButtonStyle.Primary);

    // Navigation row first so Help always sits next to Map; contextual actions
    // (Level Up / Repair) get their own row because both can show at once.
    const navRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
        dispatchButton,
        new ButtonBuilder().setCustomId(expeditionButton("explore", userId)).setLabel("Explore").setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId(expeditionButton("map", userId)).setLabel("Map").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId(expeditionButton("help", userId)).setLabel("Help").setStyle(ButtonStyle.Secondary),
    );

    const actionRow = new ActionRowBuilder<ButtonBuilder>();
    if (hasReadyTrait(state)) {
        actionRow.addComponents(new ButtonBuilder().setCustomId(expeditionButton("levelup", userId)).setLabel("Level Up").setStyle(ButtonStyle.Success));
    };
    if (state.wear > 0) {
        actionRow.addComponents(new ButtonBuilder().setCustomId(expeditionButton("repair", userId)).setLabel("Repair").setStyle(ButtonStyle.Danger));
    };

    return actionRow.components.length > 0 ? [navRow, actionRow] : [navRow];
}

export function mapEmbed(state: ExpeditionState): EmbedBuilder {
    const now = Date.now();
    const lines = [
        `Exploration progress is tracked per area. Every floor cleared raises progress, up to **${MAX_AREA_PROGRESS}**.`,
        "Higher progress unlocks richer dispatch loot and tougher floors.",
        "",
    ];

    for (const area of areas) {
        const progress = getAreaProgress(state, area);
        const expired = isAreaExpired(area, now);
        const lootEmojis = [...new Set(areaLootPool(area, progress).map((entry) => items[entry.itemId]?.emoji).filter((emoji) => Boolean(emoji)))].join(" ");
        const status = expired
            ? `🔒 **Expired** <t:${Math.floor((area.expiresAt ?? 0) / 1000)}:R>`
            : area.expiresAt
                ? `⏳ Expires <t:${Math.floor(area.expiresAt / 1000)}:R>`
                : "♾️ Permanent";
        lines.push(
            `${area.emoji} **${area.name}**`,
            `> ${area.summary}`,
            `> **Progress**${progressBar(progress, MAX_AREA_PROGRESS, "\n> ")} **${progress}/${MAX_AREA_PROGRESS}**`,
            `> **Potential loot** ${lootEmojis || "*none*"}`,
            `> ${status}`,
            "",
        );
    };

    return new EmbedBuilder()
        .setColor(0x5a8fb3)
        .setTitle("🗺️ Expedition Map")
        .setDescription(lines.join("\n"));
}

type DispatchClaimSummary = DispatchClaimRewards & { area: ExpeditionArea; };

/** Display order when a reward list has more stacks than Discord can show. */
const STACK_RARITY_RANK: Record<string, number> = {
    normal: 0, special: 1, rare: 2, unique: 3, legendary: 4, mythical: 5, genesis: 6,
};

function formatCappedStackList(stacks: ItemStack[], empty: string, fallbackEmoji: string, limit = 18): string {
    if (stacks.length <= limit) return formatStackList(stacks, empty, fallbackEmoji);
    // Keep the rarest stacks visible when the full list would not fit; every
    // stack is still added to the inventory, only the summary is trimmed.
    const ordered = [...stacks].sort((a, b) => {
        const rankA = STACK_RARITY_RANK[items[a.itemId]?.grade ?? ""] ?? -1;
        const rankB = STACK_RARITY_RANK[items[b.itemId]?.grade ?? ""] ?? -1;
        return rankB - rankA || b.count - a.count;
    });
    return `${formatStackList(ordered.slice(0, limit), empty, fallbackEmoji)}\n-# +${stacks.length - limit} more stacks`;
}

export function dispatchClaimEmbed(summary: DispatchClaimSummary): EmbedBuilder {
    const fishText = formatCappedStackList(summary.fish, "*Nothing biting today.*", "🐟");
    const lootText = formatCappedStackList(summary.loot, "*No worthwhile loot found.*", "•");
    const hidden = Math.max(0, summary.totalActions - summary.highlights.length);

    const lines = [
        `${summary.area.emoji} **${summary.area.name}** · **${summary.totalActions}** actions`,
        "",
        "**Team actions**",
        ...summary.highlights.map((action) => `> ${action}`),
        hidden > 0 ? `-# +${hidden} more actions` : "",
        summary.actionTally ? `-# ${summary.actionTally}` : "",
        "",
        `**Coins** <:coins:1030580480782893197> **${summary.coins.toLocaleString()}**`,
        ...(summary.exPulls > 0 ? [`**EX Pulls** <a:ex:1542903901320122368> **+${summary.exPulls}**`] : []),
        `**Wear** +**${formatWear(summary.wear)}**`,
        `**Trait XP** ⏳ +${summary.durationXp} · 🎣 +${summary.waterXp} · 🥾 +${summary.landXp} · 🛡️ +${summary.resistanceXp}`,
    ];

    if (summary.chests.length > 0) {
        lines.push(`**Chests** ${formatStackList(summary.chests, "", "<a:chest:1570088895389900901>", ", ")}`);
    };

    if (summary.potions.length > 0) {
        const potionText = formatStackList(summary.potions, "", "<:large_xp_potion:1411701231260270684>", ", ");
        lines.push(`**XP Potions** ${potionText}`);
        lines.push(summary.potionsStored
            ? "*stored in your inventory (no class selected)*"
            : `<a:arrow_yellow:916716780045619200> Class XP: +${summary.classXp.toLocaleString()}`);
    };

    if (summary.donation > 0) {
        lines.push(`**Guild donation** <:guild:1580956934218195114> +**${summary.donation.toLocaleString()}** coins${summary.guildId ? " to your guild" : ""}`);
    };

    lines.push("", "🐟 Fish", fishText, "", "<:npbag:929428030554787892> Loot", lootText);

    return new EmbedBuilder()
        .setColor(0x75d18b)
        .setTitle("<:dispatch:1580956915322585128> Dispatch Claimed")
        .setDescription(lines.join("\n"));
}

export function levelUpEmbed(user: Pick<CompactUserSchema, "items" | "itemlock" | "expedition_state">): EmbedBuilder {
    const state = user.expedition_state;
    const pointsByTrait = eligiblePointsByTrait(user);
    const lines = [
        "Spend category materials to raise a trait. Only traits with a full XP bar can level up.",
        `-# Highest trait level is **${MAX_TRAIT_LEVEL}**. Materials are chosen to waste as few points as possible.`,
        "",
    ];

    for (const trait of EXPEDITION_TRAITS) {
        const info = state.traits[trait];
        const cost = levelUpCost(info.level, trait);
        const ready = isTraitReady(info);
        const points = pointsByTrait[trait];
        const maxed = info.level >= MAX_TRAIT_LEVEL;
        const next = xpForNext(info.level);
        lines.push(
            `${TRAIT_EMOJIS[trait]} **${TRAIT_NAMES[trait]}** — Lv. **${info.level}**`,
            `> **XP**${progressBar(maxed ? 1 : info.xp / Math.max(1, next), 1, "\n> ")} ${maxed ? "MAX" : `${Math.floor(Math.min(info.xp, next))}/${next} XP`}`,
            `> ${maxed ? "<a:check:873196253276700682> Maximum level reached" : ready ? `<a:check:873196253276700682> Ready to level up — **${cost}** points` : `Needs a full XP bar${cost ? ` · next level costs **${cost}** points` : ""}`}`,
            `> Category materials available: **${points.toLocaleString()}** points`,
            "",
        );
    };

    return new EmbedBuilder()
        .setColor(0xc9a95c)
        .setTitle("⬆️ Level Up Traits")
        .setDescription(lines.join("\n"));
}

export function levelUpComponents(state: ExpeditionState, userId?: string): ActionRowBuilder<ButtonBuilder>[] {
    const rows: ActionRowBuilder<ButtonBuilder>[] = [];
    const ready = EXPEDITION_TRAITS.filter((trait) => isTraitReady(state.traits[trait]));
    if (ready.length > 0) {
        rows.push(new ActionRowBuilder<ButtonBuilder>().addComponents(
            ...ready.slice(0, 4).map((trait) => new ButtonBuilder()
                .setCustomId(expeditionButton(`trait-${trait}`, userId))
                .setLabel(`${TRAIT_NAMES[trait]}`)
                .setEmoji(TRAIT_EMOJIS[trait])
                .setStyle(ButtonStyle.Success)),
        ));
    };
    rows.push(new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setCustomId(expeditionButton("back", userId)).setLabel("Back").setStyle(ButtonStyle.Secondary),
    ));
    return rows;
}

export function levelUpPlanEmbed(plan: LevelUpPlan, points: number): EmbedBuilder {
    const needed = plan.required;
    const header = [
        `Required: **${needed}** points${plan.overshoot > 0 ? ` · consumes **${plan.points}** (${plan.overshoot} overshoot)` : ""}`,
        `Category points available: **${points.toLocaleString()}**`,
        "",
        "**Materials to consume**",
    ];
    const footer = [
        "",
        "-# This spends the materials immediately.",
    ];
    const itemLines = plan.items.map((entry) => `> ${entry.emoji} **${entry.name}** ×${entry.count} — **${entry.points}** points`);
    let description = [...header, ...itemLines, ...footer].join("\n");

    if (description.length > 4096) {
        // Keep the header and footer intact; trim the material list to fit Discord's limit.
        const fixedLength = [...header, "", ...footer].join("\n").length;
        const budget = 4096 - fixedLength - 48;
        const kept: string[] = [];
        let used = 0;
        for (const line of itemLines) {
            if (used + line.length + 1 > budget) break;
            kept.push(line);
            used += line.length + 1;
        };
        const omitted = itemLines.length - kept.length;
        description = [
            ...header,
            ...kept,
            omitted > 0 ? `> …and **${omitted}** more material stacks.` : "",
            ...footer,
        ].join("\n");
    };

    return new EmbedBuilder()
        .setColor(0xc9a95c)
        .setTitle(`⬆️ ${TRAIT_NAMES[plan.trait]} Level ${plan.currentLevel} → ${plan.targetLevel}`)
        .setDescription(description.slice(0, 4096));
}

export function repairEmbed(state: ExpeditionState): EmbedBuilder {
    const cost = repairCost(state.wear);
    return new EmbedBuilder()
        .setColor(0xd9825b)
        .setTitle("🔧 Repair Expedition Gear")
        .setDescription([
            `Current wear:${progressBar(state.wear, MAX_WEAR)} **${formatWear(state.wear)}**`,
            "",
            "Repairing resets wear to **0**.",
            `> <:bronze:1033057368013033502> **${cost.bronze}** Bronze`,
            `> <:iron:1033037750821212232> **${cost.iron}** Iron`,
            `> <:gold:1033037775001370654> **${cost.gold}** Gold`,
            "",
            state.wear >= MAX_WEAR ? "⛔ Wear is blocking all expedition activity." : "Wear increases with every dispatch and floor cleared.",
        ].join("\n"));
}

type ExpeditionTeamMode = "exploration" | "dispatch";

export function teamEmbed(
    state: ExpeditionState,
    options: { mode?: ExpeditionTeamMode; userName?: string; charAscension?: Record<string, number>; } = {},
): EmbedBuilder {
    const { mode, userName, charAscension } = options;
    const loadout = state.loadout;
    const main = loadout?.main != null ? characters[loadout.main]?.name ?? `#${loadout.main}` : "*not set*";
    const supports = (loadout?.supports ?? []).map((id) => characters[id]?.name ?? `#${id}`);
    const dispatch = (state.dispatchTeam ?? []).map((id) => characters[id]?.name ?? `#${id}`);

    const abilityLines = (ids: number[], mode: "explore" | "dispatch"): string[] => {
        const lines: string[] = [];
        for (const id of ids) {
            const ability = expeditionAbilities[id];
            if (!ability) continue;
            const allows = (modes?: ExpeditionMode[]) => !modes?.length || modes.includes(mode);
            const battle = ability.battle ? allows(ability.battleModes) : false;
            const loot = ability.loot ? allows(ability.lootModes) : false;
            if (!battle && !loot) continue;
            const scope = ability.areas && ability.areas.length > 0
                ? ` · ${ability.areas.map((areaId) => getArea(areaId)?.name ?? `#${areaId}`).join(", ")}`
                : " · all areas";
            const required = ability.requiredAscension ?? 0;
            const rank = getAscensionRank(id, { char_ascension: charAscension });
            // Locked abilities stay visible so the player knows what to aim for.
            const lock = required > rank ? ` 🔒 *requires Ascension ${required}*` : "";
            lines.push(`> ${characters[id]?.name ?? `#${id}`}: ${ability.emoji} **${ability.name}**${scope}${lock}`);
        };
        return lines;
    };
    const explorationAbilityLines = abilityLines([
        ...(loadout?.main != null ? [loadout.main] : []),
        ...(loadout?.supports ?? []),
    ], "explore");
    const dispatchAbilityLines = abilityLines(state.dispatchTeam ?? [], "dispatch");

    const explorationLines = [
        `**Exploration** — 1 main + up to ${MAX_SUPPORTS} supports`,
        `> Main: ${main}`,
        `> Supports (${supports.length}/${MAX_SUPPORTS}): ${supports.length ? supports.join(", ") : "*none*"}`,
        ...(explorationAbilityLines.length > 0 ? ["", "**Expedition abilities**", ...explorationAbilityLines] : []),
    ];
    const dispatchLines = [
        `**Dispatch** — 1–${MAX_DISPATCH_MEMBERS} members`,
        `> Team (${dispatch.length}/${MAX_DISPATCH_MEMBERS}): ${dispatch.length ? dispatch.join(", ") : "*none*"}`,
        ...(dispatchAbilityLines.length > 0 ? ["", "**Expedition abilities**", ...dispatchAbilityLines] : []),
    ];

    let description: string[];
    if (mode === "exploration") {
        description = [
            "Editing your **exploration team**.",
            "Set the main with `main:` and manage supports with `add:` / `remove:` — names / Character IDs",
            "",
            ...explorationLines,
        ];
    } else if (mode === "dispatch") {
        description = [
            "Editing your **dispatch team**.",
            "Manage members with `add:` / `remove:` — names / Character IDs",
            "",
            ...dispatchLines,
        ];
    } else {
        description = [
            "Update these with `/expedition team mode:exploration|dispatch`.",
            "",
            ...explorationLines,
            "",
            ...dispatchLines,
        ];
    };

    return new EmbedBuilder()
        .setColor(0x6ec6b8)
        .setTitle(`<:exped:1580956940731682990> ${userName ? `${userName}'s` : "Your"} expedition team`)
        .setDescription(description.join("\n"));
}

// ---------------------------------------------------------------------------
// Teams
// ---------------------------------------------------------------------------

interface TeamChanges {
    addIds: number[];
    removeIds: number[];
    mainId?: number;
    clear?: boolean;
}

function normalizeCharacterQuery(input: string): string {
    return input.toLowerCase().split(" ").filter((part) => part.length > 0).join(" ");
}

/** Mirrors `/select` matching: exact name/alias first, then name/alias prefix. */
function findCharacterMatches(query: string) {
    const exact = characters.filter((entry) => entry && (
        entry.name.toLowerCase() === query
        || entry.alias.some((alias) => alias.toLowerCase() === query)
    ));
    if (exact.length > 0) return exact;

    return characters.filter((entry) => entry && (
        entry.name.toLowerCase().startsWith(query)
        || entry.alias.some((alias) => alias.toLowerCase().startsWith(query))
    ));
}

function resolveTeamInput(input: string, owned: Set<number>, requireOwned: boolean = true): number[] {
    const tokens = input.split(",").map((token) => token.trim()).filter((token) => token.length > 0);
    if (!tokens.length) throw new ExpeditionError("Please select at least one character name or ID");

    const resolved: number[] = [];
    for (const token of tokens) {
        let character = /^\d+$/.test(token) ? characters[Number(token)] : undefined;
        if (!character) {
            const matches = findCharacterMatches(normalizeCharacterQuery(token));
            if (matches.length > 1) {
                const listed = matches.slice(0, 5).map((entry) => `**${entry.name}** (\`${entry.id}\`)`).join(", ");
                const more = matches.length > 5 ? ` and ${matches.length - 5} more` : "";
                throw new ExpeditionError(`Multiple characters match **${token}**: ${listed}${more}. Use the character ID instead.`);
            };
            character = matches[0];
        };
        if (!character) throw new ExpeditionError(`Could not find a character matching **${token}**.`);
        if (requireOwned && !owned.has(character.id)) throw new ExpeditionError(`You do not own **${character.name}**.`);
        resolved.push(character.id);
    };
    return [...new Set(resolved)];
}

function applyExplorationTeamChanges(state: ExpeditionState, changes: TeamChanges): { main: number | null; supports: number[]; } {
    const current = state.loadout ?? { main: null, supports: [] };
    let main = changes.clear ? null : current.main;
    let supports = changes.clear ? [] : [...current.supports];

    supports = supports.filter((id) => !changes.removeIds.includes(id));
    if (main !== null && changes.removeIds.includes(main)) main = null;

    if (changes.mainId !== undefined) {
        main = changes.mainId;
        supports = supports.filter((id) => id !== main);
    };

    for (const id of changes.addIds) {
        if (id === main || supports.includes(id)) continue;
        supports.push(id);
    };

    if (supports.length > MAX_SUPPORTS) {
        throw new ExpeditionError(`The exploration team can have at most **${MAX_SUPPORTS} supports** (1 main + up to ${MAX_SUPPORTS} supports). Remove someone first.`);
    };

    return { main, supports };
}

function applyDispatchTeamChanges(state: ExpeditionState, changes: TeamChanges): number[] {
    let team = changes.clear ? [] : [...(state.dispatchTeam ?? [])];
    team = team.filter((id) => !changes.removeIds.includes(id));
    for (const id of changes.addIds) {
        if (!team.includes(id)) team.push(id);
    };

    if (team.length > MAX_DISPATCH_MEMBERS) throw new ExpeditionError(`The dispatch team can have at most **${MAX_DISPATCH_MEMBERS} members**. Remove someone first.`);
    return team;
}

// ---------------------------------------------------------------------------
// Interaction flows
// ---------------------------------------------------------------------------

const WIZARD_TIME = 5 * 60 * 1000;

/** Buttons handled by local collectors must not start with `ref-`, or the global router would also run them. */
const LOCAL_BUTTONS = {
    cancel: "expedition-wizard-cancel",
    storyContinue: "expedition-story-continue",
    storyLeave: "expedition-story-leave",
};

const OUTSIDER_MESSAGE = "This expedition menu belongs to someone else. Use `/expedition view` to open your own.";

function cancelRow() {
    return new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setCustomId(LOCAL_BUTTONS.cancel).setLabel("Cancel").setStyle(ButtonStyle.Secondary),
    );
}

function backRow(userId: string) {
    return new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setCustomId(expeditionButton("back", userId)).setLabel("Back").setStyle(ButtonStyle.Secondary),
    );
}

function asTrait(value: string): ExpeditionTrait | undefined {
    return EXPEDITION_TRAITS.find((trait) => trait === value);
}

async function refreshState(userId: string) {
    const user = await getExpeditionUserSchema(userId);
    if (!user) throw new ExpeditionError("Could not load your account.");
    const state = getExpeditionState(user);
    return { user, state };
}

export async function showMainScreen(interaction: ExpeditionInteraction, userId: string) {
    const { user, state } = await refreshState(userId);
    await interaction.editReply(mainView({ name: user.name, expedition_state: state, expedition_attempts: user.expedition_attempts }, userId));
}

async function showErrorScreen(interaction: ButtonInteraction, userId: string, message: string) {
    await interaction.editReply({
        embeds: [new EmbedBuilder().setColor(0xb04a4a).setTitle("Expedition").setDescription(message)],
        components: [backRow(userId)],
    });
}

export async function handleTeamCommand(interaction: ChatInputCommandInteraction, userId: string) {
    const { user } = await refreshState(userId);
    const mode = interaction.options.getString("mode", true) as "exploration" | "dispatch";
    const addInput = interaction.options.getString("add");
    const removeInput = interaction.options.getString("remove");
    const mainInput = interaction.options.getString("main");
    const clear = interaction.options.getBoolean("clear") ?? false;

    if (mode !== "exploration" && mode !== "dispatch") throw new ExpeditionError("Choose a valid team mode.");
    if (clear && (addInput || removeInput || mainInput)) {
        throw new ExpeditionError("`clear` cannot be combined with `add`, `remove`, or `main`.");
    };

    const owned = new Set(await getOwnedCharacterIds(userId, user.chars));
    const addIds = addInput ? resolveTeamInput(addInput, owned) : [];
    const removeIds = removeInput ? resolveTeamInput(removeInput, owned, false) : [];
    const mainIds = mainInput ? resolveTeamInput(mainInput, owned) : [];

    if (mainInput && mode !== "exploration") throw new ExpeditionError("`main` only applies to the exploration team.");
    if (mainInput && mainIds.length !== 1) throw new ExpeditionError("Choose exactly one main character.");

    // Apply the change against the state read inside the transaction, so a
    // concurrent team update cannot be overwritten by a stale pre-read.
    const saved = await withExpeditionAccount(userId, async ({ state, charAscension }) => {
        if (mode === "exploration") {
            state.loadout = applyExplorationTeamChanges(state, {
                addIds,
                removeIds,
                mainId: mainInput ? mainIds[0] : undefined,
                clear,
            });
        } else {
            const team = applyDispatchTeamChanges(state, { addIds, removeIds, clear });
            state.dispatchTeam = team.length > 0 ? team : null;
        };
        return { state, charAscension };
    });

    await interaction.editReply({ embeds: [teamEmbed(saved.state, { mode, userName: user.name, charAscension: saved.charAscension })] });
}

interface AreaSelectionOptions {
    customId: string;
    title: string;
    placeholder: string;
    description: string;
    /** Optional extra filter, applied after expired areas are removed. */
    filterArea?: (area: ExpeditionArea) => boolean;
    onPick: (areaId: number) => Promise<void>;
}

/** Shared area picker used by both the dispatch and explore wizards. */
async function promptAreaSelection(
    interaction: ButtonInteraction,
    userId: string,
    state: ExpeditionState,
    options: AreaSelectionOptions,
) {
    const selectable = areas.filter((area) => !isAreaExpired(area) && (options.filterArea?.(area) ?? true));
    if (!selectable.length) {
        await interaction.editReply({
            embeds: [new EmbedBuilder().setColor(0xb04a4a).setDescription("No available areas remain. Finish or wait for another area to unlock.")],
            components: [backRow(userId)],
        });
        return;
    };

    const areaRow = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        new StringSelectMenuBuilder()
            .setCustomId(options.customId)
            .setPlaceholder(options.placeholder)
            .addOptions(selectable.map((area) => ({
                label: area.name.slice(0, 100),
                value: String(area.id),
                description: `${getAreaProgress(state, area)}/${MAX_AREA_PROGRESS} progress`.slice(0, 100),
                emoji: area.emoji,
            }))),
    );

    const msg = await interaction.editReply({
        embeds: [new EmbedBuilder().setColor(0x5a8fb3).setTitle(options.title).setDescription(options.description)],
        components: [areaRow, cancelRow()],
    });

    const areaSelect = msg.createMessageComponentCollector({ filter: (r) => r.customId === options.customId, componentType: ComponentType.StringSelect, time: WIZARD_TIME });
    const cancel = msg.createMessageComponentCollector({ filter: (r) => r.customId === LOCAL_BUTTONS.cancel, componentType: ComponentType.Button, time: WIZARD_TIME });

    let expired = false;
    const expire = () => {
        if (expired) return;
        expired = true;
        void interaction.editReply({
            embeds: [new EmbedBuilder().setColor(0xb04a4a).setDescription("This expedition menu expired. Open the dashboard again to continue.")],
            components: [backRow(userId)],
        }).catch(() => { });
    };
    areaSelect.on("end", (_collected, reason) => {
        if (reason === "time") expire();
    });

    collectComponentUpdates(areaSelect, async (selected) => {
        if (selected.user.id !== userId) {
            await selected.followUp({ content: OUTSIDER_MESSAGE, ephemeral: true }).catch(() => { });
            return;
        };
        areaSelect.stop();
        cancel.stop();
        const areaId = parseInt(selected.values[0]);
        if (areaId === undefined) return showErrorScreen(interaction, userId, "That area is no longer available.");
        await options.onPick(areaId);
    });

    collectComponentUpdates(cancel, async (pressed) => {
        if (pressed.user.id !== userId) {
            await pressed.followUp({ content: OUTSIDER_MESSAGE, ephemeral: true }).catch(() => { });
            return;
        };
        areaSelect.stop();
        cancel.stop();
        await showMainScreen(interaction, userId);
    });
}

async function showDispatchWizard(interaction: ButtonInteraction, userId: string) {
    const { user, state } = await refreshState(userId);
    try {
        assertDispatchStartAllowed(state, userId);
    } catch (error) {
        if (error instanceof ExpeditionError) return showErrorScreen(interaction, userId, error.message);
        throw error;
    };
    if (!(await getOwnedCharacterIds(userId, user.chars)).length) {
        return showErrorScreen(interaction, userId, "You do not own any characters yet.");
    };

    await promptAreaSelection(interaction, userId, state, {
        customId: "expedition-dispatch-area",
        title: "<:dispatch:1580956915322585128> Dispatch",
        placeholder: "Choose a dispatch area...",
        description: "Choose where to send your team. The dispatch lasts from your **Duration** trait and locks the selected characters until claimed.",
        onPick: (areaId) => startSavedDispatch(interaction, userId, areaId),
    });
}

async function startSavedDispatch(interaction: ButtonInteraction, userId: string, areaId: number) {
    try {
        // Read the saved team and start the dispatch under the same queue entry so
        // a concurrent team edit cannot swap the roster between read and start.
        const result = await withStartLock(userId, async () => {
            const { state } = await refreshState(userId);
            const team = state.dispatchTeam ?? [];
            if (!team.length) {
                throw new ExpeditionError("Set your dispatch team with `/expedition team mode:dispatch` first.");
            };
            return startDispatchInLock(userId, interaction.client, areaId, team);
        });
        await interaction.followUp({ content: `<:dispatch:1580956915322585128> Dispatch started! Your team returns <t:${Math.floor(result.readyAt / 1000)}:R>.`, ephemeral: true });
        await dailies[13].update(interaction, interaction.client, 1); // Remote Orders
        await showMainScreen(interaction, userId);
    } catch (error) {
        if (error instanceof ExpeditionError) return showErrorScreen(interaction, userId, error.message);
        throw error;
    };
}

async function showExploreWizard(interaction: ButtonInteraction, userId: string) {
    const { user, state } = await refreshState(userId);
    try {
        assertExploreStartAllowed(user, state, userId);
    } catch (error) {
        if (error instanceof ExpeditionError) return showErrorScreen(interaction, userId, error.message);
        throw error;
    };
    if (!(await getOwnedCharacterIds(userId, user.chars)).length) {
        return showErrorScreen(interaction, userId, "You do not own any characters yet.");
    };

    await promptAreaSelection(interaction, userId, state, {
        customId: "expedition-explore-area",
        title: "<:exped:1580956940731682990> Explore",
        placeholder: "Choose an expedition area...",
        description: `Choose an area. You have **${manualRunsRemaining(user.expedition_attempts)}/${MANUAL_RUNS_PER_DAY}** manual runs left today. Each run is consumed when the battle resolves. Fully cleared areas can be replayed for their final floor (no EX pulls).`,
        onPick: (areaId) => startSavedExplore(interaction, userId, areaId),
    });
}

async function startSavedExplore(interaction: ButtonInteraction, userId: string, areaId: number) {
    let acquiredManualLock = false;

    try {
        // One read under the start queue: dispatch starts wait for this block, and
        // the manual lock makes later dispatch attempts fail until this run resolves.
        const { state, area, mainId, supportIds, story } = await withStartLock(userId, async () => {
            const latest = await refreshState(userId);

            const area = getArea(areaId);
            if (!area || isAreaExpired(area)) throw new ExpeditionError("That area is no longer available.");
            const progress = getAreaProgress(latest.state, area);

            const loadout = latest.state.loadout;
            if (!loadout || loadout.main === null) {
                throw new ExpeditionError("Set your exploration team with `/expedition team mode:exploration` first (a main character is required; supports are optional).");
            };
            const mainId = loadout.main;
            const supportIds = loadout.supports;

            assertExploreStartAllowed(latest.user, latest.state, userId);
            const owned = new Set(await getOwnedCharacterIds(userId, latest.user.chars));
            if (!owned.has(mainId) || supportIds.some((id) => !owned.has(id))) throw new ExpeditionError("You do not own every selected character.");
            const busy = busyCharacterIds(userId, latest.state);
            if ([mainId, ...supportIds].some((id) => busy.has(id))) throw new ExpeditionError("One of those characters is already busy.");

            const lock = acquireManualLock(userId, area.id, [mainId, ...supportIds]);
            if (!lock) throw new ExpeditionError("You are already exploring.");
            acquiredManualLock = true;

            return {
                state: latest.state,
                area,
                mainId,
                supportIds,
                story: area.stories.find((entry) => entry.floor === progress + 1),
            };
        });

        if (story) {
            const storyEmbed = new EmbedBuilder()
                .setColor(area.color)
                .setTitle(`📖 ${story.title}`)
                .setDescription(story.text)
                .setFooter({ text: `${area.name} · Floor #${getAreaProgress(state, area) + 1} · Continue when you are ready.` });
            const storyRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
                new ButtonBuilder().setCustomId(LOCAL_BUTTONS.storyContinue).setLabel("Continue").setStyle(ButtonStyle.Primary),
                new ButtonBuilder().setCustomId(LOCAL_BUTTONS.storyLeave).setLabel("Leave").setStyle(ButtonStyle.Secondary),
            );
            const msg = await interaction.editReply({ embeds: [storyEmbed], components: [storyRow] });
            const go = msg.createMessageComponentCollector({ filter: (r) => r.customId === LOCAL_BUTTONS.storyContinue, componentType: ComponentType.Button, time: WIZARD_TIME });
            const leave = msg.createMessageComponentCollector({ filter: (r) => r.customId === LOCAL_BUTTONS.storyLeave, componentType: ComponentType.Button, time: WIZARD_TIME });

            collectComponentUpdates(go, async (pressed) => {
                if (pressed.user.id !== userId) {
                    await pressed.followUp({ content: OUTSIDER_MESSAGE, ephemeral: true }).catch(() => { });
                    return;
                };
                go.stop(); leave.stop();
                await beginBattle(interaction, userId, area, mainId, supportIds);
            });
            collectComponentUpdates(leave, async (pressed) => {
                if (pressed.user.id !== userId) {
                    await pressed.followUp({ content: OUTSIDER_MESSAGE, ephemeral: true }).catch(() => { });
                    return;
                };
                go.stop(); leave.stop();
                releaseManualLock(userId);
                await showMainScreen(interaction, userId);
            });
            go.on("end", (_collected, reason) => {
                if (reason === "time") {
                    releaseManualLock(userId);
                    interaction.editReply({ embeds: [new EmbedBuilder().setColor(0xb04a4a).setDescription("The expedition was abandoned.")], components: [backRow(userId)] }).catch(() => { });
                    return;
                };
                // Deleting the story message must not leak the manual lock and block future runs.
                if (reason === "messageDelete" || reason === "channelDelete" || reason === "guildDelete") {
                    releaseManualLock(userId);
                };
            });
            return;
        };

        await beginBattle(interaction, userId, area, mainId, supportIds);
    } catch (error) {
        if (acquiredManualLock) releaseManualLock(userId);
        if (error instanceof ExpeditionError) return showErrorScreen(interaction, userId, error.message);
        console.error(`ERROR expedition start exploration failed for user ${userId}:`, error);
        await showErrorScreen(interaction, userId, "Something went wrong while preparing the expedition.").catch(() => { });
    };
}

async function beginBattle(interaction: ButtonInteraction, userId: string, area: ExpeditionArea, mainId: number, supportIds: number[]) {
    try {
        interaction.client.userCache.delete(userId);
        const user = await getExpeditionUserSchema(userId);
        if (!user) throw new ExpeditionError("Could not load your account.");
        await dailies[14].update(interaction, interaction.client, 1); // Into the Wilds
        await runFloorBattle({ interaction, user, area, mainId, supportIds });
    } catch (error) {
        if (error instanceof ExpeditionError) {
            await showErrorScreen(interaction, userId, error.message);
            return;
        };
        console.error(`ERROR expedition beginBattle failed for user ${userId}:`, error);
        await showErrorScreen(interaction, userId, "Something went wrong during the expedition.").catch(() => { });
    } finally {
        releaseManualLock(userId);
    };
}

async function showLevelUp(interaction: ButtonInteraction, userId: string) {
    const { user, state } = await refreshState(userId);
    await interaction.editReply({
        embeds: [levelUpEmbed({ items: user.items, itemlock: user.itemlock, expedition_state: state })],
        components: levelUpComponents(state, userId),
    });
}

async function showLevelUpPlan(interaction: ButtonInteraction, userId: string, rawTrait: string) {
    const trait = asTrait(rawTrait);
    if (!trait) return showErrorScreen(interaction, userId, "Unknown trait.");
    const { user, state } = await refreshState(userId);
    const plan = planLevelUp({ items: user.items, itemlock: user.itemlock, expedition_state: state }, trait);
    if (!plan.ok) return showErrorScreen(interaction, userId, levelUpErrorMessage(plan));

    const rows = [
        new ActionRowBuilder<ButtonBuilder>().addComponents(
            new ButtonBuilder().setCustomId(expeditionButton(`confirmlevelup-${trait}-${planSignature(plan.items)}`, userId)).setLabel("Confirm Level Up").setStyle(ButtonStyle.Success),
            new ButtonBuilder().setCustomId(expeditionButton("levelup", userId)).setLabel("Back").setStyle(ButtonStyle.Secondary),
        ),
    ];
    await interaction.editReply({ embeds: [levelUpPlanEmbed(plan, eligiblePointsByTrait(user)[trait])], components: rows });
}

async function confirmLevelUp(interaction: ButtonInteraction, userId: string, rawTrait: string, signature?: string) {
    const trait = asTrait(rawTrait);
    if (!trait) return showErrorScreen(interaction, userId, "Unknown trait.");
    try {
        const result = await levelUpTrait(userId, trait, signature);
        await interaction.followUp({ content: `⬆️ **${TRAIT_NAMES[trait]}** is now level **${result.state.traits[trait].level}**.`, ephemeral: true });
        interaction.client.userCache.delete(userId);
        await showLevelUp(interaction, userId);
    } catch (error) {
        if (error instanceof ExpeditionStalePlanError) {
            await interaction.followUp({ content: error.message, ephemeral: true }).catch(() => { });
            return showLevelUpPlan(interaction, userId, trait);
        };
        if (error instanceof ExpeditionError) return showErrorScreen(interaction, userId, error.message);
        throw error;
    };
}

/** Guide pages are static, so Help needs no state read: just render and clamp. */
async function showHelp(interaction: ButtonInteraction, userId: string, rawPage?: string) {
    const page = clampHelpPage(rawPage);
    await interaction.editReply({
        embeds: [helpEmbed(page)],
        components: helpComponents(page, userId),
    });
};

async function showRepair(interaction: ButtonInteraction, userId: string) {
    const { state } = await refreshState(userId);
    if (state.wear <= 0) {
        await interaction.followUp({ content: "Your expedition gear is not worn.", ephemeral: true }).catch(() => { });
        return showMainScreen(interaction, userId);
    };
    await interaction.editReply({
        embeds: [repairEmbed(state)],
        components: [new ActionRowBuilder<ButtonBuilder>().addComponents(
            new ButtonBuilder().setCustomId(expeditionButton("confirmrepair", userId)).setLabel("Confirm Repair").setStyle(ButtonStyle.Success),
            new ButtonBuilder().setCustomId(expeditionButton("back", userId)).setLabel("Back").setStyle(ButtonStyle.Secondary),
        )],
    });
}

async function confirmRepair(interaction: ButtonInteraction, userId: string) {
    try {
        const result = await repairExpeditionGear(userId);
        interaction.client.userCache.delete(userId);
        await interaction.followUp({ content: `🔧 Repaired all wear for **${result.bronze}** Bronze, **${result.iron}** Iron, and **${result.gold}** Gold.`, ephemeral: true });
        await showMainScreen(interaction, userId);
    } catch (error) {
        if (error instanceof ExpeditionError) return showErrorScreen(interaction, userId, error.message);
        throw error;
    };
}

async function claim(interaction: ButtonInteraction, userId: string) {
    try {
        const result = await claimDispatch(userId, interaction.client);

        // Stale dispatch cleared without rewards; there is no area to render.
        if (result.cancelled) {
            await interaction.editReply({
                embeds: [new EmbedBuilder()
                    .setColor(0xb04a4a)
                    .setTitle("<:dispatch:1580956915322585128> Dispatch cancelled")
                    .setDescription(result.actions.join("\n") || "The dispatched area no longer exists. Your team returned empty-handed.")],
                components: [backRow(userId)],
            });
            return;
        };

        const area = getArea(result.areaId);
        if (!area) throw new ExpeditionError("The dispatched area no longer exists.");

        await interaction.editReply({
            embeds: [dispatchClaimEmbed({ ...result, area })],
            components: [backRow(userId)],
        });

        const questUpdates: Promise<void>[] = [];
        questUpdates.push(dailies[13].update(interaction, interaction.client, 1)); // Remote Orders
        if (result.fishCount > 0) questUpdates.push(dailies[7].update(interaction, interaction.client, result.fishCount));
        if (result.rareFish) questUpdates.push(dailies[8].update(interaction, interaction.client, 1));
        if (result.donation > 0) {
            // The expedition pays the donation: the guild receives the coins and the
            // player is credited for the quest without spending their own balance.
            if (result.guildId) questUpdates.push(addGuildDonation(result.guildId, userId, "coins", result.donation));
            questUpdates.push(dailies[9].update(interaction, interaction.client, result.donation));
        };
        if (result.dungeonKills > 0) questUpdates.push(dailies[2].update(interaction, interaction.client, result.dungeonKills));
        if (result.camelot) questUpdates.push(dailies[5].update(interaction, interaction.client, 1));
        await Promise.allSettled(questUpdates);
    } catch (error) {
        if (error instanceof ExpeditionError) {
            await interaction.followUp({ content: error.message, ephemeral: true }).catch(() => { });
            return showMainScreen(interaction, userId);
        };
        throw error;
    };
}

// ---------------------------------------------------------------------------
// Router
// ---------------------------------------------------------------------------

export async function handleExpeditionButton(interaction: ButtonInteraction) {
    const parts = interaction.customId.split("-");
    const action = parts[2];
    const ownerId = parts[parts.length - 1];
    if (interaction.user.id !== ownerId) {
        return interaction.followUp({ content: "This expedition menu belongs to someone else. Use `/expedition view` to open your own.", ephemeral: true });
    };

    const userId = interaction.user.id;
    try {
        switch (action) {
            case "main":
            case "back":
            case "cancel":
                return await showMainScreen(interaction, userId);
            case "map": {
                const { state } = await refreshState(userId);
                return await interaction.editReply({ embeds: [mapEmbed(state)], components: [backRow(userId)] });
            };
            case "help":
                return await showHelp(interaction, userId, parts[3]);
            case "dispatch":
                return await showDispatchWizard(interaction, userId);
            case "explore":
                return await showExploreWizard(interaction, userId);
            case "claim":
                return await claim(interaction, userId);
            case "levelup":
                return await showLevelUp(interaction, userId);
            case "trait":
                return await showLevelUpPlan(interaction, userId, parts[3]);
            case "confirmlevelup":
                return await confirmLevelUp(interaction, userId, parts[3], parts[4]);
            case "repair":
                return await showRepair(interaction, userId);
            case "confirmrepair":
                return await confirmRepair(interaction, userId);
            default:
                return await interaction.followUp({ content: "That expedition action is no longer available.", ephemeral: true });
        };
    } catch (error) {
        if (error instanceof ExpeditionError) {
            await interaction.followUp({ content: error.message, ephemeral: true }).catch(() => { });
            return;
        };
        console.error(`ERROR expedition handleExpeditionButton failed for user ${userId}:`, error);
        await interaction.followUp({ content: "Something went wrong while processing that expedition action.", ephemeral: true }).catch(() => { });
    };
}
