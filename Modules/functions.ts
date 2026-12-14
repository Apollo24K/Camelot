import fs from 'fs';
import { EmbedBuilder, AttachmentBuilder, ChatInputCommandInteraction, User } from "discord.js";
import imagesize from 'imagesize';
import axios from 'axios';
import sharp from 'sharp';
import https from "https";
import { createCanvas } from '@napi-rs/canvas';
import crypto from 'crypto';
import charInfo, { characters } from "./chars";
import { anime } from "./anime";
import { achievements } from "./achievements";
import { dailies } from "./dailyQuests";
import classInfo, { classes } from "./classes";
import { AbilityResponse, donationWeekStart, rankLowerRanges } from "./components";
import buffInfo from "./buffs";
import delayedBuffs from "./delayedBuffs";
import { armorInfo, itemInfo, items, lootInfo, ringInfo, weaponInfo } from "./items";
import _ from 'lodash';
import { Buffs, CharacterRarity, ClassStats, CompactUserSchema, DetailedStats, Expertise, GuildDonationSchema, GuildSchema, IRoK, MatchStats, PrimaryStat, RaidRank, UserSchemaForStats, WeaponSchema } from '../types';
import { curses } from './curses';
import { getWeaponSchema } from './queries';
import { isExtremeWeapon, getExtremeWeaponConfig, isExtremeItem, getExtremeItemConfig } from './extremeWeaponDrops';
import { WildcardInput } from './runeMergeRecipes';
import { getBarEmoji } from './itemInfo';
import { rarityImages, defaultRarityImage } from './rarityImages';

const statsOp: { base: { hp: Record<number, number>; atk: Record<number, number>; def: Record<number, number>; expertise: Record<number, string>; }; } = {
    "base": {
        "hp": { "238": -20, "405": -6, "460": 54, "512": 60, "2016": -10, "2079": 12, "2360": 12, "2597": 24, "3150": 6, "3307": -20, "3408": -20, "3409": 12, "3886": 20, "4769": -20, "5032": -9, "5341": 20, "5344": 16, "5819": -20, "8188": 30, "8189": 40, "8521": 12, "8582": 20, "9606": -6, "10520": 37, "10521": -14, "10523": 30, "10530": 40, "12000": 16, "12121": 10, "12424": 1, "17583": -11, "17688": -25, "17689": 12, "17871": -13, "18011": -9 },
        "atk": { "238": -11, "405": 12, "460": -12, "512": -10, "2079": 9, "2016": -2, "3150": 4, "3409": 14, "3886": 4, "4250": 10, "4712": -8, "5341": 6, "5344": 10, "6082": -13, "8187": 7, "8189": 10, "8521": 5, "9606": 3, "10517": 10, "10520": 20, "10521": -4, "10523": 5, "10530": 8, "12000": 10, "12121": 7, "12393": -5, "12424": 15, "17583": -10, "17689": -2, "17871": -4, "18011": -6 },
        "def": { "405": 1, "460": 1, "512": 15, "2360": 9, "2597": 5, "3150": 8, "3409": 6, "9606": 19, "10517": 5, "12121": 5, "12393": 10, "12424": 10, "17583": -18, "17871": -5, "18011": -4 },
        "expertise": { "72": "sword", "73": "sword", "77": "bow", "159": "sword", "405": "sword", "408": "any", "460": "sword", "463": "sword", "512": "shield", "523": "sword", "577": "staff", "578": "staff", "680": "lance", "688": "sword", "712": "lance", "733": "sword", "735": "bow", "767": "staff", "769": "sword", "844": "dagger", "999": "lance", "1001": "sword", "1550": "sword", "1824": "dagger", "1850": "lance", "1851": "lance", "2078": "staff", "2079": "axe", "2080": "lance", "2291": "staff", "2420": "sword", "2597": "sword", "2814": "bow", "2848": "dagger", "3109": "shield", "3150": "dagger", "3307": "axe", "3308": "lance", "4250": "sword", "4474": "staff", "4767": "sword", "4769": "staff", "4942": "sword", "5224": "dagger", "5341": "lance", "6029": "bow", "6030": "bow", "8189": "sword", "8521": "dagger", "9000": "sword", "9365": "staff", "9454": "dagger", "9648": "dagger", "9677": "sword", "9824": "axe", "10300": "lance", "10324": "sword", "10517": "sword", "10520": "lance", "10521": "staff", "10522": "dagger", "10523": "bow", "10524": "staff", "10527": "dagger", "10800": "sword", "10958": "sword", "11244": "sword", "11246": "sword", "12345": "staff", "12387": "axe", "12388": "any", "12393": "bow", "12399": "bow", "12450": "lance", "12451": "sword", "12775": "dagger", "12776": "dagger", "12857": "sword", "13186": "bow", "13285": "sword", "13288": "staff", "13574": "staff", "13780": "sword", "14091": "bow", "14405": "bow", "14126": "any", "14903": "bow", "14904": "sword", "15251": "lance", "16107": "bow", "16109": "sword", "16110": "lance", "16119": "bow", "16919": "sword", "17115": "sword", "17116": "sword", "17117": "staff", "17118": "sword", "17583": "any", "17686": "axe", "17687": "bow", "17688": "any", "17689": "any", "19048": "staff", "19050": "sword", "19051": "bow", "19277": "dagger", "21928": "bow", "21931": "sword", "22611": "staff", "23185": "sword", "24185": "sword", "26272": "sword", "26273": "axe", "26274": "staff" },
    },
};

export const getDimensions = (url: string): Promise<{ width: number; height: number; }> => {
    return new Promise((resolve, rejects) => {
        let request = https.get(url, (response) => {
            imagesize(response, (err, result) => {
                request.destroy();
                resolve(result);
            });
        });
    });
};

export const strCode = (id: number) => {
    let inp = characters[id].anime + characters[id].gender + characters[id].name;
    let hash = 0;
    if (inp.length < 2) return 111;
    for (let bi = 0; bi < inp.length; bi++) {
        let char = inp.charCodeAt(bi);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convert to 32bit integer
    };
    if (hash < 0) return -hash;
    return hash;
};

export const baseHP = (id: number) => {
    let hash = strCode(id) % 10;
    switch (characters[id].rarity) {
        case "VIP": hash = Math.floor(430 + (10 * (hash / 9))); break; // 430-440
        case "EX": hash = Math.floor(420 + (20 * (hash / 9))); break; // 420-440
        case "SS": hash = Math.floor(380 + (60 * (hash / 9))); break; // 380-440
        case "S": hash = Math.floor(300 + (60 * (hash / 9))); break;  // 300-360
        case "A": hash = Math.floor(240 + (60 * (hash / 9))); break;  // 240-300
        case "B": hash = Math.floor(200 + (40 * (hash / 9))); break;  // 200-240
        case "C": hash = Math.floor(160 + (40 * (hash / 9))); break;   // 160-200
        case "D": hash = Math.floor(120 + (40 * (hash / 9))); break;   // 120-160
        default: hash = 1; break;
    };
    if (statsOp.base.hp[id]) hash += statsOp.base.hp[id];
    return hash;
};

export const baseATK = (id: number) => {
    let hash = Math.round(((strCode(id) % 100) / 10) + 0.01);
    switch (characters[id].rarity) {
        case "VIP": hash = Math.floor(75 + (0.5 * hash)); break;  // 75-80
        case "EX": hash = Math.floor(70 + (1 * hash)); break;  // 70-80
        case "SS": hash = Math.floor(60 + (2 * hash)); break;  // 60-80
        case "S": hash = Math.floor(48 + (1.2 * hash)); break; // 48-60
        case "A": hash = Math.floor(36 + (1.2 * hash)); break; // 36-48
        case "B": hash = Math.floor(30 + (1 * hash)); break;   // 30-40
        case "C": hash = Math.floor(24 + (1 * hash)); break;   // 24-34
        case "D": hash = Math.floor(20 + (1 * hash)); break;   // 20-30
        default: hash = 1; break;
    };
    if (statsOp.base.atk[id]) hash += statsOp.base.atk[id];
    return hash;
};

export const baseDEF = (id: number) => {
    let hash = strCode(id);
    let sum = 0;
    while (hash) {
        sum += hash % 10;
        hash = Math.floor(hash / 10);
    };
    hash = sum % 10;

    switch (characters[id].rarity) {
        case "VIP": hash = Math.floor(64 + (6 / (hash + 1))); break; // 65-70
        case "EX": hash = Math.floor(59 + (11 / (hash + 1))); break; // 60-70
        case "SS": hash = Math.floor(48 + (22 / (hash + 1))); break; // 50-70
        case "S": hash = Math.floor(39 + (11 / (hash + 1))); break;  // 40-50
        case "A": hash = Math.floor(32 + (8 / (hash + 1))); break;  // 32-40
        case "B": hash = Math.floor(28 + (6 / (hash + 1))); break;  // 28-34
        case "C": hash = Math.floor(24 + (6 / (hash + 1))); break;  // 24-30
        case "D": hash = Math.floor(20 + (6 / (hash + 1))); break;  // 20-26
        default: hash = 1; break;
    };
    if (statsOp.base.def[id]) hash += statsOp.base.def[id];
    return hash;
};

export const baseEP = (id: number, hp = baseHP(id), atk = baseATK(id), def = baseDEF(id), md = atk, mr = def, cd = 1.25, cr = 0.18, dodge = 0.1) => {
    return Math.floor(((1 / (1 - dodge)) * (hp / Math.pow(0.99895, Math.max(def, mr))) / (200 / (Math.max(atk, md) * (1 + (cat1(cr) * (cd - 1)))))) * 100) / 100;
};

export const baseExpertise = (id: number) => {
    if (statsOp.base.expertise[id]) return statsOp.base.expertise[id];
    let hash = Math.floor(((strCode(id) % 60) / 10) + 0.01);

    switch (hash) {
        case 0: return "sword";
        case 1: return "staff";
        case 2: return "axe";
        case 3: return "bow";
        case 4: return "lance";
        case 5: return "dagger";
        default: return "sword";
    };
};

export const cat1 = (num: number) => {
    if (num > 1) return 1;
    if (num < 0) return 0;
    return num;
};

const lvlupStats = {
    "VIP": { "hp": { "base": 5, "add": 1 }, "atk": { "base": 2.4, "add": 0.35 }, "def": { "base": 1.25, "add": 0.25 } },
    "EX": { "hp": { "base": 5, "add": 1 }, "atk": { "base": 2.4, "add": 0.35 }, "def": { "base": 1.25, "add": 0.25 } },
    "SS": { "hp": { "base": 5, "add": 1 }, "atk": { "base": 2.4, "add": 0.35 }, "def": { "base": 1.25, "add": 0.25 } },
    "S": { "hp": { "base": 3.9, "add": 0.6 }, "atk": { "base": 1.9, "add": 0.3 }, "def": { "base": 1, "add": 0.2 } },
    "A": { "hp": { "base": 3.3, "add": 0.4 }, "atk": { "base": 1.6, "add": 0.25 }, "def": { "base": 0.8, "add": 0.15 } },
    "B": { "hp": { "base": 2.8, "add": 0.4 }, "atk": { "base": 1.2, "add": 0.3 }, "def": { "base": 0.6, "add": 0.2 } },
    "C": { "hp": { "base": 2.4, "add": 0.4 }, "atk": { "base": 0.9, "add": 0.35 }, "def": { "base": 0.5, "add": 0.15 } },
    "D": { "hp": { "base": 2, "add": 0.4 }, "atk": { "base": 0.75, "add": 0.25 }, "def": { "base": 0.4, "add": 0.1 } },
};

const retainItemStats = new Map<string, { timeout: NodeJS.Timeout, stats: WeaponSchema; }>();

export const cacheItemStats = (uniqueid: string, stats: WeaponSchema) => {
    clearTimeout(retainItemStats.get(uniqueid)?.timeout);
    retainItemStats.set(uniqueid, { stats, timeout: setTimeout(() => retainItemStats.delete(uniqueid), 10 * 1000) });
};

export const FRAGMENTA_MAX_LEVEL = 30;
export const FRAGMENTA_GAIN = { hp: 3, atk: 1, def: 1 };

export const getFragmentaLevel = (
    inv: Pick<UserSchemaForStats, "char_fragmenta">,
    charId: number,
) => Math.min(
    FRAGMENTA_MAX_LEVEL,
    Math.max(0, inv.char_fragmenta?.[charId] ?? 0),
);

export const getFragmentaCost = (targetLevel: number) =>
    targetLevel <= 10 ? 5 : targetLevel <= 20 ? 10 : 25;

