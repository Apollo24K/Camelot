import _ from "lodash";
import {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ChatInputCommandInteraction,
    Client,
    ComponentType,
    EmbedBuilder,
} from "discord.js";
import { Buffs, CompactUserSchema, DetailedStats, ExpeditionState, MatchStats } from "../../types";
import { Ability, isPartySealed } from "../abilities";
import { getUserAbility } from "../ascensions";
import { classes } from "../classes";
import charInfo, { characters } from "../chars";
import { armorInfo, items, ringInfo, runeInfo, weaponInfo } from "../items";
import { skills } from "../skills";
import { addGuildDonation, getExpeditionUserSchema, getOwnedCharacterIds } from "../queries";
import Avalon from "../avalon";
import { createBattleRenderer } from "../battleRenderer";
import buffInfo from "../buffs";
import { AbilityResponse } from "../components";
import { customEmojis, dealDamage, getDetailedStats, formatNumberWithQuotes } from "../functions";
import { createBattleSpeedWarning } from "../battleWarnings";
// import { skillTree } from "../skillTree";
import {
    bossChestPool,
    ExpeditionArea,
    getArea,
    getAreaEncounter,
    getAreaProgress,
    isAreaExpired,
    RARE_CHEST_CHANCE_DEFEATED,
    RARE_CHEST_CHANCE_UNDEFEATED,
} from "./areas";
import {
    ExpeditionError,
    ExpeditionInteraction,
    expeditionButton,
    MANUAL_RUNS_PER_DAY,
    MAX_AREA_PROGRESS,
    MAX_DISPATCH_MEMBERS,
    MAX_SUPPORTS,
    MAX_WEAR,
    type ExpeditionDispatchAction,
} from "./core";
import {
    addWear,
    durationHours,
    formatWear,
    grantTraitXp,
    landAmount,
    landChance,
    rarityBias,
    resourceAmount,
    WATER_XP_PER_CATCH,
    waterChance,
    wearFromDispatch,
    wearFromFloor,
} from "./traits";
import {
    applyStacks,
    CatchRollParams,
    formatStackList,
    formatStackSummary,
    isRareOrHigher,
    ItemStack,
    mergeStacks,
    progressBar,
    rollDispatchPotions,
    rollFishCatch,
    rollLootCatch,
    totalStackCount,
    weightedPick,
    XP_POTION_CLASS_XP,
} from "./rewards";
import {
    buildExpeditionTeam,
    ExpeditionTeam,
    rollRareChests,
    runExpeditionBattleHooks,
    runExpeditionLootHooks,
    type ExpeditionLootEvent,
} from "./expeditionAbilities";
import { busyCharacterIds, getExpeditionState, getManualLock, manualRunsRemaining, withExpeditionAccount, withStartLock } from "./state";

// ---------------------------------------------------------------------------
// Shared reward helpers
// ---------------------------------------------------------------------------

function clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value));
}

function fishRollParams(state: ExpeditionState): CatchRollParams {
    return {
        chance: waterChance(state.traits.water.level) / 100,
        amount: resourceAmount(state.traits.water.level),
        rarityBias: rarityBias(state.traits.water.level),
    };
}

function lootRollParams(state: ExpeditionState): CatchRollParams {
    return {
        chance: landChance(state.traits.land.level) / 100,
        amount: landAmount(state.traits.land.level),
        rarityBias: rarityBias(state.traits.land.level),
    };
}

interface ExpeditionLootInput {
    area: ExpeditionArea;
    progress: number;
    state: ExpeditionState;
    team: ExpeditionTeam;
    mode: "explore" | "dispatch";
    /** charId -> ascension rank, gates ascension-locked expedition abilities. */
    charAscension: Record<string, number>;
    /** Owning the Genesis fish removes the three event fish from the fishing pool. */
    hasJollyLeviathan: boolean;
}

function rollFishWithAbilities(input: ExpeditionLootInput, rng: () => number): ItemStack[] {
    const event = { kind: "fish" as const, ...fishRollParams(input.state) };
    runExpeditionLootHooks({ ...input, rng }, event);
    event.chance = clamp(event.chance, 0, 1);
    event.amount = Math.max(0, event.amount);
    event.rarityBias = Math.max(0, event.rarityBias);
    return rollFishCatch({ ...event, excludeEventFish: input.hasJollyLeviathan }, rng);
}

function rollLootWithAbilities(input: ExpeditionLootInput, rng: () => number): ItemStack[] {
    const event = { kind: "loot" as const, ...lootRollParams(input.state) };
    runExpeditionLootHooks({ ...input, rng }, event);
    event.chance = clamp(event.chance, 0, 1);
    event.amount = Math.max(0, event.amount);
    event.rarityBias = Math.max(0, event.rarityBias);
    return rollLootCatch(input.area, input.progress, event, rng);
}

// ---------------------------------------------------------------------------
// Dispatch
// ---------------------------------------------------------------------------

export interface StartDispatchResult {
    readyAt: number;
}

export interface DispatchClaimRewards {
    cancelled?: false;
    areaId: number;
    coins: number;
    fish: ItemStack[];
    loot: ItemStack[];
    chests: ItemStack[];
    potions: ItemStack[];
    /** Class XP granted by the instant potions, or 0 when none were converted. */
    classXp: number;
    /** True when no class was selected, so the potions went to the inventory instead. */
    potionsStored: boolean;
    actions: string[];
    /** Highest-value action lines to render; the rest are summarized. */
    highlights: string[];
    /** One-line breakdown of how the team spent its actions. */
    actionTally: string;
    totalActions: number;
    /** EX pulls awarded by expedition abilities. */
    exPulls: number;
    wear: number;
    durationXp: number;
    waterXp: number;
    landXp: number;
    resistanceXp: number;
    rareFish: boolean;
    fishCount: number;
    dungeonKills: number;
    donation: number;
    /** Guild that receives the expedition's donation, when the player is in one. */
    guildId: string | null;
    camelot: boolean;
}

export interface DispatchClaimCancelled {
    cancelled: true;
    areaId: number;
    actions: string[];
}

export type DispatchClaimResult = DispatchClaimRewards | DispatchClaimCancelled;

function cancelledClaim(areaId: number): DispatchClaimCancelled {
    return {
        cancelled: true,
        areaId,
        actions: ["The dispatched area no longer exists. Your team returned empty-handed."],
    };
}

/** Shared start guard so the wizard and the transaction reject the same states. */
export function assertDispatchStartAllowed(state: ExpeditionState, userId: string): void {
    if (state.wear >= MAX_WEAR) throw new ExpeditionError("Your expedition gear is worn out. Repair it before dispatching.");
    if (state.dispatch) throw new ExpeditionError("You already have an active dispatch.");
    if (getManualLock(userId)) throw new ExpeditionError("You are currently exploring. Finish that run before dispatching.");
}

export async function startDispatch(userId: string, client: Client, areaId: number, characterIds: number[]): Promise<StartDispatchResult> {
    return withStartLock(userId, () => startDispatchInLock(userId, client, areaId, characterIds));
}

/** Runs inside an existing `withStartLock`, so callers can read the team under the same queue. */
export async function startDispatchInLock(userId: string, client: Client, areaId: number, characterIds: number[]): Promise<StartDispatchResult> {
    const area = getArea(areaId);
    if (!area) throw new ExpeditionError("That area does not exist.");
    if (isAreaExpired(area)) throw new ExpeditionError("That area has expired and can no longer be explored.");

    const uniqueIds = [...new Set(characterIds)];
    if (uniqueIds.length < 1 || uniqueIds.length > MAX_DISPATCH_MEMBERS) {
        throw new ExpeditionError(`Choose between **1 and ${MAX_DISPATCH_MEMBERS}** characters for a dispatch.`);
    };
    if (uniqueIds.length !== characterIds.length) throw new ExpeditionError("Each character can only be selected once.");

    const user = await getExpeditionUserSchema(userId);
    if (!user) throw new ExpeditionError("Could not load your expedition state.");
    const owned = new Set(await getOwnedCharacterIds(userId, user.chars));
    if (uniqueIds.some((id) => !owned.has(id))) throw new ExpeditionError("You do not own every selected character.");

    // The transaction is the single source of truth for start-state and busy checks.
    const readyAt = await withExpeditionAccount(userId, async ({ state }) => {
        assertDispatchStartAllowed(state, userId);
        const busy = busyCharacterIds(userId, state);
        if (uniqueIds.some((id) => busy.has(id))) throw new ExpeditionError("One of those characters is already busy.");

        const startedAt = Date.now();
        const hours = durationHours(state.traits.duration.level);
        const ready = startedAt + Math.round(hours * 60 * 60 * 1000);
        state.dispatch = {
            areaId,
            characterIds: uniqueIds,
            startedAt,
            readyAt: ready,
            // Freeze the payout shape so levelling Duration mid-dispatch is not retroactive.
            actionCount: Math.max(1, Math.round(uniqueIds.length * hours)),
            durationHours: hours,
        };
        return ready;
    });

    client.userCache.delete(userId);
    return { readyAt };
}

