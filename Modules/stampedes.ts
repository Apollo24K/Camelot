import { Client } from "discord.js";
import { enemies, bossMobs, enemyInfo } from "./enemies";
import { IskillInfo, StampedePhaseState, StampedeSchema } from "../types";
import skillInfo from "./skills";
import { addHeal, dealDamage, isStampedeMonth } from "./functions";
import buffInfo from "./buffs";
import delayedBuffs from "./delayedBuffs";
import { AbilityResponse } from "./components";
import { appendStampedeRewardMails, getLatestStampede, getLatestStampedeState, getStampedeByRowId, updateStampedes } from "./queries";
import { withTransaction } from "../postgres";

export const KING_PHASE_DURATION_MS = 24 * 60 * 60 * 1000;
export const KING_PHASE_GRACE_MS = 5 * 60 * 1000;
export const KING_ATTEMPTS = 10;
export const KING_DAMAGE_WEIGHT = 0.5;
export const STAMPEDE_LAST_GENERAL_DAY = 7;
export const STAMPEDE_KING_START_GRACE_DAYS = 1;

export type StampedePhase = "monster" | "general" | "king" | "ended";

/** The subset of a stampede row needed to resolve its phase. */
type StampedePhaseFields = Pick<StampedeSchema, "rewardssent" | "kingphaseends" | "generalsleft">;

/**
 * Resolves the phase of a stampede. A missing King timer while all generals are
 * dead is treated as ended; `loadActiveStampede` starts the timer when needed.
 */
export function getStampedePhase(stampede: StampedePhaseFields, now: Date = new Date()): StampedePhase {
    if (!stampede || stampede.rewardssent) return "ended";
    if (!isStampedeMonth(now)) return "ended";

    if (stampede.kingphaseends) {
        return now.getTime() < new Date(stampede.kingphaseends).getTime() ? "king" : "ended";
    };

    if (now.getDate() > STAMPEDE_LAST_GENERAL_DAY) return "ended";
    if (now.getDate() < 3) return "monster";
    if (stampede.generalsleft > 0) return "general";

    return "ended";
};

/**
 * The last General can die after midnight when a fight started late on day 7.
 * Allow one grace day so that kill is still able to start the King phase.
 */
export function shouldStartKingPhase(stampede: StampedePhaseFields, now: Date = new Date()): boolean {
    return !stampede.rewardssent
        && !stampede.kingphaseends
        && stampede.generalsleft <= 0
        && isStampedeMonth(now)
        && now.getDate() >= 3
        && now.getDate() <= STAMPEDE_LAST_GENERAL_DAY + STAMPEDE_KING_START_GRACE_DAYS;
};

/**
 * Whether a finished stampede is ready to be settled. Callers only pass rows
 * that have participation (`loadStampedeState` filters pending rows out).
 */
export function shouldSettleStampede(stampede: StampedePhaseState, now: Date = new Date()): boolean {
    if (!stampede || stampede.rewardssent) return false;

    if (stampede.kingphaseends) {
        return new Date(stampede.kingphaseends).getTime() + KING_PHASE_GRACE_MS <= now.getTime();
    };

    // The King timer was never written (the generals were not cleared). Settle
    // once the whole event window, including the latest possible King day and
    // the in-flight fight grace, has elapsed.
    if (!isStampedeMonth(now)) return true;
    return now.getDate() > STAMPEDE_LAST_GENERAL_DAY + STAMPEDE_KING_START_GRACE_DAYS + 1;
};

export function getKingAttemptsUsed(stampede: StampedeSchema, userId: string): number {
    return Math.min(KING_ATTEMPTS, stampede.kingattempts?.[userId] ?? 0);
};

export function weightedStampedePoints(totalDamage: number, kingDamage: number): number {
    return Math.max(0, totalDamage - (kingDamage * KING_DAMAGE_WEIGHT));
};

export type StampedeSetKey =
    | "goblin_king"
    | "hollow_fiends"
    | "eggstravaganza"
    | "frostmania";

export interface StampedeEnemy {
    info: enemyInfo;
    /** Label shown in the overview, e.g. "Goblin King". */
    left: string;
    /** Ability this enemy can use during its stampede. Any tier may have one. */
    ability?: IskillInfo;
    /** Player-facing trait lines, shown by `/ability enemy:`. */
    traits?: string[];
};

/** The three tiers a stampede set is fought across. */
export type StampedeTier = "boss" | "general" | "monster";

export interface StampedeSet {
    /** Stored in `stampedes.type`. Never renumber an existing set. */
    id: number;
    key: StampedeSetKey;
    title: string;
    boss: StampedeEnemy;
    general: StampedeEnemy;
    monster: StampedeEnemy;
};