export const getDetailedStats = async (id: number, inv: UserSchemaForStats, classLevels: Record<string, number>, lu: number = 0, refine: boolean = false, lvlcap?: number, clvlcap?: number) => {

    const fragLevel = getFragmentaLevel(inv, id);
    const fragHp = fragLevel * FRAGMENTA_GAIN.hp;
    const fragAtk = fragLevel * FRAGMENTA_GAIN.atk;
    const fragDef = fragLevel * FRAGMENTA_GAIN.def;

    let dStats: DetailedStats = {
        "id": id,
        "name": characters[id].name,
        "hp": baseHP(id) + fragHp,
        "maxhp": 1,
        "bhp": 1,
        "atk": baseATK(id) + fragAtk,
        "batk": 1,
        "def": baseDEF(id) + fragDef,
        "bdef": 1,
        "increase_defcap": 0,
        "ep": 0,
        "md": baseATK(id) + fragAtk,
        "bmd": 1,
        "mr": baseDEF(id) + fragDef,
        "bmr": 0,
        "increase_mrcap": 0,
        "cr": 0.18,
        "cd": 1.25,
        "td": 0,
        "br": 0.2,
        "brCap": 0.5,
        "agility": 80,
        "dodge": 0.1,
        "dodgeCap": 0.5,
        "mana": 80,
        "mg": 15,
        "sm": 20,
        "shield": 0,
        "mdChance": 0,
        "rev": 0,
        "revhp": 0.5,
        "revivedTotal": 0,
        "maxRevivals": 0,
        "attackStreak": 0,
        "crittedTotal": 0,
        "selfheal": [],
        "selfhealChance": [],
        "dodgeHeal": 0,
        "critmana": 0,
        "usedBlockRound": -1,
        "blockBuffDef": 0,
        "blockBurn": 0,
        "blockStreak": 0,
        "dodgeStreak": 0,
        "damageTaken": 0,
        "executeHP": 0,
        "negateHeal": 0, // 1: negates heal
        "ignoreShield": false,
        "damageReduction": 0,
        "damageFormula": "default", // "default": default, "log_scale_<number>": example "log_scale_1.4"
        "delayedBuffs": [],
        "replaceButton": {},
        "dodgebuff": 0,
        "twinshot": 0,
        "selfdmg": 0,
        "critbleed": false,
        "critbleedlast": 0,
        "counterBonus": 0,
        "heap1": 0,
        "timeout": true,
        "defUsed": 0,
        "lvl": lvlcap ? Math.min((inv.level ?? 1) + lu, lvlcap) : (inv.level ?? 1) + lu,
        "ref": Math.min(6, ((inv.char_ref[id] ?? 0) + (refine ? 1 : 0))),
        "class": -1,
        "clvl": 1,
        "expertise": baseExpertise(id) as Expertise,
        "ringSlots": getRingSlotsTotal(inv),
        "weapon": -1,
        "weaponinfo": {},
        "weaponicon": "<:sword_empty:1034502134474997790>",
        "uniqueids": [] as string[],
        "ring1icon": "<:locked:1034511902417621002>",
        "ring2icon": "<:locked:1034511902417621002>",
        "ring3icon": "<:locked:1034511902417621002>",
        "rune": inv.equipment[`rune:${id}`],
        "runeicon": inv.equipment[`rune:${id}`] === undefined ? "<:rune_empty:1034507494539669635>" : items[parseInt(inv.equipment[`rune:${id}`])].emoji,
    };


    // Expertise change
    if (dStats.ref === 6) dStats.expertise = "any";
    dStats.weaponicon = {
        "sword": "<:sword_empty:1034502134474997790>",
        "staff": "<:staff_empty:1034502136622485524>",
        "axe": "<:axe_empty:1034567413527760917>",
        "bow": "<:bow_empty:1034567415209664672>",
        "lance": "<:lance_empty:1034567416522473502>",
        "dagger": "<:dagger_empty:1034567417982091434>",
        "shield": "<:shield_empty:1087089686809415730>",
        "any": "<:any_empty:1113010026664169494>",
    }[dStats.expertise];

    let clsStats: ClassStats;
    if (inv.class !== null) {
        dStats.class = inv.class;
        dStats.clvl = clvlcap ? Math.min(getClassLvl(dStats.class, classLevels), clvlcap) : getClassLvl(dStats.class, classLevels);
        clsStats = classes[dStats.class].stats;
        (Object.keys(clsStats) as (keyof ClassStats)[]).forEach((s) => dStats[s] = dStats[s] * clsStats[s][0] + clsStats[s][1]);
        ["mana", "mg", "sm"].forEach((s) => dStats[s] = Math.floor(dStats[s]));
        dStats.brCap = parseFloat((dStats.brCap * clsStats.br[0] * 100).toFixed(2)) / 100;
        dStats.dodgeCap = parseFloat((dStats.dodgeCap * clsStats.dodge[0] * 100).toFixed(2)) / 100;
    };

    // Add level bonus
    const bankup = lvlcap ? Math.min(lvlcap - dStats.lvl, Math.max(0, Math.floor((Math.sqrt((2 * (inv.bank)) + (100 * (dStats.lvl * dStats.lvl)) + (700 * dStats.lvl) + 1225) / 10) - 3.5 - dStats.lvl))) : Math.max(0, Math.floor((Math.sqrt((2 * (inv.bank)) + (100 * (dStats.lvl * dStats.lvl)) + (700 * dStats.lvl) + 1225) / 10) - 3.5 - dStats.lvl));
    dStats.hp = Math.floor((1 + (0.3333 * dStats.ref)) * dStats.hp) + Math.round((lvlupStats[characters[id].rarity].hp.base + (lvlupStats[characters[id].rarity].hp.add * ((strCode(id) % 10) / 9))) * (dStats.lvl - 1 + bankup));
    dStats.atk = Math.floor((1 + (0.3333 * dStats.ref)) * dStats.atk) + Math.round((lvlupStats[characters[id].rarity].atk.base + (lvlupStats[characters[id].rarity].atk.add * ((dStats.atk - 50) / 30))) * (dStats.lvl - 1 + bankup));
    dStats.md = Math.floor((1 + (0.3333 * dStats.ref)) * dStats.md) + Math.round((lvlupStats[characters[id].rarity].atk.base + (lvlupStats[characters[id].rarity].atk.add * ((dStats.md - 50) / 30))) * (dStats.lvl - 1 + bankup));
    dStats.def = Math.floor((1 + (0.3333 * dStats.ref)) * dStats.def) + Math.round((lvlupStats[characters[id].rarity].def.base + (lvlupStats[characters[id].rarity].def.add * ((dStats.def - 50) / 30))) * (dStats.lvl - 1 + bankup));
    dStats.mr = Math.floor((1 + (0.3333 * dStats.ref)) * dStats.mr) + Math.round((lvlupStats[characters[id].rarity].def.base + (lvlupStats[characters[id].rarity].def.add * ((dStats.mr - 50) / 30))) * (dStats.lvl - 1 + bankup));
    dStats.bhp = dStats.hp, dStats.td = dStats.atk, dStats.batk = dStats.atk, dStats.bmd = dStats.md, dStats.bdef = dStats.def, dStats.bmr = dStats.mr;

    if (dStats.class !== -1) {
        const clsStats = classes[dStats.class].stats;
        let scale: Record<string, number> = [{},
        { "hp": 1.25, "atk": 0.75, "md": 0.75, "def": 0.3, "mr": 0.3, "mana": 0.15 },
        { "hp": 1.6, "atk": 1, "md": 1, "def": 0.5, "mr": 0.5, "mana": 0.2 },
        { "hp": 2.25, "atk": 1.1, "md": 1.1, "def": 0.6, "mr": 0.6, "mana": 0.25 },
        { "hp": 3, "atk": 1.4, "md": 1.4, "def": 0.8, "mr": 0.8, "mana": 0.32 }
        ][classes[dStats.class].tier];
        (["hp", "atk", "md", "mana"] as (keyof ClassStats)[]).forEach((s) => dStats[s] += Math.floor((scale[s] * clsStats[s][0]) * (dStats.clvl - 1)));
        dStats["def"] += Math.floor(Math.min(scale["def"] * clsStats["def"][0] * (dStats.clvl - 1), classes[dStats.class].tier * 100 * clsStats["def"][0]));
        dStats["mr"] += Math.floor(Math.min(scale["mr"] * clsStats["mr"][0] * (dStats.clvl - 1), classes[dStats.class].tier * 100 * clsStats["mr"][0]));

        // Old:
        // if (Math.floor((scale["def"] * clsStats["def"][0]) * (dStats.clvl-1)) >= (classes[dStats.class].tier*100*clsStats["def"][0])) dStats["def"] += parseInt(classes[dStats.class].tier*100*clsStats["def"][0]);
        // else dStats["def"] += Math.floor((scale["def"] * clsStats["def"][0]) * (dStats.clvl-1));
        // if (Math.floor((scale["mr"] * clsStats["mr"][0]) * (dStats.clvl-1)) >= (classes[dStats.class].tier*100*clsStats["mr"][0])) dStats["mr"] += parseInt(classes[dStats.class].tier*100*clsStats["mr"][0]);
        // else dStats["mr"] += Math.floor((scale["mr"] * clsStats["mr"][0]) * (dStats.clvl-1));
    };

    // Item Stats
    if (inv?.equipment) {
        let weapon: WeaponSchema | undefined, shield: WeaponSchema | undefined, helmet: WeaponSchema | undefined, cuirass: WeaponSchema | undefined, gloves: WeaponSchema | undefined, boots: WeaponSchema | undefined;

        // Add weapon stats if available
        if (inv.equipment.weapon) {
            clearTimeout(retainItemStats.get(inv.equipment.weapon)?.timeout);
            const cachedItem = retainItemStats.get(inv.equipment.weapon)?.stats;
            weapon = cachedItem ?? await getWeaponSchema(inv.equipment.weapon);

            if (weapon) {
                retainItemStats.set(inv.equipment.weapon, { stats: weapon, timeout: setTimeout(() => retainItemStats.delete(inv.equipment.weapon), 10 * 1000) });

                dStats.uniqueids.push(weapon.uniqueid.split(":")[0]);
                if (cachedItem === undefined) weapon.level = getItemLevel(weapon.level);

                const item = items[weapon.itemid];
                if (item instanceof weaponInfo) {
                    // Set item to dStats
                    dStats.weapon = weapon.itemid;
                    dStats.weaponicon = item.emoji;
                    dStats.weaponinfo = { ...weapon };

                    if (item.type === "staff") dStats.mdChance = 1;

                    // Primary Stat
                    if (["atk%", "md%", "cr", "cd", "dodge", "br"].includes(item.primaryStat)) {
                        if (item.primaryStat.endsWith("%")) {
                            const statBuff = dStats[("b" + item.primaryStat.slice(0, -1))] * (1 + Math.floor(item.psmin + ((item.psmax - item.psmin) / 150) * ((weapon.level - 1) + (weapon.ascension * 3))) / 100);
                            dStats[item.primaryStat.slice(0, -1)] += Math.floor(statBuff * ((item.type === dStats.expertise || dStats.expertise === "any") ? 1.2 : 1));
                        } else {
                            const statBuff = (item.psmin + ((item.psmax - item.psmin) * ((weapon.level - 1) + (weapon.ascension * 3)) / 150)) / 100;
                            dStats[item.primaryStat] += Math.floor(statBuff * ((item.type === dStats.expertise || dStats.expertise === "any") ? 1.2 : 1));
                        };
                    } else {
                        const statBuff = Math.floor(item.psmin + ((item.psmax - item.psmin) / 150) * ((weapon.level - 1) + (weapon.ascension * 3)));
                        dStats[item.primaryStat] += Math.floor(statBuff * ((item.type === dStats.expertise || dStats.expertise === "any") ? 1.2 : 1));
                    };

                    // Secondary Stat
                    if (["atk%", "md%", "cr", "cd", "dodge", "br"].includes(item.secondaryStat)) {
                        if (item.secondaryStat.endsWith("%")) {
                            dStats[item.secondaryStat.slice(0, -1)] += Math.floor(dStats["b" + item.secondaryStat.slice(0, -1)] * (Math.floor(parseInt(item.ssmin.slice(0, -1)) + ((parseInt(item.ssmax.slice(0, -1)) - parseInt(item.ssmin.slice(0, -1))) / 10) * weapon.ascension) / 100));
                        } else {
                            dStats[item.secondaryStat] += (parseInt(item.ssmin.slice(0, -1)) + ((parseInt(item.ssmax.slice(0, -1)) - parseInt(item.ssmin.slice(0, -1))) * weapon.ascension / 10)) / 100;
                        };
                    } else {
                        dStats[item.secondaryStat] += Math.floor(parseInt(item.ssmin) + ((parseInt(item.ssmax) - parseInt(item.ssmin)) / 10) * weapon.ascension);
                    };
                };
            };
        };

        // Add shield stats if available
        if (inv.equipment.shield && (inv.premium > 3 || inv.shield_slot)) {
            clearTimeout(retainItemStats.get(inv.equipment.shield)?.timeout);
            const cachedItem = retainItemStats.get(inv.equipment.shield)?.stats;
            shield = cachedItem ?? await getWeaponSchema(inv.equipment.shield);

            if (shield) {
                retainItemStats.set(inv.equipment.shield, { stats: shield, timeout: setTimeout(() => retainItemStats.delete(inv.equipment.shield), 10 * 1000) });

                dStats.uniqueids.push(shield.uniqueid.split(":")[0]);
                if (cachedItem === undefined) shield.level = getItemLevel(shield.level);

                const item = items[shield.itemid];
                if (item instanceof weaponInfo) {
                    // Set item to dStats
                    dStats.shieldid = shield.itemid;
                    dStats.shieldicon = item.emoji;
                    dStats.shieldinfo = { ...shield };

                    // Primary Stat
                    if (["atk%", "md%", "cr", "cd", "dodge", "br"].includes(item.primaryStat)) {
                        if (item.primaryStat.endsWith("%")) {
                            dStats[item.primaryStat.slice(0, -1)] += dStats["b" + item.primaryStat.slice(0, -1)] * (1 + Math.floor(item.psmin + ((item.psmax - item.psmin) / 150) * ((shield.level - 1) + (shield.ascension * 3))) / 100);
                        } else {
                            dStats[item.primaryStat] += (item.psmin + ((item.psmax - item.psmin) * ((shield.level - 1) + (shield.ascension * 3)) / 150)) / 100;
                        };
                    } else {
                        dStats[item.primaryStat] += Math.floor(item.psmin + ((item.psmax - item.psmin) / 150) * ((shield.level - 1) + (shield.ascension * 3)));
                    };

                    // Secondary Stat
                    if (["atk%", "md%", "cr", "cd", "dodge", "br"].includes(item.secondaryStat)) {
                        if (item.secondaryStat.endsWith("%")) {
                            dStats[item.secondaryStat.slice(0, -1)] += Math.floor(dStats["b" + item.secondaryStat.slice(0, -1)] * (Math.floor(parseInt(item.ssmin.slice(0, -1)) + ((parseInt(item.ssmax.slice(0, -1)) - parseInt(item.ssmin.slice(0, -1))) / 10) * shield.ascension) / 100));
                        } else {
                            dStats[item.secondaryStat] += (parseInt(item.ssmin.slice(0, -1)) + ((parseInt(item.ssmax.slice(0, -1)) - parseInt(item.ssmin.slice(0, -1))) * shield.ascension / 10)) / 100;
                        };
                    } else {
                        dStats[item.secondaryStat] += Math.floor(parseInt(item.ssmin) + ((parseInt(item.ssmax) - parseInt(item.ssmin)) / 10) * shield.ascension);
                    };
                };
            };
        };

        // Add helmet stat if available
        if (inv.equipment.helmet) {
            clearTimeout(retainItemStats.get(inv.equipment.helmet)?.timeout);
            const cachedItem = retainItemStats.get(inv.equipment.helmet)?.stats;
            helmet = cachedItem ?? await getWeaponSchema(inv.equipment.helmet);

            if (helmet) {
                retainItemStats.set(inv.equipment.helmet, { stats: helmet, timeout: setTimeout(() => retainItemStats.delete(inv.equipment.helmet), 10 * 1000) });

                dStats.uniqueids.push(helmet.uniqueid.split(":")[0]);
                if (cachedItem === undefined) helmet.level = getItemLevel(helmet.level);

                const item = items[helmet.itemid];
                if (item instanceof armorInfo) {

                    // Set item to dStats
                    dStats.helmet = helmet.itemid;
                    dStats.helmeticon = item.emoji;
                    dStats.helmetinfo = { ...helmet };

                    dStats[item.primaryStat] += Math.floor(item.psmin + ((item.psmax - item.psmin) / 150) * ((helmet.level - 1) + (helmet.ascension * 3)));
                };
            };
        };

        // Add cuirass stat if available
        if (inv.equipment.cuirass) {
            clearTimeout(retainItemStats.get(inv.equipment.cuirass)?.timeout);
            const cachedItem = retainItemStats.get(inv.equipment.cuirass)?.stats;
            cuirass = cachedItem ?? await getWeaponSchema(inv.equipment.cuirass);

            if (cuirass) {
                retainItemStats.set(inv.equipment.cuirass, { stats: cuirass, timeout: setTimeout(() => retainItemStats.delete(inv.equipment.cuirass), 10 * 1000) });

                dStats.uniqueids.push(cuirass.uniqueid.split(":")[0]);
                if (cachedItem === undefined) cuirass.level = getItemLevel(cuirass.level);

                const item = items[cuirass.itemid];
                if (item instanceof armorInfo) {

                    // Set item to dStats
                    dStats.cuirass = cuirass.itemid;
                    dStats.cuirassicon = item.emoji;
                    dStats.cuirassinfo = { ...cuirass };

                    dStats[item.primaryStat] += Math.floor(item.psmin + ((item.psmax - item.psmin) / 150) * ((cuirass.level - 1) + (cuirass.ascension * 3)));
                };
            };
        };

        // Add gloves stat if available
        if (inv.equipment.gloves) {
            clearTimeout(retainItemStats.get(inv.equipment.gloves)?.timeout);
            const cachedItem = retainItemStats.get(inv.equipment.gloves)?.stats;
            gloves = cachedItem ?? await getWeaponSchema(inv.equipment.gloves);

            if (gloves) {
                retainItemStats.set(inv.equipment.gloves, { stats: gloves, timeout: setTimeout(() => retainItemStats.delete(inv.equipment.gloves), 10 * 1000) });

                dStats.uniqueids.push(gloves.uniqueid.split(":")[0]);
                if (cachedItem === undefined) gloves.level = getItemLevel(gloves.level);

                const item = items[gloves.itemid];
                if (item instanceof armorInfo) {

                    // Set item to dStats
                    dStats.gloves = gloves.itemid;
                    dStats.glovesicon = item.emoji;
                    dStats.glovesinfo = { ...gloves };

                    dStats[item.primaryStat] += Math.floor(item.psmin + ((item.psmax - item.psmin) / 150) * ((gloves.level - 1) + (gloves.ascension * 3)));
                };
            };
        };

        // Add gloves stat if available
        if (inv.equipment.boots) {
            clearTimeout(retainItemStats.get(inv.equipment.boots)?.timeout);
            const cachedItem = retainItemStats.get(inv.equipment.boots)?.stats;
            boots = cachedItem ?? await getWeaponSchema(inv.equipment.boots);

            if (boots) {
                retainItemStats.set(inv.equipment.boots, { stats: boots, timeout: setTimeout(() => retainItemStats.delete(inv.equipment.boots), 10 * 1000) });

                dStats.uniqueids.push(boots.uniqueid.split(":")[0]);
                if (cachedItem === undefined) boots.level = getItemLevel(boots.level);

                const item = items[boots.itemid];
                if (item instanceof armorInfo) {

                    // Set item to dStats
                    dStats.boots = boots.itemid;
                    dStats.bootsicon = item.emoji;
                    dStats.bootsinfo = { ...boots };

                    dStats[item.primaryStat] += Math.floor(item.psmin + ((item.psmax - item.psmin) / 150) * ((boots.level - 1) + (boots.ascension * 3)));
                };
            };
        };

        // Add ring 1 if available
        if (dStats.ringSlots > 0) {
            dStats.ring1icon = "<:ring_empty:1034509903886299136>";

            if (inv.equipment.ring1) {
                clearTimeout(retainItemStats.get(inv.equipment.ring1)?.timeout);
                const ring = retainItemStats.get(inv.equipment.ring1)?.stats ?? await getWeaponSchema(inv.equipment.ring1);

                if (ring) {
                    retainItemStats.set(inv.equipment.ring1, { stats: ring, timeout: setTimeout(() => retainItemStats.delete(inv.equipment.ring1), 10 * 1000) });

                    dStats.uniqueids.push(ring.uniqueid.split(":")[0]);

                    const item = items[ring.itemid];

                    if (item instanceof ringInfo) {
                        // Set item to dStats
                        dStats.ring1 = ring.itemid;
                        dStats.ring1icon = item.emoji;
                        dStats.ring1info = { ...ring };
                    };
                };
            };
        };

        // Add ring 2 if available
        if (dStats.ringSlots > 1) {
            dStats.ring2icon = "<:ring_empty:1034509903886299136>";

            if (inv.equipment.ring2) {
                clearTimeout(retainItemStats.get(inv.equipment.ring2)?.timeout);
                const ring = retainItemStats.get(inv.equipment.ring2)?.stats ?? await getWeaponSchema(inv.equipment.ring2);

                if (ring) {
                    retainItemStats.set(inv.equipment.ring2, { stats: ring, timeout: setTimeout(() => retainItemStats.delete(inv.equipment.ring2), 10 * 1000) });

                    dStats.uniqueids.push(ring.uniqueid.split(":")[0]);

                    const item = items[ring.itemid];
                    if (item instanceof ringInfo) {
                        // Set item to dStats
                        dStats.ring2 = ring.itemid;
                        dStats.ring2icon = item.emoji;
                        dStats.ring2info = { ...ring };
                    };
                };
            };
        };

        // Add ring 3 if available
        if (dStats.ringSlots > 2) {
            dStats.ring3icon = "<:ring_empty:1034509903886299136>";

            if (inv.equipment.ring3) {
                clearTimeout(retainItemStats.get(inv.equipment.ring3)?.timeout);
                const ring = retainItemStats.get(inv.equipment.ring3)?.stats ?? await getWeaponSchema(inv.equipment.ring3);

                if (ring) {
                    retainItemStats.set(inv.equipment.ring3, { stats: ring, timeout: setTimeout(() => retainItemStats.delete(inv.equipment.ring3), 10 * 1000) });

                    dStats.uniqueids.push(ring.uniqueid.split(":")[0]);

                    const item = items[ring.itemid];
                    if (item instanceof ringInfo) {
                        // Set item to dStats
                        dStats.ring3 = ring.itemid;
                        dStats.ring3icon = item.emoji;
                        dStats.ring3info = { ...ring };
                    };
                };
            };
        };

        // Lria's masks
        if (id === 18011 && inv.equipment.mask) {
            dStats.maskinfo = inv.equipment.mask;
        };

        // 2B&9S EX's programmes
        if (id === 23185 && inv.equipment.prog) {
            dStats.proginfo = inv.equipment?.prog?.split(",") ?? [];
        };

        // Dalus & Kisogi's Shell
        if ((id === 10528 || id === 12398) && inv.equipment.shell) {
            dStats.shell = inv.equipment?.shell;
        };

        // Tsaritsa EX's mode (Glory is the default mode, Benevolence has to be equipped)
        if (id === 26336) {
            dStats.tsarmode = inv.equipment.tsarmode === "benevolence" ? "benevolence" : "glory";
        };

    };

    dStats.maxhp = dStats.hp;
    if (dStats.mana > 400) dStats.mana = 400;

    // old formula: HP, ATK, DEF=0.99818
    // dStats.ep = Math.floor(((dStats.hp/Math.pow(0.99818,dStats.def)) / (200/dStats.atk))*100) / 100;

    // new formula: HP, ATK, DEF=0.99895, CR, CD, dodge
    dStats.ep = baseEP(id, dStats.hp, dStats.atk, dStats.def, dStats.md, dStats.mr, dStats.cd, dStats.cr, dStats.dodge);

    return dStats;
};

