import type { ButtonInteraction, ChatInputCommandInteraction } from "discord.js";
import type { ExpeditionTrait } from "../../types";

/**
 * Lightweight expedition primitives. This module must not import area data,
 * enemies, items, or database code: startup handlers only need the constants
 * and error type from here.
 */

export class ExpeditionError extends Error { }

export const EXPEDITION_TRAITS: ExpeditionTrait[] = ["duration", "water", "land", "resistance"];

export const TRAIT_NAMES: Record<ExpeditionTrait, string> = {
    duration: "Duration",
    water: "Water",
    land: "Land",
    resistance: "Resistance",
};

export const TRAIT_EMOJIS: Record<ExpeditionTrait, string> = {
    duration: "⏳",
    water: "🎣",
    land: "🥾",
    resistance: "🛡️",
};

/** Actions a dispatch can roll. `expull` is produced by an ability, never picked. */
export type ExpeditionDispatchAction = "fish" | "ruin" | "camelot" | "identify" | "donation" | "rare" | "expull";

export const MAX_TRAIT_LEVEL = 1000;
export const MAX_WEAR = 100;
export const MANUAL_RUNS_PER_DAY = 3;
export const MAX_SUPPORTS = 5;
export const MAX_DISPATCH_MEMBERS = 8;

/** Maximum exploration progress an area can reach. */
export const MAX_AREA_PROGRESS = 70;

/**
 * Above this trait level the material and XP curves flatten, so the climb to
 * MAX_TRAIT_LEVEL stays slow instead of becoming unreachable. At or below it the
 * original curves apply unchanged.
 */
export const TRAIT_SOFT_CAP = 300;

export type ExpeditionInteraction = ChatInputCommandInteraction | ButtonInteraction;

/** Appends the owner ID so another member cannot drive someone else's expedition dashboard. */
export function expeditionButton(action: string, userId?: string): string {
    return `ref-expedition-${action}${userId ? `-${userId}` : ""}`;
}