/* ------------------------------------------------------------------------- *
 * Stampede enemy abilities
 *
 * Abilities live next to the set that uses them instead of in the shared,
 * position-indexed `eventBossAbilities` table. This lets every tier (boss,
 * general and monster) carry one, and lets two sets reuse the same enemy with
 * different abilities. Add a new set without touching any other file.
 * ------------------------------------------------------------------------- */

const goblinKingAbility = new skillInfo(4, 30, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
    if ((eStats.hp / eStats.maxhp) > 0.6) {
        ebuff.def.push(new buffInfo("+", 100, 4));
        ebuff.md.push(new buffInfo("+", 100, 4));
        mybuff.dodge.push(new buffInfo("+", -0.1, 4));
        notice.push(`\n✨ **${enemy.name}** increased DEF and MD by **+100** and decreased **${char.name}**'s dodge chance by **10%** for 4 rounds`);
    } else {
        ebuff.cr.push(new buffInfo("+", 0.15, 4));
        ebuff.cd.push(new buffInfo("+", 0.3, 4));
        notice.push(`\n✨ **${enemy.name}** increased crit rate by **15%** and crit damage by **30%** for 4 rounds!`);
    };

    return AbilityResponse.SUCCESS;
}, async () => AbilityResponse.SUCCESS, [99, "Goblin King"]);

const goblinGeneralAbility = new skillInfo(5, 30, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
    const roll = Math.random();
    if (roll < 0.4) {
        const md = Math.random() < 0.5;
        let satk = Math.floor((((md ? eStats.md : eStats.atk) * Math.pow(0.99895, (md ? myStats.mr : myStats.def))) * (1 - (0.2 * Math.random()))) * 1.25);
        addHeal(myStats, eStats, myStats, mybuff, ebuff, matchStats, notice, ``, -satk, {});
        if (myStats.hp < 0) myStats.hp = 0;
        notice.push(`\n✨ **${enemy.name}** has dealt **${satk}** ${md ? "magic " : ""}damage`);
    } else if (roll < 0.78) { // 0.4 + 0.38 = 0.78
        const md = Math.random() < 0.5;
        if (md) eStats.md += Math.floor(eStats.md * 0.1);
        else eStats.atk += Math.floor(eStats.atk * 0.1);
        notice.push(`\n✨ **${enemy.name}** has increased ${md ? "MD" : "ATK"} by **10%**`);
    } else {
        const addShield = 1000 + Math.floor(Math.random() * 1000);
        eStats.shield += addShield;
        notice.push(`\n✨ **${enemy.name}** has gained **${addShield}** shield!`);
    };

    return AbilityResponse.SUCCESS;
}, async () => AbilityResponse.SUCCESS, [99, "Goblin General"]);

const pumpkinLordAbility = new skillInfo(6, 30, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
    if ((eStats.hp / eStats.maxhp) > 0.6) {
        ebuff.def.push(new buffInfo("+", 100, 4));
        ebuff.md.push(new buffInfo("+", 100, 4));
        mybuff.dodge.push(new buffInfo("+", -0.1, 4));
        notice.push(`\n🎃 **${enemy.name}** increased DEF and MD by **+100** and decreased **${char.name}**'s dodge chance by **10%** for 4 rounds`);
    } else {
        ebuff.cr.push(new buffInfo("+", 0.15, 4));
        ebuff.cd.push(new buffInfo("+", 0.3, 4));
        notice.push(`\n🎃 **${enemy.name}** increased crit rate by **15%** and crit damage by **30%** for 4 rounds!`);
    };

    return AbilityResponse.SUCCESS;
}, async () => AbilityResponse.SUCCESS, [99, "Pumpkin King"]);

const pumpkinGeneralAbility = new skillInfo(7, 30, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
    const roll = Math.random();
    if (roll < 0.4) {
        const md = Math.random() < 0.5;
        let satk = Math.floor((((md ? eStats.md : eStats.atk) * Math.pow(0.99895, (md ? myStats.mr : myStats.def))) * (1 - (0.2 * Math.random()))) * 1.25);
        addHeal(myStats, eStats, myStats, mybuff, ebuff, matchStats, notice, ``, -satk, {});
        if (myStats.hp < 0) myStats.hp = 0;
        notice.push(`\n🎃 **${enemy.name}** has dealt **${satk}** ${md ? "magic " : ""}damage`);
    } else if (roll < 0.78) { // 0.4 + 0.38 = 0.78
        const md = Math.random() < 0.5;
        if (md) eStats.md += Math.floor(eStats.md * 0.1);
        else eStats.atk += Math.floor(eStats.atk * 0.1);
        notice.push(`\n🎃 **${enemy.name}** has increased ${md ? "MD" : "ATK"} by **10%**`);
    } else {
        const addShield = 1000 + Math.floor(Math.random() * 1000);
        eStats.shield += addShield;
        notice.push(`\n🎃 **${enemy.name}** has gained **${addShield}** shield!`);
    };

    return AbilityResponse.SUCCESS;
}, async () => AbilityResponse.SUCCESS, [99, "Pumpkin General"]);

