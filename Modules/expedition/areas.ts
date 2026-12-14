import { DetailedStats, ExpeditionState } from "../../types";
import { enemies, enemyInfo, expeditionBosses, expeditionEnemies, floors } from "../enemies";
import { baseEP } from "../functions";
import { MAX_AREA_PROGRESS } from "./core";

interface ExpeditionAreaLoot {
    itemId: number;
    /** The item only enters the pool once this many floors have been cleared. */
    minProgress?: number;
    weight?: number;
}

interface ExpeditionStory {
    floor: number;
    title: string;
    text: string;
}

interface ExpeditionBoss {
    /** The floor this boss normally guards. */
    floor: number;
    enemy: enemyInfo;
    /**
     * Reserved for future boss-specific drops. Bosses currently drop a chest
     * from the floor's tier instead, so these arrays are intentionally empty.
     */
    loot: ExpeditionAreaLoot[];
}

export interface ExpeditionArea {
    id: number;
    name: string;
    emoji: string;
    summary: string;
    expiresAt?: number;
    baseFloor: number;
    /** Ordinary enemy definitions for floors without a boss. */
    enemies: enemyInfo[];
    /** Boss guarding each boss floor. */
    bosses: ExpeditionBoss[];
    loot: ExpeditionAreaLoot[];
    stories: ExpeditionStory[];
    color: number;
}

/** Chance a rare boss encounter drops a chest while its floor is still undefeated. */
export const RARE_CHEST_CHANCE_UNDEFEATED = 0.25;
/** Chance a rare boss encounter drops a chest once its floor has been cleared. */
export const RARE_CHEST_CHANCE_DEFEATED = 1.0;

/**
 * Three-chest windows, ordered from lowest to highest rarity.
 * Chest ids: 451 Common, 452 Rare, 453 Sublime, 454 Glorious,
 * 456 Luxurious, 457 Royal.
 */
const CHEST_WINDOWS: number[][] = [
    [451, 452, 453],
    [452, 453, 454],
    [453, 454, 456],
    [454, 456, 457],
];

/** Chests a specific boss can drop, based on the floor it guards. */
export function bossChestPool(floor: number): number[] {
    if (floor >= 50) return CHEST_WINDOWS[3];
    if (floor >= 40) return CHEST_WINDOWS[2];
    if (floor >= 20) return CHEST_WINDOWS[1];
    return CHEST_WINDOWS[0];
}

/** Every chest tier in rarity order, lowest to highest. */
export const CHEST_TIERS: number[] = [451, 452, 453, 454, 456, 457];

/** The tier one step up the chest ladder, or undefined at the top (Royal). */
export function nextChestTier(itemId: number): number | undefined {
    const index = CHEST_TIERS.indexOf(itemId);
    if (index < 0 || index >= CHEST_TIERS.length - 1) return undefined;
    return CHEST_TIERS[index + 1];
}

/** HP compounds by this factor on every cleared expedition floor. */
const EXPEDITION_HP_GROWTH = 1.10;
/** ATK and MD compound aggressively, but slightly slower than HP. */
const EXPEDITION_ATK_GROWTH = 1.08;
/**
 * DEF and MR compound slowly. Both reach the 90% damage-reduction cap around
 * floor 45; beyond that they still grow but no longer add mitigation.
 */
const EXPEDITION_DEF_GROWTH = 1.03;

/** Base boss bonuses; both grow by 2% for every 10th floor. */
const EXPEDITION_BOSS_HP_BASE = 1.15;
const EXPEDITION_BOSS_STAT_BASE = 1.08;
const EXPEDITION_BOSS_RAMP_PER_10_FLOORS = 0.02;

export interface ExpeditionGrowth {
    hp: number;
    atk: number;
    def: number;
}

/** Per-progress stat multipliers applied to every expedition encounter. */
export function expeditionGrowth(progress: number): ExpeditionGrowth {
    const p = Math.max(0, progress);
    return {
        hp: Math.pow(EXPEDITION_HP_GROWTH, p),
        atk: Math.pow(EXPEDITION_ATK_GROWTH, p),
        def: Math.pow(EXPEDITION_DEF_GROWTH, p),
    };
}