export async function claimDispatch(userId: string, interactionClient: Client): Promise<DispatchClaimResult> {
    const result = await withExpeditionAccount(userId, async (account, db) => {
        const { state } = account;
        const dispatch = state.dispatch;
        if (!dispatch) throw new ExpeditionError("You do not have an active dispatch.");
        if (Date.now() < dispatch.readyAt) {
            throw new ExpeditionError(`That dispatch is not ready yet. It returns <t:${Math.floor(dispatch.readyAt / 1000)}:R>.`);
        };

        const claimedArea = getArea(dispatch.areaId);
        if (!claimedArea) {
            // Never leave a stale dispatch behind: it would block every future dispatch and
            // permanently mark these characters as busy.
            const staleAreaId = dispatch.areaId;
            state.dispatch = null;
            return cancelledClaim(staleAreaId);
        };

        const claimedAreaId = dispatch.areaId;
        const hasJollyLeviathan = (account.items[872] ?? 0) > 0;
        const actionLog = buildActionLog(state, claimedAreaId, account.charAscension, hasJollyLeviathan);
        const actions = actionLog.actions;
        const progress = getAreaProgress(state, claimedArea);
        let fish = mergeStacks(actions.flatMap((entry) => entry.fish));
        let loot = mergeStacks(actions.flatMap((entry) => entry.loot));
        let chests = mergeStacks(actions.flatMap((entry) => entry.chests));
        let potions = mergeStacks(actions.flatMap((entry) => entry.potions));
        let donation = actions.reduce((total, entry) => total + entry.donation, 0);
        const dungeonKills = actions.reduce((total, entry) => total + entry.dungeonKills, 0);
        const camelot = actions.some((entry) => entry.camelot);
        const exPulls = actions.reduce((total, entry) => total + (entry.exPulls ?? 0), 0);

        const hours = dispatch.durationHours ?? durationHours(state.traits.duration.level);
        const baseCoins = Math.round((60 + progress * 2 + dispatch.characterIds.length * 20) * (1 + hours / 24));
        const bonusCoins = actions.reduce((total, entry) => total + entry.bonusCoins, 0);

        const lootInput: ExpeditionLootInput = {
            area: claimedArea,
            progress,
            state,
            team: actionLog.team,
            mode: "dispatch",
            charAscension: account.charAscension,
            hasJollyLeviathan,
        };
        const rng = Math.random;
        const coinEvent = { kind: "coins" as const, amount: baseCoins + bonusCoins };
        runExpeditionLootHooks({ ...lootInput, rng }, coinEvent);
        let coins = Math.max(0, Math.round(coinEvent.amount));

        const finalizeEvent = {
            kind: "finalize" as const,
            result: "dispatch" as const,
            fish,
            loot,
            chests,
            potions,
            coins,
            donation,
        };
        runExpeditionLootHooks({ ...lootInput, rng }, finalizeEvent);
        fish = finalizeEvent.fish;
        loot = finalizeEvent.loot;
        chests = finalizeEvent.chests;
        potions = finalizeEvent.potions;
        coins = Math.max(0, Math.round(finalizeEvent.coins));
        donation = Math.max(0, Math.round(finalizeEvent.donation));

        const fishCount = totalStackCount(fish);
        const lootCount = totalStackCount(loot);
        const rareFish = fish.some((stack) => isRareOrHigher(stack.itemId));

        const nextItems: Record<string, number> = { ...account.items };
        applyStacks(nextItems, fish, loot, chests);

        const potionXp = potions.reduce((total, stack) => total + stack.count * (XP_POTION_CLASS_XP[stack.itemId] ?? 0), 0);
        // Expedition abilities may boost class XP (e.g. Pod 042 Reconnaissance).
        const classXpEvent = { kind: "classXp" as const, amount: potionXp };
        runExpeditionLootHooks({ ...lootInput, rng }, classXpEvent);
        const boostedPotionXp = Math.max(0, Math.round(classXpEvent.amount));
        let classXp = 0;
        let potionsStored = false;
        if (potionXp > 0) {
            if (account.class !== null) {
                account.classXpGain = boostedPotionXp;
                classXp = boostedPotionXp;
            } else {
                applyStacks(nextItems, potions);
                potionsStored = true;
            };
        };

        // Derive both progression tracks from the same action count so a longer
        // dispatch earns proportionally more instead of diluting the rewards.
        const totalActions = actions.length;
        const durationXp = grantTraitXp(state, "duration", Math.max(10, totalActions));
        const waterXp = grantTraitXp(state, "water", fishCount * WATER_XP_PER_CATCH);
        const landXp = grantTraitXp(state, "land", lootCount);
        const resistanceXp = grantTraitXp(state, "resistance", Math.max(2, Math.ceil(totalActions / 2)));
        // Expedition abilities may reduce wear (e.g. Fern & Stark EX when paired with Frieren EX).
        const wearEvent = { kind: "wear" as const, amount: wearFromDispatch(state.traits.resistance.level) };
        runExpeditionLootHooks({ ...lootInput, rng }, wearEvent);
        const wear = addWear(state, wearEvent.amount);
        const summary = summarizeActions(actions);

        if (exPulls > 0) account.expulls += exPulls;
        state.dispatch = null;

        account.items = nextItems;
        account.coins = coins;

        // Credit the guild atomically with the claim. Discord rendering happens
        // after commit and must not decide whether this donation survives.
        if (donation > 0 && account.guildId) {
            await addGuildDonation(account.guildId, userId, "coins", donation, db);
        };

        return {
            areaId: claimedAreaId,
            coins,
            fish,
            loot,
            chests,
            potions,
            classXp,
            potionsStored,
            actions: actions.map((entry) => entry.text),
            highlights: summary.highlights,
            actionTally: summary.tally,
            totalActions,
            exPulls,
            wear,
            durationXp,
            waterXp,
            landXp,
            resistanceXp,
            rareFish,
            fishCount,
            dungeonKills,
            donation,
            guildId: account.guildId,
            camelot,
        };
    });

    interactionClient.userCache.delete(userId);
    return result;
}

// ---------------------------------------------------------------------------
// Dispatch action log
// ---------------------------------------------------------------------------

interface ActionLogEntry {
    kind: DispatchLogKind;
    text: string;
    fish: ItemStack[];
    loot: ItemStack[];
    /** Chests awarded on top of the normal loot. */
    chests: ItemStack[];
    /** Instant XP potions awarded on top of the normal loot. */
    potions: ItemStack[];
    dungeonKills: number;
    donation: number;
    camelot: boolean;
    bonusCoins: number;
    /** EX pulls awarded by an expedition ability for this action. */
    exPulls?: number;
}

type DispatchActionKind = Exclude<ExpeditionDispatchAction, "expull">;
type DispatchLogKind = ExpeditionDispatchAction;

interface DispatchActionContext {
    name: string;
    fish: ItemStack[];
    loot: ItemStack[];
    /** Only set for rare boss encounters. */
    areaName?: string;
    bossName?: string;
}

type DispatchActionText = string | ((context: DispatchActionContext) => string);

interface DispatchActionDefinition {
    kind: DispatchActionKind;
    weight: number;
    rollsFish?: boolean;
    rollsLoot?: boolean;
    dungeonKills?: number;
    camelot?: boolean;
    donation?: (rng: () => number) => number;
    /** Extra coins awarded when this action appears. */
    bonusCoins?: number;
    /** One is picked at random each time the action appears. Add more for variety. */
    texts: DispatchActionText[];
}

/**
 * Add a new dispatch action by adding one object here. Add extra `texts`
 * entries to give the same action more diverse phrasing.
 */