const eggsplorerAbility = new skillInfo(9, 50, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
    notice.push(`\n🥚 **${enemy.name}** used spit! But nothing happened...`);

    return AbilityResponse.SUCCESS;
}, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
    setTimeout(() => {
        eStats.image = "https://i.ibb.co/gP8KVvZ/eggsplorer.gif";
    }, 20000);

    return AbilityResponse.SUCCESS;
}, [99, "Eggsplorer"]);

const eggsecutionerAbility = new skillInfo(10, 30, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
    const roll = Math.random();
    if (roll < 0.4) {
        const md = Math.random() < 0.5;
        let satk = Math.floor((((md ? eStats.md : eStats.atk) * Math.pow(0.99895, (md ? myStats.mr : myStats.def))) * (1 - (0.2 * Math.random()))) * 1.25);
        addHeal(myStats, eStats, myStats, mybuff, ebuff, matchStats, notice, ``, -satk, {});
        if (myStats.hp < 0) myStats.hp = 0;
        notice.push(`\n🥚 **${enemy.name}** has dealt **${satk}** ${md ? "magic " : ""}damage`);
    } else if (roll < 0.78) { // 0.4 + 0.38 = 0.78
        const md = Math.random() < 0.5;
        if (md) eStats.md += Math.floor(eStats.md * 0.1);
        else eStats.atk += Math.floor(eStats.atk * 0.1);
        notice.push(`\n🥚 **${enemy.name}** has increased ${md ? "MD" : "ATK"} by **10%**`);
    } else {
        const addShield = 1000 + Math.floor(Math.random() * 1000);
        eStats.shield += addShield;
        notice.push(`\n🥚 **${enemy.name}** has gained **${addShield}** shield!`);
    };

    return AbilityResponse.SUCCESS;
}, async () => AbilityResponse.SUCCESS, [99, "Eggsecutioner"]);

const aneiraAbility = new skillInfo(11, 70, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
    if (myStats.unbuffable) return AbilityResponse.FAILURE;

    myStats.unbuffable = true;
    myStats.delayedBuffs.push(new delayedBuffs(matchStats.round + 2, async (myStats) => {
        myStats.unbuffable = false;
        return AbilityResponse.SUCCESS;
    }, 1));

    notice.push(`\n❄️ **${enemy.name}** encased **${char.name}** in ice! Non-instant buffs are sealed for **2** rounds.`);

    [0.6, 0.8, 2.2].forEach((atkMultiplier, i) => myStats.delayedBuffs.push(new delayedBuffs(matchStats.round + 3 + i, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice) => {
        dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `❄️ **${enemy.name}**'s frozen lance`, { atkMultiplier, element: 1, canCounter: false });

        return AbilityResponse.SUCCESS;
    })));

    return AbilityResponse.SUCCESS;
}, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
    eStats.stampedeMitigation = 0.7;
    eStats.element = 1;

    matchStats.on("attack", ({ caster, target, targetBuff, options }) => {
        if (caster === eStats) {
            if ((options.damage ?? 0) > 0) targetBuff.hp.push(new buffInfo("+", -Math.max(1, Math.floor(target.hp * 0.05)), 2));
        } else if (target === eStats && options.element === 1 && eStats.stampedeMitigation > 0) {
            eStats.stampedeMitigation = Math.max(0, eStats.stampedeMitigation - 0.05);
            const gain = Math.max(1, Math.floor(eStats.atk * 0.05));
            eStats.atk += gain;
            ebuff.atk.push(new buffInfo("+", gain, 9999));
            notice.push(`\n❄️ **${enemy.name}**'s frost armor cracked! Mitigation: **${Math.round(eStats.stampedeMitigation * 100)}%**, ATK **+${gain}**.`);
        };
    });

    matchStats.on("burn", ({ caster, target, targetBuff, options }) => {
        if (target === eStats && caster === myStats && eStats.stampedeMitigation > 0) {
            eStats.stampedeMitigation = Math.max(0, eStats.stampedeMitigation - 0.05);
            const gain = Math.max(1, Math.floor(eStats.atk * 0.05));
            eStats.atk += gain;
            ebuff.atk.push(new buffInfo("+", gain, 9999));
            notice.push(`\n❄️ **${enemy.name}**'s frost armor cracked! Mitigation: **${Math.round(eStats.stampedeMitigation * 100)}%**, ATK **+${gain}**.`);
        };
    });

    return AbilityResponse.SUCCESS;
}, [99, "Aneira"]);