export interface BossStatMultipliers {
    hp: number;
    stats: number;
}

/** Boss bonuses scale with the floor number, so late bosses hit noticeably harder. */
export function bossStatMultipliers(floorNumber: number): BossStatMultipliers {
    const ramp = EXPEDITION_BOSS_RAMP_PER_10_FLOORS * Math.floor(floorNumber / 10);
    // Round away floating-point noise (e.g. 1.1800000000000002) so the bonuses stay clean.
    return {
        hp: Math.round((EXPEDITION_BOSS_HP_BASE + ramp) * 100) / 100,
        stats: Math.round((EXPEDITION_BOSS_STAT_BASE + ramp) * 100) / 100,
    };
}

export const areas: ExpeditionArea[] = [
    // Non-winter areas are disabled while we focus on the winter event.
    /* {
        id: 1,
        name: "The Isle of the Blessed",
        emoji: "🏝️",
        summary: "An ancient, mystical lake island near the Great Seas of Meredor that serves as the sacred home of the High Priestesses of the Old Religion, too a place ofmagical bargains.",
        baseFloor: 5,
        enemies: [
            enemies[0],
            enemies[1],
            enemies[2],
            enemies[3],
            enemies[5],
            enemies[6],
        ],
        bosses: [
            { floor: 10, enemy: expeditionBosses[14], loot: [] },
            { floor: 20, enemy: expeditionBosses[15], loot: [] },
            { floor: 30, enemy: expeditionBosses[0], loot: [] },
            { floor: 40, enemy: expeditionBosses[3], loot: [] },
            { floor: 50, enemy: expeditionBosses[2], loot: [] },
            { floor: 60, enemy: expeditionBosses[1], loot: [] },
            { floor: 70, enemy: expeditionBosses[4], loot: [] },
        ],
        color: 0x67d8b5,
        loot: [
            { itemId: 50, weight: 8 },
            { itemId: 51, weight: 8 },
            { itemId: 40, weight: 7 },
            { itemId: 41, weight: 7 },
            { itemId: 42, weight: 6 },
            { itemId: 43, minProgress: 6, weight: 6 },
            { itemId: 44, minProgress: 14, weight: 4 },
            { itemId: 45, minProgress: 14, weight: 4 },
            { itemId: 52, minProgress: 24, weight: 3 },
            { itemId: 53, minProgress: 24, weight: 3 },
            { itemId: 46, minProgress: 32, weight: 2 },
            { itemId: 47, minProgress: 40, weight: 2 },
        ],
        stories: [
            { floor: 1, title: "The Blessed Shore", text: "Your boots sink into warm white sand. Beyond the treeline, a stone arch hums with a song you almost recognise. The isle has been waiting." },
            { floor: 10, title: "The Singing Stones", text: "Old statues line the path, each one facing the sea. As you pass, their lips move without sound. A warning, perhaps — or an invitation." },
            { floor: 25, title: "The Sunken Chapel", text: "A chapel rises from the shallows, its bell tower wrapped in coral. The water inside is perfectly still, and something beneath it is looking back." },
            { floor: 40, title: "The Orchard of Avalon", text: "Silver apples hang from trees that should not bear fruit. A knight in rusted armour kneels beneath them, whispering names that time has forgotten." },
            { floor: 55, title: "The Edge of the Veil", text: "The island narrows to a single path. On one side lies the sea; on the other, a country that is not there. The veil is thin enough to touch." },
            { floor: 70, title: "The Heart of the Isle", text: "At the summit stands a sword-shaped stone. The song is loudest here. The isle has shown you its heart — and it will never quite let you go." },
        ],
    },
    {
        id: 2,
        name: "The Darkling Woods",
        emoji: "🪾",
        summary: "A vast, dense forest directly surrounding Camelot that serves as a shadowy setting for secret meetings, ambushes, and magical encounters.",
        baseFloor: 25,
        enemies: [
            enemies[2],
            enemies[6],
            expeditionEnemies[0],
            enemies[11],
            enemies[13],
            enemies[33],
        ],
        bosses: [
            { floor: 10, enemy: expeditionBosses[16], loot: [] },
            { floor: 20, enemy: expeditionBosses[17], loot: [] },
            { floor: 30, enemy: expeditionBosses[18], loot: [] },
            { floor: 40, enemy: expeditionBosses[5], loot: [] },
            { floor: 50, enemy: expeditionBosses[6], loot: [] },
            { floor: 60, enemy: expeditionBosses[7], loot: [] },
            { floor: 70, enemy: expeditionBosses[8], loot: [] },
        ],
        color: 0x4f8f5c,
        loot: [
            { itemId: 50, weight: 7 },
            { itemId: 51, weight: 7 },
            { itemId: 41, weight: 7 },
            { itemId: 42, weight: 7 },
            { itemId: 43, weight: 6 },
            { itemId: 35, minProgress: 8, weight: 5 },
            { itemId: 52, minProgress: 10, weight: 5 },
            { itemId: 53, minProgress: 10, weight: 5 },
            { itemId: 44, minProgress: 12, weight: 5 },
            { itemId: 45, minProgress: 12, weight: 5 },
            { itemId: 46, minProgress: 20, weight: 4 },
            { itemId: 88, minProgress: 26, weight: 4 },
            { itemId: 89, minProgress: 34, weight: 3 },
            { itemId: 54, minProgress: 42, weight: 2 },
            { itemId: 55, minProgress: 42, weight: 2 },
            { itemId: 90, minProgress: 54, weight: 1 },
        ],
        stories: [
            { floor: 1, title: "The First Path", text: "The road ends at a wall of black trunks. Somewhere inside, a branch snaps — then another, always just ahead of you." },
            { floor: 10, title: "The Hollow Oak", text: "A tree the size of a tower stands split down the middle. Inside the hollow, someone has stacked clean white bones in the shape of a bed." },
            { floor: 25, title: "The Moonlit Clearing", text: "Moonlight pools in a clearing where no moon can reach. Wolves sit in a perfect ring, watching you with eyes like old coins." },
            { floor: 40, title: "The Hunter's Lodge", text: "A lodge covered in ivy. The fire is still warm. On the table, a map has been drawn to your exact location, with a single word beneath it: 'soon'." },
            { floor: 55, title: "The Root Stair", text: "The roots braid themselves into a staircase descending into the earth. The air grows warm and smells of rain, though no rain has fallen here in years." },
            { floor: 70, title: "The Dark Heart", text: "At the forest's centre, an ancient tree beats like a heart. The wolves have returned. They lower their heads — not in threat, but in recognition." },
        ],
    },
    {
        id: 3,
        name: "Forest of Ascetir",
        emoji: "🍃",
        summary: "a perilous, sprawling woodland along Camelot's eastern border that serves as a hidden refuge for Druid clans. Infested with bandits, slave traders, and deadly Serkets, it is also the legendary site where Merlin embeds Excalibur in a stone for Arthur to claim.",
        baseFloor: 45,
        enemies: [
            enemies[3],
            enemies[11],
            enemies[22],
            enemies[24],
            enemies[28],
            enemies[33],
            enemies[35],
        ],
        bosses: [
            { floor: 10, enemy: expeditionBosses[19], loot: [] },
            { floor: 20, enemy: expeditionBosses[20], loot: [] },
            { floor: 30, enemy: expeditionBosses[21], loot: [] },
            { floor: 40, enemy: expeditionBosses[22], loot: [] },
            { floor: 50, enemy: expeditionBosses[9], loot: [] },
            { floor: 60, enemy: expeditionBosses[10], loot: [] },
            { floor: 70, enemy: expeditionBosses[11], loot: [] },
        ],
        color: 0xb76a3d,
        loot: [
            { itemId: 52, weight: 7 },
            { itemId: 53, weight: 7 },
            { itemId: 54, minProgress: 16, weight: 4 },
            { itemId: 55, minProgress: 16, weight: 4 },
            { itemId: 44, weight: 6 },
            { itemId: 45, weight: 6 },
            { itemId: 46, minProgress: 8, weight: 5 },
            { itemId: 47, minProgress: 12, weight: 5 },
            { itemId: 48, minProgress: 20, weight: 4 },
            { itemId: 49, minProgress: 24, weight: 4 },
            { itemId: 88, minProgress: 28, weight: 4 },
            { itemId: 89, minProgress: 34, weight: 3 },
            { itemId: 90, minProgress: 44, weight: 2 },
            { itemId: 663, minProgress: 56, weight: 2 },
            { itemId: 664, minProgress: 56, weight: 2 },
        ],
        stories: [
            { floor: 1, title: "The Border Wood", text: "War banners rot between the trees. A wooden sign, split by an axe, points two ways. Both arrows have been crossed out and replaced with a single word: 'run'." },
            { floor: 10, title: "The Empty Camp", text: "Tents stand in perfect rows. Cooking pots are still on the fire. There is no one here, and the silence has weight." },
            { floor: 25, title: "The Green Chapel", text: "Moss swallows a chapel built into a hillside. The altar is stained with sap, not blood. Something has been sleeping beneath it for a very long time." },
            { floor: 40, title: "The War Grove", text: "Armour grows from the trees like bark. Each breastplate bears a crest you almost remember. The forest is wearing the dead." },
            { floor: 55, title: "The Ascetir Gate", text: "Two ancient trees bend toward each other, forming a gate. Beyond it, the forest is older, darker, and entirely silent." },
            { floor: 70, title: "The Root of the War", text: "At the grove's heart, a black root coils around a broken crown. The war never ended here. It simply grew into the trees." },
        ],
    }, */
    {
        id: 4,
        name: "Blizzard Frostland",
        emoji: "❄️",
        summary: "A mysterious piece of frosted land that magically appears nearing the end of the year... though only temporarily. Hunters report the never-ceasing blizzard, and that only frost and burn appear to be effective.",
        // Seasonal rule: keep the window at 120+ days after launch so all 70 floors stay
        // reachable at 3 manual runs a day.
        expiresAt: Date.UTC(2027, 3, 30, 23, 59, 0),
        baseFloor: 65,
        enemies: [
            expeditionEnemies[0],
            expeditionEnemies[1],
            expeditionEnemies[2],
            expeditionEnemies[3],
            expeditionEnemies[4],
            expeditionEnemies[5],
            expeditionEnemies[6],
        ],
        bosses: [
            { floor: 10, enemy: expeditionBosses[23], loot: [] },
            { floor: 20, enemy: expeditionBosses[24], loot: [] },
            { floor: 30, enemy: expeditionBosses[25], loot: [] },
            { floor: 40, enemy: expeditionBosses[26], loot: [] },
            { floor: 50, enemy: expeditionBosses[27], loot: [] },
            { floor: 60, enemy: expeditionBosses[12], loot: [] },
            { floor: 70, enemy: expeditionBosses[13], loot: [] },
        ],
        color: 0x76c7e8,
        loot: [
            { itemId: 54, weight: 6 },
            { itemId: 55, weight: 6 },
            { itemId: 56, minProgress: 22, weight: 3 },
            { itemId: 57, minProgress: 22, weight: 3 },
            { itemId: 48, weight: 6 },
            { itemId: 49, weight: 7 },
            { itemId: 89, weight: 5 },
            { itemId: 90, minProgress: 10, weight: 5 },
            { itemId: 91, minProgress: 16, weight: 4 },
            { itemId: 92, minProgress: 26, weight: 4 },
            { itemId: 663, minProgress: 30, weight: 3 },
            { itemId: 664, minProgress: 30, weight: 3 },
            { itemId: 665, minProgress: 36, weight: 3 },
            { itemId: 667, minProgress: 42, weight: 3 },
            { itemId: 669, minProgress: 48, weight: 2 },
            { itemId: 670, minProgress: 52, weight: 2 },
            { itemId: 673, minProgress: 60, weight: 2 },
        ],
        stories: [
            { floor: 1, title: "The First Snow", text: "The snow begins at the forest's edge and does not stop. Every flake falls upward. Somewhere ahead, a bell rings once." },
            { floor: 10, title: "The Frozen Camp", text: "An expedition camp lies entombed in ice. The explorers inside are still standing, their faces turned toward the north." },
            { floor: 25, title: "The Glass River", text: "A river frozen mid-rapids. Beneath the ice, shapes move against the current — too large to be fish, too slow to be afraid." },
            { floor: 40, title: "The White Chapel", text: "A chapel of pale stone. The door is open. Inside, every pew is occupied by figures made of snow, each one praying." },
            { floor: 55, title: "The Eye of the Storm", text: "The blizzard stops. In the sudden quiet, a pillar of blue light rises from the ice. The cold has been leading you here." },
            { floor: 70, title: "The Frost Heart", text: "At the pillar's base, a heart of clear ice beats once. The storm answers. When the year turns again, this place will remember you." },
        ],
    },
];

