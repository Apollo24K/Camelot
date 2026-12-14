import { CompactUserSchema, ExpeditionState, ExpeditionTrait, ItemRarity, ItemType } from "../../types";
import { itemInfo, items } from "../items";
import { LEVIATHAN_EVENT_FISH_IDS } from "../leviathanStory";
import { areaLootPool, ExpeditionArea } from "./areas";
import { EXPEDITION_TRAITS, ExpeditionError, MAX_AREA_PROGRESS, MAX_TRAIT_LEVEL, TRAIT_NAMES } from "./core";
import { isTraitReady, levelUpCost, repairCost, xpForNext } from "./traits";
import { withExpeditionAccount } from "./state";

// ---------------------------------------------------------------------------
// Trait level-up materials
// ---------------------------------------------------------------------------

const GRADE_POINTS: Record<ItemRarity, number> = {
    normal: 1,
    special: 3,
    rare: 9,
    unique: 27,
    legendary: 81,
    mythical: 243,
    genesis: 729,
};

const MAX_ITEM_POINTS = Math.max(...Object.values(GRADE_POINTS));
/**
 * The cost curve tops out at ~158k points, so the exact planner covers every
 * level. This guard only exists in case the curve is retuned far higher.
 */
const MAX_EXACT_REQUIRED = 500_000;

/** Thrown when the inventory changed between the plan preview and the confirmation. */
export class ExpeditionStalePlanError extends ExpeditionError { }

const TRAIT_ITEM_TYPES: Record<ExpeditionTrait, ItemType[]> = {
    duration: ["crafting material", "levelup material"],
    water: ["fish"],
    land: ["levelup material"],
    resistance: ["ascension material"],
};

interface EligibleItem {
    itemId: number;
    name: string;
    emoji: string;
    grade: ItemRarity;
    points: number;
    count: number;
}

/** Every eligible, unlocked stack in the user's inventory, lowest grade first. */
function eligibleItems(user: Pick<CompactUserSchema, "items" | "itemlock">, trait: ExpeditionTrait): EligibleItem[] {
    const allowed = new Set<ItemType>(TRAIT_ITEM_TYPES[trait]);
    const locked = new Set(user.itemlock ?? []);
    const result: EligibleItem[] = [];

    for (const [key, rawCount] of Object.entries(user.items ?? {})) {
        const count = Math.floor(Number(rawCount) || 0);
        if (count <= 0) continue;
        const itemId = Number(key);
        if (!Number.isInteger(itemId) || itemId < 0 || locked.has(key)) continue;

        const item = items[itemId];
        if (!(item instanceof itemInfo) || !allowed.has(item.type)) continue;

        result.push({
            itemId,
            name: item.name,
            emoji: item.emoji,
            grade: item.grade,
            points: GRADE_POINTS[item.grade],
            count,
        });
    };

    return result.sort((a, b) => a.points - b.points || a.itemId - b.itemId);
}

/** Total eligible points for every trait in a single inventory pass. */
export function eligiblePointsByTrait(user: Pick<CompactUserSchema, "items" | "itemlock">): Record<ExpeditionTrait, number> {
    const totals: Record<ExpeditionTrait, number> = { duration: 0, water: 0, land: 0, resistance: 0 };
    const allowed = new Map<ExpeditionTrait, Set<ItemType>>();
    for (const trait of EXPEDITION_TRAITS) allowed.set(trait, new Set(TRAIT_ITEM_TYPES[trait]));
    const locked = new Set(user.itemlock ?? []);

    for (const [key, rawCount] of Object.entries(user.items ?? {})) {
        const count = Math.floor(Number(rawCount) || 0);
        if (count <= 0) continue;
        const itemId = Number(key);
        if (!Number.isInteger(itemId) || itemId < 0 || locked.has(key)) continue;

        const item = items[itemId];
        if (!(item instanceof itemInfo)) continue;

        const points = GRADE_POINTS[item.grade] * count;
        for (const trait of EXPEDITION_TRAITS) {
            if (allowed.get(trait)?.has(item.type)) totals[trait] += points;
        };
    };
    return totals;
}

export interface LevelUpPlanItem {
    itemId: number;
    name: string;
    emoji: string;
    count: number;
    points: number;
}

export interface LevelUpPlan {
    ok: true;
    trait: ExpeditionTrait;
    currentLevel: number;
    targetLevel: number;
    required: number;
    points: number;
    overshoot: number;
    items: LevelUpPlanItem[];
}