const yetiAbility = new skillInfo(12, 50, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
    eStats.yetiUses = (eStats.yetiUses ?? 0) + 1;
    const empowered = eStats.yetiUses > 5;

    notice.push(`\n🪨 **${enemy.name}** ${empowered ? "unleashes a berserk flurry" : "strikes"} with **4** hits!`);

    for (let i = 0; i < 4; i++) dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `🪨 **${enemy.name}**`, { atkMultiplier: empowered ? 2.4 : 1.2, critChance: empowered ? -1 : Math.random() });

    return AbilityResponse.SUCCESS;
}, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
    eStats.stampedeMitigation = 0.35;

    matchStats.on("attack", ({ caster, target, options }) => {
        if (target !== eStats || caster === eStats || options.element !== 1 || eStats.stampedeMitigation <= 0) return;

        eStats.stampedeMitigation = Math.max(0, eStats.stampedeMitigation - 0.05);
        notice.push(`\n❄️ **${enemy.name}**'s hide cracked! Mitigation: **${Math.round(eStats.stampedeMitigation * 100)}%**.`);
    });

    matchStats.on("burn", ({ caster, target, targetBuff, options }) => {
        if (target === eStats && caster === myStats && eStats.stampedeMitigation > 0) {
            eStats.stampedeMitigation = Math.max(0, eStats.stampedeMitigation - 0.05);
            notice.push(`\n❄️ **${enemy.name}**'s hide cracked! Mitigation: **${Math.round(eStats.stampedeMitigation * 100)}%**`);
        };
    });

    myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice) => {
        if (eStats.timeFrozen) {
            eStats.yetiLastFrozenRound = matchStats.round;
            return AbilityResponse.SUCCESS;
        };
        if (matchStats.round - (eStats.yetiLastFrozenRound ?? 0) < 10) return AbilityResponse.SUCCESS;
        eStats.yetiLastFrozenRound = matchStats.round;

        const boulder = Math.max(1, Math.floor(myStats.maxhp * 0.25));
        dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `🪨 **${enemy.name}** hurled a colossal boulder!`, { overwriteDamage: boulder, ignoreShield: true, dodge: false, block: false, canCounter: false });

        myStats.maxhp = Math.max(1, myStats.maxhp - boulder);
        myStatsFixed.maxhp = myStats.maxhp;
        if (myStats.hp > myStats.maxhp) myStats.hp = myStats.maxhp;
        if (myStatsFixed.hp > myStatsFixed.maxhp) myStatsFixed.hp = myStatsFixed.maxhp;

        notice.push(`\n💔 **${char.name}**'s max HP was reduced by **${boulder}**!`);

        return AbilityResponse.SUCCESS;
    }, 9999));

    return AbilityResponse.SUCCESS;
}, [99, "Yeti"]);

const wraithAbility = new skillInfo(13, 9999, async () => AbilityResponse.SUCCESS, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
    myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice) => {
        if (matchStats.round === 11) {
            eStats.hp = eStats.maxhp;
            notice.push(`\n👻 **${enemy.name}** shed their earthly shell, recovering all HP!`);
        };
        if (matchStats.round >= 11) {
            eStats.def = 0;
            eStats.mr = 0;
        };

        dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `❄️ **${enemy.name}**`, { atkMultiplier: 0.25, magicDamage: true, mdChance: -1, element: 1, dodge: false, block: false, canCounter: false });

        return AbilityResponse.SUCCESS;
    }, 9999));

    return AbilityResponse.SUCCESS;
}, [99, "Wraiths"]);

/* ------------------------------------------------------------------------- *
 * Sets
 * ------------------------------------------------------------------------- */

