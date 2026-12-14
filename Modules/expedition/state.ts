import { PoolClient } from "pg";
import { withTransaction } from "../../postgres";
import { CharacterSchema, CompactUserSchema, ExpeditionState, ExpeditionTraitState } from "../../types";
import { getExpeditionUserSchema } from "../queries";
import {
    ExpeditionError,
    EXPEDITION_TRAITS,
    MAX_AREA_PROGRESS,
    MAX_DISPATCH_MEMBERS,
    MAX_SUPPORTS,
    MAX_TRAIT_LEVEL,
    MAX_WEAR,
    MANUAL_RUNS_PER_DAY,
} from "./core";

function emptyTraitState(): ExpeditionTraitState {
    return { level: 0, xp: 0 };
}

function emptyExpeditionState(): ExpeditionState {
    return {
        traits: {
            duration: emptyTraitState(),
            water: emptyTraitState(),
            land: emptyTraitState(),
            resistance: emptyTraitState(),
        },
        areaProgress: {},
        wear: 0,
        dispatch: null,
        loadout: null,
        dispatchTeam: null,
    };
}

function numberOr(value: unknown, fallback: number) {
    return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function normalizeTrait(raw: unknown): ExpeditionTraitState {
    const value = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
    return {
        level: Math.max(0, Math.min(MAX_TRAIT_LEVEL, Math.floor(numberOr(value.level, 0)))),
        xp: Math.max(0, numberOr(value.xp, 0)),
    };
}

/** Only explicit numeric IDs (or numeric strings) are valid; null/"" must not become character 0. */
function characterIdOr(value: unknown): number | undefined {
    if (typeof value === "number") {
        return Number.isInteger(value) && value >= 0 ? value : undefined;
    };
    if (typeof value !== "string" || !/^\d+$/.test(value.trim())) return undefined;
    const numeric = Number(value);
    return Number.isInteger(numeric) && numeric >= 0 ? numeric : undefined;
}

function uniqueCharacterIds(raw: unknown, limit: number): number[] {
    if (!Array.isArray(raw)) return [];
    const ids = raw
        .map(characterIdOr)
        .filter((entry): entry is number => entry !== undefined);
    return [...new Set(ids)].slice(0, limit);
}

/**
 * Accepts the raw JSONB value (including `{}`, null or pre-feature shapes) and returns a complete state.
 */
export function normalizeExpeditionState(raw: unknown): ExpeditionState {
    const base = emptyExpeditionState();
    if (!raw || typeof raw !== "object") return base;

    const value = raw as Record<string, any>;
    const rawTraits = value.traits && typeof value.traits === "object" ? value.traits : {};
    for (const trait of EXPEDITION_TRAITS) base.traits[trait] = normalizeTrait(rawTraits[trait]);

    if (value.areaProgress && typeof value.areaProgress === "object") {
        for (const [rawAreaId, progress] of Object.entries(value.areaProgress)) {
            const areaId = parseInt(rawAreaId);
            if (isNaN(areaId)) continue;
            const amount = Math.max(0, Math.min(MAX_AREA_PROGRESS, Math.floor(numberOr(progress, 0))));
            base.areaProgress[areaId] = amount;
        };
    };

    base.wear = Math.max(0, Math.min(MAX_WEAR, numberOr(value.wear, 0)));

    if (value.dispatch && typeof value.dispatch === "object") {
        const dispatch = value.dispatch as Record<string, any>;
        const areaId = parseInt(dispatch.areaId);
        const characterIds = uniqueCharacterIds(dispatch.characterIds, MAX_DISPATCH_MEMBERS);
        const startedAt = Math.floor(numberOr(dispatch.startedAt, 0));
        const readyAt = Math.floor(numberOr(dispatch.readyAt, 0));
        if (!isNaN(areaId) && characterIds.length > 0 && startedAt > 0 && readyAt > 0) {
            // Clamp the frozen payout shape so corrupted or legacy JSON cannot make
            // the claim loop run for an unbounded number of actions.
            const actionCount = Math.min(MAX_DISPATCH_MEMBERS * 24, Math.floor(numberOr(dispatch.actionCount, 0)));
            const hours = Math.min(24, numberOr(dispatch.durationHours, 0));
            base.dispatch = {
                areaId,
                characterIds,
                startedAt,
                readyAt,
                ...(actionCount > 0 ? { actionCount } : {}),
                ...(hours > 0 ? { durationHours: hours } : {}),
            };
        };
    };

    if (value.loadout && typeof value.loadout === "object") {
        const loadout = value.loadout as Record<string, any>;
        const main = characterIdOr(loadout.main) ?? null;
        base.loadout = {
            main,
            supports: uniqueCharacterIds(loadout.supports, MAX_SUPPORTS),
        };
    };

    const dispatchTeam = uniqueCharacterIds(value.dispatchTeam, MAX_DISPATCH_MEMBERS);
    base.dispatchTeam = dispatchTeam.length > 0 ? dispatchTeam : null;

    return base;
}

export function getExpeditionState(user: Pick<CompactUserSchema, "expedition_state">): ExpeditionState {
    return normalizeExpeditionState(user.expedition_state);
}

export function manualRunsRemaining(attempts: number): number {
    return Math.max(0, Math.min(MANUAL_RUNS_PER_DAY, Math.floor(attempts)));
}

interface ManualExpeditionLock {
    areaId: number;
    characterIds: number[];
    timeout: NodeJS.Timeout;
}

const manualLocks = new Map<string, ManualExpeditionLock>();

export function getManualLock(userId: string): ManualExpeditionLock | undefined {
    return manualLocks.get(userId);
}

export function acquireManualLock(userId: string, areaId: number, characterIds: number[]): ManualExpeditionLock | undefined {
    if (manualLocks.has(userId)) return undefined;

    const lock: ManualExpeditionLock = {
        areaId,
        characterIds: [...new Set(characterIds)],
        timeout: setTimeout(() => releaseManualLock(userId), 15 * 60 * 1000),
    };
    lock.timeout.unref?.();
    manualLocks.set(userId, lock);
    return lock;
}

export function releaseManualLock(userId: string) {
    const lock = manualLocks.get(userId);
    if (!lock) return;
    clearTimeout(lock.timeout);
    manualLocks.delete(userId);
}

/**
 * Serialises the short window where a manual run and a dispatch both commit.
 * Start actions queue instead of failing, so a fast double-click resolves once
 * the in-flight start finishes rather than surfacing a spurious lock error.
 */
const startQueues = new Map<string, Promise<void>>();

export function withStartLock<T>(userId: string, action: () => Promise<T>): Promise<T> {
    const previous = startQueues.get(userId) ?? Promise.resolve();
    const run = previous.catch(() => { }).then(action);
    const settled = run.then(() => { }, () => { });
    startQueues.set(userId, settled);
    void settled.finally(() => {
        if (startQueues.get(userId) === settled) startQueues.delete(userId);
    });
    return run;
}

export function busyCharacterIds(userId: string, state: ExpeditionState): Set<number> {
    const busy = new Set<number>(state.dispatch?.characterIds ?? []);
    const manual = getManualLock(userId);
    for (const id of manual?.characterIds ?? []) busy.add(id);
    return busy;
}

export type ExpeditionBusyReason = "dispatch" | "manual";

/** Busy characters with the activity currently holding them. */
export function busyCharacterReasons(userId: string, state: ExpeditionState): Map<number, ExpeditionBusyReason> {
    const reasons = new Map<number, ExpeditionBusyReason>();
    for (const id of state.dispatch?.characterIds ?? []) {
        if (!reasons.has(id)) reasons.set(id, "dispatch");
    };
    for (const id of getManualLock(userId)?.characterIds ?? []) {
        if (!reasons.has(id)) reasons.set(id, "manual");
    };
    return reasons;
}

/** Loads the user's busy characters from the database. */
export async function getBusyCharacterReasons(userId: string): Promise<Map<number, ExpeditionBusyReason>> {
    const user = await getExpeditionUserSchema(userId);
    return user ? busyCharacterReasons(userId, getExpeditionState(user)) : new Map();
}

/** Counts every occurrence of each character ID. */
export function countCharacterIds(ids: Iterable<number>): Map<number, number> {
    const counts = new Map<number, number>();
    for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
    return counts;
}

/** Counts owned copies, treating each VIP print as one copy. */
export function countOwnedCharacters(
    normalCharacterIds: readonly number[],
    vipCharacters: readonly Pick<CharacterSchema, "charid">[],
): Map<number, number> {
    const counts = countCharacterIds(normalCharacterIds);
    for (const character of vipCharacters) counts.set(character.charid, (counts.get(character.charid) ?? 0) + 1);
    return counts;
}

/**
 * Character IDs whose last owned copy is leaving the account while busy on an expedition.
 * `incoming` covers swaps where the same character is received back.
 */
export function lastCopyBusyIds(
    busy: ReadonlySet<number> | ReadonlyMap<number, unknown>,
    owned: ReadonlyMap<number, number>,
    outgoing: ReadonlyMap<number, number>,
    incoming: ReadonlyMap<number, number> = new Map(),
): number[] {
    const ids: number[] = [];
    for (const [id, amount] of outgoing) {
        if (!busy.has(id)) continue;
        const remaining = (owned.get(id) ?? 0) - amount + (incoming.get(id) ?? 0);
        if (remaining <= 0) ids.push(id);
    };
    return ids;
}

/** Shared warning shown when a transfer or sale takes the last busy copy. */
export function expeditionBusyWarning(names: Iterable<string>): string | undefined {
    const unique = [...new Set(names)];
    if (!unique.length) return;
    return `⚠️ ${unique.join(", ")} ${unique.length === 1 ? "is" : "are"} currently on an expedition. Removing them may cancel or reduce the rewards of an active expedition.`;
}

interface ExpeditionAccount {
    items: Record<string, number>;
    itemlock: string[];
    state: ExpeditionState;
    /** Remaining manual exploration attempts. */
    attempts: number;
    /** Coins added to the account when the transaction commits. */
    coins: number;
    /** EX pulls added to the account when the transaction commits. */
    expulls: number;
    /** Guild that receives free dispatch donations, when the player is in one. */
    guildId: string | null;
    /** Selected dungeon class, if the player has one. */
    class: number | null;
    /** Class XP to add atomically when the transaction commits. */
    classXpGain: number;
    /** charId -> ascension rank, gates ascension-locked expedition abilities. */
    charAscension: Record<string, number>;
}

async function lockExpeditionAccount(db: PoolClient, userId: string): Promise<ExpeditionAccount> {
    const { rows: [row] } = await db.query<{
        items: Record<string, number> | null;
        itemlock: string[] | null;
        expedition_state: unknown;
        expedition_attempts: number;
        guild: string | null;
        class: number | null;
        char_ascension: Record<string, number> | null;
    }>(`SELECT items, itemlock, expedition_state, expedition_attempts, guild, class, char_ascension FROM users WHERE id = $1 FOR UPDATE`, [userId]);
    if (!row) throw new ExpeditionError("Could not load your account.");

    return {
        items: row.items ?? {},
        itemlock: row.itemlock ?? [],
        state: normalizeExpeditionState(row.expedition_state),
        attempts: row.expedition_attempts,
        coins: 0,
        // The save query increments expulls, so this must be a delta rather
        // than the balance already loaded from the row.
        expulls: 0,
        guildId: row.guild ?? null,
        class: row.class ?? null,
        classXpGain: 0,
        charAscension: row.char_ascension ?? {},
    };
}

async function saveExpeditionAccount(db: PoolClient, userId: string, account: ExpeditionAccount): Promise<void> {
    // Class XP is applied atomically so a concurrent dungeon run cannot have
    // its class levels overwritten by the expedition transaction.
    if (account.classXpGain > 0 && account.class !== null) {
        const classKey = String(account.class);
        await db.query(
            `UPDATE users SET items = $2::jsonb, coins = coins + $3, expedition_state = $4::jsonb, expedition_attempts = $5, expulls = expulls + $8,
                dungeon_classlevels = jsonb_set(
                    COALESCE(dungeon_classlevels, '{}'::jsonb),
                    ARRAY[$6],
                    to_jsonb(COALESCE((dungeon_classlevels->>$6)::bigint, 0) + $7)
                )
             WHERE id = $1`,
            [
                userId,
                JSON.stringify(account.items),
                account.coins,
                JSON.stringify(account.state),
                account.attempts,
                classKey,
                account.classXpGain,
                account.expulls,
            ],
        );
        return;
    };

    await db.query(
        `UPDATE users SET items = $2::jsonb, coins = coins + $3, expedition_state = $4::jsonb, expedition_attempts = $5, expulls = expulls + $6 WHERE id = $1`,
        [userId, JSON.stringify(account.items), account.coins, JSON.stringify(account.state), account.attempts, account.expulls],
    );
}

/**
 * Locks an expedition account for a single transaction and persists the
 * mutated state when the callback succeeds. Throwing rolls everything back.
 */
export async function withExpeditionAccount<T>(
    userId: string,
    action: (account: ExpeditionAccount, db: PoolClient) => Promise<T>,
): Promise<T> {
    return withTransaction(async (db) => {
        const account = await lockExpeditionAccount(db, userId);
        const result = await action(account, db);
        await saveExpeditionAccount(db, userId, account);
        return result;
    });
}

/** Drops characters the user no longer owns from their saved exploration and dispatch teams. */
export async function removeCharactersFromExpeditionTeams(userId: string, characterIds: Iterable<number>): Promise<void> {
    const remove = new Set(characterIds);
    if (!remove.size) return;

    await withExpeditionAccount(userId, async ({ state }) => {
        if (state.loadout) {
            if (state.loadout.main !== null && remove.has(state.loadout.main)) state.loadout.main = null;
            state.loadout.supports = state.loadout.supports.filter((id) => !remove.has(id));
        };

        if (state.dispatchTeam) {
            state.dispatchTeam = state.dispatchTeam.filter((id) => !remove.has(id));
            if (!state.dispatchTeam.length) state.dispatchTeam = null;
        };

        if (state.dispatch) {
            state.dispatch.characterIds = state.dispatch.characterIds.filter((id) => !remove.has(id));
            if (!state.dispatch.characterIds.length) state.dispatch = null;
        };
    });
}