const DISPATCH_ACTIONS: DispatchActionDefinition[] = [
    {
        kind: "fish",
        weight: 3,
        rollsFish: true,
        texts: [
            ({ name, fish }) => totalStackCount(fish) > 0
                ? `🎣 **${name}** fished up ${formatStackSummary(fish)}.`
                : `🎣 **${name}** circled the lake, but the fish were not biting.`,
            ({ name, fish }) => totalStackCount(fish) > 0
                ? `🎣 **${name}** hauled in ${formatStackSummary(fish)} from the shallows.`
                : `🎣 **${name}** cast line after line, but the water stayed quiet.`,
            ({ name, fish }) => totalStackCount(fish) > 0
                ? `🎣 **${name}** returned with ${formatStackSummary(fish)}.`
                : `🎣 **${name}** watched the bobber all afternoon without a single bite.`,
            ({ name, fish }) => totalStackCount(fish) > 0
                ? `🎣 **${name}** pulled ${formatStackSummary(fish)} out of the deep.`
                : `🎣 **${name}** came back empty-handed, though the fish were jumping just out of reach.`,
        ],
    },
    {
        kind: "ruin",
        weight: 3,
        rollsLoot: true,
        dungeonKills: 1,
        texts: [
            ({ name, loot }) => totalStackCount(loot) > 0
                ? `🗝️ **${name}** scouted a ruin and found ${formatStackSummary(loot)}.`
                : `🗝️ **${name}** scouted a ruin, but found nothing worth carrying home.`,
            ({ name, loot }) => totalStackCount(loot) > 0
                ? `🗝️ **${name}** pried ${formatStackSummary(loot)} from a collapsed vault.`
                : `🗝️ **${name}** searched a ruined hall and left with only dust.`,
            ({ name, loot }) => totalStackCount(loot) > 0
                ? `🗝️ **${name}** uncovered ${formatStackSummary(loot)} in an old hut.`
                : `🗝️ **${name}** followed a cold draft through the huts and found nothing.`,
        ],
    },
    {
        kind: "camelot",
        weight: 2,
        camelot: true,
        texts: [
            ({ name }) => `<:LuminousPsssh:1071574041116295328> **${name}** held the line against Luminous in the arena.`,
            ({ name }) => `<:LuminousPsssh:1071574041116295328> Luminous saw **${name}** from afar and engaged in a spar.`,
            ({ name }) => `<:LuminousPsssh:1071574041116295328> **${name}** stumbled upon Luminous training in the arena.`,
        ],
    },
    {
        kind: "identify",
        weight: 2,
        bonusCoins: 15,
        texts: [
            ({ name }) => `🔎 **${name}** identified a wandering hero from a single clue.`,
            ({ name }) => `🔎 **${name}** pieced together a hero's identity from a scrap of rumour.`,
            ({ name }) => `🔎 **${name}** named a disguised hero before anyone else could.`,
        ],
    },
    {
        kind: "donation",
        weight: 2,
        donation: (rng) => 250 + Math.floor(rng() * 500),
        texts: [
            ({ name }) => `<:guild:1580956934218195114> **${name}** delivered supplies to the guild.`,
            ({ name }) => `<:guild:1580956934218195114> **${name}** carried a crate of provisions to the guild hall.`,
            ({ name }) => `<:guild:1580956934218195114> **${name}** made sure the guild's stores were stocked for the week.`,
        ],
    },
    {
        kind: "rare",
        // Deliberately small so a boss shows up roughly once every 68 actions.
        weight: 0.18,
        // Boss lines depend on whether a chest dropped, so the loop picks from
        // RARE_DROP_TEXTS / RARE_MISS_TEXTS instead.
        texts: [],
    },
];

/**
 * Boss encounters are a normal weighted action, so a dispatch can roll zero,
 * one, or several of them just like fishing trips.
 */
const RARE_DROP_TEXTS: DispatchActionText[] = [
    ({ name, loot, areaName, bossName }) => `<a:encounter:1580958473364176936> **${name}** crossed paths with **${bossName}** in ${areaName} and recovered ${formatStackSummary(loot)}.`,
    ({ name, loot, areaName, bossName }) => `<a:encounter:1580958473364176936> **${name}** tracked **${bossName}** through ${areaName} and claimed ${formatStackSummary(loot)}.`,
    ({ name, loot, areaName, bossName }) => `<a:encounter:1580958473364176936> **${name}** found **${bossName}** guarding a cache in ${areaName} — ${formatStackSummary(loot)}.`,
];

const RARE_MISS_TEXTS: DispatchActionText[] = [
    ({ name, areaName, bossName }) => `<a:encounter:1580958473364176936> **${name}** spotted **${bossName}** in ${areaName}, but it vanished before they could strike.`,
    ({ name, areaName, bossName }) => `<a:encounter:1580958473364176936> **${name}** followed **${bossName}** through ${areaName}, only to lose the trail.`,
    ({ name, areaName, bossName }) => `<a:encounter:1580958473364176936> **${name}** glimpsed **${bossName}** in ${areaName}, but it escaped empty-handed.`,
];

function pickText(texts: DispatchActionText[], context: DispatchActionContext, rng: () => number): string {
    if (!texts.length) return "";
    const variant = texts.length > 1
        ? texts[Math.floor(rng() * texts.length)]
        : texts[0];
    return typeof variant === "function" ? variant(context) : variant;
}

interface DispatchActionLog {
    actions: ActionLogEntry[];
    team: ExpeditionTeam;
}

function buildActionLog(state: ExpeditionState, areaId: number, charAscension: Record<string, number>, hasJollyLeviathan: boolean): DispatchActionLog {
    const area = getArea(areaId);
    if (!area) throw new ExpeditionError("The dispatched area no longer exists.");
    const dispatch = state.dispatch;
    if (!dispatch) throw new ExpeditionError("You do not have an active dispatch.");

    const progress = getAreaProgress(state, area);
    const rng = Math.random;
    const teamIds = dispatch.characterIds;
    const team = buildExpeditionTeam(null, teamIds);
    const lootInput: ExpeditionLootInput = { area, progress, state, team, mode: "dispatch", charAscension, hasJollyLeviathan };
    const hours = dispatch.durationHours ?? durationHours(state.traits.duration.level);
    const actionEvent = {
        kind: "actions" as const,
        amount: dispatch.actionCount ?? Math.max(1, Math.round(teamIds.length * hours)),
        bonus: 0,
    };
    runExpeditionLootHooks({ ...lootInput, rng }, actionEvent);
    const actionCount = Math.max(0, Math.round(actionEvent.amount + actionEvent.bonus));
    const bosses = area.bosses;
    // Areas with no bosses cannot roll the rare action.
    const actionPool = bosses.length > 0
        ? DISPATCH_ACTIONS
        : DISPATCH_ACTIONS.filter((entry) => entry.kind !== "rare");
    const actions: ActionLogEntry[] = [];
    let sawFish = false;

    for (let i = 0; i < actionCount; i++) {
        const characterId = teamIds[Math.floor(rng() * teamIds.length)];
        const name = characters[characterId]?.name ?? "A team member";
        const action = weightedPick(actionPool, (entry) => entry.weight, rng) ?? actionPool[0];

        // Aqua can turn the first fishing action into an encounter before the
        // action's own rewards are rolled.
        const firstFish = action.kind === "fish" && !sawFish;
        if (action.kind === "fish") sawFish = true;
        const previewEvent: Extract<ExpeditionLootEvent, { kind: "actionPreview"; }> = { kind: "actionPreview", action: action.kind, firstFish };
        runExpeditionLootHooks({ ...lootInput, rng }, previewEvent);

        // Gintoki can add an EX pull to an encounter; X can replace a normal
        // action with one.
        const resolveEvent: Extract<ExpeditionLootEvent, { kind: "actionResolve"; }> = { kind: "actionResolve", action: previewEvent.action, expulls: 0 };
        runExpeditionLootHooks({ ...lootInput, rng }, resolveEvent);

        if (resolveEvent.replaceWithExpull) {
            actions.push({
                kind: "expull",
                text: resolveEvent.text ?? `💠 **+1 <a:ex:1542903901320122368> pull**!`,
                fish: [],
                loot: [],
                chests: [],
                potions: [],
                dungeonKills: 0,
                donation: 0,
                camelot: false,
                bonusCoins: 0,
                exPulls: resolveEvent.expulls,
            });
            continue;
        };

        if (resolveEvent.action === "rare") {
            const boss = bosses[Math.floor(rng() * bosses.length)];
            // Clearing the boss's floor raises the chest chance sharply.
            const dropChance = progress >= boss.floor
                ? RARE_CHEST_CHANCE_DEFEATED
                : RARE_CHEST_CHANCE_UNDEFEATED;
            const chestEvent = { kind: "chest" as const, chance: dropChance, pool: [...bossChestPool(boss.floor)] };
            runExpeditionLootHooks({ ...lootInput, rng }, chestEvent);
            const rareChests: ItemStack[] = rollRareChests(chestEvent, rng);
            let text = pickText(
                rareChests.length > 0 ? RARE_DROP_TEXTS : RARE_MISS_TEXTS,
                {
                    name,
                    fish: [],
                    loot: rareChests,
                    areaName: area.name,
                    bossName: boss.enemy.name,
                },
                rng,
            );
            if (resolveEvent.note) text += ` ${resolveEvent.note}`;

            actions.push({
                kind: "rare",
                text,
                fish: [],
                loot: [],
                chests: rareChests,
                potions: [],
                dungeonKills: 0,
                donation: 0,
                camelot: false,
                bonusCoins: 0,
                exPulls: resolveEvent.expulls,
            });
            continue;
        };

        const fish = action.rollsFish ? rollFishWithAbilities(lootInput, rng) : [];
        const loot = action.rollsLoot ? rollLootWithAbilities(lootInput, rng) : [];
        const donationEvent = { kind: "donation" as const, amount: action.donation ? action.donation(rng) : 0 };
        if (action.donation) runExpeditionLootHooks({ ...lootInput, rng }, donationEvent);
        const donation = Math.max(0, Math.round(donationEvent.amount));

        actions.push({
            kind: action.kind,
            text: pickText(action.texts, { name, fish, loot }, rng),
            fish,
            loot,
            chests: [],
            potions: [],
            dungeonKills: action.dungeonKills ?? 0,
            donation,
            camelot: action.camelot ?? false,
            bonusCoins: action.bonusCoins ?? 0,
            exPulls: resolveEvent.expulls || undefined,
        });
    };

    // Potions are rolled per dispatch and attached to normal action lines so
    // the log shows where they came from. Boss lines keep only their chest.
    const potions = rollDispatchPotions(progress, actionCount, rng, {
        onRoll: (event) => {
            const potionEvent = {
                kind: "potion" as const,
                chance: event.chance,
                itemId: event.itemId,
                count: event.count,
            };
            runExpeditionLootHooks({ ...lootInput, rng }, potionEvent);
            event.chance = potionEvent.chance;
            event.itemId = potionEvent.itemId;
            event.count = potionEvent.count;
        },
    });
    const rewardable = actions.filter((entry) => entry.kind !== "rare" && entry.kind !== "expull");
    const targets = rewardable.length > 0 ? rewardable : actions;

    for (const stack of potions) {
        const entry = targets[Math.floor(rng() * targets.length)];
        entry.potions.push(stack);
    };

    return { actions, team };
}