export const stampedeSets: Record<StampedeSetKey, StampedeSet> = {
    goblin_king: {
        id: 0,
        key: "goblin_king",
        title: "Return of the Goblin King",
        boss: {
            info: bossMobs[4],
            left: "Goblin King",
            ability: goblinKingAbility,
            traits: [
                "Above **60%** HP, increases its DEF and MD by **+100** and lowers the player's dodge chance by **10%** for **4** rounds",
                "Below **60%** HP, increases its crit rate by **15%** and crit damage by **30%** for **4** rounds",
                "**Active**: Uses whichever effect matches its current HP (**30** <:mana:1047269152957661255>)",
            ],
        },
        general: {
            info: bossMobs[5],
            left: "Goblin Generals",
            ability: goblinGeneralAbility,
            traits: [
                "**Active**: **40%** chance to strike for **125%** damage, **38%** chance to raise its ATK or MD by **10%**, otherwise gains **1000-2000** shield (**30** <:mana:1047269152957661255>)",
            ],
        },
        monster: {
            info: enemies[3],
            left: "Goblins defeated",
            traits: ["No special traits."],
        },
    },

    hollow_fiends: {
        id: 1,
        key: "hollow_fiends",
        title: "Curse of the Hollow Fiends",
        boss: {
            info: bossMobs[6],
            left: "Pumpkin Lord",
            ability: pumpkinLordAbility,
            traits: [
                "Above **60%** HP, increases its DEF and MD by **+100** and lowers the player's dodge chance by **10%** for **4** rounds",
                "Below **60%** HP, increases its crit rate by **15%** and crit damage by **30%** for **4** rounds",
                "**Active**: Uses whichever effect matches its current HP (**30** <:mana:1047269152957661255>)",
            ],
        },
        general: {
            info: bossMobs[7],
            left: "Pumpkin Generals",
            ability: pumpkinGeneralAbility,
            traits: [
                "**Active**: **40%** chance to strike for **125%** damage, **38%** chance to raise its ATK or MD by **10%**, otherwise gains **1000-2000** shield (**30** <:mana:1047269152957661255>)",
            ],
        },
        monster: {
            info: bossMobs[8],
            left: "Pumpkin Imps defeated",
            traits: ["No special traits."],
        },
    },

    eggstravaganza: {
        id: 2,
        key: "eggstravaganza",
        title: "Eggstravaganza of the Shells",
        boss: {
            info: bossMobs[9],
            left: "Eggsplorer",
            ability: eggsplorerAbility,
            traits: [
                "**Active**: Spits... (**50** <:mana:1047269152957661255>)",
            ],
        },
        general: {
            info: bossMobs[10],
            left: "Eggsecutioners",
            ability: eggsecutionerAbility,
            traits: [
                "**Active**: **40%** chance to strike for **125%** damage, **38%** chance to raise its ATK or MD by **10%**, otherwise gains **1000-2000** shield (**30** <:mana:1047269152957661255>)",
            ],
        },
        monster: {
            info: bossMobs[11],
            left: "Eggs defeated",
            traits: ["No special traits."],
        },
    },

    frostmania: {
        id: 3,
        key: "frostmania",
        title: "Frostmania",
        boss: {
            info: bossMobs[12],
            left: "Aneira",
            ability: aneiraAbility,
            traits: [
                "❄️ **Frost Armor**: takes **70%** less damage. Every <a:frost1:1504497507185725473><a:frost2:1504497408233705512> hit or __BURN__ she takes cracks it by **5%** and grants her **+5%** ATK",
                "All of her attacks apply a **5%** HP DoT for **2** rounds",
                "**Active**: Encases the player in ice, sealing non-instant buffs for **2** rounds, then follows up with three frozen lances dealing **60%**, **80%** and **220%** damage (**70** <:mana:1047269152957661255>)",
            ],
        },
        general: {
            info: bossMobs[13],
            left: "Yeti",
            ability: yetiAbility,
            traits: [
                "❄️ **Frost Hide**: takes **35%** less damage. Every <a:frost1:1504497507185725473><a:frost2:1504497408233705512> hit or __BURN__ it takes cracks it by **5%**",
                "Every **10** rounds hurls a boulder dealing **25%** of the player's max HP as unavoidable damage and permanently lowering their max HP by the same amount. Freezing it at the right moment skips the boulder attack.",
                "**Active**: Strikes with **4** hits at **120%** damage each. After **5** uses it unleashes a berserk flurry at **240%** damage with guaranteed critical hits (**50** <:mana:1047269152957661255>)",
            ],
        },
        monster: {
            info: bossMobs[14],
            left: "Wraiths defeated",
            ability: wraithAbility,
            traits: [
                "Deals **25%** magic <a:frost1:1504497507185725473><a:frost2:1504497408233705512> damage to the player every round",
                "At round **11** sheds its earthly shell, recovering all HP, and its DEF and MR drop to **0** for the rest of the fight",
            ],
        },
    },
};