export interface LevelUpPlanError {
    ok: false;
    trait: ExpeditionTrait;
    reason: "max_level" | "not_ready" | "not_enough_points";
    required?: number;
    points?: number;
}

interface PlanSelection {
    total: number;
    counts: Map<number, number>;
}

interface PlanBundle {
    /** Total points carried by this bundle. */
    points: number;
    /** Points per single item in the bundle's rarity group. */
    gradePoints: number;
    units: number;
}

/**
 * Bounded 0/1 knapsack over binary-split rarity groups. It returns the reachable
 * total closest to (and at least) the requirement, so the player wastes as few
 * points as possible instead of overshooting with a single high-grade item.
 * Items of the same rarity are interchangeable for points, which keeps the DP
 * bounded no matter how many distinct stacks the inventory holds.
 */
function exactPlan(eligible: EligibleItem[], required: number): PlanSelection | undefined {
    const maxTotal = required + MAX_ITEM_POINTS;
    const byGrade = new Map<number, EligibleItem[]>();
    for (const item of eligible) {
        const group = byGrade.get(item.points);
        if (group) group.push(item);
        else byGrade.set(item.points, [item]);
    };

    const bundles: PlanBundle[] = [];
    for (const [gradePoints, group] of byGrade) {
        const totalUnits = group.reduce((sum, item) => sum + item.count, 0);
        let remaining = Math.min(totalUnits, Math.ceil(maxTotal / gradePoints));
        for (let size = 1; remaining > 0; size *= 2) {
            const units = Math.min(size, remaining);
            bundles.push({ points: units * gradePoints, gradePoints, units });
            remaining -= units;
        };
    };

    const reachable = new Uint8Array(maxTotal + 1);
    const from = new Int32Array(maxTotal + 1).fill(-1);
    const bundleAt = new Int32Array(maxTotal + 1).fill(-1);
    reachable[0] = 1;

    for (let bundleIndex = 0; bundleIndex < bundles.length; bundleIndex++) {
        const { points } = bundles[bundleIndex];
        if (points <= 0) continue;
        // Descending totals guarantee each bundle is used at most once on a path.
        for (let total = maxTotal - points; total >= 0; total--) {
            if (!reachable[total] || reachable[total + points]) continue;
            reachable[total + points] = 1;
            from[total + points] = total;
            bundleAt[total + points] = bundleIndex;
        };
    };

    let best = -1;
    for (let total = required; total <= maxTotal; total++) {
        if (reachable[total]) {
            best = total;
            break;
        };
    };
    if (best < 0) return undefined;

    const unitsByGrade = new Map<number, number>();
    let cursor = best;
    while (cursor > 0) {
        const bundleIndex = bundleAt[cursor];
        if (bundleIndex < 0) return undefined;
        const bundle = bundles[bundleIndex];
        unitsByGrade.set(bundle.gradePoints, (unitsByGrade.get(bundle.gradePoints) ?? 0) + bundle.units);
        cursor = from[cursor];
    };

    // Spread each rarity's chosen units across its stacks deterministically.
    const counts = new Map<number, number>();
    for (const [gradePoints, units] of unitsByGrade) {
        let remaining = units;
        const group = [...(byGrade.get(gradePoints) ?? [])].sort((a, b) => a.itemId - b.itemId);
        for (const item of group) {
            if (remaining <= 0) break;
            const take = Math.min(item.count, remaining);
            counts.set(item.itemId, take);
            remaining -= take;
        };
        if (remaining > 0) return undefined;
    };
    return { total: best, counts };
}

/** Safety fallback if a future cost curve outgrows the exact planner. */
function greedyPlan(eligible: EligibleItem[], required: number): PlanSelection | undefined {
    const counts = new Map<number, number>();
    let total = 0;

    // Eligible items are sorted lowest grade first; spend the highest grades first
    // so the fallback lands close to the requirement instead of overshooting badly.
    for (let index = eligible.length - 1; index >= 0 && total < required; index--) {
        const item = eligible[index];
        const units = Math.min(item.count, Math.floor((required - total) / item.points));
        if (units <= 0) continue;
        counts.set(item.itemId, units);
        total += units * item.points;
    };

    if (total < required) {
        for (const item of eligible) {
            const missing = required - total;
            const units = Math.min(item.count - (counts.get(item.itemId) ?? 0), Math.ceil(missing / item.points));
            if (units <= 0) continue;
            counts.set(item.itemId, (counts.get(item.itemId) ?? 0) + units);
            total += units * item.points;
            break;
        };
    };

    return total >= required ? { total, counts } : undefined;
}

