import { Client } from "discord.js";
import { getUserSchema, updateUsersAndCache } from "./queries.js";
import { items } from "./items.js";
import { phantasmagoriaBosses } from "./enemies.js";
import { phantasmaStrategies } from "./phantasmaStrategies.js";
import { isPhantasmEventActive, PHANTASM_EVENT_LOOT } from "./phantasmEvent.js";
import { CompactUserSchema, ItemCategory, UpdateUserOptions } from "../types.js";

const grantableItemCategories = new Set<ItemCategory>(["fish", "loot", "consumable", "dungeon access", "rune", "gadget"]);

type ParsedEventReward =
    | { kind: "echo"; amount: number; }
    | { kind: "item"; itemId: number; amount: number; };

function parsePositiveAmount(raw: string | undefined): number | null {
    if (!raw || !/^\d+$/.test(raw)) return null;
    const amount = Number(raw);
    return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
};

export function parseEventReward(raw: string): ParsedEventReward | null {
    let match = raw.match(/^echo\|(\d+)$/i);
    if (match) {
        const amount = parsePositiveAmount(match[1]);
        return amount ? { kind: "echo", amount } : null;
    };

    match = raw.match(/^item\|(\d+)\|(\d+)$/i);
    if (match) {
        const itemId = Number(match[1]);
        const amount = parsePositiveAmount(match[2]);
        const item = Number.isSafeInteger(itemId) ? items[itemId] : undefined;
        if (!amount || !item || item.id !== itemId || !grantableItemCategories.has(item.category)) return null;
        return { kind: "item", itemId, amount };
    };

    return null;
};

/** Best phase reached on `bossIndex` while using `strategyId`. */
export function getStrategyPhases(stats: Pick<CompactUserSchema, "phantasmagoria_boss_data">, bossIndex: number, strategyId: number): number {
    return stats.phantasmagoria_boss_data?.[String(bossIndex)]?.strategy_phases?.[String(strategyId)] ?? 0;
};

export class eventQuestInfo {
    private _id: number;
    private _bossIndex: number;
    private _strategyId: number;
    private _phase: number;
    private _rewards: string[];

    constructor(id: number, bossIndex: number, strategyId: number, phase: number, ...rewards: string[]) {
        this._id = id;
        this._bossIndex = bossIndex;
        this._strategyId = strategyId;
        this._phase = phase;
        this._rewards = rewards;
    };

    get id() { return this._id; };
    get bossIndex() { return this._bossIndex; };
    get strategyId() { return this._strategyId; };
    get phase() { return this._phase; };
    get rewards() { return this._rewards; };

    get title() {
        const strategy = phantasmaStrategies.find((s) => s.id === this._strategyId);
        return `Phase ${this._phase} — ${strategy?.name ?? `Strategy ${this._strategyId}`}`;
    };

    get description() {
        const boss = phantasmagoriaBosses[this._bossIndex];
        const strategy = phantasmaStrategies.find((s) => s.id === this._strategyId);
        return `Reach phase **${this._phase}** on **${boss?.name ?? "an event boss"}** with ${strategy ? `${strategy.emoji} **${strategy.name}**` : `strategy **${this._strategyId}**`}`;
    };

    check(stats: CompactUserSchema) {
        return getStrategyPhases(stats, this._bossIndex, this._strategyId) >= this._phase;
    };

    progress(stats: CompactUserSchema) {
        return { value: getStrategyPhases(stats, this._bossIndex, this._strategyId), target: this._phase };
    };
};

export const eventCategories = phantasmagoriaBosses.map((boss, index) => ({
    id: String(index),
    label: boss.name,
    emoji: items[PHANTASM_EVENT_LOOT[index]]?.emoji ?? "❄️",
    description: boss.title ?? "Phantasm event boss",
}));

export const eventQuests: eventQuestInfo[] = [];

// Every event boss offers the same strategy pool (4-16). Each strategy has a chain of
// four phase milestones; the phase-130 milestone drops that boss's exclusive loot.
export const EVENT_QUEST_PHASES = [20, 50, 130, 180] as const;

const eventStrategyIds = phantasmaStrategies
    .filter((strategy) => strategy.id >= 4 && strategy.id <= 16)
    .map((strategy) => strategy.id);

const eventQuestTable: { boss: number; strategy: number; phase: number; rewards: string[]; }[] = [];

for (let boss = 0; boss < phantasmagoriaBosses.length; boss++) {
    for (const strategy of eventStrategyIds) {
        eventQuestTable.push(
            { boss, strategy, phase: EVENT_QUEST_PHASES[0], rewards: ["echo|100"] },
            { boss, strategy, phase: EVENT_QUEST_PHASES[1], rewards: ["echo|250"] },
            { boss, strategy, phase: EVENT_QUEST_PHASES[2], rewards: ["echo|400", `item|${PHANTASM_EVENT_LOOT[boss]}|4`] },
            { boss, strategy, phase: EVENT_QUEST_PHASES[3], rewards: ["echo|600"] },
        );
    };
};

for (const entry of eventQuestTable) {
    eventQuests.push(new eventQuestInfo(eventQuests.length, entry.boss, entry.strategy, entry.phase, ...entry.rewards));
};