export const getDamage = (target: DetailedStats, attacker: DetailedStats, targetBuff: Buffs, attackerBuff: Buffs, matchStats: MatchStats, notice: string[], log: string, flags = {}) => {
    const options = { // true = enabled, false = disabled
        overwriteDamage: 0,
        atkMultiplier: 1,
        magicDamage: false,
        mdChance: Math.random(),
        canCrit: true,
        critChance: Math.random(),
        critBuff: 0,
        critMultiplier: 1,
        defMultiplier: 1,
        combodmg: false,
    };
    Object.keys(flags).forEach((e) => {
        if (e in options) {
            (options as any)[e] = (flags as any)[e];
        };
    });

    // Calculate damage
    let damage;
    if (options.magicDamage && options.mdChance < attacker.mdChance) {
        damage = options.overwriteDamage || Math.floor(((options.atkMultiplier * attacker.md * ((options.combodmg && attacker.combodmg) ? (1 + Math.min(1.4, attacker.attackStreak * attacker.combodmg)) : 1)) * Math.max(Math.pow(0.99895, options.defMultiplier * target.mr), (target.removeDefCap ? 0 : 0.1))) * (1 - (0.2 * Math.random())) * ((options.canCrit && options.critChance < (attacker.cr + options.critBuff)) ? (options.critMultiplier * attacker.cd) : 1));
    } else {
        damage = options.overwriteDamage || Math.floor(((options.atkMultiplier * attacker.atk * ((options.combodmg && attacker.combodmg) ? (1 + Math.min(1.4, attacker.attackStreak * attacker.combodmg)) : 1)) * Math.max(Math.pow(0.99895, options.defMultiplier * target.def), (target.removeDefCap ? 0 : 0.1))) * (1 - (0.2 * Math.random())) * ((options.canCrit && options.critChance < (attacker.cr + options.critBuff)) ? (options.critMultiplier * attacker.cd) : 1));
    };

    return Math.max(damage, 0);
};



