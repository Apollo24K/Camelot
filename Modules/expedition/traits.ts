import { ExpeditionState, ExpeditionTrait, ExpeditionTraitState } from "../../types";
import { MAX_TRAIT_LEVEL, MAX_WEAR, TRAIT_SOFT_CAP } from "./core";

// ---------------------------------------------------------------------------
// Trait progression
// ---------------------------------------------------------------------------

export function xpForNext(level: number): number {
    if (level >= MAX_TRAIT_LEVEL) return 0;
    if (level < TRAIT_SOFT_CAP) return 30 + 15 * level;
    return Math.round((30 + 15 * TRAIT_SOFT_CAP) * ((level + 1) / (TRAIT_SOFT_CAP + 1)) ** XP_TAIL_EXPONENT);
}

export function isTraitReady(trait: ExpeditionTraitState): boolean {
    return trait.level < MAX_TRAIT_LEVEL && trait.xp >= xpForNext(trait.level);
}

export function hasReadyTrait(state: ExpeditionState): boolean {
    return Object.values(state.traits).some(isTraitReady);
}

/** Points required to advance from `level` to `level + 1` before the per-trait multiplier. */
const LEVEL_UP_BASE = 5;
const LEVEL_UP_EXPONENT = 1.5;
/** Above the soft cap the cost curve keeps rising, just far more gently. */
const LEVEL_UP_TAIL_EXPONENT = 0.85;
/** The XP bar flattens harder than costs above the soft cap, since XP income is capped too. */
const XP_TAIL_EXPONENT = 0.45;

/**
 * Water is paid in fish, which are slower to acquire than the other categories,
 * so its levels cost less than the same level on another trait.
 */
const TRAIT_COST_MULTIPLIER: Record<ExpeditionTrait, number> = {
    duration: 1,
    water: 0.5,
    land: 1,
    resistance: 1,
};

/** Water XP awarded per fish caught. Two marks the same catch as both XP and material. */
export const WATER_XP_PER_CATCH = 2;

/**
 * Points required to advance from `level` to `level + 1`.
 * One continuous curve: 5 at level 0, ~158k at level 999 (half that for Water).
 * Above TRAIT_SOFT_CAP the tail is rebased on the knee value with a gentler
 * exponent, so late levels stay slow but attainable instead of runaway.
 */
export function levelUpCost(level: number, trait?: ExpeditionTrait): number | null {
    if (level >= MAX_TRAIT_LEVEL) return null;
    const base = level < TRAIT_SOFT_CAP
        ? LEVEL_UP_BASE * (level + 1) ** LEVEL_UP_EXPONENT
        : (LEVEL_UP_BASE * (TRAIT_SOFT_CAP + 1) ** LEVEL_UP_EXPONENT)
            * ((level + 1) / (TRAIT_SOFT_CAP + 1)) ** LEVEL_UP_TAIL_EXPONENT;
    return Math.round(base * (trait ? TRAIT_COST_MULTIPLIER[trait] : 1));
}

export function addTraitXp(state: ExpeditionState, trait: ExpeditionTrait, amount: number): number {
    if (amount <= 0) return 0;
    const info = state.traits[trait];
    if (info.level >= MAX_TRAIT_LEVEL) return 0;
    info.xp += amount;
    return amount;
}

/** Directly sets a trait level for test/admin tooling and starts its XP bar over. */
export function setTraitLevel(state: ExpeditionState, trait: ExpeditionTrait, level: number): void {
    const info = state.traits[trait];
    info.level = level;
    info.xp = 0;
}

/**
 * Trait XP scaled by how far that trait is already trained: 1x at level 0 up to
 * 2x at the cap. Required because raw XP income is capped by the daily/dispatch
 * economy, so without this every soft-capped trait would still be a pure wall.
 */
export function grantTraitXp(state: ExpeditionState, trait: ExpeditionTrait, amount: number): number {
    const info = state.traits[trait];
    return addTraitXp(state, trait, Math.round(amount * (1 + traitProgress(info.level))));
}

/**
 * Shared normalised trait curve: 0 at level 0, 1 at MAX_TRAIT_LEVEL.
 * Every trait maps its own range through this single function, so all of them
 * progress smoothly with no early-cap knee and no dead levels.
 */
export function traitProgress(level: number): number {
    return Math.sqrt(Math.max(0, Math.min(1, level / MAX_TRAIT_LEVEL)));
}

/** From 1 hour at level 0 to a hard ceiling of 24 hours at the maximum level. */
export function durationHours(level: number): number {
    return Math.min(24, 1 + 23 * traitProgress(level));
}

export function waterChance(level: number): number {
    return 20 + 80 * traitProgress(level);
}

export function landChance(level: number): number {
    return 25 + 75 * traitProgress(level);
}

/** Fractional on purpose; the roll helpers apply probabilistic rounding. */
export function resourceAmount(level: number): number {
    return 1 + 9 * traitProgress(level);
}

/**
 * Land drops more items per catch than Water. Land XP is one point per loot
 * item and its level-up currency is only the scroll slice of the area loot
 * table, so the larger haul supports both progression and material income.
 */
export const LAND_LOOT_MULTIPLIER = 2;

/** Land's per-catch item count, capped at twice Water's base amount. */
export function landAmount(level: number): number {
    return resourceAmount(level) * LAND_LOOT_MULTIPLIER;
}

export function rarityBias(level: number): number {
    return traitProgress(level);
}

/** Fraction of wear removed once Resistance saturates. */
const MAX_WEAR_REDUCTION = 0.5;
/**
 * Resistance relief has to arrive early or the trait gates its own relief: it is
 * the slowest trait to level, and its levels are what make grinding cheaper.
 * A saturating curve (level / (level + K)) delivers a third of the maximum by
 * level ~75 and keeps creeping up, so no level range is dead.
 */
const RESISTANCE_SATURATION = 150;

/** 0 at level 0, approaching 1 asymptotically (never fully dead levels). */
function wearProgress(level: number): number {
    return Math.min(1, level / (level + RESISTANCE_SATURATION));
}

export function wearReduction(level: number): number {
    return MAX_WEAR_REDUCTION * wearProgress(level);
}

export function wearFromDispatch(level: number): number {
    return 70 * (1 - wearReduction(level));
}

export function wearFromFloor(level: number): number {
    return 30 * (1 - wearReduction(level));
}

/** Formats a wear amount as a percentage without a trailing `.0`. */
export function formatWear(value: number): string {
    const rounded = Math.round(value * 10) / 10;
    return `${Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(1)}%`;
}

export function addWear(state: ExpeditionState, amount: number): number {
    const before = state.wear;
    state.wear = Math.min(MAX_WEAR, Math.max(0, Math.round((state.wear + amount) * 100) / 100));
    return state.wear - before;
}

export function repairCost(wear: number): { bronze: number; iron: number; gold: number; } {
    return {
        bronze: Math.ceil(wear),
        iron: Math.ceil(wear / 2),
        gold: Math.ceil(wear / 5),
    };
}