/** Ranks an action by how interesting it is to read, so a long dispatch can be trimmed. */
function actionPriority(entry: ActionLogEntry): number {
    if (entry.kind === "expull") return 120;
    if (entry.kind === "rare") return entry.chests.length ? 110 : 100;
    if (entry.kind === "camelot") return 60;
    if (entry.kind === "donation") return 50;
    if (entry.chests.length) return 45;
    if (entry.loot.length) return 40;
    if (entry.potions.length) return 35;
    if (entry.fish.length) return 30;
    return 0;
}

const ACTION_TALLY_LABELS: Array<[DispatchLogKind, string]> = [
    ["fish", "🎣 fishing trips"],
    ["ruin", "🗝️ ruins scouted"],
    ["camelot", "<:LuminousPsssh:1071574041116295328> arena spars"],
    ["identify", "🔎 heroes identified"],
    ["donation", "<:guild:1580956934218195114> guild deliveries"],
    ["rare", "<a:encounter:1580958473364176936> rare encounters"],
    ["expull", "💠 <a:ex:1542903901320122368> pulls"],
];

/**
 * Keeps the most valuable narrative lines in chronological order and condenses
 * the rest into a tally. Reward totals always come from the full action list.
 */
function summarizeActions(entries: ActionLogEntry[], limit = 7): { highlights: string[]; tally: string; } {
    const picked = new Set(
        entries
            .map((entry, index) => ({ index, priority: actionPriority(entry) }))
            .sort((a, b) => b.priority - a.priority || a.index - b.index)
            .slice(0, limit)
            .map(({ index }) => index),
    );
    const highlights = entries.filter((entry, index) => picked.has(index)).map((entry) => entry.text);

    const counts = new Map<DispatchLogKind, number>();
    for (const entry of entries) counts.set(entry.kind, (counts.get(entry.kind) ?? 0) + 1);
    const tally = ACTION_TALLY_LABELS
        .filter(([kind]) => (counts.get(kind) ?? 0) > 0)
        .map(([kind, label]) => `**${counts.get(kind)}** ${label}`)
        .join(" · ");

    return { highlights, tally };
}

// ---------------------------------------------------------------------------
// Exploration
// ---------------------------------------------------------------------------

/**
 * Standard battle button IDs on purpose: shared item/enemy effects rebuild the
 * action row with these IDs, so expedition must listen for the same IDs or those
 * effects would replace the row with unhandled buttons and soft-lock the fight.
 */
const BATTLE_BUTTONS = {
    atk: "ATK",
    def: "DEF",
    ability: "ABILITY",
    skill: "SKILL",
    flee: "SKIP",
};

/** Cleared floors pay a deliberately generous lump instead of a trickle. */
const FLOOR_CLEAR_COIN_MULTIPLIER = 4;
/** Independent catch rolls for both fish and area loot on a cleared floor. */
const FLOOR_CLEAR_LOOT_ROLLS = 2;
/** Flat trait XP on top of the XP fed by the doubled resource rolls. */
const FLOOR_CLEAR_XP_BONUS = 10;
/** Resistance XP for a cleared floor (was 1). */
const FLOOR_CLEAR_RESISTANCE_XP = 5;
/** Class XP from a cleared floor: base + floor number. */
const FLOOR_CLEAR_CLASS_XP_BASE = 20;
const FLOOR_CLEAR_CLASS_XP_PER_FLOOR = 3;
/** EX pulls awarded for clearing a boss floor (every 10th floor). */
const BOSS_FLOOR_EX_PULLS = 2;

function isBossFloor(area: ExpeditionArea, floor: number): boolean {
    return area.bosses.some((entry) => entry.floor === floor);
}

interface FloorResult {
    coins: number;
    fish: ItemStack[];
    loot: ItemStack[];
    wear: number;
    waterXp: number;
    landXp: number;
    resistanceXp: number;
    /** Class XP credited for the clear, or 0 when the player has no class. */
    classXp: number;
    /** EX pulls awarded for clearing a boss floor. */
    exPulls: number;
}

interface FloorBattleOptions {
    interaction: ExpeditionInteraction;
    user: CompactUserSchema;
    area: ExpeditionArea;
    mainId: number;
    supportIds: number[];
}

/** Shared start guard so the wizard and the battle start reject the same states. */
export function assertExploreStartAllowed(user: Pick<CompactUserSchema, "expedition_attempts">, state: ExpeditionState, userId: string): void {
    if (state.wear >= MAX_WEAR) throw new ExpeditionError("Your expedition gear is worn out. Repair it before exploring.");
    if (getManualLock(userId)) throw new ExpeditionError("You are already exploring.");
    if (manualRunsRemaining(user.expedition_attempts) <= 0) throw new ExpeditionError(`You have used all **${MANUAL_RUNS_PER_DAY}** manual explorations for today.`);
}

/**
 * Persists the floor result and rolls exploration rewards. Progress and rewards only apply on a win;
 * wear always applies because the party wore their gear either way.
 */