/**
 * Exact 0/1 knapsack for every current level. The cost curve is small enough
 * that the bounded DP handles the maximum requirement, so there is no level
 * where the planner silently switches to a worse strategy.
 */
function planSelection(eligible: EligibleItem[], required: number): PlanSelection | undefined {
    return required > MAX_EXACT_REQUIRED
        ? greedyPlan(eligible, required)
        : exactPlan(eligible, required);
}

export function planLevelUp(user: Pick<CompactUserSchema, "items" | "itemlock" | "expedition_state">, trait: ExpeditionTrait): LevelUpPlan | LevelUpPlanError {
    const state = user.expedition_state;
    const info = state.traits[trait];
    const required = levelUpCost(info.level, trait);
    if (required === null) return { ok: false, trait, reason: "max_level" };
    if (!isTraitReady(info)) return { ok: false, trait, reason: "not_ready", required };

    const eligible = eligibleItems(user, trait);
    const totalAvailable = eligible.reduce((total, item) => total + item.points * item.count, 0);
    if (totalAvailable < required) {
        return {
            ok: false,
            trait,
            reason: "not_enough_points",
            required,
            points: totalAvailable,
        };
    };

    const selection = planSelection(eligible, required);
    if (!selection) {
        return {
            ok: false,
            trait,
            reason: "not_enough_points",
            required,
            points: totalAvailable,
        };
    };

    const itemsById = new Map(eligible.map((item) => [item.itemId, item]));
    const items = [...selection.counts.entries()]
        .map(([itemId, count]) => {
            const item = itemsById.get(itemId);
            if (!item) return undefined;
            return {
                itemId,
                name: item.name,
                emoji: item.emoji,
                count,
                points: count * item.points,
            };
        })
        .filter((entry): entry is LevelUpPlanItem => entry !== undefined)
        .sort((a, b) => a.points - b.points || a.itemId - b.itemId);

    return {
        ok: true,
        trait,
        currentLevel: info.level,
        targetLevel: info.level + 1,
        required,
        points: selection.total,
        overshoot: selection.total - required,
        items,
    };
}

/** Short, stable fingerprint of a plan's item selection for the confirmation button. */
export function planSignature(items: Pick<LevelUpPlanItem, "itemId" | "count">[]): string {
    let hash = 0x811c9dc5;
    for (const entry of items) {
        const text = `${entry.itemId}:${entry.count};`;
        for (let index = 0; index < text.length; index++) {
            hash ^= text.charCodeAt(index);
            hash = Math.imul(hash, 0x01000193);
        };
    };
    return (hash >>> 0).toString(36);
}

export function levelUpErrorMessage(plan: LevelUpPlanError): string {
    const name = TRAIT_NAMES[plan.trait];
    if (plan.reason === "max_level") return `**${name}** is already at the maximum level.`;
    if (plan.reason === "not_ready") return `**${name}** does not have a full XP bar yet.`;
    return `Not enough category materials to level up **${name}** (needs **${plan.required}** points, you have **${plan.points}**).`;
}

/** Mutates a copy of the item map according to a plan. */
function spendPlan(itemsMap: Record<string, number>, plan: LevelUpPlan): Record<string, number> {
    const next = { ...itemsMap };
    for (const entry of plan.items) {
        const key = String(entry.itemId);
        const remaining = (next[key] ?? 0) - entry.count;
        if (remaining > 0) next[key] = remaining;
        else delete next[key];
    };
    return next;
}

/** Spends lock-safe category materials and raises one trait level in a single transaction. */
export async function levelUpTrait(userId: string, trait: ExpeditionTrait, expectedSignature?: string): Promise<{ plan: LevelUpPlan; state: ExpeditionState; items: Record<string, number>; }> {
    return withExpeditionAccount(userId, async (account) => {
        const plan = planLevelUp({ items: account.items, itemlock: account.itemlock, expedition_state: account.state }, trait);
        if (!plan.ok) throw new ExpeditionError(levelUpErrorMessage(plan));
        if (expectedSignature && planSignature(plan.items) !== expectedSignature) {
            throw new ExpeditionStalePlanError("Your materials changed since the preview. Review the updated level-up plan.");
        };

        account.items = spendPlan(account.items, plan);
        const info = account.state.traits[trait];
        info.xp = Math.max(0, info.xp - xpForNext(info.level));
        info.level++;
        if (info.level >= MAX_TRAIT_LEVEL) info.xp = 0;

        return { plan, state: account.state, items: account.items };
    });
}