export const dealDamage = (target: DetailedStats, attacker: DetailedStats, targetBuff: Buffs, attackerBuff: Buffs, matchStats: MatchStats, notice: string[], log: string, flags = {}): number => {
    const options = { // true = enabled, false = disabled
        isTest: false,
        block: target.usedBlockRound === matchStats.round,
        dodge: true,
        overwriteDamage: 0,
        atkMultiplier: 1,
        magicDamage: false,
        mdChance: Math.random(),
        tdPercentage: 0,
        canCrit: true,
        critChance: Math.random(),
        critBuff: 0,
        critMultiplier: 1,
        defMultiplier: 1,
        defReductionCap: 0,
        overwriteNotice: false,
        ignoreShield: attacker.ignoreShield,
        shieldBreak: false,
        combodmg: false,
        selfdmg: false,
        selfheal: true,
        selfhealAmount: 0,
        selfhealChance: Math.random(),
        critbleed: attacker.critbleed,
        execute: matchStats.allowExecution,
        damageFormula: attacker.damageFormula ?? matchStats.damageFormula,
        canTwinshot: true,
        isLightning: false,
        isBurn: false,
        isPyro: false,
        canCounter: true,
        normalATK: false,
        flexibleDmg: false,
        element: attacker.element ?? 0,
        turn: 0,

        preventRetaliation: false,
    };
    Object.keys(flags).forEach((e) => (options as any)[e] = (flags as any)[e]);

    // matchStat overwrites
    if (matchStats.allowSelfheal !== undefined) options.selfheal = matchStats.allowSelfheal;

    // Try blocking or dodging
    if (!options.isTest && options.block && Math.random() < Math.min(target.br, target.brCap ?? target.br)) {
        notice.push(`\n🛡️ **${target.name}** blocked the attack!`);
        attacker.attackStreak = 0;
        target.dodgeStreak = 0;
        target.blockStreak++;
        if (target.blockBuffDef) targetBuff.def.push(new buffInfo("+", target.blockBuffDef, 6)), targetBuff.mr.push(new buffInfo("+", target.blockBuffDef, 6));
        if (target.blockBurn) {
            attacker.hp -= Math.floor(attacker.hp > 2 * target.hp ? 2 * target.hp * target.blockBurn : attacker.hp * target.blockBurn);
            attacker.burnduration++;
        };
        // Diminishing Returns
        // if (target.blockStreak >= 2) targetBuff.br.push(new buffInfo("*", 0.875, 6));

        // Event Triggers
        matchStats.trigger("block", attacker, target, attackerBuff, targetBuff, { turn: matchStats.turn });
        matchStats.trigger("miss", attacker, target, attackerBuff, targetBuff, { turn: matchStats.turn });

        // Achievements & Daily Quests
        achievements[13].check(matchStats.interaction, matchStats.interaction.user, target.blockStreak), achievements[14].check(matchStats.interaction, matchStats.interaction.user, target.blockStreak); // Invincible
        if (target.blockStreak === 2) dailies[6].update(matchStats.interaction, matchStats.interaction.client); // Impenetrable Defense
        return 0;
    }; /* Reset BlockStreak */ target.blockStreak = 0;
    if (!options.isTest && options.dodge && Math.random() < Math.min(target.dodge, target.dodgeCap ?? target.dodge)) {
        notice.push(`\n💨 **${target.name}** dodged the attack!${target.dodgebuff ? ` Gained **+${target.dodgebuff * 100}%** ATK` : ""}`);
        attacker.attackStreak = 0;
        target.dodgeStreak++;
        if (target.dodgeHeal) {
            addHeal(target, attacker, target, targetBuff, attackerBuff, matchStats, notice, ``, Math.floor(target.maxhp * target.dodgeHeal), {});
            if (target.hp > target.maxhp) target.hp = target.maxhp;
        };
        if (target.dodgebuff) {
            const buff = new buffInfo("*", 1 + target.dodgebuff, target.dodgebuffLast ?? 5);
            buff.label = `dodgebuff: ${target.dodgebuff * 100}%, ${target.dodgebuffLast ?? 5} rounds`;
            targetBuff.atk.push(buff);
        };
        // if (target.sjwUsedActive) {
        //     const drain = Math.floor(attacker.sm * 0.12);
        //     attacker.sm -= drain;
        //     target.sm += drain;
        // };
        if (target.stealManaOnDodge) {
            const steal = Math.min(attacker.sm, target.stealManaOnDodge);
            attacker.sm -= steal;
            target.sm += steal;
            if (typeof target.manaGained !== "undefined") target.manaGained += steal;
            if (target.sm > target.mana) target.sm = target.mana;
        };

        // Diminishing Returns
        // if (target.dodgeStreak >= 2) targetBuff.dodge.push(new buffInfo("*", 0.875, 6));

        // Event Triggers
        matchStats.trigger("dodge", attacker, target, attackerBuff, targetBuff, { turn: matchStats.turn });
        matchStats.trigger("miss", attacker, target, attackerBuff, targetBuff, { turn: matchStats.turn });

        return 0;
    }; /* Reset DodgeStreak */ target.dodgeStreak = 0;

    // Calculate damage
    let damage, isCrit = (options.canCrit && (options.critChance < (attacker.cr + options.critBuff))); 
    // Superconduct (Tsaritsa EX's Benevolence): all instances of lightning dmg against enemies with Frost are converted into superconduct dmg,
    // additionally ignoring enemy physical DEF by 1% for every Frost (Max: 33%)
    const superconducted = !!(options.isLightning && attacker.superconduct && ((target.frost ?? 0) > 0));
    const superconductDef = superconducted ? Math.min(0.33, 0.01 * (target.frost ?? 0)) : 0;
    let effectiveDef = target.def * (1 - (((attacker.ignoreDefPercent ?? 0) + superconductDef))), effectiveMr = target.mr * (1 - (attacker.ignoreMrPercent ?? 0));
    // Converted lightning dmg is logged as superconduct (lightning + frost) instead of plain lightning
    const elementEmote = options.isLightning ? (superconducted ? " <a:lightning1:1466832810005364928><a:frost1:1504497507185725473>" : " <a:lightning1:1466832810005364928><a:lightning2:1466832855190737036><a:lightning3:1466832917014778085>") : (options.element === 1 ? " <a:frost1:1504497507185725473><a:frost2:1504497408233705512>" : "");
    const multipliers = {
        atk: (attacker.flexibleDmg || options.flexibleDmg) ? (attacker.md > attacker.atk ? options.atkMultiplier * attacker.md : options.atkMultiplier * attacker.atk) : options.atkMultiplier * attacker.atk,
        md: (attacker.flexibleDmg || options.flexibleDmg) ? (attacker.md > attacker.atk ? options.atkMultiplier * attacker.md : options.atkMultiplier * attacker.atk) : options.atkMultiplier * attacker.md,
        def: Math.max(Math.pow(0.99895, options.defReductionCap ? Math.max(effectiveDef - options.defReductionCap, options.defMultiplier * effectiveDef) : (options.defMultiplier * effectiveDef)), (target.removeDefCap ? 0 : 0.1)) * ((((target.increase_defcap ?? 0) > 0) && ((options.defMultiplier * effectiveDef) - 2192 > 0)) ? Math.pow(0.99895, Math.min((options.defMultiplier * effectiveDef) - 2192, options.defMultiplier * target.increase_defcap)) : 1),
        mr: Math.max(Math.pow(0.99895, options.defReductionCap ? Math.max(effectiveMr - options.defReductionCap, options.defMultiplier * effectiveMr) : (options.defMultiplier * effectiveMr)), (target.removeDefCap ? 0 : 0.1)) * ((((target.increase_mrcap ?? 0) > 0) && ((options.defMultiplier * effectiveMr) - 2192 > 0)) ? Math.pow(0.99895, Math.min((options.defMultiplier * effectiveMr) - 2192, options.defMultiplier * target.increase_mrcap)) : 1),
        crit: ((isCrit || attacker.shorekeeperUsedActive) ? (options.critMultiplier * attacker.cd) : 1),
        combo: ((options.combodmg && attacker.combodmg) ? (1 + Math.min(1.4, attacker.attackStreak * attacker.combodmg)) : 1),
        lightning: options.isLightning ? ((1 + (attacker.lightningMultiplier || 0) + ((attacker.tempLightningBuff && attacker.tempLightningBuffActive) ? attacker.tempLightningBuff : 0)) * (1 - (target.lightningResistance || 0))) : 1,
        burn: options.isBurn ? (1 + (attacker.burnbonus || 0)) * (1 - (target.burnResistance || 0)) : 1,
        temp: (attacker.oneHitDmgBuff && attacker.oneHitUsed !== true) ? (1 + attacker.oneHitDmgBuff) : 1,
        rng: (1 - (0.2 * Math.random())),
    };  

    if (options.magicDamage && options.mdChance < attacker.mdChance) {
        damage = options.overwriteDamage || Math.floor(multipliers.burn * multipliers.md * multipliers.mr * multipliers.crit * multipliers.combo * multipliers.lightning * multipliers.temp * multipliers.rng);
    } else {
        damage = options.overwriteDamage || Math.floor(multipliers.burn * multipliers.atk * multipliers.def * multipliers.crit * multipliers.combo * multipliers.lightning * multipliers.temp * multipliers.rng);
    };
    if (attacker.critbonus && (isCrit || attacker.shorekeeperUsedActive)) damage = Math.floor(damage * (1 + attacker.critbonus));
    attacker.crittedTotal ||= 0;
    if (isCrit) attacker.crittedTotal++;

    if (options.element && !options.isLightning && !options.isBurn) {
        switch (options.element) {
            case 1: if (attacker.frostbonus) damage = Math.floor(damage * (1 + attacker.frostbonus)); break;
            default: break;
        };
    };

    if (attacker.critExtreme) {// Phantasma Strategy
        if (attacker.cr >= 0.5) {
            if (isCrit) { damage = Math.floor(damage * 1.5); } else damage = 0;
        } else {
            if (isCrit) { damage = 0; } else damage = Math.floor(damage * 1.5);
        };
    };

    if (attacker.coupDeGrace) damage += Math.floor(damage * Math.min((target.maxhp - target.hp) / target.maxhp, 0.8));
    if (attacker.execBeyondLight) damage += Math.floor(damage * Math.min(target.hp / target.maxhp, 0.6));

    // Other Damage Formulas
    if (options.damageFormula.startsWith("log_scale_")) {
        const base = Math.pow(2, 7);
        if (damage > base) {
            const scale = parseFloat(options.damageFormula.split("_")[2]) ?? 2;
            const power = ((Math.log(damage) / Math.log(2)) - 7);

            damage = Math.floor(base * Math.pow(scale, power));
            if (attacker.damageRescaling) damage = Math.floor(damage * attacker.damageRescaling);
        };
    };

    // Damage Reduction
    if (target.damageReduction) {
        if (target.mitrecord) target.mitstore += Math.floor(damage * Math.min(1, target.damageReduction));
        damage = Math.floor(damage * (1 - Math.max(0, Math.min(1, target.damageReduction))));
    };

    // Phys & MD Mitigation ** NEVER REPLACE, only add/subtract
    if (target.mdmit) {
        if (options.magicDamage && options.mdChance < attacker.mdChance) {
            if (target.mitrecord) target.mitstore += Math.floor(damage * Math.min(1, target.mdMit));
            damage = Math.floor(damage * (1 - Math.max(0, Math.min(1, target.mdMit))));
        }
    };

    if (target.phymit) {
        if (!options.magicDamage && options.mdChance >= attacker.mdChance) {
            if (target.mitrecord) target.mitstore += Math.floor(damage * Math.min(1, target.phyMit));
            damage = Math.floor(damage * (1 - Math.max(0, Math.min(1, target.phyMit))));
        }
    };

    // Vulnerability // **For effects that have one-time vulnerability effects / only the highest apply (Replace)
    if (target.vulnerability) {
        damage = Math.floor(damage * target.vulnerability);
    };

    // Vulnerability (Dynamic) // **Only add / subtract from this, NEVER replace
    if (target.vulnerabilityDynamic) {
        damage = Math.floor(damage * target.vulnerabilityDynamic);
    };

    if (attacker.frozenbonus && target.timeFrozen) damage = Math.floor(damage * (1 + attacker.frozenbonus));

    // Deflect damage
    if (target.deflectDamage || target.deflectMD && options.magicDamage && options.mdChance < attacker.mdChance) {
        let deflScaling = target.deflectDamage ? target.deflectDamage : 0;
        deflScaling += (target.deflectMD && options.magicDamage && options.mdChance < attacker.mdChance) ? target.deflectMD : 0;
        let defl = Math.floor(damage * deflScaling * ((isCrit && target.deflectDamageCritMulti) ? target.deflectDamageCritMulti : 1));
        if (target.deflTotal !== undefined) target.deflTotal += defl;
        attacker.hp = Math.floor(attacker.hp - defl);
        if (target.mitrecord) target.mitstore += Math.floor(defl);
        if (target.deflheal) addHeal(target, attacker, target, targetBuff, attackerBuff, matchStats, notice, ``, Math.floor(Math.min(target.maxhp * 0.04, defl)), {});
        damage = Math.floor(damage - defl);
        if (attacker.hp < 1) attacker.hp = 0;
    };

    // Overwrite damage — fixed damage after all modifiers
    damage = options.overwriteDamage || damage;
    if (options.overwriteDamage && target.absoluteDmgMit) damage -= Math.floor(damage * target.absoluteDmgMit);

    // Stampede mitigation
    if (target.stampedeMitigation) {
        let stampMit = Math.floor(damage * Math.min(1, (1 - target.stampedeMitigation)));
        if (target.mitrecord) target.mitstore += stampMit;
        damage -= stampMit;
    };

    //* RETURN IF TEST
    if (options.isTest) return damage;

    // Counter the attack
    if (options.canCounter && (target.counter > 0 || Math.random() < target.counterChanceDynamic) && (!isNaN(target.counterchance) ? target.counterchance : 1) > Math.random() && !attacker.blockCounter) {
        if (target.counter >= 1) target.counter--;
        notice.push(`\n<:counter:1340459549374546032> **${target.name}** countered the attack!`);
        /*if (target.soulfistAtkStack !== undefined) {
            if (target.soulfistAtkStack++ < 5) {
                targetBuff.atk.push(new buffInfo("*", 1.03, 9999));
                targetBuff.md.push(new buffInfo("*", 1.03, 9999));
            } else {
                target.sm += 10;
                if (target.sm > target.mana) target.sm = target.mana;
            };
        };*/

        // Event Triggers
        matchStats.trigger("counter", attacker, target, attackerBuff, targetBuff, { damage });
        matchStats.trigger("miss", attacker, target, attackerBuff, targetBuff, { turn: matchStats.turn });

        return dealDamage(attacker, target, attackerBuff, targetBuff, matchStats, notice, `⚔️ **${target.name}**`, { ...flags, atkMultiplier: 1 * (1 + (target.counterBonus || 0)) });
    };

    // Evade Deadly Attack
    if (
        (target.evadeDeathStrike && target.evadeDeathStrike > 0) && // Can evade a deadly strike
        (target.evadeDeathChance > Math.random()) && // Chance
        (options.ignoreShield || target.shield < 1) && // No shield
        (Math.floor(target.hp - damage) < 1) // Would kill
    ) {
        target.evadeDeathStrike--;
        notice.push(`\n💨 **${target.name}** has evaded a deadly attack!`);

        // Event Triggers
        matchStats.trigger("deathEvade", attacker, target, attackerBuff, targetBuff, { turn: matchStats.turn });
        matchStats.trigger("miss", attacker, target, attackerBuff, targetBuff, { turn: matchStats.turn });

        return 0;
    };

    // Damage on Hold
    if (target.putDamageOnHold) {
        const onHold = Math.floor(damage * target.putDamageOnHold);
        target.damageOnHold = (target.damageOnHold ?? 0) + onHold;
        damage -= onHold;
    };

    // Store DMG as frozenwounds (Rukia)
    if (attacker.rukiaUsedActive) {
        target.frozenwounds += damage;
        damage = 0;
    }

    // Apply damage to target

    // Nazuna phase through (if available)
    if (target.nazunaPT && Math.random() < (0.2 + 0.02 * (1 - (target.hp / target.maxhp)) / 0.05) * (target.name === "Nazuna Nanakusa" ? 1 : (target.critbleed ? 1 : 0.5))) {
        target.nazunaNotif = true;
        damage = Math.floor(damage / 2);
        // Apply 1x Bleed
        let bleedDmg = Math.floor(Math.min(attacker.maxhp, target.maxhp * 2) * (target.critbleedAmount ?? 0.05)) * (target.critbleedMulti ?? 1);
        if (!target.critbleedInstant) {
            attackerBuff.hp.push(new buffInfo("+", -bleedDmg, (target.critbleedlast || 2)));
        } else {
            bleedDmg *= (target.critbleedlast || 2);
            let dmg = dealDamage(attacker, target, attackerBuff, targetBuff, matchStats, notice, `<a:critbleed:1561929438109630474> **${target.name}**`, { overwriteDamage: Math.floor(bleedDmg), magicDamage: true, critbleed: false, canTwinshot: false, critChance: false, canCrit: false });
            if (target.critbleedHeal > 0 && dmg) addHeal(target, attacker, target, targetBuff, attackerBuff, matchStats, notice, ``, Math.floor(bleedDmg * target.critbleedHeal), {});
        };
        addHeal(target, attacker, target, targetBuff, attackerBuff, matchStats, notice, ``, Math.floor((target.maxhp - target.hp) * 0.05), {});
    };

    // Special Shield
    if (target.SPshield) {
        switch (target.SPshieldType) {
            case 1: {// NereID
                damage = Math.floor(damage / 2);
                attacker.hp -= Math.floor(options.ignoreShield ? damage * 4 : damage * 2);
                target.SPshield = Math.floor(target.SPshield - damage);
                if (target.SPshield < 0 || options.shieldBreak) {
                    notice.push(options.overwriteNotice ? log : `\n${log} has dealt${isCrit ? " a critical hit!" : ""} **${damage}**${elementEmote}${(options.magicDamage && options.mdChance < attacker.mdChance) ? " magic" : ""} damage${target.nazunaNotif ? " [ <:nazunaPT:1563399894520172564> ]" : ""}${target.shield === 0 ? `. **${target.name}**'s special shield broke down!` : ""}`);
                    matchStats.trigger("shieldBreak", attacker, target, attackerBuff, targetBuff, { special: true });
                    target.SPshield = 0;
                };
                break;
            };
            case 2: {// Ichigo Kurosaki
                const absorbed = Math.min(damage, target.SPshield);
                target.SPshield = Math.floor(target.SPshield - absorbed);
                damage = Math.max(damage - absorbed, 0);
                if (target.SPshield <= 0 || options.shieldBreak) {
                    notice.push(options.overwriteNotice ? log : `\n${log} has dealt${isCrit ? " a critical hit!" : ""} **${damage}**${elementEmote}${(options.magicDamage && options.mdChance < attacker.mdChance) ? " magic" : ""} damage${target.nazunaNotif ? " [ <:nazunaPT:1563399894520172564> ]" : ""}${target.shield === 0 ? `. **${target.name}**'s special shield broke down!` : ""}`);
                    matchStats.trigger("shieldBreak", attacker, target, attackerBuff, targetBuff, { special: true });
                    target.SPshield = 0;
                };
                break;
            }
            default: break;
        };
    };

    // Normal Shield
    if (!options.ignoreShield && target.shield > 0 && damage > 0) {
        target.shield = Math.floor(target.shield - damage);

        // if shield broken
        if (target.shield < 0 || options.shieldBreak) {
            matchStats.trigger("shieldBreak", attacker, target, attackerBuff, targetBuff);
            if (target.shield <= 0) target.shield = 0;

            // freeze
            if (target.shieldBreakDamageBuff) {
                // The attacker is frozen, the timer rides on the target's side (the only one ticked in PvE)
                freeze(attacker, target, matchStats, { duration: 2, message: "was frozen", stackable: false });
                if (target.shieldBreakDamageBuff) {
                    targetBuff.atk.push(new buffInfo("+", Math.floor(target.atk * target.shieldBreakDamageBuff), 1));
                    targetBuff.md.push(new buffInfo("+", Math.floor(target.md * target.shieldBreakDamageBuff), 1));
                };
            };
        };

        notice.push(options.overwriteNotice ? log : `\n${log} has dealt${isCrit ? " a critical hit!" : ""} **${damage}**${elementEmote}${(options.magicDamage && options.mdChance < attacker.mdChance) ? " magic" : ""} damage${target.nazunaNotif ? " [ <:nazunaPT:1563399894520172564> ]" : ""}${target.shield === 0 ? `. **${target.name}**'s shield broke down!` : ""}`);
    } else {
        // Damage gets processed
        target.hp = Math.floor(target.hp - damage);
        if (target.hp < 1) target.hp = 0;
        notice.push(options.overwriteNotice ? log : `\n${log} has dealt${isCrit ? " a critical hit!" : ""} **${damage}**${elementEmote}${(options.magicDamage && options.mdChance < attacker.mdChance) ? " magic" : ""} damage${target.nazunaNotif ? " [ <:nazunaPT:1563399894520172564> ]" : ""}`);
    };

    // Reflect damage (skip if target already died from the hit)
    if (target.hp > 0 && target.reflectDamage) {
        attacker.hp = Math.floor(attacker.hp - Math.floor(damage * target.reflectDamage));
        if (attacker.hp < 1) attacker.hp = 0;
    };

    // If it executes
    if (options.execute && (target.hp / target.maxhp) < attacker.executeHP) {
        notice.push(`\n⚔️ **${target.name}** was executed!`);
        damage += target.hp;
        target.hp = 0;

        // Event Triggers
        matchStats.trigger("execute", attacker, target, attackerBuff, targetBuff, { damage });

        return Math.max(damage, 0);
    };

    // Passives
    target.damageTaken += damage;
    // Per-round damage taken tracker (used by Rem EX's Al Huma)
    if (target.trackDamageTaken) {
        target.damageTakenByRound ??= {};
        target.damageTakenByRound[matchStats.round] = (target.damageTakenByRound[matchStats.round] ?? 0) + Math.max(damage, 0);
    };
    if (options.combodmg && attacker.combodmg) attacker.attackStreak++;
    if (options.critbleed && isCrit) {
        let bleedDmg = Math.floor(Math.min(target.maxhp, attacker.maxhp * 2) * (attacker.critbleedAmount ?? 0.05)) * (attacker.critbleedMulti ?? 1);
        if (!attacker.critbleedInstant) {
            targetBuff.hp.push(new buffInfo("+", -bleedDmg, (attacker.critbleedlast || 2)));
        } else {
            bleedDmg *= (attacker.critbleedlast || 2);
            let dmg = dealDamage(target, attacker, targetBuff, attackerBuff, matchStats, notice, `<a:critbleed:1561929438109630474> **${attacker.name}**`, { overwriteDamage: Math.floor(bleedDmg), magicDamage: true, critbleed: false, canTwinshot: false, critChance: false, canCrit: false });
            if (attacker.critbleedHeal > 0 && dmg) addHeal(attacker, target, attacker, attackerBuff, targetBuff, matchStats, notice, ``, Math.floor(bleedDmg * attacker.critbleedHeal), {});
        };
    };
    if (attacker.critmana && isCrit) {
        attacker.sm += attacker.critmana;
        if (attacker.sm > attacker.mana) attacker.sm = attacker.mana;
        if (typeof attacker.manaGained !== "undefined") attacker.manaGained += attacker.critmana;
    };
    if (options.selfheal && attacker.selfheal && attacker.lastSelfHealRoundCapped !== matchStats.round) {
        let selfHealedTotal = 0;

        // atk option
        if (options.selfhealAmount) selfHealedTotal += damage * options.selfhealAmount;

        // passive
        for (let i = 0; i < attacker.selfheal.length; i++) {
            if (attacker.selfhealChance[i] > Math.random()) selfHealedTotal += damage * attacker.selfheal[i];
        };

        const healCap = attacker.maxhp * 0.2;
        addHeal(attacker, target, attacker, attackerBuff, targetBuff, matchStats, notice, ``, Math.floor(Math.min(selfHealedTotal, healCap)), {});
        if (selfHealedTotal >= healCap) attacker.lastSelfHealRoundCapped = matchStats.round;
    };
    if (options.selfdmg && Math.random() < attacker.selfdmg) attacker.hp -= damage;
    if (damage && attacker.guinaifenStackRounds?.filter((e: number) => e >= (matchStats.round - attacker.guinaifenStackLast)).length < attacker.guinaifenStackMax) {
        targetBuff.hp.push(new buffInfo("+", -Math.floor(0.06 * damage), attacker.guinaifenStackLast));
        attacker.guinaifenStackRounds.push(matchStats.round);
    };
    if (options.isPyro) {
        targetBuff.hp.push(new buffInfo("+", -Math.round(attacker.atk * 0.03), 3));
    };

    if (options.isLightning) attacker.lightningcount = (attacker.lightningcount ?? 0) + 1;
    if (options.isLightning && attacker.tempLightningBuff && attacker.tempLightningBuffActive) attacker.tempLightningBuffActive--;
    if (attacker.oneHitDmgBuff && attacker.oneHitUsed !== true && damage > 0 && !options.overwriteDamage) attacker.oneHitUsed = true;
    if (target.nazunaNotif) target.nazunaNotif = false;

    // if (attacker.sjwUsedActive) {
    //     if (damage) targetBuff.hp.push(new buffInfo("+", Math.floor(damage * 0.07), 2)); // Beru
    //     if (isCrit) { // Igris
    //         const drain = Math.floor((target.maxhp > (2 * attacker.maxhp)) ? attacker.maxhp * 0.07 : target.maxhp * 0.035);
    //         target.hp -= drain;
    //         attacker.hp += drain;
    //     };

    // };
    if (target.hp > target.maxhp) target.hp = target.maxhp;
    if (target.hp < 0) target.hp = 0;
    if (attacker.hp > attacker.maxhp) attacker.hp = attacker.maxhp;
    if (attacker.hp < 0) attacker.hp = 0;

    // Twinshot
    if (options.canTwinshot && attacker.twinshot > Math.random()) {
        return Math.max(damage, 0) + dealDamage(target, attacker, targetBuff, attackerBuff, matchStats, notice, log, { ...flags, canTwinshot: false });
    };

    // Event Triggers
    matchStats.trigger("attack", attacker, target, attackerBuff, targetBuff, {
        damage, isCrit,
        magicDamage: (options.magicDamage && options.mdChance < attacker.mdChance),
        isLightning: options.isLightning,
        isBurn: options.isBurn,
        isPyro: options.isPyro,
        element: options.element,
        preventRetaliation: options.preventRetaliation,
    });
    if (isCrit) matchStats.trigger("crit", attacker, target, attackerBuff, targetBuff, { damage, normalATK: options.normalATK });
    else matchStats.trigger("noncrit", attacker, target, attackerBuff, targetBuff, { damage, normalATK: options.normalATK });

    if (options.element && !options.isLightning) {
        switch (options.element) {
            case 1: target.frost ??= 0; target.frost += (1 + (attacker.extraFrost ?? 0)); break;
            default: break;
        };
    };

    return Math.max(damage, 0);
};

export const noTimeout = (matchStats: MatchStats, attacker: DetailedStats) => {
    matchStats.turn = matchStats.turnSkill ? 0 : 1;
    attacker.timeout = false;
};

// One running freeze/stun: `done` once its timer ran, `cancelled` once a non stackable freeze replaced it
type FrozenRecord = { until: number, done?: boolean, cancelled?: boolean, onExpire?: (target: DetailedStats) => void };

// Freezes (or stuns) a target for a number of rounds. Every type of immobilization shares the
// same `timeFrozen` status, so they all go through here. By default freezes stack: the target only
// breaks free once the last one wears off. With `stackable: false` the new freeze replaces whatever
// was running (its duration alone decides when the status ends). The message displayed before the
// first freeze is restored once the status wears off.
export const freeze = (target: DetailedStats, owner: DetailedStats, matchStats: MatchStats, options: { duration?: number, message?: string, onExpire?: (target: DetailedStats) => void, stackable?: boolean } = {}) => {
    if (target.freezeImmune) return;
    const { duration = 1, message, onExpire, stackable = true } = options;
    const until = matchStats.round + duration;
    // Remember what was displayed before the very first freeze of this immobilization
    if (target.timeFrozen !== true) target.frozenBaseMessage = target.frozenMessage;
    if (message) target.frozenMessage = message;

    const records: FrozenRecord[] = (target.frozenRecords ??= []);
    // A non stackable freeze cancels everything that was still running
    if (target.timeFrozen && !stackable) records.forEach((record: FrozenRecord) => record.cancelled = true);
    const record: FrozenRecord = { until, onExpire };
    records.push(record);
    target.timeFrozen = true;

    owner.delayedBuffs.push(new delayedBuffs(until, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
        // This freeze was already handled, or has been replaced by a non stackable one
        if (record.done || record.cancelled) return AbilityResponse.SUCCESS;
        record.done = true;

        // Another freeze is still running
        const active: FrozenRecord[] = (target.frozenRecords ?? []).filter((e: FrozenRecord) => !e.done && !e.cancelled);
        target.frozenRecords = active;
        record.onExpire?.(target);
        if (active.length) return AbilityResponse.SUCCESS;

        // This was the last freeze still running
        target.timeFrozen = false;
        target.frozenMessage = target.frozenBaseMessage;
        delete target.frozenBaseMessage;
        return AbilityResponse.SUCCESS;
    }));
};

// Clears every freeze/stun on the target (revival, phase change, Thought Acceleration, an escape...)
export const unfreeze = (target: DetailedStats) => {
    target.timeFrozen = false;
    (target.frozenRecords ?? []).forEach((record: FrozenRecord) => {
        if (record.done) return;
        record.done = true;
        record.onExpire?.(target);
    });
    target.frozenRecords = [];
    target.frozenMessage = target.frozenBaseMessage;
    delete target.frozenBaseMessage;
};

export const imageChange = (embed: EmbedBuilder, matchStats: MatchStats, caster: DetailedStats, image: string) => {
    console.log(matchStats.turn);
    matchStats.player1 ??= caster;
    if (matchStats.player1 === caster) embed.setThumbnail(image);
    else embed.setImage(image);
};

export const addHeal = (target: DetailedStats, attacker: DetailedStats, caster: DetailedStats, targetBuff: Buffs, attackerBuff: Buffs, matchStats: MatchStats, notice: string[], log: string, amount: number, flags = {}) => {
    const options = { // true = enabled, false = disabled
        showNotif: false,
        bypassBoL: false,
    };
    Object.keys(flags).forEach((e) => (options as any)[e] = (flags as any)[e]);

    if (attacker.negateHeal && amount > 0 && target === caster && attacker !== caster) {
        if (options.showNotif) notice.push(`\n<:negated_heal:1341346312699904044> **${attacker.name}** has negated the heal!`);
    } else {
        // Check for any heal reduction
        // 1: Bond of Life
        if (!options.bypassBoL) {
            if (target.bondOfLife > 0) {
                amount -= target.bondOfLife;
                if (amount < 0) amount = 0;
            };
        };

        // 2: General Heal addition/reduction
        if (attacker.reduceHealing || target.increaseHealing) amount *= (1 - (attacker.reduceHealing ? attacker.reduceHealing : 0) + (target.increaseHealing ? target.increaseHealing : 0));
        if (attacker.invertHealing > Math.random()) amount = -amount;
        amount = Math.floor(amount);
        target.hp += amount;
        if (target.hp > target.maxhp) target.hp = target.maxhp;
        if (target.hp < 0) target.hp = 0;

        matchStats.trigger("heal", attacker, target, attackerBuff, targetBuff, { turn: matchStats.turn, heal: amount });
    };
    if (log && amount > 0) notice.push(`\n${log} **${target.name}** has healed **${amount}** HP`);
    if (log && amount < 0) notice.push(`\n${log} **${target.name}** has lost **${amount}** HP`);
};

export const procburn = (target: DetailedStats, attacker: DetailedStats, targetBuff: Buffs, attackerBuff: Buffs, matchStats: MatchStats, notice: string[], log: string, flags = {}) => {
    const options = { // true = enabled, false = disabled
        type: target.burntype,
        ignoreDuration: false,
        burncrit: false,
    };
    Object.keys(flags).forEach((e) => (options as any)[e] = (flags as any)[e]);
    if (target.burnduration <= 0 && !options.ignoreDuration) return 0;
    const critChance = (options.burncrit || attacker.burncrit) ? 0 : Math.random();
    let burnDamage = 0;
    switch (options.type) {
        case 1: {
            burnDamage += dealDamage(target, attacker, targetBuff, attackerBuff, matchStats, notice, `<a:burn:1475075402295803914> **${target.name}**'s burn`, { atkMultiplier: 0.2, magicDamage: true, flexibleDmg: true, critChance: critChance, isBurn: true });
            if (!options.ignoreDuration) target.burnduration--;
            matchStats.trigger("burn", attacker, target, attackerBuff, targetBuff, { turn: matchStats.turn });
            break;
        };
        case 2: {
            const total = (attacker.lightningcount ?? 0) + (attacker.burncount ?? 0);
            burnDamage += dealDamage(target, attacker, targetBuff, attackerBuff, matchStats, notice, `<a:plasma:1480572957788082267> **${target.name}**'s plasma`, { atkMultiplier: 0.2 + Math.min(0.01 * Math.floor(total / 5), 0.5), magicDamage: true, flexibleDmg: true, critChance: critChance, isBurn: true });
            if (!options.ignoreDuration) target.burnduration--;
            matchStats.trigger("burn", attacker, target, attackerBuff, targetBuff, { turn: matchStats.turn });
            break;
        };
        case 3: {
            const atkScale = Math.min(0.01 * target.burnduration, 0.5), critBuff = Math.min(0.01 * Math.floor(matchStats.round / 4), 0.2);
            burnDamage += dealDamage(target, attacker, targetBuff, attackerBuff, matchStats, notice, `<a:vivium:1480572908496490710> **${target.name}**'s vivium`, { atkMultiplier: atkScale, critBuff: critBuff, magicDamage: true, critChance: critChance, isBurn: true });
            target.sm -= 5;
            if (target.sm < 0) target.sm = 0;
            if (!options.ignoreDuration) target.burnduration--;
            matchStats.trigger("burn", attacker, target, attackerBuff, targetBuff, { turn: matchStats.turn });
            break;
        };
        default: {
            burnDamage += dealDamage(target, attacker, targetBuff, attackerBuff, matchStats, notice, `<a:burn:1475075402295803914> **${target.name}**'s burn`, { atkMultiplier: 0.2, magicDamage: true, flexibleDmg: true, critChance: critChance, isBurn: true });
            if (!options.ignoreDuration) target.burnduration--;
            matchStats.trigger("burn", attacker, target, attackerBuff, targetBuff, { turn: matchStats.turn });
            break;
        };
    };

    if (target.burnduration < 0) target.burnduration = 0;
    if (attacker.burncount >= 0) attacker.burncount++;
    if (attacker.flamingDarkMatter) attacker.flamingDarkMatter += Math.floor(burnDamage * 0.3);
    return burnDamage;
};

// export const applyDynamicDoT = (
//     { type, percentage, last }: {
//         type: "drain" | "bleed",
//         /**
//          * Integer between [0-100+)
//          */
//         percentage: number,
//         last: number,
//     },
//     target: DetailedStats, attacker: DetailedStats, targetBuff: Buffs, attackerBuff: Buffs, matchStats: MatchStats, notice: string[], flags = {}) => {
//     const options = { // true = enabled, false = disabled

//     };
//     Object.keys(flags).forEach((e) => (options as any)[e] = (flags as any)[e]);

//     const damage = dealDamage(target, attacker, targetBuff, attackerBuff, matchStats, notice, `🩸 **${attacker.name}**`, { atkMultiplier: percentage / 100, isTest: true, magicDamage: true, canCrit: false });

//     const debuff = new buffInfo("+", -damage, last);
//     const heal = new buffInfo("+", damage, last);
//     targetBuff.hp.push(debuff);

//     if (type === "drain") {
//         attackerBuff.hp.push(heal);
//     };

//     // Update value
//     (attacker.delayedBuffs || target.delayedBuffs).push(new delayedBuffs(0, async () => {
//         const DoT = targetBuff.hp.find((e) => e.id === debuff.id);
//         const HoT = attackerBuff.hp.find((e) => e.id === heal.id);
//         if (DoT || HoT) {
//             const refreshedDamage = dealDamage(target, attacker, targetBuff, attackerBuff, matchStats, notice, `🩸 **${attacker.name}**`, { atkMultiplier: percentage / 100, isTest: true, magicDamage: true, canCrit: false });

//             if (DoT) DoT.val = -refreshedDamage;
//             if (HoT) HoT.val = refreshedDamage;
//         };

//         return AbilityResponse.SUCCESS;
//     }, 9999));
// };

export const getAscensionMaterial = (id: string | number, ascItems: lootInfo[]) => {
    // Cap to first 28 original ascension materials to preserve existing recipes
    const originalMaterialCount = 28;
    const originalMaterials = ascItems.slice(0, Math.min(originalMaterialCount, ascItems.length));

    id = `${id}camelot`;
    let hash = 3;
    for (let i = 0; i < id.length; i++) {
        hash = ((hash << 5) - hash) + id.charCodeAt(i);
        hash |= 0;
    };
    return originalMaterials[Math.abs(hash) % originalMaterials.length];
};

export const getForgeMaterialCosts = (itemId: number): { ascension: number, crafting: number, ascensionMaterialId?: number; } => {
    // Check if item is any extreme drop (weapons, armor, runes, or rings)
    const isExtreme = isExtremeItem(itemId);

    // Default costs for normal weapons
    let ascension = 36;
    let crafting = 24;
    let ascensionMaterialId: number | undefined = undefined;

    // Apply extreme item configuration if applicable
    if (isExtreme) {
        const config = getExtremeItemConfig(itemId);
        if (config) {
            ascension = config.ascensionAmount ?? (54);  // Use custom or default extreme amount
            crafting = config.craftingAmount ?? (36);   // Use custom or default extreme amount
            ascensionMaterialId = config.ascensionMaterialId;
        } else {
            // Fallback for extreme items without config
            ascension = 54;  // 50% increase
            crafting = 36;   // 50% increase
        }
    }

    return {
        ascension,
        crafting,
        ascensionMaterialId
    };
};

export const filterItems = (userItems: WeaponSchema[], choice: string[], exclude: string[] = [], sellGrade: string | boolean = false, sellType: string | false = false, stats?: CompactUserSchema) => {
    const itemsToDisassemble = [];
    const itemIdsToDisassemble = [];
    const loot: { [key: string]: number; } = {};

    for (const item of userItems) {
        const fItem = items[item.itemid];

        // Filter items to be deleted
        if (choice[0]) {
            if (!choice.includes(item.uniqueid.split(":")[0])) continue;
        } else {
            if (exclude.includes(item.uniqueid.split(":")[0])) continue;
            if (fItem.grade === "genesis") continue;
            if (sellGrade && fItem.grade !== sellGrade) continue;
            if (sellType && fItem.type !== sellType) continue;
        };

        const ascItem = getAscensionMaterial(fItem.id, items.filter((e) => e.type === "ascension material"));
        const extremeConfig = isExtremeItem(fItem.id) ? getExtremeItemConfig(fItem.id) : null;
        const craftItem = extremeConfig?.ascensionMaterialId !== undefined
            ? items[extremeConfig.ascensionMaterialId] as lootInfo
            : items.find((e) => e.type === "crafting material" && e.grade === fItem.grade) as lootInfo;
        const levelItem = items[fItem.category === "weapon" ? 56 : 57];
        const awakenItem = items[683];

        let exchangeItem: itemInfo | false = false;
        if (fItem.grade === "genesis") exchangeItem = items[676];
        else if (fItem.grade === "mythical") exchangeItem = items[677];
        else if (fItem.grade === "legendary") exchangeItem = items[678];
        // Don't give tokens for guild shop items
        if (fItem.obtain.includes("guild")) exchangeItem = false;

        const ascMatsNeeded = Math.round((1 / 6) * 12 * ((0.5 * item.ascension * item.ascension) + (3.5 * item.ascension) + 3));
        const craftMatsNeeded = Math.round((1 / 6) * 8 * ((0.5 * item.ascension * item.ascension) + (3.5 * item.ascension) + 3)) + (fItem.grade === "legendary" ? 4 : (fItem.grade === "mythical" ? 12 : (fItem.grade === "genesis" ? 28 : 0)));
        const levelMatsNeeded = Math.floor(item.level / 5000);
        const awakenMatsNeeded = item.ascension > 10 ? (8 * (item.ascension - 10) * (item.ascension - 9)) : 0;
        // const awakenItemNeeded = currLevel < 120 ? 0 : (item[0].ascension-9) * 16;

        loot[ascItem.id] = (loot[ascItem.id] + ascMatsNeeded) || ascMatsNeeded;
        loot[craftItem.id] = (loot[craftItem.id] + craftMatsNeeded) || craftMatsNeeded;
        if (levelMatsNeeded) loot[levelItem.id] = (loot[levelItem.id] + levelMatsNeeded) || levelMatsNeeded;
        if (exchangeItem) loot[exchangeItem.id] = (loot[exchangeItem.id] + 1) || 1;
        if (awakenMatsNeeded) loot[awakenItem.id] = (loot[awakenItem.id] + awakenMatsNeeded) || awakenMatsNeeded;

        // Unequip if equipped
        if (stats) {
            let type: string = fItem.category;
            if (type === "armor" || fItem.type === "shield") type = fItem.type;
            if (type === "shield" && stats.premium < 4) type = "weapon";
            if (stats.equipment[type] === item.uniqueid) delete stats.equipment[type];
        };

        itemsToDisassemble.push(fItem);
        itemIdsToDisassemble.push(item);
    };

    return { itemsToDisassemble, itemIdsToDisassemble, loot };
};

export const resolveWildcardInput = (userWeapons: WeaponSchema[], wildcard: WildcardInput): WeaponSchema[] => {
    return userWeapons.filter(w => {
        const item = items[w.itemid];
        if (!item) return false;
        if (wildcard.category && item.category !== wildcard.category) return false;
        if (wildcard.grade && item.grade !== wildcard.grade) return false;
        if (wildcard.type && item.type !== wildcard.type) return false;
        return true;
    });
};

export const formatWildcardLabel = (wildcard: WildcardInput): string => {
    const parts: string[] = [];
    if (wildcard.grade) parts.push(getBarEmoji(wildcard.grade));
    if (wildcard.type) parts.push(wildcard.type);
    else if (wildcard.category) parts.push(wildcard.category);
    return parts.join(" ");
};

export const showPage = <T>(currPage: number, arr: T[], elements = 15): T[] => {
    return arr.slice((currPage - 1) * elements, currPage * elements);
};

export const search = (name: string | number, inv: number[], interaction: ChatInputCommandInteraction, silent: boolean = false): charInfo | undefined => {
    name = name.toString().toLowerCase().split(" ").filter((e) => e).join(" ");
    if (name === "last" || name === "latest") name = inv[inv.length - 1].toString();

    const printSearch = name.match(/^(.*?)\s*#\s*\d+$/);
    if (printSearch) name = printSearch[1].trim();

    if (!printSearch && !isNaN(Number(name))) {
        if (parseInt(name) < 0) {
            if (!silent) interaction.reply("The ID can't be negative.");
            return;
        };
        if (parseInt(name) >= characters.length) {
            if (!silent) interaction.reply(`The ID must be smaller than ${characters.length}`);
            return;
        };
        if (!(name[0] === "0" && name.length > 1)) return characters[parseInt(name)];
    };

    const searchableCharacters = printSearch ? characters.filter((e) => e.rarity === "VIP") : characters;

    // Full Name Search
    let fastCheck = searchableCharacters.filter((e) => e.name.toLowerCase() === name || e.alias.some((a) => a.toLowerCase() === name));
    if (fastCheck[0] !== undefined) return fastCheck[0];

    // Filter
    const fArray = searchableCharacters.filter((e) => e.name.toLowerCase().startsWith(`${name}`) || e.alias.some((a) => a.toLowerCase().startsWith(`${name}`)));

    if (fArray.length === 0) {
        if (!silent) interaction.reply("No match found");
        return;
    };
    if (fArray.length > 1) {
        if (!silent) interaction.reply(`${fArray.length} matches found:\n> ‧ ${fArray.sort((a, b) => (b.name.toLowerCase().startsWith(name.toString()) ? 1 : 0) - (a.name.toLowerCase().startsWith(name.toString()) ? 1 : 0)).map((e) => e.name.toLowerCase().startsWith(name.toString()) ? e.name : e.name + " (alias: " + e.alias.find((a) => a.toLowerCase().startsWith(name.toString())) + ")").slice(0, 8).join('\n> ‧ ')}${fArray.length > 8 ? `\n+ ${fArray.length - 8} more` : ""}`);
        return;
    };
    return fArray[0];
};

export const searchAnimeTitle = (name: string, interaction: ChatInputCommandInteraction, silent: boolean = false) => {
    name = name.toLowerCase().split(" ").filter((e) => e).join(" ");

    // Full Name Search
    let fastCheck = anime.filter((e) => e.name.toLowerCase() === name || e.alias.some((a) => a.toLowerCase() === name));
    if (fastCheck[0] !== undefined) return fastCheck[0];

    // Filter
    const fArray = anime.filter((e) => e.name.toLowerCase().startsWith(name) || e.alias.some((a) => a.toLowerCase().startsWith(name)));

    if (fArray.length === 0) {
        if (!silent) interaction.reply("No match found");
        return;
    }
    if (fArray.length > 1) {
        if (!silent) interaction.reply(`${fArray.length} matches found:\n> ‧ ${fArray.sort((a, b) => (b.name.toLowerCase().startsWith(name) ? 1 : 0) - (a.name.toLowerCase().startsWith(name) ? 1 : 0)).map((e) => e.name.toLowerCase().startsWith(name) ? e.name : e.name + " (alias: " + e.alias.find((a) => a.toLowerCase().startsWith(name)) + ")").slice(0, 8).join('\n> ‧ ')}${fArray.length > 8 ? `\n+ ${fArray.length - 8} more` : ""}`);
        return;
    };
    return fArray[0];
};

export const rarity = (rar: CharacterRarity) => rarityImages[rar] ?? defaultRarityImage;

export const rarityColor = (rar: CharacterRarity) => {
    switch (rar) {
        case "VIP": return 0xfdc7f9;
        case "EX": return 0x2aad9d;
        case "SS": return 0x9952eb;
        case "S": return 0xfef300;
        case "A": return 0x2cdfe5;
        case "B": return 0xf2591c;
        case "C": return 0x44d53a;
        case "D": return 0x7a7a7a;
        default: return 0xbbffff;
    };
};

export const rarityEmoji = (rar: CharacterRarity): string => {
    switch (rar) {
        case "VIP": return "<a:vip1:1488516064982597732><a:vip2:1488516143307161811>";
        case "EX": return "<a:EXTRA:1138530846144462968>";
        case "SS": return "<:SSTier:869316489931546644>";
        case "S": return "<:STier:869316518675095552>";
        case "A": return "<:ATier:869316558013464627>";
        case "B": return "<:BTier:869316586803179571>";
        case "C": return "<:CTier:869316602858991657>";
        case "D": return "<:DTier:869316616071032843>";
        default: return "";
    }
};

export const getSingleRefinement = (cid: number) => {
    if (cid > 5) return "<:refinement_gold:1046869941011365899>";
    switch (cid) {
        case 5: return "<:refinement:869132309125824552>";
        case 4: return "<:refinement_4:1295716864567021619>";
        case 3: return "<:refinement_3:1295716862457544760>";
        case 2: return "<:refinement_2:1295716856774135901>";
        case 1: return "<:refinement_1:1295716854538571869>";
        default: return "<:refinement_hollow:869132322857947136>";
    };
};

export const getRefinement = (cid: number) => {
    if (cid > 5) return "<:refinement_gold:1046869941011365899><:refinement_gold:1046869941011365899><:refinement_gold:1046869941011365899><:refinement_gold:1046869941011365899><:refinement_gold:1046869941011365899>";
    switch (cid) {
        case 5: return "<:refinement:869132309125824552><:refinement:869132309125824552><:refinement:869132309125824552><:refinement:869132309125824552><:refinement:869132309125824552>";
        case 4: return "<:refinement:869132309125824552><:refinement:869132309125824552><:refinement:869132309125824552><:refinement:869132309125824552><:refinement_hollow:869132322857947136>";
        case 3: return "<:refinement:869132309125824552><:refinement:869132309125824552><:refinement:869132309125824552><:refinement_hollow:869132322857947136><:refinement_hollow:869132322857947136>";
        case 2: return "<:refinement:869132309125824552><:refinement:869132309125824552><:refinement_hollow:869132322857947136><:refinement_hollow:869132322857947136><:refinement_hollow:869132322857947136>";
        case 1: return "<:refinement:869132309125824552><:refinement_hollow:869132322857947136><:refinement_hollow:869132322857947136><:refinement_hollow:869132322857947136><:refinement_hollow:869132322857947136>";
        default: return "<:refinement_hollow:869132322857947136><:refinement_hollow:869132322857947136><:refinement_hollow:869132322857947136><:refinement_hollow:869132322857947136><:refinement_hollow:869132322857947136>";
    };
};

export const splitTitle = (title: string) => {
    if (title.length <= 30) return title;
    let add = "";
    while (title.length > 30) {
        let spaceIndex = title.slice(0, 30).lastIndexOf(" ");
        add += title.slice(0, 30).replace(/\s+\S*$/, "\n");
        title = title.slice(spaceIndex + 1);
    };
    add += title;
    return add;
};

export const displayPull = (user: User, thisChar: charInfo, pCount: number, dupes: number, pullsMade: number, lastVote: Date | null, refNumber: number) => {
    let animeL = splitTitle(thisChar.anime);
    let refinement = getRefinement(refNumber);

    // Check if vote
    let canVote = "";
    if ((pCount - pullsMade) === 0) {
        canVote = ` | You can /vote`;
        if (lastVote && ((new Date().getTime() - lastVote.getTime()) < 12 * 60 * 60 * 1000)) canVote = "";
    };

    const Embed = new EmbedBuilder()
        .setColor(rarityColor(thisChar.rarity))
        .setImage(thisChar.image)
        .setThumbnail(rarity(thisChar.rarity))
        .setDescription(`**${thisChar.name}**\n${animeL}\n\n**Ref**. ${refinement}`)
        .setFooter({ text: `You have ${dupes} ${dupes === 1 ? "copy" : "copies"} of this\n${pCount - pullsMade} ${pCount - pullsMade == 1 ? "pull" : "pulls"} left${canVote}`, iconURL: user.displayAvatarURL({ size: 2048 }) });
    return { embeds: [Embed] };
};

export const searchAnime = (name: string, inv: number[], interaction: ChatInputCommandInteraction) => {
    name = name.toLowerCase();
    if (name === "last" || name === "latest") name = characters[inv[inv.length - 1]].anime.toLowerCase();

    // Full Title Search
    let fastCheck = characters.filter((e) => e.anime.toLowerCase() === name.toLowerCase() || e.anialias.some((a) => a.toLowerCase() === name.toLowerCase()));
    if (fastCheck[0] !== undefined) return fastCheck;

    // Acronym Search
    fastCheck = characters.filter((e) => (e.anime.toLowerCase().match(/\b(\w)/g) ?? []).join('') === name.toLowerCase() || e.anialias.some((a => (a.toLowerCase().match(/\b(\w)/g) ?? []).join('') === name.toLowerCase())));
    for (let i = 0; i < fastCheck.length; i++) {
        if (fastCheck[i].anime != fastCheck[0].anime) fastCheck = [];
    };
    if (fastCheck[0] !== undefined) return fastCheck;

    // Filter
    const fArray = characters.filter((e) => e.anime.toLowerCase().startsWith(name) || e.anialias.some((a) => a.toLowerCase().startsWith(name)));

    if (fArray.length === 0) {
        interaction.reply("No match found");
        return;
    };
    if ([...new Set(fArray.map((e) => e.anime))].length > 1) {
        interaction.reply(`${[...new Set(fArray.map((e) => e.anime))].length} matches found:\n> ‧ ${[...new Set(fArray.sort((a, b) => (b.anime.toLowerCase().startsWith(name) ? 1 : 0) - (a.anime.toLowerCase().startsWith(name) ? 1 : 0)).map((e) => e.anime.toLowerCase().startsWith(name) ? e.anime : e.anime + " (alias: " + e.anialias.find((a) => a.toLowerCase().startsWith(name)) + ")"))].slice(0, 8).join('\n> ‧ ')}${[...new Set(fArray.map((e) => e.anime))].length > 8 ? `\n+ ${[...new Set(fArray.map((e) => e.anime))].length - 8} more` : ""}`);
        return;
    };
    return fArray;
};

export const userLevel = (xpr: number) => {
    let level = 0;
    for (let i = 1; xpr >= 0; i++) {
        xpr -= Math.floor(5 * Math.log(i) ** 4 + 30);
        level++;
    };
    return level;
};

export const userLevelToXP = (level: number): number => {
    if (level <= 1) return 0;

    let totalXP = 0;
    for (let i = 1; i < level; i++) {
        totalXP += Math.floor(5 * Math.log(i) ** 4 + 30);
    };
    return Math.floor(totalXP);
};

export const getClassLvl = (cls: number, classLevels: Record<string, number>) => {
    let clvl = 1, classxp = 0;
    if (cls in classLevels) classxp = classLevels[cls];
    for (let ci = 1; classxp > 0; ci++) {
        clvl++;
        classxp -= ci * 50;
    };
    if (classxp < 0) clvl--;

    switch (classes[cls].tier) {
        case 1: if (clvl > 50) clvl = 50; break;
        case 2: if (clvl > 70) clvl = 70; break;
        default: break;
    };

    return clvl;
};

export const classLevelToXP = (clvl: number) => {
    if (clvl < 1) return 0;
    let classxp = 0;
    while (--clvl) classxp += clvl * 50;
    return classxp;
};

export const getItemLevel = (xp: number) => {
    let level = 1;
    while (xp >= 0) {
        xp -= Math.floor(20 * Math.pow(level, 1.290349));
        level++;
    };
    return level - 1;
};

export const getRingSlotsTotal = (stats: Pick<CompactUserSchema, "xp" | "dungeon_classlevels" | "dungeon_floors">) => {
    let total = 0;

    // Reach account level 20
    const accLevel = userLevel(stats.xp);
    if (accLevel >= 20) total++;

    // Reach clvl 1000
    const classLevelTotal = getClassLvl(41, { 41: Object.values(stats.dungeon_classlevels).reduce((acc, e) => acc + e, 0) });
    if (classLevelTotal >= 1000) total++;

    // Beat floor 300
    if ("300" in stats.dungeon_floors && stats.dungeon_floors["300"] > 0) total++;

    return total;
};

export const formatNumberWithQuotes = (num: number) => {
    const [integerPart, decimalPart] = num.toString().split('.');
    const formattedIntegerPart = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, "'");
    return decimalPart ? `${formattedIntegerPart}.${decimalPart}` : formattedIntegerPart;
};

export const searchClass = (name: string | number, interaction: ChatInputCommandInteraction, silent: boolean = false): classInfo | undefined => {
    name = name.toString().toLowerCase().replace(/’/g, "'");

    if (!isNaN(Number(name))) {
        if (Number(name) < 0) {
            if (!silent) interaction.reply("The ID can't be negative.");
            return;
        };
        if (Number(name) >= classes.length) {
            if (!silent) interaction.reply("The ID must be smaller than " + classes.length);
            return;
        };
        return classes[parseInt(name)];
    };

    let fastCheck = classes.find((e) => e.name.toLowerCase() === name);
    if (fastCheck) return fastCheck;

    let cArgs = name.split(" ");

    let fArray = classes.filter((e) => e.name.toLowerCase()[0] === cArgs[0][0]);

    let letter = 0;
    for (let word = 0; word < cArgs.length; word++) {
        let { length: wl } = cArgs[word];

        while (wl--) {
            fArray = fArray.filter((e) => e.name.toLowerCase().split(" ")[word] === undefined ? false : e.name.toLowerCase().split(" ")[word][letter] === cArgs[word][letter]);
            letter++;
        };

        if (fArray.length < 2) break;
        letter = 0;
    };

    if (fArray.length === 0) {
        if (!silent) interaction.reply("No match found");
        return;
    }
    if (fArray.length > 1) {
        if (!silent) interaction.reply(fArray.length + " matches found");
        return;
    };
    return fArray[0];
};

export const searchCurse = (name: string | number, interaction: ChatInputCommandInteraction, silent: boolean = false) => {
    name = name.toString().toLowerCase().replace(/’/g, "'");

    if (!isNaN(Number(name))) {
        if (Number(name) < 0) {
            if (!silent) interaction.reply("The ID can't be negative.");
            return;
        };
        if (Number(name) >= curses.length) {
            if (!silent) interaction.reply("The ID must be smaller than " + curses.length);
            return;
        };
        return curses[parseInt(name)];
    };

    let fastCheck = curses.find((e) => e.name.toLowerCase() === name);
    if (fastCheck) return fastCheck;

    let cArgs = name.split(" ");

    let fArray = curses.filter((e) => e.name.toLowerCase()[0] === cArgs[0][0]);

    let letter = 0;
    for (let word = 0; word < cArgs.length; word++) {
        let { length: wl } = cArgs[word];

        while (wl--) {
            fArray = fArray.filter((e) => e.name.toLowerCase().split(" ")[word] === undefined ? false : e.name.toLowerCase().split(" ")[word][letter] === cArgs[word][letter]);
            letter++;
        };

        if (fArray.length < 2) break;
        letter = 0;
    };

    if (fArray.length === 0) {
        if (!silent) interaction.reply("No match found");
        return;
    };
    if (fArray.length > 1) {
        if (!silent) interaction.reply(fArray.length + " matches found");
        return;
    };
    return fArray[0];
};

export const searchItem = (name: string | number, interaction: ChatInputCommandInteraction, silent: boolean = false, options: { returnSet: boolean; } = { returnSet: false }) => {
    name = name.toString().toLowerCase().replace(/’/g, "'");

    if (!isNaN(Number(name))) {
        if (Number(name) < 0) {
            if (!silent) interaction.reply("The ID can't be negative.");
            return;
        };
        if (Number(name) >= items.length) {
            if (!silent) interaction.reply("The ID must be smaller than " + items.length);
            return;
        };
        return items[parseInt(name)];
    };

    let fastCheck = items.find((e) => e.name.toLowerCase() === name);
    if (fastCheck) return fastCheck;

    let cArgs = name.split(" ");

    let fArray = items.filter((e) => e.name.toLowerCase()[0] === cArgs[0][0]);

    let letter = 0;
    for (let word = 0; word < cArgs.length; word++) {
        let { length: wl } = cArgs[word];

        while (wl--) {
            fArray = fArray.filter((e) => e.name.toLowerCase().split(" ")[word] === undefined ? false : e.name.toLowerCase().split(" ")[word][letter] === cArgs[word][letter]);
            letter++;
        };

        if (fArray.length < 2) break;
        letter = 0;
    };

    if (fArray.length === 0) {
        if (!silent) interaction.reply("No match found");
        return;
    };
    if (fArray.length > 1) {
        if (options.returnSet && fArray.length === 4 && "setname" in fArray[0] && "setname" in fArray[1] && "setname" in fArray[2] && "setname" in fArray[3] && fArray[0].setname === fArray[1].setname && fArray[0].setname === fArray[2].setname && fArray[0].setname === fArray[3].setname) return fArray[0];
        if (!silent) interaction.reply(fArray.length + " matches found");
        return;
    };
    return fArray[0];
};

export const searchGuild = <T extends GuildSchema>(name: string, guilds: T[]) => {
    name = name.toLowerCase();
    if (!name) return guilds.sort((a, b) => 0.5 - Math.random());

    const matches = guilds.filter((e) => e.name.toLowerCase() === name);
    guilds = guilds.filter((e) => e.name.toLowerCase() !== name);
    const starts = guilds.filter((e) => e.name.toLowerCase().startsWith(name));
    guilds = guilds.filter((e) => !e.name.toLowerCase().startsWith(name));
    const includes = guilds.filter((e) => e.name.toLowerCase().includes(name));

    return [...matches, ...starts, ...includes];
};

// const downloadImage = async (url) => {
//     const response = await axios.get(url, { responseType: 'arraybuffer' });
//     // eslint-disable-next-line no-undef
//     return Buffer.from(response.data, 'binary');
// };

export const daysSince = (lastOnlineDate: Date | number) => {
    if (!lastOnlineDate) return 0;
    // Clone so callers' Date instances (often the cached user schema) are never mutated.
    const last = typeof lastOnlineDate === "number" ? new Date(lastOnlineDate) : new Date(lastOnlineDate.getTime());
    const now = new Date();

    // set to midnight
    now.setHours(0, 0, 0, 0);
    last.setHours(0, 0, 0, 0);

    const diffTime = now.getTime() - last.getTime();
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
};

/** Human readable time remaining until the next local midnight reset (e.g. "**2**h **5**min left"). */
export const timeUntilMidnight = (now: Date = new Date()) => {
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
    const totalMinutes = Math.max(0, Math.ceil((midnight.getTime() - now.getTime()) / (60 * 1000)));
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${hours ? `**${hours}**h ` : ""}**${minutes}**min left`;
};

/** Unix timestamp (ms) at which a shop/gift premium from a Storage/premiumGift.json entry ends. Returns null when the entry is unknown. */
export const getPremiumEnd = (gift?: { method?: string; date?: number } | null): number | null => {
    if (!gift?.date) return null;
    const duration = gift.method === "shop-7day" ? 7 * 24 * 60 * 60 * 1000 : 31 * 24 * 60 * 60 * 1000;
    return gift.date + duration;
};

const downloadImage = async (url: string) => {
    try {
        const response = await axios.get(url, { responseType: 'arraybuffer' });
        // eslint-disable-next-line no-undef
        return Buffer.from(response.data, 'binary');
    } catch (error: any) {
        if (error.response && error.response.status === 429) {
            console.log("Too many requests. Please try again later.");
            // you could throw the error again to handle it further up in your call stack, or just return null or a default value
            throw error;
        } else {
            throw error; // if it's an error other than 429, just throw it again so you can handle it outside of this function
        };
    };
};

export const generateImage = async (base: string, effect: string, filename: string = `${Math.floor(Math.random() * 100000)}.png`) => {
    // Download images
    const [charImageBuffer, effectImageBuffer] = await Promise.all([
        downloadImage(base),
        downloadImage(effect)
    ]);

    // Get char image dimensions
    const charImage = sharp(charImageBuffer);
    const { width, height } = await charImage.metadata();

    // Resize effect image to match char image dimensions
    const effectImage = await sharp(effectImageBuffer)
        .resize(width, height)
        .toBuffer();

    // Combine images
    const outputImage = await charImage
        .composite([{ input: effectImage, blend: 'atop' }])
        .toBuffer();

    // Save image locally
    fs.writeFileSync(`Images/${filename}`, outputImage);

    // Delete local file after 20 seconds
    setTimeout(() => {
        fs.unlink(`Images/${filename}`, (err) => {
            if (err) console.error(`Error while deleting file ${`Images/${filename}`}`);
        });
    }, 5 * 60 * 1000); // Delete in 5 minutes

    return filename;
};

export const generateCaptcha = () => {
    const canvas = createCanvas(120, 50);
    const ctx = canvas.getContext('2d');

    // Generate a random 5 character string
    const captchaText = crypto.randomBytes(3).toString('hex');

    // Draw the captcha text
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 120, 50);
    ctx.fillStyle = '#000000';
    ctx.font = '30px Arial';

    // Slightly rotate each character
    let x = 10;
    for (const char of captchaText) {
        const rotateAngle = (Math.random() - 0.5) * Math.PI / 6; // Random angle between -15 and 15 degrees
        ctx.save();
        ctx.translate(x, 40);
        ctx.rotate(rotateAngle);
        ctx.fillText(char, 0, 0);
        ctx.restore();
        x += ctx.measureText(char).width;
    };

    // Add 1-3 random lines
    for (let i = 0; i < (2 + (Math.random() < 0.3 ? 1 : 0)); i++) {
        ctx.beginPath();
        ctx.moveTo(Math.random() * canvas.width, Math.random() * canvas.height);
        ctx.lineTo(Math.random() * canvas.width, Math.random() * canvas.height);
        ctx.stroke();
    };

    // Add 1-3 random dots
    for (let i = 0; i < (3 + (Math.random() < 0.3 ? 1 : 0)); i++) {
        ctx.beginPath();
        ctx.arc(Math.random() * canvas.width, Math.random() * canvas.height, 1, 0, 2 * Math.PI);
        ctx.fill();
    };

    // Convert to buffer then return
    const buffer = canvas.toBuffer('image/jpeg');
    return {
        attachement: new AttachmentBuilder(buffer),
        text: captchaText
    };
};

const dateString = (date: Date) => {
    return date.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit' }).replace(/\//g, '/');
};

export const getDonationsPageWeek = (donations: GuildDonationSchema[], members: { name: string; status: string; id: string; }[], currentWeek: number, currPage: number) => {
    const startDate = new Date(donationWeekStart);
    startDate.setDate(donationWeekStart.getDate() + (7 * (currentWeek - currPage)));
    const endDate = new Date(donationWeekStart);
    endDate.setDate(donationWeekStart.getDate() + (7 * (currentWeek - currPage)) + 6);

    return `### Week ${currentWeek - currPage + 1} ➜ ${dateString(startDate)} - ${dateString(endDate)}\n${members.map((e) => `${e.name}${e.status} ➜ __${donations.filter((e) => e.week === (currentWeek - currPage + 1)).find((dono) => dono.userid === e.id)?.amount ?? 0}__ <:coins:872926669055356939>`).join("\n")}`;
};

export const lastActive = (timestamp: Date | number) => {
    const now = new Date(), date = new Date(timestamp);

    // Check if the date is today
    if (date.toDateString() === now.toDateString()) return "today";

    // Check if the date is yesterday
    const yesterday = new Date();
    yesterday.setDate(now.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) return "yesterday";

    // Calculate the number of days between the date and today
    const diff = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    return `${diff === 1 ? diff + " day" : diff + " days"} ago`;
};

/**
 * Converts a number to its Roman numeral representation
 * @param n The number to convert (1-3999)
 * @returns The Roman numeral string
 */
export const numberToRoman = (n: number): string => {
    if (n < 1 || n > 3999) return String(n);

    const romanNumerals = [
        { value: 1000, symbol: 'M' },
        { value: 900, symbol: 'CM' },
        { value: 500, symbol: 'D' },
        { value: 400, symbol: 'CD' },
        { value: 100, symbol: 'C' },
        { value: 90, symbol: 'XC' },
        { value: 50, symbol: 'L' },
        { value: 40, symbol: 'XL' },
        { value: 10, symbol: 'X' },
        { value: 9, symbol: 'IX' },
        { value: 5, symbol: 'V' },
        { value: 4, symbol: 'IV' },
        { value: 1, symbol: 'I' }
    ];

    let result = '';
    for (const { value, symbol } of romanNumerals) {
        while (n >= value) {
            result += symbol;
            n -= value;
        };
    };

    return result;
};

export const customEmojis: Record<PrimaryStat, string> = {
    "hp": "<:HP:1062043800979116143>",
    "hp%": "<:HP:1062043800979116143>",
    "atk": "<:ATK:1063214925528440832>",
    "atk%": "<:ATK:1063214925528440832>",
    "def": "<:DEF:1047269141662417037>",
    "def%": "<:DEF:1047269141662417037>",
    "md": "<:magic_dmg:948568336621527040>",
    "md%": "<:magic_dmg:948568336621527040>",
    "mr": "<:magic_resistance:1047269149237334086>",
    "cr": "<:crit_rate:1047269144195776512>",
    "cd": "<:crit_damage:1047269146511016046>",
    "dodge": "<:dodge_chance:1047269150948606063>",
    "br": "<:block_rate:1217949026281066599>",
    "mana": "<:mana:1047269152957661255>",
    "sm": "<:mana:1047269152957661255>",
    "mg": "<:mana_generation:1063215562349629570>",
    "shield": "<:shield:1062050038211166310>",

    // "coins": "<:coins:872926669055356939>",
};

export const RoK = new Map<string, IRoK>();

export const pullsToResetList = new Set();

export const deleteReplyIn = 2400;

export const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

class idInfo {
    private _symbols: string[];
    private _length: number;
    private _blacklisted: string[];

    constructor(symbols: string) {
        this._symbols = symbols.split("");
        this._length = symbols.split("").length;
        this._blacklisted = ["", "shit", "poo", "poop", "jiz", "jizz", "fuck", "fck", "fick", "fock", "fuk", "fik", "anal", "dick", "cock", "porn", "tit", "tits", "nude", "boob", "sex", "s3x", "seks", "sexy", "bitch", "ass", "arse", "gay", "gey", "jew", "lgbt", "isis", "damn", "cunt", "nigger", "niga", "nigga", "neger", "negro", "whore", "wench", "slut", "thot", "penis", "pussy", "vagina", "coon", "rape", "suck", "sucker", "suk", "lick", "anus", "blow", "bum", "bums", "but", "butt", "clit", "cum", "horny", "god", "jerk", "piss", "trump", "biden", "cp", "pedo"];
    };

    generate(len = 2) {
        let gen = "";
        while (this._blacklisted.includes(gen.toLowerCase())) {
            gen = "";
            let iter = 0;
            while (iter < len) {
                gen += this._symbols[Math.floor(this._length * Math.random())];
                iter++;
            };
        };
        return gen;
    };

};
const itemIDs = new idInfo("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_");

export const generateUniqueItemId = (userid: string, existing: string[], len: number = 2) => {
    let gen = itemIDs.generate();
    while (existing.includes(gen + ":" + userid)) {
        gen = itemIDs.generate(Math.floor(len));
        len += 0.5;
    };
    return gen;
};

export const generateUniqueGuildId = (existing: string[], len: number = 5) => {
    let gen = itemIDs.generate(len);
    while (existing.includes(gen)) {
        gen = itemIDs.generate(Math.floor(len));
        len += 0.5;
    };
    return gen;
};

export const getLetterRank = (score: number) => {
    const ranks = Object.keys(rankLowerRanges) as (keyof typeof rankLowerRanges)[];
    let highestRank: RaidRank = "F-", highestRankScore = 0;
    for (const rank of ranks) {
        if (score >= rankLowerRanges[rank] && rankLowerRanges[rank] > highestRankScore) {
            highestRank = rank;
            highestRankScore = rankLowerRanges[rank];
        };
    };
    return highestRank;
};

export const isStampedeMonth = (now: Date = new Date()) => {
    return (now.getMonth() % 2) === 0;
};

export const displayCharge = (charge: number): string => {
    const supercharged = "<a:supercharged:1511024840897728703>";
    const charged = "<a:charged:1511024813714571506>";
    const nocharge = "<a:nocharge:1511024867116322967>";

    const base = Math.min(charge, 100);
    const overflow = Math.max(0, charge - 100);
    const overflowSegments = Math.floor(overflow / 25);

    const segments: string[] = [];
    for (let i = 0; i < 4; i++) {
        if (i < overflowSegments) {
            segments.push(supercharged);
        } else if (base >= (i + 1) * 25) {
            segments.push(charged);
        } else {
            segments.push(nocharge);
        }
    }
    return segments.join("·");
};

// Export CSV
// const csvWriter = require('fast-csv');

// let data = characters.map((e) => ({
//     character: e.name,
//     series: e.anime,
//     rarity: e.rarity,
//     id: e.id,
//     hp: baseHP(e.id),
//     atk_md: baseATK(e.id),
//     def_mr: baseDEF(e.id),
//     ep: baseEP(e.id),
//     expertise: baseExpertise(e.id),
// }));

// const ws = fs.createWriteStream('output.csv');


// csvWriter.writeToStream(ws, data, { headers: true, delimiter: ';' })
//     .on('finish', function() {
//         console.log('CSV file successfully created');
//     });