async function completeExplorationFloor(
    userId: string,
    areaId: number,
    result: "win" | "loss" | "flee",
    teamIds: { mainId: number; supportIds: number[]; },
): Promise<FloorResult> {
    const area = getArea(areaId);
    if (!area) throw new ExpeditionError("That area no longer exists.");

    return withExpeditionAccount(userId, async (account) => {
        const { state } = account;
        // Consume the run in the same transaction that persists the result. Doing it
        // here (instead of before the battle) means validation failures, traded
        // characters and persistence errors can no longer burn a run for nothing.
        if (account.attempts <= 0) {
            throw new ExpeditionError(`You have used all **${MANUAL_RUNS_PER_DAY}** manual explorations for today.`);
        };
        account.attempts--;
        const before = getAreaProgress(state, area);
        const rng = Math.random;
        const team = buildExpeditionTeam(teamIds.mainId, teamIds.supportIds);
        const lootInput: ExpeditionLootInput = { area, progress: before, state, team, mode: "explore", charAscension: account.charAscension, hasJollyLeviathan: (account.items[872] ?? 0) > 0 };

        // Boss floors (every 10th) pay out 2 EX pulls on top of the boosted clear.
        // Replaying an already-cleared final floor keeps the same progress and must
        // never pay the boss EX pulls a second time.
        const replayingFinalFloor = before >= MAX_AREA_PROGRESS;
        const floorNumber = Math.min(MAX_AREA_PROGRESS, before + 1);
        const bossFloor = result === "win" && !replayingFinalFloor && isBossFloor(area, floorNumber);
        const exPulls = bossFloor ? BOSS_FLOOR_EX_PULLS : 0;

        // Roll every catch multiple times so a clear lands a satisfying lump of
        // fish and area loot (which also feeds the Water/Land XP below).
        const rollCatches = (roll: (input: ExpeditionLootInput, rng: () => number) => ItemStack[]): ItemStack[] => {
            const stacks: ItemStack[] = [];
            for (let rollIndex = 0; rollIndex < FLOOR_CLEAR_LOOT_ROLLS; rollIndex++) {
                stacks.push(...roll(lootInput, rng));
            };
            return mergeStacks(stacks);
        };

        let fish = result === "win" ? rollCatches(rollFishWithAbilities) : [];
        let loot = result === "win" ? rollCatches(rollLootWithAbilities) : [];
        let coins = result === "win"
            ? Math.round((25 + before * 3 + rng() * 15) * FLOOR_CLEAR_COIN_MULTIPLIER)
            : 0;

        const coinEvent = { kind: "coins" as const, amount: coins };
        runExpeditionLootHooks({ ...lootInput, rng }, coinEvent);
        coins = Math.max(0, Math.round(coinEvent.amount));

        const finalizeEvent = {
            kind: "finalize" as const,
            result,
            fish,
            loot,
            chests: [] as ItemStack[],
            potions: [] as ItemStack[],
            coins,
            donation: 0,
        };
        runExpeditionLootHooks({ ...lootInput, rng }, finalizeEvent);
        fish = finalizeEvent.fish;
        loot = finalizeEvent.loot;
        coins = Math.max(0, Math.round(finalizeEvent.coins));

        const fishCount = totalStackCount(fish);
        const lootCount = totalStackCount(loot);

        const nextItems: Record<string, number> = { ...account.items };
        applyStacks(nextItems, fish, loot);

        let waterXp = 0;
        let landXp = 0;
        let resistanceXp = 0;
        let classXp = 0;
        if (result === "win") {
            state.areaProgress[area.id] = Math.min(MAX_AREA_PROGRESS, before + 1);
            waterXp = grantTraitXp(state, "water", fishCount * WATER_XP_PER_CATCH + FLOOR_CLEAR_XP_BONUS);
            landXp = grantTraitXp(state, "land", lootCount + FLOOR_CLEAR_XP_BONUS);
            resistanceXp = grantTraitXp(state, "resistance", FLOOR_CLEAR_RESISTANCE_XP);

            // Class XP is applied atomically with the rest of the account update.
            // Expedition abilities may boost it (e.g. Pod 042 Reconnaissance).
            const classXpEvent = { kind: "classXp" as const, amount: FLOOR_CLEAR_CLASS_XP_BASE + floorNumber * FLOOR_CLEAR_CLASS_XP_PER_FLOOR };
            runExpeditionLootHooks({ ...lootInput, rng }, classXpEvent);
            classXp = Math.max(0, Math.round(classXpEvent.amount));
            if (account.class !== null) account.classXpGain = classXp;
            else classXp = 0;
        };

        if (exPulls > 0) account.expulls += exPulls;

        // Expedition abilities may reduce wear (e.g. Fern & Stark EX when paired with Frieren EX).
        const wearEvent = { kind: "wear" as const, amount: wearFromFloor(state.traits.resistance.level) };
        runExpeditionLootHooks({ ...lootInput, rng }, wearEvent);
        const wear = addWear(state, wearEvent.amount);

        account.items = nextItems;
        account.coins = coins;

        return {
            coins,
            fish,
            loot,
            wear,
            waterXp,
            landXp,
            resistanceXp,
            classXp,
            exPulls,
        };
    });
}

function resetCombatStats(target: DetailedStats, base: DetailedStats) {
    target.atk = base.atk;
    target.md = base.md;
    target.def = base.def;
    target.mr = base.mr;
    target.cd = base.cd;
    target.cr = base.cr;
    target.dodge = base.dodge;
    target.br = base.br;
    target.mg = base.mg;
}

function clampHp(stats: DetailedStats) {
    if (stats.hp > stats.maxhp) stats.hp = stats.maxhp;
    else if (stats.hp < 0) stats.hp = 0;
    else stats.hp = Math.floor(stats.hp);
}

/**
 * Interactive expedition floor. Supports the main character's normal ability and class, plus each
 * support's party ability. The battle runs on the same Avalon primitives as the dungeon/stampede.
 */