const BRONZE_ITEM_ID = "33";
const IRON_ITEM_ID = "34";
const GOLD_ITEM_ID = "35";

/** Repairs all account-wide expedition wear with Bronze (33), Iron (34) and Gold (35). */
export async function repairExpeditionGear(userId: string): Promise<{ bronze: number; iron: number; gold: number; state: ExpeditionState; items: Record<string, number>; }> {
    return withExpeditionAccount(userId, async (account) => {
        const { state } = account;
        if (state.wear <= 0) throw new ExpeditionError("Your expedition gear is not worn.");

        const cost = repairCost(state.wear);
        const currentItems: Record<string, number> = { ...account.items };
        const requirements: Array<[string, string, number]> = [
            [BRONZE_ITEM_ID, "Bronze", cost.bronze],
            [IRON_ITEM_ID, "Iron", cost.iron],
            [GOLD_ITEM_ID, "Gold", cost.gold],
        ];

        for (const [itemId, label, amount] of requirements) {
            if ((currentItems[itemId] ?? 0) < amount) throw new ExpeditionError(`You need **${amount}** ${label} to repair.`);
        };

        for (const [itemId, , amount] of requirements) {
            currentItems[itemId] = (currentItems[itemId] ?? 0) - amount;
            if (currentItems[itemId] <= 0) delete currentItems[itemId];
        };
        state.wear = 0;
        account.items = currentItems;

        return { ...cost, state, items: currentItems };
    });
}

// ---------------------------------------------------------------------------
// Rewards
// ---------------------------------------------------------------------------

const RARITY_ORDER: ItemRarity[] = ["normal", "special", "rare", "unique", "legendary", "mythical", "genesis"];

const FISH_WEIGHT: Record<ItemRarity, number> = {
    normal: 60,
    special: 24,
    rare: 9,
    unique: 3.5,
    legendary: 1.2,
    mythical: 0.25,
    genesis: 0.05,
};

export interface ItemStack {
    itemId: number;
    count: number;
};

/** Class XP granted by each instant XP potion. */
export const XP_POTION_CLASS_XP: Record<number, number> = {
    782: 800,
    783: 2400,
    784: 8000,
};

const POTION_ROLL_BASE = 0.55;
const POTION_ROLL_SCALE = 0.35;
const MAX_DISPATCH_ROLLS = 8;

/** Number of potion rolls a dispatch earns from its action count. */
function dispatchRollCount(actionCount: number): number {
    return Math.min(MAX_DISPATCH_ROLLS, 1 + Math.floor(actionCount / 24));
}

/** One potion drop and its quantity, scaled by area progress. */
function rollPotionDrop(progress: number, rng: () => number): [number, number] {
    if (progress < 20) return [782, 1];
    if (progress < 40) return [rng() < 0.7 ? 782 : 783, 1];
    if (progress < 50) return [rng() < 0.65 ? 783 : 784, rng() < 0.5 ? 2 : 1];
    return [rng() < 0.7 ? 784 : 783, rng() < 0.5 ? 2 : 1];
}

export interface DispatchPotionRollEvent {
    chance: number;
    itemId?: number;
    count?: number;
}

export interface DispatchPotionRollOptions {
    /** Overrides the progress-based chance for every roll. */
    chance?: number;
    /** Called before each roll; mutate the event to alter chance or force a drop. */
    onRoll?: (event: DispatchPotionRollEvent) => void;
}