const areasById = new Map<number, ExpeditionArea>(areas.map((area) => [area.id, area]));

export function getArea(areaId: number): ExpeditionArea | undefined {
    return areasById.get(areaId);
}

export function isAreaExpired(area: ExpeditionArea, now: number = Date.now()): boolean {
    return area.expiresAt !== undefined && now > area.expiresAt;
}

export function getAreaProgress(state: ExpeditionState, area: ExpeditionArea): number {
    return Math.max(0, Math.min(MAX_AREA_PROGRESS, Math.floor(state.areaProgress[area.id] ?? 0)));
}

/**
 * Loot is gated by cleared floors rather than by kills. An entry becomes
 * available once `minProgress` floors in this area have been cleared.
 */
export function areaLootPool(area: ExpeditionArea, progress: number): ExpeditionAreaLoot[] {
    return area.loot.filter((entry) => (entry.minProgress ?? 0) <= progress);
}

interface AreaEncounter {
    enemy: enemyInfo;
    stats: DetailedStats;
    boss: boolean;
}

export function getAreaEncounter(area: ExpeditionArea, progress: number): AreaEncounter {
    // Progress is capped at MAX_AREA_PROGRESS, so a fully cleared area keeps
    // replaying its final floor instead of generating a floor that never exists.
    const effectiveProgress = Math.min(progress, MAX_AREA_PROGRESS - 1);
    const floorNumber = effectiveProgress + 1;
    const bossEntry = area.bosses.find((entry) => entry.floor === floorNumber);
    const boss = bossEntry !== undefined;
    const enemyPool = bossEntry ? [bossEntry.enemy] : area.enemies;
    if (!enemyPool.length) throw new Error(`Expedition area "${area.id}" has no valid enemies configured.`);

    const enemy = enemyPool[Math.floor(Math.random() * enemyPool.length)];
    const templateFloor = Math.max(1, Math.min(floors.length - 1, area.baseFloor + Math.round(effectiveProgress * 0.7) + (boss ? 2 : 0)));
    const floor = floors[templateFloor] ?? floors[floors.length - 1];
    if (!floor) throw new Error(`Expedition area "${area.id}" references floor ${templateFloor} which does not exist.`);

    const stats = floor.stats(enemy) as DetailedStats;

    const growth = expeditionGrowth(effectiveProgress);
    stats.hp = Math.round(stats.hp * growth.hp);
    stats.atk = Math.round(stats.atk * growth.atk);
    stats.md = Math.round(stats.md * growth.atk);
    stats.def = Math.round(stats.def * growth.def);
    stats.mr = Math.round(stats.mr * growth.def);

    if (boss) {
        const bonus = bossStatMultipliers(floorNumber);
        stats.hp = Math.round(stats.hp * bonus.hp);
        stats.atk = Math.round(stats.atk * bonus.stats);
        stats.md = Math.round(stats.md * bonus.stats);
        stats.def = Math.round(stats.def * bonus.stats);
        stats.mr = Math.round(stats.mr * bonus.stats);
    };

    stats.maxhp = stats.hp;
    stats.td = (stats.atk + stats.md) / 2;
    stats.ep = baseEP(enemy.id, stats.hp, stats.atk, stats.def, stats.md, stats.mr, stats.cd, stats.cr, stats.dodge);

    return { enemy, stats, boss };
}