/** Every `enemyInfo` referenced by a stampede set, deduplicated by name. */
export const stampedeEnemies: enemyInfo[] = Object.values(stampedeSets)
    .flatMap((set) => [set.boss.info, set.general.info, set.monster.info])
    .filter((enemy, i, list) => list.findIndex((e) => e.name === enemy.name) === i);

export interface StampedeEnemyMatch {
    set: StampedeSet;
    tier: StampedeTier;
    entry: StampedeEnemy;
};

/**
 * Resolves which stampede set and tier an enemy belongs to. Only enemies
 * declared in `bossMobs` are considered, so a shared dungeon mob that a set
 * reuses as its monster tier (e.g. `enemies[3]` for goblin_king) still resolves
 * to its own entry instead of the stampede's.
 */
export function findStampedeEnemy(enemy: unknown): StampedeEnemyMatch | undefined {
    if (!enemy || !bossMobs.includes(enemy as enemyInfo)) return undefined;

    for (const set of Object.values(stampedeSets)) {
        for (const tier of ["boss", "general", "monster"] as StampedeTier[]) {
            if (set[tier].info === enemy) return { set, tier, entry: set[tier] };
        };
    };

    return undefined;
};

/** Lookup by the numeric id stored in `stampedes.type`. */
const stampedeSetsById = new Map<number, StampedeSet>(
    Object.values(stampedeSets).map((set) => [set.id, set])
);

/* ------------------------------------------------------------------------- *
 * Rotation plan
 * ------------------------------------------------------------------------- */

/**
 * Which set each stampede uses. Key = stampede number (`stampedes.rowid`, the
 * `#N` shown in the overview and by `/mod participation`).
 *
 * Rows are created ~1.5 months before their event and this plan is checked
 * when the row is read, so adding an entry also updates an already-created row.
 * Any stampede that is not listed here uses `STAMPEDE_DEFAULT_SET`.
 */
export const STAMPEDE_PLAN: Record<number, StampedeSetKey | undefined> = {
    // 14: "hollow_fiends",
    // 15: "eggstravaganza",
    31: "frostmania",
};

/** Set used when a stampede is not listed in `STAMPEDE_PLAN`. */
export const STAMPEDE_DEFAULT_SET: StampedeSetKey = "goblin_king";

function stampedeRowId(rowid: number | string): number {
    const id = Math.trunc(Number(rowid));
    return Number.isFinite(id) ? id : 0;
};

/** Set key chosen when a row is created. */
export function resolveStampedeSetKey(rowid: number | string): StampedeSetKey {
    return STAMPEDE_PLAN[stampedeRowId(rowid)] ?? STAMPEDE_DEFAULT_SET;
};

/**
 * Set used when a row is read. The plan wins (so it can fix a row that was
 * created before the plan was edited), then the stored `type`, then the
 * default set. Never throws on an unknown set id.
 */
export function getStampedeSet(stampede: Pick<StampedeSchema, "rowid" | "type">): StampedeSet {
    const planned = STAMPEDE_PLAN[stampedeRowId(stampede.rowid)];
    if (planned) return stampedeSets[planned];

    return stampedeSetsById.get(Number(stampede.type)) ?? stampedeSets[STAMPEDE_DEFAULT_SET];
};

/** Set stored under a numeric `stampedes.type` value. */
export function getStampedeSetByType(type: number | string): StampedeSet {
    return stampedeSetsById.get(Number(type)) ?? stampedeSets[STAMPEDE_DEFAULT_SET];
};

/* ------------------------------------------------------------------------- *
 * Loading / phase state
 * ------------------------------------------------------------------------- */

/**
 * Fetches the active stampede and starts the King phase timer if the last
 * general has died but the timer was never written (e.g. old data or a
 * failed update). Keeping this in one helper ensures the command, party,
 * select and Time handler all resolve the same phase.
 */
export async function loadActiveStampede(now: Date = new Date()): Promise<StampedeSchema | undefined> {
    const stampede = await getLatestStampede();
    if (!stampede) return undefined;
    if (!shouldStartKingPhase(stampede, now)) return stampede;

    const kingphaseends = new Date(now.getTime() + KING_PHASE_DURATION_MS);
    const updated = await updateStampedes(stampede.rowid, {
        kingphaseends: { type: "set", value: kingphaseends },
    }, "rewardssent = FALSE AND kingphaseends IS NULL");

    // If another request won the race, return the row it wrote instead of a
    // locally computed timer.
    if (updated > 0) return { ...stampede, kingphaseends };
    return (await getLatestStampede()) ?? stampede;
};

/**
 * Lightweight variant for the per-minute Time tick. It avoids loading the
 * participation blobs while still being able to start the King timer.
 */
