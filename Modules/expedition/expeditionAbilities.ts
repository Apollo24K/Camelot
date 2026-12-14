import { Buffs, DetailedStats, ExpeditionState, IcharInfo, IentityInfo, ItemRarity, MatchStats } from "../../types";
import { characters } from "../chars";
import { getAscensionRank } from "../ascensions";
import { addHeal, dealDamage, freeze } from "../functions";
import delayedBuffs from "../delayedBuffs";
import buffInfo from "../buffs";
import { AbilityResponse } from "../components";
import { nextChestTier } from "./areas";
import type { ExpeditionArea } from "./areas";
import type { ExpeditionDispatchAction } from "./core";
import { durationHours } from "./traits";

/**
 * Expedition-only character abilities.
 *
 * These are deliberately hook-based rather than a fixed set of stat modifiers:
 * combat abilities in `Modules/abilities.ts` routinely mutate stats, push
 * delayed buffs, register triggers, replace buttons, or call dealDamage/addHeal
 * directly. The battle hook below exposes the same mutable battle objects, plus
 * `hasCharacter` for party pairings.
 *
 * Loot hooks are synchronous because reward generation is synchronous.
 */

export type ExpeditionMode = "explore" | "dispatch";

export type ExpeditionItemStack = {
    itemId: number;
    count: number;
};

export interface ExpeditionTeam {
    /** Main character for exploration; null for dispatch. */
    leader: IcharInfo | null;
    /** Everyone except the leader. */
    members: IcharInfo[];
    /** Leader first (when present), then members. */
    all: IcharInfo[];
}

export interface ExpeditionAbilityContext {
    area: ExpeditionArea;
    state: ExpeditionState;

    /** The character that owns this ability. */
    self: IcharInfo;
    /** The owner's unlocked ascension node count, clamped to its node table (0 without data). */
    ascensionRank: number;

    /** Matches by numeric ID, exact name, or exact alias. */
    hasCharacter: (idOrName: number | string) => boolean;
}

export interface ExpeditionBattleContext extends ExpeditionAbilityContext {
    /** Live stats of the on-field character (the leader). */
    myStats: DetailedStats;

    eStats: DetailedStats;
    myBuffs: Buffs;
    eBuffs: Buffs;
    enemy: IentityInfo;
    matchStats: MatchStats;
    notice: string[];
}

export type ExpeditionLootEvent =
    | { kind: "fish"; chance: number; amount: number; rarityBias: number; minGrade?: ItemRarity; }
    | { kind: "loot"; chance: number; amount: number; rarityBias: number; }
    | { kind: "actions"; amount: number; bonus?: number; }
    | {
        kind: "actionPreview";
        action: Exclude<ExpeditionDispatchAction, "expull">;
        firstFish: boolean;
    }
    | {
        kind: "actionResolve";
        action: Exclude<ExpeditionDispatchAction, "expull">;
        expulls: number;
        replaceWithExpull?: boolean;
        text?: string;
        note?: string;
    }
    | { kind: "chest"; chance: number; pool: number[]; extraChance?: number; upgradeChance?: number; upgradeTiers?: number[]; }
    | { kind: "potion"; chance: number; itemId?: number; count?: number; }
    | { kind: "donation"; amount: number; }
    | { kind: "classXp"; amount: number; }
    | { kind: "wear"; amount: number; }
    | { kind: "coins"; amount: number; }
    | {
        kind: "finalize";
        result: "win" | "loss" | "flee" | "dispatch";
        fish: ExpeditionItemStack[];
        loot: ExpeditionItemStack[];
        chests: ExpeditionItemStack[];
        potions: ExpeditionItemStack[];
        coins: number;
        donation: number;
    };

export interface ExpeditionLootContext extends ExpeditionAbilityContext {
    rng: () => number;
}

export interface ExpeditionAbility {
    name: string;
    emoji: string;
    description: string;

    /** Empty/undefined means every area. */
    areas?: number[];

    /** Empty/undefined means every battle mode. */
    battleModes?: ExpeditionMode[];

    /** Empty/undefined means every loot mode. */
    lootModes?: ExpeditionMode[];

