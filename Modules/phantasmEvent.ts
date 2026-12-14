// Phantasmagoria event window & boss unlock schedule.
// Event bosses are ordered in phantasmagoriaBosses; the first is available immediately,
// the rest unlock two days apart.

const DAY = 24 * 60 * 60 * 1000;

export const PHANTASM_EVENT_START = Date.UTC(2026, 11, 15); // 15 Dec 2026, 00:00 UTC
export const PHANTASM_EVENT_END = Date.UTC(2027, 0, 31, 23, 59, 59); // 31 January 2027, 23:59:59 UTC

// Days after the event start at which each event boss unlocks (by boss index).
export const PHANTASM_EVENT_BOSS_UNLOCK_OFFSETS = [0, 2, 4, 6] as const;

// Event loot granted by each boss's event quest chain (Frosted Skull, Gingerbread, Candy Cane, Festive Gift).
export const PHANTASM_EVENT_LOOT = [861, 862, 863, 864] as const;

export type PhantasmEventPhase = "upcoming" | "active" | "ended";

/** Whether the event has not opened yet, is running, or has already closed. */
export function getPhantasmEventPhase(now: number = Date.now()): PhantasmEventPhase {
    if (now < PHANTASM_EVENT_START) return "upcoming";
    if (now > PHANTASM_EVENT_END) return "ended";
    return "active";
};

export function isPhantasmEventActive(now: number = Date.now()): boolean {
    return getPhantasmEventPhase(now) === "active";
};

/** Time left until the event opens. */
export function getEventStartsIn(now: number = Date.now()): number {
    return PHANTASM_EVENT_START - now;
};

export function getBossUnlockAt(bossIndex: number): number {
    return PHANTASM_EVENT_START + (PHANTASM_EVENT_BOSS_UNLOCK_OFFSETS[bossIndex] ?? 0) * DAY;
};

export function isBossUnlocked(bossIndex: number, now: number = Date.now()): boolean {
    if (!Number.isInteger(bossIndex) || bossIndex < 0 || bossIndex >= PHANTASM_EVENT_BOSS_UNLOCK_OFFSETS.length) return false;
    return isPhantasmEventActive(now) && now >= getBossUnlockAt(bossIndex);
};

export function getBossLootId(bossIndex: number): number | undefined {
    return PHANTASM_EVENT_LOOT[bossIndex];
};

/** Formats a duration such as "2d 4h" or "45m". */
export function formatEventCountdown(ms: number): string {
    if (ms <= 0) return "now";
    const days = Math.floor(ms / DAY);
    const hours = Math.floor((ms % DAY) / (60 * 60 * 1000));
    const minutes = Math.floor((ms % (60 * 60 * 1000)) / (60 * 1000));
    const parts: string[] = [];
    if (days) parts.push(`${days}d`);
    if (hours) parts.push(`${hours}h`);
    if (!days && minutes) parts.push(`${minutes}m`);
    return parts.join(" ") || "1m";
};

/** Time left until the event closes. */
export function getEventTimeLeft(now: number = Date.now()): number {
    return PHANTASM_EVENT_END - now;
};