export async function loadStampedeState(now: Date = new Date()): Promise<StampedePhaseState | undefined> {
    const stampede = await getLatestStampedeState();
    if (!stampede) return undefined;
    if (!shouldStartKingPhase(stampede, now)) return stampede;

    const kingphaseends = new Date(now.getTime() + KING_PHASE_DURATION_MS);
    const updated = await updateStampedes(stampede.rowid, {
        kingphaseends: { type: "set", value: kingphaseends },
    }, "rewardssent = FALSE AND kingphaseends IS NULL");

    if (updated > 0) return { ...stampede, kingphaseends };
    return (await getLatestStampedeState()) ?? stampede;
};

/* ------------------------------------------------------------------------- *
 * Rewards
 * ------------------------------------------------------------------------- */

export const prizePool = {
    deluxe: 52,
    royal: 244,
    glorious: 596,
    ssticket: 60,
    sticket: 228,
    aticket: 890,
    kernel: 1483,
    gems: 1092,
    coins: 3000000,
    fragmenta: 800, // item 860
};

type PrizePool = typeof prizePool;

type PlayerRewardObject = {
    id: string;
    points: number;
    rounds: number;
} & Partial<PrizePool>;

export function participationPrize(rounds: number) {
    const rewards: PrizePool = {
        deluxe: (rounds < 24) ? 0 : ((rounds < 120) ? 1 : 2),
        royal: 0,
        glorious: 0,
        ssticket: (rounds < 14) ? 0 : ((rounds < 80) ? 1 : 2),
        sticket: 0,
        aticket: 0,
        kernel: Math.min(Math.floor(rounds * 0.08), 16),
        gems: Math.min(Math.floor(rounds * 0.1), 30),
        coins: (rounds < 200) ? rounds * 50 : Math.min(10000 + ((rounds - 200) * 20), 25000),
        fragmenta: Math.min(Math.floor(rounds * 0.1), 10), // item 860
    };

    // Royal
    if (rounds < 7) rewards.royal = 0;
    else if (rounds < 15) rewards.royal = 1;
    else if (rounds < 24) rewards.royal = 2;
    else if (rounds < 46) rewards.royal = 3;
    else if (rounds < 97) rewards.royal = 4;
    else if (rounds < 192) rewards.royal = 5;
    else rewards.royal = 6;

    // Glorious
    if (rounds < 4) rewards.glorious = 0;
    else if (rounds < 6) rewards.glorious = 1;
    else if (rounds < 10) rewards.glorious = 2;
    else if (rounds < 17) rewards.glorious = 3;
    else if (rounds < 34) rewards.glorious = 4;
    else if (rounds < 59) rewards.glorious = 5;
    else if (rounds < 83) rewards.glorious = 6;
    else if (rounds < 145) rewards.glorious = 7;
    else if (rounds < 209) rewards.glorious = 8;
    else rewards.glorious = 9;

    // S Ticket
    if (rounds < 3) rewards.sticket = 0;
    else if (rounds < 7) rewards.sticket = 1;
    else if (rounds < 19) rewards.sticket = 2;
    else if (rounds < 38) rewards.sticket = 3;
    else if (rounds < 73) rewards.sticket = 4;
    else if (rounds < 114) rewards.sticket = 5;
    else if (rounds < 167) rewards.sticket = 6;
    else if (rounds < 245) rewards.sticket = 7;
    else rewards.sticket = 8;

    // A Ticket
    if (rounds < 1) rewards.aticket = 0;
    else if (rounds < 5) rewards.aticket = 1;
    else if (rounds < 10) rewards.aticket = 2;
    else if (rounds < 16) rewards.aticket = 3;
    else if (rounds < 32) rewards.aticket = 4;
    else if (rounds < 53) rewards.aticket = 5;
    else if (rounds < 72) rewards.aticket = 6;
    else if (rounds < 115) rewards.aticket = 7;
    else if (rounds < 149) rewards.aticket = 8;
    else if (rounds < 184) rewards.aticket = 9;
    else if (rounds < 267) rewards.aticket = 10;
    else rewards.aticket = 11;

    return rewards;
};