/** Instant XP potions earned by regular dispatch actions at the given area progress. */
export function rollDispatchPotions(
    progress: number,
    actionCount: number,
    rng: () => number,
    options: DispatchPotionRollOptions = {},
): ItemStack[] {
    const rolls = dispatchRollCount(actionCount);
    const baseChance = options.chance ?? (POTION_ROLL_BASE + POTION_ROLL_SCALE * (progress / MAX_AREA_PROGRESS));
    const stacks = new Map<number, number>();

    for (let i = 0; i < rolls; i++) {
        const event: DispatchPotionRollEvent = { chance: baseChance };
        options.onRoll?.(event);

        const chance = Math.max(0, Math.min(1, event.chance));
        if (rng() >= chance) continue;

        const [rolledItemId, rolledCount] = rollPotionDrop(progress, rng);
        const itemId = event.itemId ?? rolledItemId;
        const count = event.count ?? rolledCount;
        stacks.set(itemId, (stacks.get(itemId) ?? 0) + count);
    };
    return [...stacks.entries()].map(([itemId, count]) => ({ itemId, count }));
}

function addStack(map: Record<string, number>, itemId: number, count: number) {
    if (count <= 0) return;
    const key = String(itemId);
    map[key] = (map[key] ?? 0) + count;
};

/** Adds one or more stack lists to an inventory map. */
export function applyStacks(map: Record<string, number>, ...groups: ItemStack[][]): void {
    for (const group of groups) {
        for (const stack of group) addStack(map, stack.itemId, stack.count);
    };
};

export function isRareOrHigher(itemId: number): boolean {
    const item = items[itemId];
    if (!(item instanceof itemInfo)) return false;
    return RARITY_ORDER.indexOf(item.grade) >= RARITY_ORDER.indexOf("rare");
};

export function weightedPick<T>(entries: T[], weight: (entry: T) => number, rng: () => number): T | undefined {
    const total = entries.reduce((sum, entry) => sum + Math.max(0, weight(entry)), 0);
    if (total <= 0) return entries[Math.floor(rng() * entries.length)];
    let roll = rng() * total;
    for (const entry of entries) {
        roll -= Math.max(0, weight(entry));
        if (roll <= 0) return entry;
    };
    return entries[entries.length - 1];
};

interface WeightedItem {
    itemId: number;
    weight: number;
    grade: ItemRarity;
};

function withRarityBias(bias: number): (entry: WeightedItem) => number {
    return (entry: WeightedItem) => {
        const index = Math.max(0, RARITY_ORDER.indexOf(entry.grade));
        return entry.weight * (1 + bias * index);
    };
};

/** Story-only Genesis reward; never part of any expedition catch. */
const JOLLY_LEVIATHAN_ID = 872;
const LEVIATHAN_EVENT_FISH_ID_SET = new Set<number>(LEVIATHAN_EVENT_FISH_IDS);

const FISH_ITEMS: WeightedItem[] = Object.entries(items)
    .map(([key, item]) => ({ itemId: Number(key), item }))
    .filter((entry) => Number.isInteger(entry.itemId) && entry.item instanceof itemInfo && entry.item.type === "fish")
    .filter((entry) => entry.itemId !== JOLLY_LEVIATHAN_ID)
    .map((entry) => ({
        itemId: entry.itemId,
        weight: FISH_WEIGHT[(entry.item as itemInfo).grade],
        grade: (entry.item as itemInfo).grade,
    }));

function rollFishItem(
    minGrade: ItemRarity | undefined,
    rarityBias: number,
    rng: () => number,
    excludeEventFish = false,
): number | undefined {
    const minimum = minGrade ? RARITY_ORDER.indexOf(minGrade) : 0;
    const pool = FISH_ITEMS.filter((entry) => RARITY_ORDER.indexOf(entry.grade) >= minimum
        && !(excludeEventFish && LEVIATHAN_EVENT_FISH_ID_SET.has(entry.itemId)));
    return weightedPick(pool, withRarityBias(rarityBias), rng)?.itemId;
};

function rollAreaItem(area: ExpeditionArea, progress: number, rarityBias: number, rng: () => number): number | undefined {
    const entries: WeightedItem[] = areaLootPool(area, progress)
        .map((entry) => {
            const item = items[entry.itemId];
            return {
                itemId: entry.itemId,
                weight: entry.weight ?? 1,
                grade: item instanceof itemInfo ? item.grade : "normal" as ItemRarity,
            };
        });
    return weightedPick(entries, withRarityBias(rarityBias), rng)?.itemId;
};

function collectStacks(amount: number, rollItem: () => number | undefined): ItemStack[] {
    const stacks = new Map<number, number>();
    for (let i = 0; i < amount; i++) {
        const itemId = rollItem();
        if (itemId === undefined) continue;
        stacks.set(itemId, (stacks.get(itemId) ?? 0) + 1);
    };
    return [...stacks.entries()].map(([itemId, count]) => ({ itemId, count }));
}