    /**
     * Owner must have unlocked at least this many ascension nodes for the
     * ability to run. 0/undefined = always active. The rank is evaluated
     * whenever rewards roll or a battle starts, so unlocking an ascension
     * mid-dispatch applies from the claim onward.
     */
    requiredAscension?: number;

    /** Exploration only. Runs once at battle start. */
    battle?: (ctx: ExpeditionBattleContext) => Promise<void> | void;

    /** Explore and dispatch. Runs for each reward roll and once on finalize. */
    loot?: (ctx: ExpeditionLootContext, event: ExpeditionLootEvent) => void;
}

/**
 * Character ID -> expedition ability, mirroring the shape of `abilities`.
 * Add entries here as abilities are authored.
 */
export const expeditionAbilities: Record<number, ExpeditionAbility> = {
    23185: {
        // 2B & 9S EX || 2B EX || 9S EX
        name: "Pod 042 Reconnaissance",
        emoji: "⚙️",
        description: "**Exploration/Dispatch**: Increases class XP gained by **25%**. Boss encounters have a **10%** chance to drop an additional chest.",
        loot: (_ctx, event) => {
            if (event.kind === "classXp") event.amount = Math.round(event.amount * 1.25);
            if (event.kind === "chest") event.extraChance = (event.extraChance ?? 0) + 0.10;
        },
    },
    25977: {
        // Fern & Stark EX || Fern EX || Stark EX
        name: "Jumbo Hamburger Feast",
        emoji: "🍔",
        description: "**Exploration/Dispatch**: When paired with **Frieren EX**: decreases wear from all sources by **35%**. **Exploration**: Stark cooks jumbo hamburgers that boost your max HP by **20%**; Fern reveals the enemy's intent, reducing their ATK & MD by **4%** permanently every round for the first **8** rounds.",
        loot: (ctx, event) => {
            if (event.kind === "wear" && ctx.hasCharacter(22611)) event.amount *= 0.65;
        },
        battle: (ctx) => {
            // Stark cooks jumbo hamburgers: +20% max HP, healed by the same amount.
            const gain = Math.floor(ctx.myStats.maxhp * 0.2);
            ctx.myStats.maxhp += gain;
            ctx.myStats.hp = Math.min(ctx.myStats.maxhp, ctx.myStats.hp + gain);
            ctx.notice.push(`\n🍔 **Stark** cooks jumbo hamburgers — your character's max HP rises by **20%**!`);

            // Fern reveals the enemy's intent: one permanent 4% ATK & MD shred in each of the first 8 rounds.
            const revealIntent = (stats: DetailedStats, buffs: Buffs, enemyName: string, notice: string[]) => {
                stats.atk = Math.floor(stats.atk * 0.96);
                stats.md = Math.floor(stats.md * 0.96);
                buffs.atk.push(new buffInfo("*", 0.96, 9999));
                buffs.md.push(new buffInfo("*", 0.96, 9999));
                notice.push(`\n🔮 **Fern** reveals **${enemyName}**'s intent — their ATK & MD fall by **4%**!`);
            };
            revealIntent(ctx.eStats, ctx.eBuffs, ctx.enemy.name, ctx.notice);
            for (let i = 1; i < 8; i++) {
                ctx.myStats.delayedBuffs.push(new delayedBuffs(ctx.matchStats.round + i, async (_m, _mf, eStats, _mb, ebuff, _c, enemy, _ms, notice) => {
                    revealIntent(eStats, ebuff, enemy.name, notice);
                    return AbilityResponse.SUCCESS;
                }));
            };
        },
    },
    22611: {
        // Frieren EX
        name: "Destructive Lightning",
        emoji: "⚡",
        description: "**Exploration/Dispatch**: When paired with **Fern & Stark EX**: dropped chests have a **20%** chance to upgrade into **Luxurious** or **Royal** chests. **Exploration**: Casts Destructive Lightning on the first round, dealing **300%** magical damage and stunning the enemy for **2** rounds.",
        loot: (ctx, event) => {
            if (event.kind === "chest" && ctx.hasCharacter(25977)) {
                event.upgradeChance = (event.upgradeChance ?? 0) + 0.20;
                event.upgradeTiers = [454, 456];
            };
        },
        battle: (ctx) => {
            dealDamage(ctx.eStats, ctx.myStats, ctx.eBuffs, ctx.myBuffs, ctx.matchStats, ctx.notice, `⚡ **${ctx.self.name}** casts Destructive Lightning!`, { atkMultiplier: 3, magicDamage: true, dodge: false });
            freeze(ctx.eStats, ctx.myStats, ctx.matchStats, { duration: 2, message: "is stunned by Destructive Lightning" });
        },
    },
    25978: {
        // Yuta Okkotsu EX || Yuta EX
        name: "RCT Output",
        emoji: "🩹",
        description: "**Dispatch**: Gain **1** extra action for every **15** actions the dispatch already has. **Exploration**: Every **4** rounds, performs RCT Output to heal you for **25%** of missing HP.",
        loot: (_ctx, event) => {
            if (event.kind === "actions") event.bonus = (event.bonus ?? 0) + Math.floor(event.amount / 15);
        },
        battle: (ctx) => {
            ctx.myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, _myStatsFixed, _eStats, myBuff, eBuff, _char, _enemy, matchStats, notice) => {
                if (matchStats.round % 4 === 0) {
                    addHeal(myStats, myStats, myStats, myBuff, myBuff, matchStats, notice, "", Math.floor((myStats.maxhp - myStats.hp) * 0.25), {});
                    notice.push(`\n🩹 **${ctx.self.name}** performs RCT Output, healing you for **25%** missing HP.`);
                };

                return AbilityResponse.SUCCESS;
            }, 9999));
        },
    },
    26200: {
        // Columbina EX
        name: "Moonlit Tides",
        emoji: "🌙",
        description: "**Exploration/Dispatch**: Increases fishing catch chance by **35%**, and caught fish are at least **SPECIAL** grade. **Exploration**: You evade the first lethal hit, then lunar crystallizes for a shield equal to **20%** max HP.",
        loot: (_ctx, event) => {
            if (event.kind !== "fish") return;
            event.chance += 0.35;
            event.minGrade = "special";
        },
        battle: (ctx) => {
            ctx.myStats.evadeDeathStrike = (ctx.myStats.evadeDeathStrike ?? 0) + 1;
            ctx.myStats.evadeDeathChance = Math.max(ctx.myStats.evadeDeathChance ?? 0, 1);

            ctx.matchStats.on("deathEvade", {
                maxUsage: 1,
                callback: ({ target }: any) => {
                    if (target !== ctx.myStats) return;
                    ctx.myStats.shield += Math.floor(ctx.myStats.maxhp * 0.2);
                    ctx.notice.push(`\n🌙 **${ctx.self.name}** lunar crystallizes, shielding your character for **20%** max HP!`);
                    return true;
                },
            });
        },
    },
    26336: {
        // Tsaritsa EX || Anastaysa EX
        name: "Fatui Delusions",
        emoji: "❄️",
        description: "**Dispatch**: When paired with **Columbina EX**, coins **+25%** and gains **1** extra action for every **10** actions. **Exploration**: In Blizzard Frostland, you gain **2%** ATK & MD every round for the first **20** rounds and are immune to frozen effects.",
        battleModes: ["explore"],
        lootModes: ["dispatch"],
        loot: (ctx, event) => {
            if (!ctx.hasCharacter(26200)) return;
            if (event.kind === "coins") event.amount *= 1.25;
            if (event.kind === "actions") event.bonus = (event.bonus ?? 0) + Math.floor(event.amount / 10);
        },
        battle: (ctx) => {
            if (ctx.area.id !== 4) return;

            ctx.myStats.freezeImmune = true;
            ctx.notice.push(`\n❄️ **${ctx.self.name}** grants Fatui Delusions — your character is immune to being frozen.`);

            // Queue only: applyBuffs consumes the queued stack in round 1, so
            // multiplying the stats here as well would apply it twice.
            ctx.myBuffs.atk.push(new buffInfo("*", 1.02, 9999));
            ctx.myBuffs.md.push(new buffInfo("*", 1.02, 9999));
            ctx.myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, _myStatsFixed, _eStats, myBuff) => {
                myStats.atk = Math.floor(myStats.atk * 1.02);
                myStats.md = Math.floor(myStats.md * 1.02);
                myBuff.atk.push(new buffInfo("*", 1.02, 9999));
                myBuff.md.push(new buffInfo("*", 1.02, 9999));

                return AbilityResponse.SUCCESS;
            }, 19));
        },
    },
    26335: {
        // Rem EX
        name: "Morning Star",
        emoji: "<:morningstar:1577156454840934462>",
        description: "**Exploration**: Swings Morning Star every **3** rounds, dealing **30%** physical damage, shattering all shield and permanently decreasing the enemy's DEF & MR by **5%** (Max: **6** triggers). In __Blizzard Frostland__, it triggers every round.",
        battleModes: ["explore"],
        battle: (ctx) => {
            const frostland = ctx.area.id === 4;
            let triggers = 0;

            const swing = (myStats: DetailedStats, myBuff: Buffs, eStats: DetailedStats, eBuff: Buffs, matchStats: MatchStats, notice: string[]) => {
                if (triggers >= 6) return;
                triggers++;

                if (eStats.shield > 0) {
                    eStats.shield = 0;
                    matchStats.trigger("shieldBreak", myStats, eStats, myBuff, eBuff);
                };
                dealDamage(eStats, myStats, eBuff, myBuff, matchStats, notice, `<:morningstar:1577156454840934462> **${ctx.self.name}** swings Morning Star!`, { atkMultiplier: 0.3, magicDamage: false });

                eStats.def -= Math.floor(eStats.def * 0.05);
                eStats.mr -= Math.floor(eStats.mr * 0.05);
                eBuff.def.push(new buffInfo("*", 0.95, 9999));
                eBuff.mr.push(new buffInfo("*", 0.95, 9999));
                notice.push(`\n<:morningstar:1577156454840934462> **${ctx.self.name}** permanently lowers **${eStats.name}**'s DEF & MR by **5%**.`);
            };

            // Delayed callbacks first run at the start of round 2, so Frostland's
            // every-round cadence needs an explicit swing for round 1.
            if (frostland) swing(ctx.myStats, ctx.myBuffs, ctx.eStats, ctx.eBuffs, ctx.matchStats, ctx.notice);
            ctx.myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, _myStatsFixed, eStats, myBuff, eBuff, _char, _enemy, matchStats, notice) => {
                if (frostland || matchStats.round % 3 === 0) swing(myStats, myBuff, eStats, eBuff, matchStats, notice);

                return AbilityResponse.SUCCESS;
            }, 9999));
        },
    },
    22612: {
        // Itachi Uchiha EX || Itachi EX
        name: "Yata Mirror",
        emoji: "🪞",
        description: "**Exploration**: After the enemy uses an active, immediately casts Yata Mirror, granting **+24%** damage reduction for **4** rounds. Recasting only extends the duration.",
        battleModes: ["explore"],
        battle: (ctx) => {
            let active = false;
            let until = 0;

            ctx.matchStats.on("ABILITY", {
                callback: ({ caster }: any) => {
                    if (caster !== ctx.eStats) return;

                    if (!active) {
                        ctx.myStats.damageReduction = (ctx.myStats.damageReduction ?? 0) + 0.24;
                        active = true;
                        ctx.notice.push(`\n🪞 **${ctx.self.name}** raises the Yata Mirror, gaining **24%** damage reduction!`);
                    } else {
                        ctx.notice.push(`\n🪞 **${ctx.self.name}** extends the Yata Mirror's duration.`);
                    };
                    until = ctx.matchStats.round + 4;
                },
            });

            ctx.myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, _myStatsFixed, _eStats, _myBuff, _eBuff, _char, _enemy, matchStats, notice) => {
                if (active && matchStats.round > until) {
                    myStats.damageReduction = Math.max(0, (myStats.damageReduction ?? 0) - 0.24);
                    active = false;
                    notice.push(`\n🪞 **${ctx.self.name}**'s Yata Mirror fades.`);
                };

                return AbilityResponse.SUCCESS;
            }, 9999));
        },
    },
    768: {
        // Aqua
        name: "Divine Encounter",
        emoji: "💧",
        description: "**Dispatch**: If the dispatch lasts more than **12** hours, the first fishing action becomes a boss encounter.",
        lootModes: ["dispatch"],
        loot: (ctx, event) => {
            if (event.kind !== "actionPreview" || !event.firstFish || event.action !== "fish") return;
            if (ctx.area.bosses.length === 0) return;

            const hours = ctx.state.dispatch?.durationHours ?? durationHours(ctx.state.traits.duration.level);
            if (hours <= 12) return;
            event.action = "rare";
        },
    },
    3109: {
        // Maple
        name: "Absolute Defense",
        emoji: "🛡️",
        description: "**Exploration**: You gain **+50%** damage reduction, decreasing by **5%** every round until the buff is lost.",
        battleModes: ["explore"],
        battle: (ctx) => {
            ctx.myStats.damageReduction = (ctx.myStats.damageReduction ?? 0) + 0.5;

            let remaining = 0.5;
            ctx.myStats.delayedBuffs.push(new delayedBuffs(ctx.matchStats.round + 1, async () => {
                if (remaining <= 0) return AbilityResponse.SUCCESS;

                const step = Math.min(0.05, remaining);
                ctx.myStats.damageReduction = Math.max(0, (ctx.myStats.damageReduction ?? 0) - step);
                remaining -= step;

                return AbilityResponse.SUCCESS;
            }, 10));
        },
    },
    17742: {
        // Gintoki Sakata EX || Gintoki EX
        name: "Rent-Paying Mode",
        emoji: "💸",
        description: "**Dispatch**: Every rare boss encounter has a **0.6%** chance (**+0.6%** per ascension, max **3.6%**) to grant **1** bonus EX pull. The encounter's chest is still awarded.",
        lootModes: ["dispatch"],
        loot: (ctx, event) => {
            if (event.kind !== "actionResolve" || event.action !== "rare") return;

            const chance = Math.min(0.036, 0.006 * (1 + ctx.ascensionRank));
            if (ctx.rng() >= chance) return;
            event.expulls += 1;
            event.note = `💸 **${ctx.self.name}** entered rent-paying mode and earnt **+1 EX pull**!`;
        },
    },
    24256: {
        // X (TBHX)
        name: "Snap",
        emoji: "💠",
        description: "**Dispatch**: Every non-encounter action has a **0.014%** chance (**+0.014%** per ascension, max **0.126%**) to be snapped into **1** <a:ex:1542903901320122368> pull.",
        lootModes: ["dispatch"],
        loot: (ctx, event) => {
            if (event.kind !== "actionResolve" || event.action === "rare") return;

            const chance = Math.min(0.00126, 0.00014 * (1 + ctx.ascensionRank));
            if (ctx.rng() >= chance) return;
            event.expulls += 1;
            event.replaceWithExpull = true;
            event.text = `💠 **${ctx.self.name}** snaps the action away into **+1 EX pull**!`;
        },
    },
};