function distributePrizes(players: PlayerRewardObject[], prizePool: PrizePool) {
    // calculate total points
    let totalPoints = players.reduce((total, player) => total + player.points, 0);

    // Fall back to an equal split when nobody recorded weighted points, and
    // bail out entirely when there are no players (avoids an infinite loop
    // while distributing remainder prizes).
    if (totalPoints <= 0) {
        players.forEach((player) => player.points = 1);
        totalPoints = players.length;
    };
    if (totalPoints <= 0) return players;

    // distribute prizes
    let remainingPrizes = { ...prizePool };
    const prizeKeys = Object.keys(prizePool) as (keyof PrizePool)[];

    players.forEach(player => {
        prizeKeys.forEach((e) => {
            const prize = Math.floor((player.points / totalPoints) * prizePool[e]);
            remainingPrizes[e] -= prize;
            player[e] = prize;
        });
    });

    // distribute remaining prizes randomly
    // for (let prize in remainingPrizes) {
    //     while (remainingPrizes[prize] > 0) {
    //         players[Math.floor(Math.random() * players.length)][prize]++;
    //         remainingPrizes[prize]--;
    //     };
    // };

    // distribute remaining prizes
    players.sort((a, b) => b.points - a.points);
    for (const prize in remainingPrizes) {
        while (remainingPrizes[prize as keyof PrizePool] > 0) {
            for (let i = 0; i < players.length; i++) {
                if (remainingPrizes[prize as keyof PrizePool] === 0) break;
                players[i][prize as keyof PlayerRewardObject]++;
                remainingPrizes[prize as keyof PrizePool]--;
            };
        };
    };

    return players;
};

/**
 * Settles a stampede and returns whether it is now safe for the caller to move
 * on (settled, already settled, or nothing to pay). A false return means a
 * retry is needed, so callers must not orphan the row by creating a new one.
 * The row lock serializes concurrent settlement of the same stampede while
 * still allowing different rows to settle independently.
 */
export async function endStampede(stampedeRowId?: number, client?: Client): Promise<boolean> {
    const rowId = stampedeRowId ?? (await getLatestStampede())?.rowid;
    if (!rowId) return true;

    const paidPlayerIds: string[] = [];
    try {
        await withTransaction(async (tx) => {
            const { rows: [stampede] } = await tx.query(
                `SELECT * FROM stampedes WHERE rowid = $1 FOR UPDATE`,
                [rowId],
            ) as { rows: StampedeSchema[]; };

            if (!stampede || stampede.rewardssent) return;

            const participation = stampede.participation ?? {};
            // A pending row that was created ahead of its event month must not be
            // marked as settled before anyone has played.
            if (Object.keys(participation).length === 0) return;

            const ids = new Set([
                ...Object.keys(participation),
                ...Object.keys(stampede.kingdamage ?? {}),
            ]);

            const players: PlayerRewardObject[] = [...ids].map((id) => {
                const entry = participation[id];
                const damage = Number(entry?.[0]) || 0;
                const kingDamage = Number(stampede.kingdamage?.[id]) || 0;
                return {
                    id,
                    points: weightedStampedePoints(damage, kingDamage),
                    rounds: Number(entry?.[1]) || 0,
                };
            });
            const playersWithPrizes = distributePrizes(players, prizePool);

            const settlementKey = `Stampede Rewards (#${stampede.rowid})`;
            const mails = playersWithPrizes.map((player) => {
                const paricipationRewards = participationPrize(player.rounds);
                return {
                    id: player.id,
                    mail: {
                        "type": "2,4,8,9",
                        "rewards": `coins|${paricipationRewards.coins + (player.coins ?? 0)},gems|${paricipationRewards.gems + (player.gems ?? 0)},item|458|${paricipationRewards.deluxe + (player.deluxe ?? 0)},item|457|${paricipationRewards.royal + (player.royal ?? 0)},item|454|${paricipationRewards.glorious + (player.glorious ?? 0)},item|683|${paricipationRewards.kernel + (player.kernel ?? 0)},ss ticket|${paricipationRewards.ssticket + (player.ssticket ?? 0)},s ticket|${paricipationRewards.sticket + (player.sticket ?? 0)},a ticket|${paricipationRewards.aticket + (player.aticket ?? 0)},item|860|${paricipationRewards.fragmenta + (player.fragmenta ?? 0)}`,
                        "message": settlementKey,
                        "date": Date.now(),
                    },
                };
            });

            await appendStampedeRewardMails(mails, tx);
            await tx.query(
                `UPDATE stampedes SET rewardssent = TRUE WHERE rowid = $1 AND rewardssent = FALSE`,
                [rowId],
            );
            paidPlayerIds.push(...playersWithPrizes.map((player) => player.id));
        });

        // updateUsers does not touch the cache, so evict paid players to make
        // the new-mail notification visible immediately.
        if (client) {
            for (const playerId of paidPlayerIds) {
                client.userCache.delete(playerId);
            };
        };
        if (paidPlayerIds.length > 0) console.log("Rewards sent successfully!");
        return true;
    } catch (error) {
        console.error("Failed to send stampede rewards:", error);
        return false;
    };
};