/** Whole items plus a fractional chance of one extra, preserving the expected yield. */
function rollCount(amount: number, rng: () => number): number {
    const whole = Math.floor(amount);
    return whole + (rng() < amount - whole ? 1 : 0);
}

export interface CatchRollParams {
    /** Probability of any catch, 0..1. */
    chance: number;
    /** Expected number of items, including a fractional chance for one more. */
    amount: number;
    /** Additive rarity bias; 0 is the trait's normal value. */
    rarityBias: number;
    /** Fish rarer than this grade are excluded from the pool. */
    minGrade?: ItemRarity;
    /** When true, the three Leviathan event fish are excluded from the pool. */
    excludeEventFish?: boolean;
}

export function rollFishCatch(params: CatchRollParams, rng: () => number): ItemStack[] {
    if (rng() >= Math.max(0, Math.min(1, params.chance))) return [];
    return collectStacks(rollCount(Math.max(0, params.amount), rng), () => rollFishItem(params.minGrade, params.rarityBias, rng, params.excludeEventFish));
}

/** Rolls the Land trait against an area loot pool. */
export function rollLootCatch(area: ExpeditionArea, progress: number, params: CatchRollParams, rng: () => number): ItemStack[] {
    if (rng() >= Math.max(0, Math.min(1, params.chance))) return [];
    return collectStacks(rollCount(Math.max(0, params.amount), rng), () => rollAreaItem(area, progress, params.rarityBias, rng));
}

export function mergeStacks(stacks: ItemStack[]): ItemStack[] {
    const merged = new Map<number, number>();
    for (const stack of stacks) merged.set(stack.itemId, (merged.get(stack.itemId) ?? 0) + stack.count);
    return [...merged.entries()].map(([itemId, count]) => ({ itemId, count }));
};

export function totalStackCount(stacks: ItemStack[]): number {
    return stacks.reduce((total, stack) => total + stack.count, 0);
};

// ---------------------------------------------------------------------------
// Formatters shared by expedition views and run results
// ---------------------------------------------------------------------------

const BAR_EMOJIS = {
    left: "<:bar_l:942597277606895707>",
    leftFull: "<:bar_ld:943133923674820608>",
    leftEmpty: "<:bar_lh:942597277548171355>",
    middle: "<:bar:942597277854359632>",
    middleFull: "<:bar_d:943133923007930379>",
    middleEmpty: "<:bar_h:942597277665599499>",
    right: "<:bar_rh:942597277627863081>",
    rightFull: "<:bar_rd:943133923490299965>",
} as const;

/** Emoji bar matching the achievements/quests progress bar (1 cap + 13 segments + 1 cap). */
export function progressBar(current: number, max: number, sep: string = "\n"): string {
    const ratio = max <= 0 ? 0 : Math.max(0, Math.min(1, current / max));
    if (ratio >= 1) return `${sep}${BAR_EMOJIS.leftFull}${BAR_EMOJIS.middleFull.repeat(13)}${BAR_EMOJIS.rightFull}`;
    if (ratio <= 0) return `${sep}${BAR_EMOJIS.leftEmpty}${BAR_EMOJIS.middleEmpty.repeat(13)}${BAR_EMOJIS.right}`;
    const filled = Math.min(13, Math.floor(ratio * 14));
    return `${sep}${BAR_EMOJIS.left}${BAR_EMOJIS.middle.repeat(filled)}${BAR_EMOJIS.middleEmpty.repeat(13 - filled)}${BAR_EMOJIS.right}`;
}

/** One line per stack, using the item emoji/name when available. */
export function formatStackList(stacks: ItemStack[], empty: string, fallbackEmoji: string = "•", separator: string = ", "): string {
    if (!stacks.length) return empty;
    return stacks.map((stack) => {
        const item = items[stack.itemId];
        return `${item?.emoji ?? fallbackEmoji} ×${stack.count}`;
    }).join(separator);
}

/** Compact inline summary used inside action log sentences. */
export function formatStackSummary(stacks: ItemStack[]): string {
    return stacks.map((stack) => {
        const item = items[stack.itemId];
        return `**${stack.count}×** ${item?.name ?? `#${stack.itemId}`}`;
    }).join(", ");
}