export async function runFloorBattle({ interaction, user, area, mainId, supportIds }: FloorBattleOptions): Promise<void> {
    const expedition = getExpeditionState(user);
    if (isAreaExpired(area)) throw new ExpeditionError("That area has expired.");

    const owned = new Set(await getOwnedCharacterIds(user.id, user.chars));
    if (!owned.has(mainId)) throw new ExpeditionError("You do not own the selected main character.");
    if (supportIds.length > MAX_SUPPORTS || new Set(supportIds).size !== supportIds.length || supportIds.includes(mainId) || supportIds.some((id) => !owned.has(id))) {
        throw new ExpeditionError(`Choose up to **${MAX_SUPPORTS} different** owned supports.`);
    };

    if (user.expedition_attempts <= 0) {
        throw new ExpeditionError(`You have used all **${MANUAL_RUNS_PER_DAY}** manual explorations for today.`);
    };
    const progress = getAreaProgress(expedition, area);
    const encounter = getAreaEncounter(area, progress);
    const enemy = encounter.enemy;

    const myChar = characters[mainId];
    if (!myChar) throw new ExpeditionError("That main character does not exist.");

    const supportChars = supportIds
        .map((id) => characters[id])
        .filter((char): char is charInfo => Boolean(char));
    if (supportChars.length !== supportIds.length) throw new ExpeditionError("One of the selected supports does not exist.");

    const [myStats, ...supportStats] = await Promise.all([
        getDetailedStats(mainId, user, user.dungeon_classlevels),
        ...supportIds.map((supportId) => getDetailedStats(supportId, user, user.dungeon_classlevels)),
    ]);
    myStats.thumbnail = myChar.getImage(user.premium, user.custom_skins[myChar.id], user.char_skin[myChar.id]);
    let myStatsC = { ...myStats };

    const eStats = encounter.stats;
    eStats.image = Array.isArray(enemy.image) ? enemy.image[0] : enemy.image;
    let eStatsC = { ...eStats };
    // Floor-derived enemy stats don't include these containers, but expedition enemies
    // can install replacement attacks and delay buffs (freezes expire via delayedBuffs).
    eStatsC.delayedBuffs ??= [];
    eStatsC.replaceButton ??= {};

    supportStats.forEach((stats, index) => {
        const support = supportChars[index]!;
        stats.thumbnail = support.getImage(user.premium, user.custom_skins[support.id], user.char_skin[support.id]);
    });
    const partyStatsC: DetailedStats[] = supportStats.map((stats) => ({ ...stats }));

    let buffs: Buffs = Avalon.getBuffs();
    let eBuffs: Buffs = Avalon.getBuffs();
    const notice: string[] = [];
    const matchStats: MatchStats = Avalon.getMatchStats(interaction as ChatInputCommandInteraction, { allowExecution: false });
    matchStats.partyChars = supportChars;
    matchStats.partyStats = partyStatsC;

    const myClass = myStats.class !== -1 ? classes[myStats.class] : undefined;
    const skill = myStats.class !== -1 ? _.cloneDeep(skills[myStats.class]) : undefined;
    let myAbility = getUserAbility(myChar.id, user);
    if (myStats.rune) {
        const rune = items[parseInt(myStats.rune)];
        if (rune instanceof runeInfo) {
            if (myAbility === undefined) myAbility = _.cloneDeep(rune.ability) as Ability;
            else myAbility = { ...myAbility, ..._.cloneDeep(rune.ability) };
        };
    };

    const eSkill = enemy.ability ? _.cloneDeep(enemy.ability) : undefined;

    // Apply passives
    if (eSkill) await eSkill.passive(myStatsC, eStatsC, buffs, eBuffs, myChar, enemy, matchStats, notice, new EmbedBuilder(), interaction.user, "expedition");
    if (skill && myChar.id !== 4767) await skill.passive(myStatsC, eStatsC, buffs, eBuffs, myChar, enemy, matchStats, notice, new EmbedBuilder(), interaction.user, "expedition");
    if (myAbility?.passive) await myAbility.passive(myStatsC, myStats, eStatsC, buffs, eBuffs, myChar, enemy, matchStats, notice, new EmbedBuilder(), interaction.user);
    if (myStats.weapon !== -1) await (items[myStats.weapon] as weaponInfo).buff(myStatsC, myStats, eStatsC, buffs, eBuffs, myChar, enemy, matchStats, notice, new EmbedBuilder(), interaction.user);
    if (myStats.shieldid) await (items[myStats.shieldid] as weaponInfo).buff(myStatsC, myStats, eStatsC, buffs, eBuffs, myChar, enemy, matchStats, notice, new EmbedBuilder(), interaction.user);
    if (myStats.helmet && (items?.[myStats.helmet] as armorInfo).setname === (items?.[myStats.cuirass] as armorInfo)?.setname && (items?.[myStats.helmet] as armorInfo).setname === (items?.[myStats.gloves] as armorInfo)?.setname && (items?.[myStats.helmet] as armorInfo).setname === (items?.[myStats.boots] as armorInfo)?.setname) {
        await (items?.[myStats.boots] as armorInfo)?.buff?.(myStatsC, myStats, eStatsC, buffs, eBuffs, myChar, enemy, matchStats, notice, new EmbedBuilder(), interaction.user);
    };
    if (myStats.rune) await (items[parseInt(myStats.rune)] as runeInfo)?.buff(myStatsC, myStats, eStatsC, buffs, eBuffs, myChar, enemy, matchStats, notice, new EmbedBuilder(), interaction.user);
    if (myStats.ring1) await (items[myStats.ring1] as ringInfo).getBuff(myStats.ring1info?.level)(myStatsC, myStats, eStatsC, buffs, eBuffs, myChar, enemy, matchStats, notice, new EmbedBuilder(), interaction.user);
    if (myStats.ring2) await (items[myStats.ring2] as ringInfo).getBuff(myStats.ring2info?.level)(myStatsC, myStats, eStatsC, buffs, eBuffs, myChar, enemy, matchStats, notice, new EmbedBuilder(), interaction.user);
    if (myStats.ring3) await (items[myStats.ring3] as ringInfo).getBuff(myStats.ring3info?.level)(myStatsC, myStats, eStatsC, buffs, eBuffs, myChar, enemy, matchStats, notice, new EmbedBuilder(), interaction.user);

    // Apply skill tree passives (same as boss hunt, which is also a PvE mode).
    // for (const [nodeId, level] of Object.entries(user.skill_tree ?? {})) {
    //     const node = skillTree[parseInt(nodeId)];
    //     if (!node) continue;
    //     await node.passive(level)(myStatsC, myStats, eStatsC, buffs, eBuffs, myChar, enemy, matchStats, notice, new EmbedBuilder(), interaction.user);
    // };

    // Supports: normal party abilities, with rune party abilities taking precedence like stampede.
    // Tsaritsa EX's Glory mode seals off all party members, they can't provide their support
    const partySealed = isPartySealed(myStatsC);
    for (const [index, support] of partyStatsC.entries()) {
        if (partySealed) continue;
        const ability = getUserAbility(support.id, user);
        if (!ability) continue;
        const rune = support.rune ? items[parseInt(support.rune)] as runeInfo : undefined;
        if (rune?.party) await rune.party(partyStatsC[index], myStatsC, eStatsC, buffs, eBuffs, myChar, enemy, matchStats, notice, new EmbedBuilder(), interaction.user);
        else await ability.party?.(partyStatsC[index], myStatsC, eStatsC, buffs, eBuffs, myChar, enemy, matchStats, notice, new EmbedBuilder(), interaction.user);
    };

    // Expedition abilities run after party abilities so they see the final party state.
    // They are a separate system from Tsaritsa EX's party seal.
    const expeditionTeam = buildExpeditionTeam(mainId, supportIds);
    const activeExpeditionAbilities = await runExpeditionBattleHooks({
        area,
        state: expedition,
        team: expeditionTeam,
        charAscension: user.char_ascension ?? {},
        myStats: myStatsC,
        eStats: eStatsC,
        myBuffs: buffs,
        eBuffs,
        enemy,
        matchStats,
        notice,
    });
    if (activeExpeditionAbilities.length > 0) {
        notice.push(`\n<:exped:1580956940731682990> Expedition abilities: ${activeExpeditionAbilities.map(({ ability }) => `${ability.emoji} **${ability.name}**`).join(", ")}`);
    };

    clampHp(myStatsC);
    clampHp(eStatsC);
    Avalon.applyBuffs(myStatsC, eStatsC, buffs, eBuffs, matchStats, notice);

    const battleStart = Date.now();
    const battleTimeLeft = () => Math.max(0, 120 - Math.floor((Date.now() - battleStart) / 1000));
    const isCompactEmbed = !!user.user_settings.compact_battle_embeds;
    const showEnemyStats = !!user.user_settings.display_enemy_stats;
    const battleLogLength = parseInt(user.user_settings.battle_log_length || "4") || 4;

    // Replace buttons can change mid-fight (items, abilities, delayed buffs), so the row is
    // rebuilt from the live stats instead of being frozen at battle start.
    const buildActionRow = () => new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setCustomId(BATTLE_BUTTONS.atk).setEmoji(myStatsC.replaceButton?.atk?.emoji ?? "⚔️").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId(BATTLE_BUTTONS.def).setEmoji(myStatsC.replaceButton?.def?.emoji ?? "🛡️").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId(BATTLE_BUTTONS.ability).setEmoji(myStatsC.replaceButton?.ability?.emoji ?? "✨").setStyle(ButtonStyle.Secondary).setDisabled(!myAbility?.ability && !myStatsC.replaceButton?.ability?.run),
        new ButtonBuilder().setCustomId(BATTLE_BUTTONS.skill).setEmoji(myStatsC.replaceButton?.cskill?.emoji ?? "⚜️").setStyle(ButtonStyle.Secondary).setDisabled((!skill && !myStatsC.replaceButton?.cskill?.run) || myChar.id === 4767),
        new ButtonBuilder().setCustomId(BATTLE_BUTTONS.flee).setEmoji(myStatsC.replaceButton?.skip?.emoji ?? "⏩").setStyle(ButtonStyle.Secondary),
    );
    const actionRow = buildActionRow();

    const Embed = new EmbedBuilder()
        .setColor(area.color)
        .setTitle(`${area.emoji} ${area.name} — Floor #${Math.min(MAX_AREA_PROGRESS, progress + 1)}${encounter.boss ? " (Boss)" : ""}`)
        .setThumbnail(isCompactEmbed ? (Array.isArray(enemy.image) ? enemy.image[0] : enemy.image) : myStatsC.thumbnail)
        .setImage(isCompactEmbed ? null : (Array.isArray(enemy.image) ? enemy.image[0] : enemy.image));

    const editEmbed = () => {
        Embed.setDescription(
            `${enemy.name} (**${eStatsC.hp}**/${eStatsC.maxhp}${eStatsC.hp === 0 ? "💔" : customEmojis.hp}${eStatsC.shield > 0 ? `+ **${eStatsC.shield}** ${customEmojis["shield"]}` : ""}, **${eStatsC.sm}**/${eStatsC.mana}${customEmojis.mana})\n` +
            `${Avalon.hpbar(Math.max(0, eStatsC.hp / eStatsC.maxhp), Math.max(0, eStatsC.sm / eStatsC.mana), user.hpbar)}${Avalon.statusIcon(eStatsC)}${showEnemyStats ? `\n${Avalon.padStats(eStatsC)}` : ""}\n` +
            `${myClass ? myClass.emblem : ""}${interaction.user.toString()} (**${myStatsC.hp}**/${myStatsC.maxhp}${myStatsC.hp === 0 ? "💔" : customEmojis.hp}${myStatsC.shield > 0 ? `+ **${myStatsC.shield}** ${customEmojis["shield"]}` : ""}, **${myStatsC.sm}**/${myStatsC.mana}${customEmojis.mana})\n` +
            `${Avalon.hpbar(Math.max(0, myStatsC.hp / myStatsC.maxhp), Math.max(0, myStatsC.sm / myStatsC.mana), user.hpbar)}${Avalon.statusIcon(myStatsC)}\n` +
            `${Avalon.padStats(myStatsC)}\n` +
            `-----------------------------------${notice.slice(-battleLogLength).join("")}`,
        );
        Embed.setFooter({ text: `Enemy EP: ${formatNumberWithQuotes(eStatsC.ep)} | round ${matchStats.round} | time left: ${battleTimeLeft()}s` });
    };

    editEmbed();
    const message = await interaction.editReply({ embeds: [Embed], components: [actionRow] });
    const renderer = createBattleRenderer(message, "expedition");

    const result = await new Promise<"win" | "loss" | "flee">((resolve) => {
        let finished = false;

        const atk = message.createMessageComponentCollector({ filter: (r) => r.user.id === interaction.user.id && r.customId === BATTLE_BUTTONS.atk, componentType: ComponentType.Button, time: 120000 });
        const def = message.createMessageComponentCollector({ filter: (r) => r.user.id === interaction.user.id && r.customId === BATTLE_BUTTONS.def, componentType: ComponentType.Button, time: 120000 });
        const ability = message.createMessageComponentCollector({ filter: (r) => r.user.id === interaction.user.id && r.customId === BATTLE_BUTTONS.ability, componentType: ComponentType.Button, time: 120000 });
        const cskill = message.createMessageComponentCollector({ filter: (r) => r.user.id === interaction.user.id && r.customId === BATTLE_BUTTONS.skill, componentType: ComponentType.Button, time: 120000 });
        const flee = message.createMessageComponentCollector({ filter: (r) => r.user.id === interaction.user.id && r.customId === BATTLE_BUTTONS.flee, componentType: ComponentType.Button, time: 120000 });

        matchStats.collector = { atk, def, ability, cskill, flee };

        const stopAll = () => {
            atk.stop(); def.stop(); ability.stop(); cskill.stop(); flee.stop();
        };

        const warnTooFast = createBattleSpeedWarning((warning) => interaction.followUp(warning));

        const finish = (outcome: "win" | "loss" | "flee") => {
            if (finished) return;
            finished = true;
            matchStats.ended = true;
            stopAll();
            notice.push(outcome === "win" ? `\n🎉 **${myChar.name}** cleared the floor!` : outcome === "loss" ? `\n💀 **${myChar.name}** was defeated.` : `\n🏃 **${myChar.name}** fled the battle.`);
            resolve(outcome);
        };

        // An expedition battle hook can kill the enemy on entry.
        if (eStatsC.hp <= 0) {
            finish("win");
            return;
        };

        const checkEnded = () => {
            if (finished) return;
            Avalon.checkIfEnded(
                myStatsC,
                eStatsC,
                buffs,
                eBuffs,
                matchStats,
                notice,
                interaction as ChatInputCommandInteraction,
                () => { },
                editEmbed,
                (outcome: "w" | "l") => finish(outcome === "w" ? "win" : "loss"),
            );
        };

        const render = () => {
            if (finished || matchStats.ended) return;
            editEmbed();
            renderer.request({ embeds: [Embed], components: [buildActionRow()] });
        };

        const runDelayedBuffs = (
            statsC: DetailedStats,
            statsBase: DetailedStats,
            otherC: DetailedStats,
            ownBuffs: Buffs,
            otherBuffs: Buffs,
            char: any,
            foe: any,
        ) => {
            if (!Array.isArray(statsC.delayedBuffs)) return;
            for (let i = statsC.delayedBuffs.length - 1; i >= 0; i--) {
                const delayed = statsC.delayedBuffs[i];
                if (delayed.round > matchStats.round) continue;
                delayed.run(statsC, statsBase, otherC, ownBuffs, otherBuffs, char, foe, matchStats, notice, Embed, interaction.user);
                if (delayed.last <= 1 || delayed.used >= delayed.usage) statsC.delayedBuffs.splice(i, 1);
                else delayed.decrement();
            };
        };

        const beginPlayerRound = () => {
            if (finished || matchStats.ended) return;
            // A runaway loop (delayed buffs/triggers that revive forever) must still terminate.
            if (matchStats.round >= 1000) {
                notice.push("\n⏰ Times up! The party was forced to retreat.");
                finish("loss");
                return;
            };

            matchStats.round++;
            matchStats.roundCheck = matchStats.round;
            matchStats.turn = 1;

            // Consume active mana, then reset and re-apply buffs exactly like the dungeon loop.
            Avalon.consumeActiveMana(matchStats, myStatsC, buffs, myChar, notice, Embed, myStatsC.thumbnail);
            resetCombatStats(myStatsC, myStats);
            resetCombatStats(eStatsC, eStats);
            Avalon.applyBuffs(myStatsC, eStatsC, buffs, eBuffs, matchStats, notice);
            Avalon.applyBuffs(eStatsC, eStatsC, eBuffs, buffs, matchStats, notice);
            clampHp(myStatsC);
            clampHp(eStatsC);

            runDelayedBuffs(myStatsC, myStats, eStatsC, buffs, eBuffs, myChar, enemy);
            runDelayedBuffs(eStatsC, eStats, myStatsC, eBuffs, buffs, enemy, myChar);

            checkEnded();
            if (finished) return;
            render();
        };

        const enemyTurn = async () => {
            if (finished || matchStats.ended) return;
            // An item/ability trigger can refund the player's turn by resetting `turn` to 1.
            if (matchStats.turn === 1) return;

            if (eStatsC.timeFrozen) {
                if (eStatsC.frozenMessage) notice.push(`\n✨ **${enemy.name}** ${eStatsC.frozenMessage}.`);
                beginPlayerRound();
                return;
            };

            if (eSkill && eStatsC.sm >= eSkill.cost && Math.random() < 0.3) {
                eStatsC.sm -= eSkill.cost;
                await eSkill.skill(myStatsC, eStatsC, buffs, eBuffs, myChar, enemy, matchStats, notice, Embed, interaction.user, []);
                matchStats.trigger("ABILITY", eStatsC, myStatsC, eBuffs, buffs);
            } else if (eStatsC.refuseATK) {
                let notif = `✨ **${enemy.name}** refuses to attack.`;
                if (eStatsC.refuseATKMessage) {
                    if (Array.isArray(eStatsC.refuseATKMessage)) {
                        notif = eStatsC.refuseATKMessage[Math.floor(Math.random() * eStatsC.refuseATKMessage.length)];
                    } else {
                        notif = eStatsC.refuseATKMessage;
                    };
                };
                notice.push(`\n${notif}`);
            } else if (eStatsC.replaceButton?.atk?.run) {
                eStatsC.replaceButton.atk.run(myStatsC, myStats, eStatsC, buffs, eBuffs, myChar, enemy, matchStats, notice, Embed, interaction.user);
            } else {
                dealDamage(myStatsC, eStatsC, buffs, eBuffs, matchStats, notice, `⚔️ **${enemy.name}**`, { magicDamage: true, combodmg: true, selfdmg: true, selfheal: true });
            };

            checkEnded();
            if (finished) return;
            beginPlayerRound();
        };

        const startTurn = (): boolean => {
            if (finished || matchStats.ended) return false;
            if (matchStats.turn !== 1) {
                warnTooFast();
                return false;
            };
            if (myStatsC.timeFrozen) {
                if (myStatsC.frozenMessage) notice.push(`\n✨ **${myChar.name}** ${myStatsC.frozenMessage} and can't act!`);
                matchStats.turn = 0;
                render();
                void enemyTurn();
                return false;
            };
            matchStats.turn = 0;
            return true;
        };

        atk.on("collect", () => {
            if (!startTurn()) return;
            if (myStatsC.replaceButton?.atk?.run) {
                myStatsC.replaceButton.atk.run(myStatsC, myStats, eStatsC, buffs, eBuffs, myChar, enemy, matchStats, notice, Embed, interaction.user);
            } else {
                dealDamage(eStatsC, myStatsC, eBuffs, buffs, matchStats, notice, `⚔️ **${myChar.name}**`, { magicDamage: true, combodmg: true, selfdmg: true, selfheal: true });
            };
            matchStats.actionSequence.push("ATK");
            matchStats.trigger("ATK", myStatsC, eStatsC, buffs, eBuffs);
            matchStats.trigger("action", myStatsC, eStatsC, buffs, eBuffs);
            checkEnded();
            if (finished) return;
            render();
            if (matchStats.turn === 0) void enemyTurn();
        });

        def.on("collect", () => {
            if (!startTurn()) return;
            myStatsC.attackStreak = 0;
            if (myStatsC.replaceButton?.def?.run) {
                myStatsC.replaceButton.def.run(myStatsC, myStats, eStatsC, buffs, eBuffs, myChar, enemy, matchStats, notice, Embed, interaction.user);
            } else {
                if (++matchStats.defUsed === 10) interaction.followUp({ content: `You have used DEF 10 times and won't get any ${customEmojis.def} or ${customEmojis.mr} from now on!`, ephemeral: true }).catch(() => { });
                if (matchStats.defUsed > 10) {
                    // No further DEF/MR gains after the tenth use.
                } else {
                    const adddef = 60 + Math.floor(30 * Math.random()) - ((matchStats.defUsed - 1) * 5);
                    const addmr = Math.floor((myClass ? 60 * myClass.stats.mr[0] : 60) + (30 * Math.random())) - ((matchStats.defUsed - 1) * 5);
                    buffs.def.push(new buffInfo("+", adddef, 9999));
                    buffs.mr.push(new buffInfo("+", addmr, 9999));
                    myStatsC.def += adddef;
                    myStatsC.mr += addmr;
                    notice.push(`\n🛡️ **${myChar.name}** increased DEF by **${adddef}** and MR by **${addmr}**`);
                };
                myStatsC.usedBlockRound = matchStats.round;
            };
            matchStats.actionSequence.push("DEF");
            matchStats.trigger("DEF", myStatsC, eStatsC, buffs, eBuffs);
            matchStats.trigger("action", myStatsC, eStatsC, buffs, eBuffs);
            checkEnded();
            if (finished) return;
            render();
            if (matchStats.turn === 0) void enemyTurn();
        });

        ability.on("collect", async () => {
            if (myStatsC.isAbilityBlocked) return interaction.followUp({ content: "You currently can't use your character ability.", ephemeral: true }).catch(() => { });

            // Replaced abilities take priority over the character's own ability.
            if (myStatsC.replaceButton?.ability?.run) {
                if (!startTurn()) return;
                myStatsC.attackStreak = 0;
                const response = await myStatsC.replaceButton.ability.run(myStatsC, myStats, eStatsC, buffs, eBuffs, myChar, enemy, matchStats, notice, Embed, interaction.user);
                if (response === AbilityResponse.SUCCESS) {
                    matchStats.actionSequence.push("ABILITY");
                    matchStats.trigger("ABILITY", myStatsC, eStatsC, buffs, eBuffs);
                    matchStats.trigger("action", myStatsC, eStatsC, buffs, eBuffs);
                };
                checkEnded();
                if (finished) return;
                render();
                if (matchStats.turn === 0) void enemyTurn();
                return;
            };

            if (!myAbility?.ability) return interaction.followUp({ content: "Your main character has no ability.", ephemeral: true }).catch(() => { });
            if (myAbility.used >= myAbility.usage) return interaction.followUp({ content: `You can use **${myChar.name}**'s ability only ${myAbility.usage === 1 ? "once" : `${myAbility.usage} times`} per fight.`, ephemeral: true }).catch(() => { });
            if (myAbility.cost > myStatsC.sm) return interaction.followUp({ content: `You don't have enough mana! (**${myStatsC.sm}**/${myAbility.cost}${customEmojis.mana})`, ephemeral: true }).catch(() => { });
            if (!startTurn()) return;

            myStatsC.attackStreak = 0;
            myAbility.used++;
            const response = await myAbility.ability(myStatsC, myStats, eStatsC, eStats, buffs, eBuffs, myChar, enemy, matchStats, notice, Embed, message);
            myStatsC.sm -= myAbility.cost;
            if (response === AbilityResponse.SUCCESS) {
                matchStats.actionSequence.push("ABILITY");
                matchStats.trigger("ABILITY", myStatsC, eStatsC, buffs, eBuffs);
                matchStats.trigger("action", myStatsC, eStatsC, buffs, eBuffs);
            };
            checkEnded();
            if (finished) return;
            render();
            if (matchStats.turn === 0) void enemyTurn();
        });

        cskill.on("collect", async () => {
            // Replaced class actions take priority over the character's own class skill.
            if (myStatsC.replaceButton?.cskill?.run) {
                if (!startTurn()) return;
                myStatsC.attackStreak = 0;
                const response = await myStatsC.replaceButton.cskill.run(myStatsC, myStats, eStatsC, buffs, eBuffs, myChar, enemy, matchStats, notice, Embed, interaction.user);
                if (response === AbilityResponse.SUCCESS) {
                    matchStats.actionSequence.push("CSKILL");
                    matchStats.trigger("CSKILL", myStatsC, eStatsC, buffs, eBuffs);
                    matchStats.trigger("action", myStatsC, eStatsC, buffs, eBuffs);
                };
                checkEnded();
                if (finished) return;
                render();
                if (matchStats.turn === 0) void enemyTurn();
                return;
            };

            if (!skill) return interaction.followUp({ content: "Your main character has no class skill.", ephemeral: true }).catch(() => { });
            if (myChar.id === 4767) return interaction.followUp({ content: "Asta can't use any abilities.", ephemeral: true }).catch(() => { });
            if (skill.cost > myStatsC.sm) return interaction.followUp({ content: `You don't have enough mana! (**${myStatsC.sm}**/${skill.cost}${customEmojis.mana})`, ephemeral: true }).catch(() => { });
            if (!startTurn()) return;
            myStatsC.sm -= skill.cost;
            myStatsC.attackStreak = 0;
            const response = await skill.skill(myStatsC, eStatsC, buffs, eBuffs, myChar, enemy, matchStats, notice, Embed, interaction.user, [...owned]);
            if (response === AbilityResponse.SUCCESS) {
                matchStats.actionSequence.push("CSKILL");
                matchStats.trigger("CSKILL", myStatsC, eStatsC, buffs, eBuffs);
                matchStats.trigger("action", myStatsC, eStatsC, buffs, eBuffs);
            };
            checkEnded();
            if (finished) return;
            render();
            if (matchStats.turn === 0) void enemyTurn();
        });

        flee.on("collect", () => {
            if (matchStats.turn !== 1 || finished) return warnTooFast();
            finish("flee");
        });

        atk.on("end", (_collected, reason) => {
            if (finished) return;
            if (reason === "time") {
                notice.push("\n⏰ The expedition party ran out of time.");
                finish("loss");
                return;
            };
            // A deleted message ends the collectors without a result; resolve so the run is
            // persisted and the in-memory manual lock is released instead of leaking.
            if (reason === "messageDelete" || reason === "channelDelete" || reason === "guildDelete") {
                finish("flee");
            };
        });
    });

    const outcome = await completeExplorationFloor(user.id, area.id, result, { mainId, supportIds });
    interaction.client.userCache.delete(user.id);
    const resultLines = result === "win"
        ? [
            `**Rewards**`,
            `> <:coins:1030580480782893197> **${outcome.coins.toLocaleString()}** coins`,
            `> 🎣 ${formatStackList(outcome.fish, "*Nothing.*", "🐟", ", ")}`,
            `> 🥾 ${formatStackList(outcome.loot, "*Nothing.*", "•", ", ")}`,
            `> **Trait XP** 🎣 +${outcome.waterXp} · 🥾 +${outcome.landXp} · 🛡️ +${outcome.resistanceXp}`,
            ...(outcome.classXp > 0 ? [`> **Class XP** +${outcome.classXp.toLocaleString()}`] : []),
            ...(outcome.exPulls > 0 ? [`> <a:ex:1542903901320122368> **+${outcome.exPulls} EX pulls** — boss floor #${progress + 1}!`] : []),
            `> **Wear** +${formatWear(outcome.wear)}`,
        ]
        : [
            result === "loss" ? "Your party was carried back to camp. The run is spent." : "You retreated before the floor was cleared. The run is spent.",
            `> **Wear** +${formatWear(outcome.wear)}`,
        ];

    // Leave the battle message as a finished log (like the dungeon) and post the
    // results as their own message, so the back button is not tied to the fight.
    editEmbed();
    await renderer.finish({ embeds: [Embed], components: [] });

    const resultEmbed = explorationResultEmbed(area, progress, result, resultLines);
    const resultComponents = [new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setCustomId(expeditionButton("back", user.id)).setLabel("Back to Expedition").setStyle(ButtonStyle.Primary),
    )];

    if (interaction.channel?.isSendable()) {
        try {
            await interaction.channel.send({ embeds: [resultEmbed], components: resultComponents });
        } catch (error) {
            // Falling back keeps the result visible even if the channel rejects new messages.
            console.error(`ERROR expedition result message failed for user ${user.id}:`, error);
            await interaction.editReply({ embeds: [resultEmbed], components: resultComponents }).catch(() => { });
        };
    } else {
        await interaction.editReply({ embeds: [resultEmbed], components: resultComponents }).catch(() => { });
    };
}

function explorationResultEmbed(area: ExpeditionArea, progress: number, result: "win" | "loss" | "flee", lines: string[]): EmbedBuilder {
    const shown = result === "win" ? Math.min(MAX_AREA_PROGRESS, progress + 1) : progress;
    const title = result === "win" ? "🏆 Expedition cleared!" : result === "loss" ? "💀 Expedition failed..." : "🏃 Expedition Abandoned";
    return new EmbedBuilder()
        .setColor(result === "win" ? 0x75d18b : result === "loss" ? 0xb04a4a : 0x8c8c8c)
        .setTitle(title)
        .setDescription([
            `${area.emoji} **${area.name}** · Floor #${Math.min(MAX_AREA_PROGRESS, progress + 1)}`,
            `**Progress**${progressBar(shown, MAX_AREA_PROGRESS)} **${shown}/${MAX_AREA_PROGRESS}**`,
            "",
            ...lines,
        ].join("\n"));
}