export interface ActiveExpeditionAbility {
    char: IcharInfo;
    ability: ExpeditionAbility;
}

export function buildExpeditionTeam(leaderId: number | null, memberIds: number[]): ExpeditionTeam {
    const leader = leaderId !== null ? characters[leaderId] ?? null : null;
    const members: IcharInfo[] = [];
    for (const id of memberIds) {
        if (id === leaderId) continue;
        const char = characters[id];
        if (char) members.push(char);
    };
    return {
        leader: leader ?? null,
        members,
        all: leader ? [leader, ...members] : [...members],
    };
}

function teamHasCharacter(team: ExpeditionTeam, idOrName: number | string): boolean {
    if (typeof idOrName === "number") {
        return team.all.some((char) => char.id === idOrName);
    };
    const needle = idOrName.toLowerCase();
    return team.all.some((char) =>
        char.name.toLowerCase() === needle
        || (char.alias ?? []).some((alias) => alias.toLowerCase() === needle)
    );
}

function makeContext(
    team: ExpeditionTeam,
    self: IcharInfo,
    area: ExpeditionArea,
    state: ExpeditionState,
    charAscension?: Record<string, number>,
): ExpeditionAbilityContext {
    return {
        area,
        state,
        self,
        ascensionRank: getAscensionRank(self.id, { char_ascension: charAscension }),
        hasCharacter: (idOrName) => teamHasCharacter(team, idOrName),
    };
}