const invalidEventRewards = eventQuests.flatMap((quest) =>
    quest.rewards
        .filter((reward) => !parseEventReward(reward))
        .map((reward) => `- boss ${quest.bossIndex}, strategy ${quest.strategyId} (id ${quest.id}): "${reward}"`)
);
if (invalidEventRewards.length) {
    throw new Error(`Invalid phantasm event quest rewards:\n${invalidEventRewards.join("\n")}`);
};

export const getEventQuests = (bossIndex: number) => eventQuests.filter((quest) => quest.bossIndex === bossIndex);

export type EventQuestChain = { strategyId: number; quests: eventQuestInfo[]; };

/** Milestones for each strategy on a boss, ordered by phase. */
export function getEventQuestChains(bossIndex: number): EventQuestChain[] {
    const chains = new Map<number, eventQuestInfo[]>();
    for (const quest of getEventQuests(bossIndex)) {
        const chain = chains.get(quest.strategyId);
        if (chain) chain.push(quest);
        else chains.set(quest.strategyId, [quest]);
    };
    return [...chains.entries()]
        .sort(([a], [b]) => a - b)
        .map(([strategyId, quests]) => ({ strategyId, quests: quests.sort((a, b) => a.phase - b.phase) }));
};

function formatEventReward(reward: ParsedEventReward): string {
    if (reward.kind === "item") return `**${reward.amount}** ${items[reward.itemId].emoji}`;
    return `**${reward.amount}** <a:echo:1510653732029857802>`;
};

export function formatEventRewards(quest: eventQuestInfo): string {
    const parts: string[] = [];
    for (const raw of quest.rewards) {
        const reward = parseEventReward(raw);
        parts.push(reward ? formatEventReward(reward) : `⚠ invalid reward \`${raw}\``);
    };
    return parts.join(", ") || "None";
};

const eventLock = new Map<string, Promise<void>>();

export type ClaimEventResult = { claimed: eventQuestInfo[]; failed: boolean; expired?: boolean; stats?: CompactUserSchema; };

export async function claimEventQuests(client: Client, userId: string, quests: eventQuestInfo[]): Promise<ClaimEventResult> {
    // Serialize claims per user so two quest messages can't pay out twice.
    const previousUpdate = eventLock.get(userId);
    let release!: () => void;
    const currentUpdate = new Promise<void>((resolve) => { release = resolve; });
    eventLock.set(userId, currentUpdate);
    await previousUpdate;

    try {
        if (!isPhantasmEventActive()) {
            client.userCache.delete(userId);
            return { claimed: [], failed: false, expired: true };
        };

        // Re-read inside the lock: the caller's snapshot may predate a concurrent claim.
        const freshStats = await getUserSchema(userId);
        if (!freshStats) return { claimed: [], failed: true };

        const claimedIds = freshStats.phantasm_event_quests ?? [];
        const pending: { quest: eventQuestInfo; rewards: ParsedEventReward[]; }[] = [];
        const invalidRewards: string[] = [];

        for (const quest of quests) {
            if (claimedIds.includes(quest.id) || !quest.check(freshStats)) continue;
            const parsed = quest.rewards.map(parseEventReward);
            if (parsed.some((reward) => reward === null)) {
                parsed.forEach((reward, index) => {
                    if (!reward) invalidRewards.push(`- boss ${quest.bossIndex}, strategy ${quest.strategyId} (id ${quest.id}): "${quest.rewards[index]}"`);
                });
                continue;
            };
            pending.push({ quest, rewards: parsed as ParsedEventReward[] });
        };

        if (invalidRewards.length) {
            console.error(`Invalid phantasm event quest rewards for ${userId}:\n${invalidRewards.join("\n")}`);
            return { claimed: [], failed: true };
        };
        if (!pending.length) {
            client.userCache.delete(userId);
            return { claimed: [], failed: false, stats: freshStats };
        };

        let echoTotal = 0;
        const itemRewards: Record<string, number> = {};

        for (const { rewards } of pending) {
            for (const reward of rewards) {
                if (reward.kind === "item") {
                    const itemId = String(reward.itemId);
                    itemRewards[itemId] = (itemRewards[itemId] ?? 0) + reward.amount;
                } else {
                    echoTotal += reward.amount;
                };
            };
        };

        const claimable = pending.map(({ quest }) => quest);
        const updates: UpdateUserOptions = {
            phantasm_event_quests: { type: "append_unique", value: claimable.map((quest) => quest.id) },
        };
        if (echoTotal > 0) updates.echo = { type: "increment", value: echoTotal };
        if (Object.keys(itemRewards).length) updates.items = { type: "merge_json", value: itemRewards };

        const applied = await updateUsersAndCache(client, userId, { updates, evictCache: true });
        if (!applied) {
            // The write may have succeeded even if the cache update threw, so confirm against the database.
            const confirmed = await getUserSchema(userId);
            const confirmedIds = confirmed?.phantasm_event_quests ?? [];
            if (!confirmed || !claimable.every((quest) => confirmedIds.includes(quest.id))) {
                console.error(`Failed to apply phantasm event quest rewards for ${userId} (applied rows: ${applied ?? "undefined"})`);
                return { claimed: [], failed: true };
            };
        };
        client.userCache.delete(userId);

        return { claimed: claimable, failed: false };
    } catch (error) {
        console.error(`Failed to claim phantasm event quests for ${userId}:`, error);
        return { claimed: [], failed: true };
    } finally {
        release();
        if (eventLock.get(userId) === currentUpdate) eventLock.delete(userId);
    };
};