function abilityApplies(
    ability: ExpeditionAbility,
    ctx: ExpeditionAbilityContext,
    hook: "battle" | "loot",
    mode: ExpeditionMode,
): boolean {
    if (ability.areas && ability.areas.length > 0 && !ability.areas.includes(ctx.area.id)) return false;
    const modes = hook === "battle" ? ability.battleModes : ability.lootModes;
    if (modes && modes.length > 0 && !modes.includes(mode)) return false;
    if ((ability.requiredAscension ?? 0) > ctx.ascensionRank) return false;
    return true;
}

export interface ExpeditionBattleHookInput {
    area: ExpeditionArea;
    state: ExpeditionState;
    team: ExpeditionTeam;
    /** charId -> ascension rank, gates `requiredAscension` abilities. */
    charAscension?: Record<string, number>;

    myStats: DetailedStats;
    eStats: DetailedStats;
    myBuffs: Buffs;
    eBuffs: Buffs;
    enemy: IentityInfo;
    matchStats: MatchStats;
    notice: string[];
}

/** Runs every active exploration battle hook in team order. */
export async function runExpeditionBattleHooks(input: ExpeditionBattleHookInput): Promise<ActiveExpeditionAbility[]> {
    const active: ActiveExpeditionAbility[] = [];
    for (const char of input.team.all) {
        const ability = expeditionAbilities[char.id];
        if (!ability?.battle) continue;

        const ctx = makeContext(input.team, char, input.area, input.state, input.charAscension);
        if (!abilityApplies(ability, ctx, "battle", "explore")) continue;

        await ability.battle({
            ...ctx,
            myStats: input.myStats,
            eStats: input.eStats,
            myBuffs: input.myBuffs,
            eBuffs: input.eBuffs,
            enemy: input.enemy,
            matchStats: input.matchStats,
            notice: input.notice,
        });
        active.push({ char, ability });
    };
    return active;
}

export interface ExpeditionLootHookInput {
    area: ExpeditionArea;
    mode: ExpeditionMode;
    state: ExpeditionState;
    team: ExpeditionTeam;
    /** charId -> ascension rank, gates `requiredAscension` abilities. */
    charAscension?: Record<string, number>;
    rng: () => number;
}

/** Runs every active loot hook for a single reward event. */
export function runExpeditionLootHooks(input: ExpeditionLootHookInput, event: ExpeditionLootEvent): void {
    for (const char of input.team.all) {
        const ability = expeditionAbilities[char.id];
        if (!ability?.loot) continue;

        const ctx = makeContext(input.team, char, input.area, input.state, input.charAscension);
        if (!abilityApplies(ability, ctx, "loot", input.mode)) continue;

        ability.loot({ ...ctx, rng: input.rng }, event);
    };
}

/**
 * Rolls a rare boss encounter's chests: the primary drop at `chance`, then an
 * independent bonus roll at `extraChance` (default 0). Both pick uniformly from
 * the floor's chest pool, so the bonus can be a different tier, and same-tier
 * drops merge into one stack. A picked chest whose tier is in `upgradeTiers`
 * moves one step up the chest ladder at `upgradeChance` — but only when the
 * upgraded tier is actually in this boss's pool. Upgrade rolls are skipped
 * (consuming no rng) when impossible.
 */
export function rollRareChests(
    event: { chance: number; pool: number[]; extraChance?: number; upgradeChance?: number; upgradeTiers?: number[]; },
    rng: () => number,
): ExpeditionItemStack[] {
    const stacks = new Map<number, number>();
    const upgradeChance = Math.min(1, Math.max(0, event.upgradeChance ?? 0));
    const upgradeTiers = new Set(event.upgradeTiers ?? []);
    for (const chance of [event.chance, event.extraChance ?? 0]) {
        if (event.pool.length === 0) continue;
        const clamped = Math.min(1, Math.max(0, chance));
        // Zero-chance rolls consume no rng, like impossible upgrade rolls.
        if (clamped <= 0 || rng() >= clamped) continue;
        let itemId = event.pool[Math.floor(rng() * event.pool.length)];
        const next = nextChestTier(itemId);
        if (upgradeChance > 0 && upgradeTiers.has(itemId) && next !== undefined && event.pool.includes(next) && rng() < upgradeChance) {
            itemId = next;
        };
        stacks.set(itemId, (stacks.get(itemId) ?? 0) + 1);
    };
    return [...stacks.entries()].map(([itemId, count]) => ({ itemId, count }));
}
