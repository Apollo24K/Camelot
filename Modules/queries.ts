import { Client } from "discord.js";
import { PoolClient } from "pg";
import { query, withTransaction } from "../postgres";
import { AuctionBidSchema, AuctionSchema, CharacterSchema, CompactUserSchema, FAQSchema, GuildDonationSchema, GuildSchema, PartySchema, RaidSchema, ServerSchema, StampedePhaseState, StampedeSchema, TradeSchema, UpdateGuildOptions, UpdatePartyOptions, UpdateStampedeOptions, UpdateUserOptions, UpdateWeaponOptions, UserSchema, UserSchemaForStats, WeaponSchema /*,WorldBossSchema*/ } from "../types";
import { donationWeekStart } from "./components";

import LRUCache from "./LRUCache";

const CHARACTER_CACHE_TTL = 5 * 60 * 1000;
const characterCache = new LRUCache<string, { characters: CharacterSchema[]; expiresAt: number; }>(10_000);
const pendingCharacterQueries = new Map<string, Promise<CharacterSchema[]>>();
const characterCacheVersions = new Map<string, number>();

export const invalidateCharacterCache = (...userIds: string[]) => {
    for (const userId of userIds) {
        characterCache.cache.delete(userId);
        characterCacheVersions.set(userId, (characterCacheVersions.get(userId) ?? 0) + 1);
    };
};

function fixBigintForUser(value: Partial<UserSchema>) {
    if ("rowid" in value) value.rowid = Number(value.rowid);
    if ("coins" in value) value.coins = Number(value.coins);
    if ("gems" in value) value.gems = Number(value.gems);
    if ("donatedtotal" in value) value.donatedtotal = Number(value.donatedtotal);
    if ("jades" in value) value.jades = Number(value.jades);
    if ("celebrateclaimed" in value) value.celebrateclaimed = Number(value.celebrateclaimed);
    if ("bank" in value) value.bank = Number(value.bank);
    if ("charxp" in value) value.charxp = Number(value.charxp);
    if ("cow_timer" in value) value.cow_timer = Number(value.cow_timer);
    if ("bosshuntchanged" in value) value.bosshuntchanged = Number(value.bosshuntchanged);
    if ("bosshuntdamage" in value) value.bosshuntdamage = Number(value.bosshuntdamage);
    if ("rankscore" in value) value.rankscore = Number(value.rankscore);
    if ("guild_marks" in value) value.guild_marks = Number(value.guild_marks);
};

function fixBigintForGuild(value: Partial<GuildSchema>) {
    if ("treasury" in value) value.treasury = Number(value.treasury);
    if ("treasury_gems" in value) value.treasury_gems = Number(value.treasury_gems);
    if ("boss1" in value) value.boss1 = Number(value.boss1);
    if ("boss2" in value) value.boss2 = Number(value.boss2);
    if ("boss3" in value) value.boss3 = Number(value.boss3);
    if ("boss4" in value) value.boss4 = Number(value.boss4);
};

function fixBigintForGuildDonation(value: Partial<GuildDonationSchema>) {
    if ("amount" in value) value.amount = Number(value.amount);
};

function fixBigintForStampede(value: Partial<StampedeSchema>) {
    if ("rowid" in value) value.rowid = Number(value.rowid);
    if ("bosshp" in value) value.bosshp = Number(value.bosshp);
    if ("bosshpmax" in value) value.bosshpmax = Number(value.bosshpmax);
    if ("generalhp" in value) value.generalhp = Number(value.generalhp);
    if ("generalhpmax" in value) value.generalhpmax = Number(value.generalhpmax);
};

function fixBigintForRaid(value: Partial<RaidSchema>) {
    if ("enemy_hp" in value) value.enemy_hp = Number(value.enemy_hp);
    if ("enemy_hpmax" in value) value.enemy_hpmax = Number(value.enemy_hpmax);
};

// function fixBigintForWorldBoss(value: Partial<WorldBossSchema>) {
//     if ("enemy_hp" in value) value.enemy_hp = Number(value.enemy_hp);
//     if ("enemy_hpmax" in value) value.enemy_hpmax = Number(value.enemy_hpmax);
// };

//---------------------------------//
//           GET SCHEMAS           //
//---------------------------------//

export const getFullUserSchema = async (id: string): Promise<UserSchema | undefined> => {
    const [user] = await query(`SELECT * FROM users WHERE id = $1`, [id]) as [UserSchema];
    if (user) {
        fixBigintForUser(user);
        return user;
    };
};

export const getMinimalUserSchema = async (id: string): Promise<Pick<UserSchema, "rowid" | "id" | "name"> | undefined> => {
    const [user] = await query(`SELECT rowid, id, name FROM users WHERE id = $1`, [id]) as [Pick<UserSchema, "rowid" | "id" | "name">];
    return user;
};

export const getMinimalUserSchemas = async (ids: string[]): Promise<Pick<UserSchema, "rowid" | "id" | "name">[]> => {
    const users = await query(`SELECT rowid, id, name FROM users WHERE id = ANY($1)`, [ids]) as Pick<UserSchema, "rowid" | "id" | "name">[];
    return users;
};

const SELECT_COMPACT_USER_SCHEMA = `SELECT rowid, id, name, xp, coins, lilies, season_keys, favchar, battlechar, lootbox, created, lastvote, lastvoteserver, weeklyclaimed, dailyclaimed, dailystreak, lastdaily, lastonline, pullcount, pullstacks, pullstacksinterval, pullstotal, lastss, lasts, premium, pullresets, ssshard, sshard, ashard, bshard, cshard, dshard, ssticket, sticket, aticket, bticket, cticket, dticket, votestotal, arenawins, arenalosses, arenastreak, arenastreakhighest, animationdelay, achievements, newbie, lastpull, pullreminder, votereminder, items, skins, hpbars, hpbar, eventpts, eventpts2, brbest, mailbox, eventrewreceived, gems, tutorial, dailies, guild, donatedtotal, genesispity, genesisdupepity, presets, itemlock, party, stampedechar, bosshuntchar, bosshuntchanged, mailreceived, class, aboutme, profilecolor, jades, pass, passlevel, freepassclaimed, premiumpassclaimed, celebrateclaimed, expulls, level, bank, charxp, feedlimit, findoption, referred_by, referred_gems, referrals_claimed, passpurchaselimit, expity, expity_standard, expity_rateup, expity_limited, exguarantee, exguarantee_rateup, exguarantee_limited, exspark_rateup, exspark_limited, exspark_rotation_rateup, exspark_rotation_limited, craze_equipment, equipment, trial_equipment, craze_levels, shield_slot, lastguildjoin, valentine, bosshuntruns, bosshuntrevreceived, bosshuntdamage, monthlyshop, itemwishlist, stampedeenergy, background, backgrounds, charlock, animelock, cow_participation, cow_chars, cow_timer, cow_rolled_today, rankscore, guild_marks, chars, char_ref, char_fragmenta, char_ascension, char_skin, dungeon_floors, hidden_dungeon, dungeon_limit, dungeon_classes, dungeon_classlevels, image_credits, skill_tree, skill_points, raid_supports, stamps, user_settings, custom_skins, discovered_via, yule_chapter, yule_chapter_failed, yule_timestamp, perpetual_fire, perpetual_fragments, phantasmagoria_supports, phantasmagoria_boss_data, phantasmagoria_selected_boss, echo, echo_purchases, phantasmagoria_strategy, phantasmagoria_class, phantasmagoria_equipment, phantasm_event_quests, chestsopened, lootboxesopened, ticketsopened, expedition_attempts, leviathan_admiration FROM users`;

export const getUserSchema = async (id: string): Promise<CompactUserSchema | undefined> => {
    const [user] = await query(`${SELECT_COMPACT_USER_SCHEMA} WHERE id = $1`, [id]) as [CompactUserSchema];
    if (user) {
        fixBigintForUser(user);
        return user;
    };
};

export const getCachedUserSchema = async (id: string, client: Client): Promise<CompactUserSchema | undefined> => {
    const cachedUser = client.userCache.get(id);
    if (cachedUser && cachedUser.t > (Date.now() - (5 * 60 * 1000))) {
        return cachedUser.o;
    };

    const [user] = await query(`${SELECT_COMPACT_USER_SCHEMA} WHERE id = $1`, [id]) as [CompactUserSchema];
    if (user) {
        fixBigintForUser(user);

        client.userCache.set(id, { o: user, t: Date.now() });
        setTimeout(() => client.userCache.delete(id), (5 * 60 * 1000));

        return user;
    };
};

/**
 * The compact schema intentionally omits the large `expedition_state` JSONB column so
 * hot paths (guild member loops, leaderboards, profile lookups) do not pay for it.
 * Expedition code must use this helper instead of `getUserSchema`.
 */
const SELECT_EXPEDITION_USER_SCHEMA = SELECT_COMPACT_USER_SCHEMA.replace(" FROM users", ", expedition_state FROM users");

export const getExpeditionUserSchema = async (id: string): Promise<CompactUserSchema | undefined> => {
    const [user] = await query(`${SELECT_EXPEDITION_USER_SCHEMA} WHERE id = $1`, [id]) as [CompactUserSchema];
    if (!user) return;
    fixBigintForUser(user);
    return user;
};

export const getUserSchemas = async (ids: string[] | "*", whereClause?: string): Promise<CompactUserSchema[]> => {
    const query_str = `${SELECT_COMPACT_USER_SCHEMA} ${whereClause ? whereClause : ""}`;

    if (ids === "*") {
        const users = await query(query_str, []) as CompactUserSchema[];
        users.forEach(fixBigintForUser);
        return users;
    } else {
        const users = await query(`${query_str} WHERE id = ANY($1)`, [ids]) as CompactUserSchema[];
        users.forEach(fixBigintForUser);
        return users;
    };
};

export const getServerSchema = async (id: string): Promise<ServerSchema | undefined> => {
    const [server] = await query(`SELECT * FROM servers WHERE id = $1`, [id]) as [ServerSchema];
    return server;
};

export const getWeaponSchema = async (uniqueid: string): Promise<WeaponSchema | undefined> => {
    const [weapon] = await query(`SELECT * FROM weapons WHERE uniqueid = $1`, [uniqueid]) as [WeaponSchema];
    return weapon;
};

export const getUserWeaponCount = async (userId: string, item_type?: "weapon" | "armor" | "ring"): Promise<number> => {
    if (item_type === undefined) {
        const [count] = await query(`SELECT COUNT(*) AS count FROM weapons WHERE id = $1`, [userId]) as [{ count: number; }];
        return count.count ?? 0;
    } else {
        const [count] = await query(`SELECT COUNT(*) AS count FROM weapons WHERE id = $1 AND item_type = $2`, [userId, item_type]) as [{ count: number; }];
        return count.count ?? 0;
    };
};

export const getWeaponSchemas = async (uniqueids: string[]): Promise<WeaponSchema[]> => {
    const weapons = await query(`SELECT * FROM weapons WHERE uniqueid = ANY($1)`, [uniqueids]) as WeaponSchema[];
    return weapons;
};

export const getWeaponDupeSchemas = async (itemId: number, userId: string, excludeId?: string): Promise<WeaponSchema[]> => {
    const weapons = await query(`SELECT * FROM weapons WHERE itemid = $1 AND id = $2 ${excludeId ? `AND uniqueid != $3` : ""}`, excludeId ? [itemId, userId, excludeId] : [itemId, userId]) as WeaponSchema[];
    return weapons;
};

export const getGuildSchema = async (id: string): Promise<GuildSchema | undefined> => {
    const [guild] = await query(`SELECT * FROM guilds WHERE id = $1`, [id]) as [GuildSchema];
    if (guild) {
        fixBigintForGuild(guild);
    };
    return guild;
};

export const getGuildSchemas = async (ids: string[] | "*", whereClause?: string): Promise<GuildSchema[]> => {
    const query_str = `SELECT * FROM guilds ${whereClause ? whereClause : ""}`;
    if (ids === "*") {
        const guilds = await query(query_str, []) as GuildSchema[];
        guilds.forEach(fixBigintForGuild);
        return guilds;
    } else {
        const guilds = await query(`${query_str} WHERE id = ANY($1)`, [ids]) as GuildSchema[];
        guilds.forEach(fixBigintForGuild);
        return guilds;
    };
};

export const getGuildDonationSchema = async (rowid: string): Promise<GuildDonationSchema | undefined> => {
    const [guildDonation] = await query(`SELECT * FROM guild_donations WHERE rowid = $1`, [rowid]) as [GuildDonationSchema];
    if (guildDonation) {
        fixBigintForGuildDonation(guildDonation);
    };
    return guildDonation;
};

export const getGuildDonationSchemas = async (id: string, week?: number, type?: "coins" | "gems"): Promise<GuildDonationSchema[]> => {
    let str = `SELECT * FROM guild_donations WHERE guildid = $1`;
    const params: any[] = [id];

    if (week !== undefined) {
        str += ` AND week = $2`;
        params.push(week);

        if (type !== undefined) {
            str += ` AND type = $3`;
            params.push(type);
        };
    } else if (type !== undefined) {
        str += ` AND type = $2`;
        params.push(type);
    };

    const guildDonation = await query(str, params) as GuildDonationSchema[];
    guildDonation.forEach(fixBigintForGuildDonation);
    return guildDonation ?? [];
};

export const getStampedeSchema = async (rowid: number): Promise<StampedeSchema | undefined> => {
    const [stampede] = await query(`SELECT * FROM stampedes WHERE rowid = $1`, [rowid]) as [StampedeSchema];
    if (stampede) {
        fixBigintForStampede(stampede);
    };
    return stampede;
};

export const getPartySchema = async (id: string): Promise<PartySchema | undefined> => {
    const [party] = await query(`SELECT * FROM parties WHERE id = $1`, [id]) as [PartySchema];
    return party;
};

export const getTradeSchema = async (id: string): Promise<TradeSchema | undefined> => {
    const [trade] = await query(`SELECT * FROM trades WHERE id = $1`, [id]) as [TradeSchema];
    return trade;
};

export const getFAQSchema = async (id: string): Promise<FAQSchema | undefined> => {
    const [faq] = await query(`SELECT * FROM faq WHERE id = $1`, [id]) as [FAQSchema];
    return faq;
};

export const getFAQSchemaByName = async (name: string): Promise<FAQSchema | undefined> => {
    const [faq] = await query(`SELECT * FROM faq WHERE name = $1`, [name]) as [FAQSchema];
    return faq;
};

export const getRaidSchema = async (id: string): Promise<RaidSchema | undefined> => {
    const [raid] = await query(`SELECT * FROM raids WHERE id = $1`, [id]) as [RaidSchema];
    if (raid) {
        fixBigintForRaid(raid);
    };
    return raid;
};

//--------------------------------------------//
//               GET STATEMENTS               //
//--------------------------------------------//

export const getTotalPlayers = async (): Promise<number> => {
    const [result] = await query(`SELECT COUNT(rowid) AS players FROM users`) as [{ players: number; }];
    return result.players;
};

export const getPlayerbaseStats = async (): Promise<{ players: number; active: number; daily: number; }> => {
    const [result] = await query(
        `SELECT 
            COUNT(rowid) AS players,
            COUNT(lastonline) FILTER (WHERE lastonline > NOW() - INTERVAL '7 days') AS active,
            COUNT(lastonline) FILTER (WHERE lastonline > NOW() - INTERVAL '1 day') AS daily
        FROM users`
    ) as [{ players: number; active: number; daily: number; }];
    return result;
};

export const getPartyMembers = async (partyId: string, options: { excludeIds: string[], hasStampedeChar?: boolean, hasChristmasChar?: boolean; } = { excludeIds: [], hasStampedeChar: false, hasChristmasChar: false }): Promise<Pick<UserSchema, "id" | "name" | "party" | "stampedechar" | "stampedeenergy" | "craze_equipment" | "battlechar" | "cow_chars" | "cow_participation" | "cow_timer">[]> => {
    let members = await query(`SELECT id, name, party, stampedechar, stampedeenergy, craze_equipment, battlechar, cow_chars, cow_participation, cow_timer FROM users WHERE party = $1 ${options.excludeIds.length > 0 ? 'AND id != ANY($2)' : ''}`, [partyId, ...(options.excludeIds.length > 0 ? [options.excludeIds] : [])]) as Pick<UserSchema, "id" | "name" | "party" | "stampedechar" | "stampedeenergy" | "craze_equipment" | "battlechar" | "cow_chars" | "cow_participation" | "cow_timer">[];

    if (options.hasStampedeChar) members = members.filter((e) => e.stampedechar !== null);
    if (options.hasChristmasChar) members = members.filter((e) => e.craze_equipment.char !== undefined);

    return members ?? [];
};

export const getPremiumUsers = async (): Promise<Pick<UserSchema, "id" | "premium">[]> => {
    const users = await query(`SELECT id, premium FROM users WHERE premium > 0`, []) as Pick<UserSchema, "id" | "premium">[];
    return users;
};

export const getLatestRaid = async (guildId: string): Promise<RaidSchema | undefined> => {
    // const [raid] = await query(`SELECT * FROM raids WHERE guildid = $1 AND end_date IS NULL AND start_date > NOW() - INTERVAL '7 days' ORDER BY rowid DESC LIMIT 1`, [guildId]) as [RaidSchema];
    const [raid] = await query(`SELECT * FROM raids WHERE guildid = $1 AND start_date > NOW() - INTERVAL '7 days' ORDER BY rowid DESC LIMIT 1`, [guildId]) as [RaidSchema];
    if (raid) {
        fixBigintForRaid(raid);
    };
    return raid;
};

export const getRaidByRaidRowId = async (raidRowId: number): Promise<RaidSchema | undefined> => {
    const [raid] = await query(`SELECT * FROM raids WHERE rowid = $1`, [raidRowId]) as [RaidSchema];
    if (raid) {
        fixBigintForRaid(raid);
    };
    return raid;
};

export const getLatestStampede = async (): Promise<StampedeSchema | undefined> => {
    const [stampede] = await query(`SELECT * FROM stampedes ORDER BY rowid DESC LIMIT 1`) as [StampedeSchema];
    if (stampede) {
        fixBigintForStampede(stampede);
    };
    return stampede;
};

export const getStampedeByRowId = async (rowid: number): Promise<StampedeSchema | undefined> => {
    const [stampede] = await query(`SELECT * FROM stampedes WHERE rowid = $1`, [rowid]) as [StampedeSchema];
    if (stampede) {
        fixBigintForStampede(stampede);
    };
    return stampede;
};

/**
 * Lightweight projection used by the per-minute Time tick. The participation
 * JSONB can hold thousands of keys, so it is only inspected for emptiness
 * instead of being returned in full.
 * Only returns rows that have participation (filters out pending next-event rows).
 */
export const getLatestStampedeState = async (): Promise<StampedePhaseState | undefined> => {
    const [stampede] = await query(`SELECT rowid, generalsleft, kingphaseends, rewardssent
        FROM stampedes
        WHERE COALESCE(participation, '{}'::jsonb) <> '{}'::jsonb
        ORDER BY rowid DESC
        LIMIT 1
    `) as [StampedePhaseState];
    if (stampede) {
        stampede.rowid = Number(stampede.rowid);
        stampede.generalsleft = Number(stampede.generalsleft);
    };
    return stampede;
};

export const getPastStampedes = async (past: number): Promise<StampedeSchema[]> => {
    const stampedes = await query(`SELECT * FROM stampedes ORDER BY rowid DESC LIMIT $1`, [past]) as StampedeSchema[];
    stampedes.forEach(fixBigintForStampede);
    return stampedes;
};

/** Like getPastStampedes but only returns settled stampedes (rewardssent = TRUE). */
export const getPastSettledStampedes = async (past: number): Promise<StampedeSchema[]> => {
    const stampedes = await query(`SELECT * FROM stampedes WHERE rewardssent = TRUE ORDER BY rowid DESC LIMIT $1`, [past]) as StampedeSchema[];
    stampedes.forEach(fixBigintForStampede);
    return stampedes;
};

export const getUserRanking = async (scope: "server" | "global" | "guild", user_ids: string[], orderBy: "xp" | "coins" | "lilies" | "pullstotal" | "chars" | "uniqueChars" | "class" | "anime" | "achievements" | "dungeon" | "stampede" | "referrals" | "event" | "cow_participation", guildId?: string): Promise<(Pick<UserSchema, "name" | "id" | "xp" | "coins" | "lilies" | "pullstotal" | "favchar" | "premium" | "chars" | "char_skin" | "battlechar" | "dungeon_classlevels" | "achievements" | "dungeon_floors" | "eventpts" | "cow_participation" | "custom_skins"> & { vip_chars: number[]; cl?: string; clvl?: number; anime?: number; stampede?: number; referral_count?: number; })[]> => {
    let orderByClause: string;
    let selectClause = "name, id, xp, coins, lilies, pullstotal, favchar, premium, chars, char_skin, battlechar, dungeon_classlevels, achievements, dungeon_floors, eventpts, cow_participation, custom_skins, ARRAY(SELECT c.charid FROM characters c WHERE c.id = users.id) AS vip_chars";
    let whereClause = "";

    switch (orderBy) {
        case "uniqueChars":
            orderByClause = "(SELECT COUNT(DISTINCT owned_id) FROM unnest(chars || ARRAY(SELECT c.charid FROM characters c WHERE c.id = users.id)) AS owned_id) DESC";
            break;
        case "chars":
            orderByClause = "(COALESCE(cardinality(chars), 0) + (SELECT COUNT(*) FROM characters c WHERE c.id = users.id)) DESC";
            break;
        case "class":
            selectClause += `, (
                SELECT key
                FROM jsonb_each_text(dungeon_classlevels) 
                ORDER BY value::numeric DESC 
                LIMIT 1
            ) as cl,
            (
                SELECT value::numeric
                FROM jsonb_each_text(dungeon_classlevels) 
                ORDER BY value::numeric DESC 
                LIMIT 1
            ) as clvl`;
            whereClause = "AND dungeon_classlevels IS NOT NULL AND jsonb_typeof(dungeon_classlevels) = 'object' AND dungeon_classlevels != '{}'::jsonb";
            orderByClause = "clvl DESC, cl ASC";
            break;
        case "anime":
            // Completed anime count will be calculated in the application
            orderByClause = "(SELECT COUNT(DISTINCT owned_id) FROM unnest(chars || ARRAY(SELECT c.charid FROM characters c WHERE c.id = users.id)) AS owned_id) DESC";
            break;
        case "achievements":
            orderByClause = "COALESCE(array_length(achievements, 1), 0) DESC";
            break;
        case "dungeon":
            // Sort by highest floor first, then by wins on floor 300 if applicable
            orderByClause = `(
                SELECT COALESCE(MAX(CAST(key AS INTEGER)), 1)
                FROM jsonb_object_keys(dungeon_floors) key
            ) DESC, 
            COALESCE((dungeon_floors->>'300')::numeric, 0) DESC`;
            break;
        case "stampede":
            // For stampede ranking, we'll calculate damage in the application
            orderByClause = "xp DESC"; // Temporary sort, will be overridden
            break;
        case "referrals":
            // For referrals ranking, we'll calculate referral count in the application
            orderByClause = "xp DESC"; // Temporary sort, will be overridden
            break;
        case "event":
            whereClause = "AND eventpts > 0";
            orderByClause = "eventpts DESC";
            break;
        case "cow_participation":
            whereClause = "AND cow_participation IS NOT NULL AND cow_participation > 0";
            orderByClause = "cow_participation DESC";
            break;
        default:
            orderByClause = `${orderBy} DESC`;
            break;
    };

    //! Possible Bug:
    // If some users are missing from the leaderboard,
    // It's because of the way it's sorted and the limit of 1500 users

    const result = await query(
        `SELECT ${selectClause} FROM users ${scope === "server" ? `WHERE id = ANY($1)` :
            scope === "guild" ? `WHERE guild = $1` :
                "WHERE 1=1"
        } ${whereClause} ORDER BY ${orderByClause} LIMIT 1501`,
        scope === "server" ? [user_ids] :
            scope === "guild" ? [guildId] :
                []
    ) as (Pick<UserSchema, "name" | "id" | "xp" | "coins" | "lilies" | "pullstotal" | "favchar" | "premium" | "chars" | "char_skin" | "battlechar" | "dungeon_classlevels" | "achievements" | "dungeon_floors" | "eventpts" | "cow_participation" | "custom_skins"> & { vip_chars: number[]; cl?: string; clvl?: number; anime?: number; stampede?: number; referral_count?: number; })[];
    return result ?? [];
};

export const getFindUsers = async (ids: string[] | "*", charId: number): Promise<(Pick<CompactUserSchema, "id" | "name" | "findoption" | "chars"> & { vip_copies: number; })[]> => {
    const query_str = `SELECT u.id, u.name, u.findoption, u.chars,
        COALESCE((SELECT COUNT(*)::int FROM characters c WHERE c.id = u.id AND c.charid = $1), 0) AS vip_copies
        FROM users u
        WHERE u.findoption != 2
        AND (u.chars @> ARRAY[$1] OR EXISTS (SELECT 1 FROM characters c WHERE c.id = u.id AND c.charid = $1))`;

    if (ids === "*") {
        const users = await query(query_str, [charId]) as (Pick<CompactUserSchema, "id" | "name" | "findoption" | "chars"> & { vip_copies: number; })[];
        return users;
    } else {
        const users = await query(`${query_str} AND id = ANY($2)`, [charId, ids]) as (Pick<CompactUserSchema, "id" | "name" | "findoption" | "chars"> & { vip_copies: number; })[];
        return users;
    };
};

export const getAllFAQSchemas = async (): Promise<FAQSchema[]> => {
    const faq = await query(`SELECT rowid, * FROM faq`) as FAQSchema[];
    return faq;
};

export const getWeaponCount = async (itemId: number): Promise<number> => {
    const [count] = await query(`SELECT COUNT(*) AS count FROM weapons WHERE itemid = $1`, [itemId]) as [{ count: number; }];
    return count.count;
};

export const getUserWeapons = async (userId: string): Promise<WeaponSchema[]> => {
    const weapons = await query(`SELECT * FROM weapons WHERE id = $1`, [userId]) as WeaponSchema[];
    return weapons ?? [];
};

export const getReferredUsers = async (userId: string): Promise<(Pick<UserSchema, "id" | "name" | "created" | "dungeon_floors" | "xp"> & { age: number; floor: number; level: number; })[]> => {
    const users = await query(`SELECT id, name, created, dungeon_floors, xp,
        FLOOR(EXTRACT(EPOCH FROM (NOW() - created)) / 86400) AS age,
        (SELECT COALESCE(MAX(CAST(key AS INTEGER)), 1)
         FROM jsonb_object_keys(dungeon_floors) key) AS floor,
        1::integer as level
        FROM users
        WHERE referred_by = $1
    `, [userId]) as (Pick<UserSchema, "id" | "name" | "created" | "dungeon_floors" | "xp"> & { age: number; floor: number; level: number; })[];
    return users;
};

export const getIndirectReferredUsers = async (userId: string): Promise<(Pick<UserSchema, "id" | "name" | "xp"> & { age: number; floor: number; level: number; })[]> => {
    const { rows: users } = await query(`
        SELECT u.id, u.name, u.xp,
        FLOOR(EXTRACT(EPOCH FROM (NOW() - u.created)) / 86400) AS age,
        (SELECT COALESCE(MAX(CAST(key AS INTEGER)), 1)
         FROM jsonb_object_keys(u.dungeon_floors) key) AS floor,
        1::integer as level
        FROM users u
        WHERE u.referred_by IN (
            SELECT id FROM users WHERE referred_by = $1
        )
    `, [userId]) as { rows: (Pick<UserSchema, "id" | "name" | "xp"> & { age: number; floor: number; level: number; })[]; };
    return users;
};

export const getReferralLeaderboard = async (type: "weekly" | "monthly" | "alltime"): Promise<{ referred_by: string; referral_count: string; }[]> => {
    const timeFilter = type === "weekly" ?
        "EXTRACT(EPOCH FROM (NOW() - created)) / 86400 < 7" :
        type === "monthly" ?
            "EXTRACT(EPOCH FROM (NOW() - created)) / 86400 < 30" :
            "TRUE";

    const leaderboard = await query(
        `SELECT referred_by, COUNT(*)::text as referral_count 
         FROM users 
         WHERE referred_by IS NOT NULL 
         AND ${timeFilter}
         GROUP BY referred_by 
         ORDER BY COUNT(*) DESC`,
        []
    ) as { referred_by: string; referral_count: string; }[];

    return leaderboard;
};

export const getUsersByName = async (name: string): Promise<Pick<UserSchema, "id" | "name">[]> => {
    const users = await query(
        `SELECT id, name FROM users
        WHERE LOWER(name) LIKE LOWER($1)
        ORDER BY 
            CASE 
                WHEN LOWER(name) = LOWER($2) THEN 0
                WHEN LOWER(name) LIKE LOWER($2 || '%') THEN 1
                ELSE 2
            END,
            name
    `, [`%${name}%`, name]) as Pick<UserSchema, "id" | "name">[];

    return users;
};

export const getAllTrades = async (): Promise<TradeSchema[]> => {
    const trades = await query(`SELECT * FROM trades`) as TradeSchema[];
    return trades ?? [];
};

export const getTradesOfUser = async (userId: string): Promise<TradeSchema[]> => {
    const trades = await query(`SELECT * FROM trades WHERE id = $1 OR receiver = $1`, [userId]) as TradeSchema[];
    return trades ?? [];
};

export const getResponseTimes = async (userId: string, flags: { stampede?: boolean; } = { stampede: false }): Promise<Date[]> => {
    const [{ responsetime }] = await query(`SELECT ${flags.stampede ? "stampede_responsetime" : "dungeon_responsetime"} AS responsetime FROM users WHERE id = $1`, [userId]) as { responsetime: Date[]; }[];
    return responsetime ?? [];
};

export const getUserTransactions = async (userId: string[] | "*"): Promise<Pick<UserSchema, "rowid" | "id" | "name" | "transactions">[]> => {
    const transactions = await query(`SELECT rowid, id, name, transactions FROM users ${userId === "*" ? "WHERE transactions::text <> '[]'" : "WHERE id = ANY($1)"}`, userId === "*" ? [] : [userId]) as Pick<UserSchema, "rowid" | "id" | "name" | "transactions">[];
    return transactions ?? [];
};

export const getUserTransaction = async (userId: string): Promise<Pick<UserSchema, "rowid" | "id" | "name" | "transactions"> | undefined> => {
    const [transactions] = await getUserTransactions([userId]);
    return transactions;
};

export const getCharacterSchemasOfUser = async (userId: string): Promise<CharacterSchema[]> => {
    const cached = characterCache.get(userId);
    if (cached && cached.expiresAt > Date.now()) return cached.characters;
    if (cached) characterCache.cache.delete(userId);

    const pending = pendingCharacterQueries.get(userId);
    if (pending) return pending;

    const queryVersion = characterCacheVersions.get(userId) ?? 0;
    const characterQuery = (async () => {
        const characters = await query(`SELECT * FROM characters WHERE id = $1`, [userId]) as CharacterSchema[];
        if ((characterCacheVersions.get(userId) ?? 0) === queryVersion) {
            characterCache.set(userId, { characters, expiresAt: Date.now() + CHARACTER_CACHE_TTL });
        };
        return characters;
    })().finally(() => {
        pendingCharacterQueries.delete(userId);
        characterCacheVersions.delete(userId);
    });
    pendingCharacterQueries.set(userId, characterQuery);
    return characterQuery;
};

export const getOwnedCharacterIds = async (userId: string, normalCharacterIds: number[] = []): Promise<number[]> => {
    const vipCharacters = await getCharacterSchemasOfUser(userId);
    return [...new Set([...normalCharacterIds, ...vipCharacters.map((character) => character.charid)])];
};

export const ownsCharacter = async (userId: string, normalCharacterIds: number[], charId: number): Promise<boolean> => {
    if (normalCharacterIds.includes(charId)) return true;
    return (await getCharacterSchemasOfUser(userId)).some((character) => character.charid === charId);
};

export const getCharacterSchema = async (charId: number, print: number): Promise<CharacterSchema | undefined> => {
    const [character] = await query(`SELECT * FROM characters WHERE charid = $1 AND print = $2`, [charId, print]) as [CharacterSchema];
    return character;
};

export const getAuctionSchema = async (auctionId: number): Promise<AuctionSchema | undefined> => {
    const [auction] = await query(`SELECT * FROM auctions WHERE rowid = $1`, [auctionId]) as [AuctionSchema];
    return auction;
};

export const getLatestAuction = async (): Promise<AuctionSchema | undefined> => {
    const [auction] = await query(`SELECT * FROM auctions ORDER BY rowid DESC LIMIT 1`, []) as [AuctionSchema];
    return auction;
};

export const getActiveAuctions = async (): Promise<AuctionSchema[]> => {
    const auctions = await query(`SELECT * FROM auctions WHERE ends_at > NOW()`, []) as AuctionSchema[];
    return auctions;
};

export const getAuctionWinner = async (auctionId: number): Promise<(AuctionBidSchema & { coins: number, bank: number; }) | undefined> => {
    const bids = await query(`SELECT * FROM auction_bids WHERE auctionid = $1 ORDER BY amount DESC`, [auctionId]) as AuctionBidSchema[];

    // Highest bidder with enough coins
    for (const bid of bids) {
        const [user] = await query(`SELECT coins, bank FROM users WHERE id = $1`, [bid.userid]) as { coins: number; bank: number; }[];
        if (user && (user.coins + user.bank) >= bid.amount) return { ...bid, coins: user.coins, bank: user.bank };
    };
};


//--------------------------------------------//
//              CHECK STATEMENTS              //
//--------------------------------------------//

export const doesUserExist = async (userId: string): Promise<boolean> => {
    const user = await getMinimalUserSchema(userId);
    return !!user;
};

//-------------------------------------------//
//              LOAD STATEMENTS              //
//-------------------------------------------//

export const loadPullResets = async (): Promise<Pick<UserSchema, "id" | "premium" | "lastpull">[]> => {
    // Step 1: Reset completed users
    await query(`
        UPDATE users 
        SET pullcount = 0
        WHERE pullcount > 0
        AND lastpull < CASE premium
            WHEN 0 THEN $1::timestamp
            WHEN 1 THEN $2::timestamp
            WHEN 2 THEN $2::timestamp  
            WHEN 3 THEN $2::timestamp
            WHEN 4 THEN $3::timestamp
            WHEN 5 THEN $4::timestamp
            WHEN 6 THEN $4::timestamp
            WHEN 7 THEN $4::timestamp
            ELSE $1::timestamp
        END`,
        [
            new Date(new Date().getTime() - (45 * 60 * 1000)),
            new Date(new Date().getTime() - (40 * 60 * 1000)),
            new Date(new Date().getTime() - (35 * 60 * 1000)),
            new Date(new Date().getTime() - (30 * 60 * 1000))
        ]
    );

    // Step 2: Return pending users
    const users = await query(`SELECT id, premium, lastpull FROM users WHERE pullcount > 0`, []) as Pick<UserSchema, "id" | "premium" | "lastpull">[];
    return users;
};

export const loadVoteReminders = async (): Promise<Pick<UserSchema, "id" | "lastvote">[]> => {
    const users = await query(`SELECT id, lastvote FROM users 
        WHERE votereminder = 1 
        AND lastvote IS NOT NULL
        AND (EXTRACT(EPOCH FROM (NOW() - lastvote)) / 3600) < 12
    `, []) as Pick<UserSchema, "id" | "lastvote">[];
    return users;
};

export const loadRanking = async (pass: number, batchSize: number): Promise<UserSchemaForStats[]> => {
    const users = await query(`SELECT id, name, xp, premium, battlechar, level, bank, char_ref, char_fragmenta, equipment, shield_slot, class, dungeon_classlevels, dungeon_floors, hidden_dungeon, phantasmagoria_supports, phantasmagoria_boss_data, phantasmagoria_selected_boss, echo, echo_purchases, phantasmagoria_strategy, phantasmagoria_class, phantasmagoria_equipment FROM users WHERE battlechar IS NOT NULL ORDER BY rowid LIMIT $1 OFFSET $2`, [batchSize, pass * batchSize]) as UserSchemaForStats[];
    return users;
};

export const awardRollingCowFight = async (userId: string, points: number, characterId: number, timer: number): Promise<void> => {
    await query(
        `UPDATE users SET cow_participation = COALESCE(cow_participation, 0) + $2,
            cow_chars = array_append(cow_chars, $3), cow_timer = $4 WHERE id = $1`,
        [userId, points, characterId, timer]
    );
};

export const loadCowParticipants = async (): Promise<(Pick<CompactUserSchema, "id" | "name" | "party" | "cow_chars" | "cow_participation"> & { points?: number; })[]> => {
    const users = await query(`SELECT id, name, party, cow_chars, cow_participation FROM users WHERE cow_participation IS NOT NULL ORDER BY cow_participation DESC`) as (Pick<CompactUserSchema, "id" | "name" | "party" | "cow_chars" | "cow_participation"> & { points?: number; })[];
    return users;
};

export const removeExpiredMail = async (client: Client, maxAgeMs: number = 30 * 24 * 60 * 60 * 1000): Promise<void> => {
    const cutoff = Date.now() - maxAgeMs;

    await query(`
        WITH mailbox_entries AS (
            SELECT
                users.id,
                COALESCE(users.mailreceived, 0) AS mailreceived,
                entry.mail,
                entry.position,
                CASE
                    WHEN jsonb_typeof(entry.mail->'date') = 'number'
                        THEN (entry.mail->>'date')::NUMERIC >= $1::NUMERIC
                    ELSE TRUE
                END AS keep
            FROM users
            CROSS JOIN LATERAL unnest(users.mailbox) WITH ORDINALITY AS entry(mail, position)
        ),
        cleaned_mailboxes AS (
            SELECT
                id,
                COALESCE(
                    array_agg(mail ORDER BY position) FILTER (WHERE keep),
                    ARRAY[]::JSONB[]
                ) AS mailbox,
                COUNT(*) FILTER (WHERE keep AND position <= mailreceived)::INT AS mailreceived
            FROM mailbox_entries
            GROUP BY id
        )
        UPDATE users
        SET
            mailbox = cleaned_mailboxes.mailbox,
            mailreceived = cleaned_mailboxes.mailreceived
        FROM cleaned_mailboxes
        WHERE users.id = cleaned_mailboxes.id
            AND cardinality(users.mailbox) <> cardinality(cleaned_mailboxes.mailbox)
    `, [cutoff]);

    client.userCache.clear();
};


//-------------------------------------------//
//             INSERT STATEMENTS             //
//-------------------------------------------//

export const insertNewUser = async (id: string, name: string): Promise<CompactUserSchema> => {
    const { rows: [user] } = await query(`INSERT INTO users (id, name) VALUES ($1, $2) ON CONFLICT (id) DO UPDATE SET name = $2 RETURNING *`, [id, name]) as { rows: CompactUserSchema[]; };
    return user;
};

export const insertNewServer = async (id: string, name: string, userId: string): Promise<ServerSchema> => {
    const { rows: [server] } = await query(`INSERT INTO servers (id, name, user_ids) VALUES ($1, $2, $3) RETURNING *`, [id, name, [userId]]) as { rows: ServerSchema[]; };
    return server;
};

export const insertNewWeapon = async (userId: string, itemId: number, itemType: string, uniqueId?: string, level?: number, ascension?: number, client?: any): Promise<WeaponSchema> => {
    const columns = ['id', 'itemid', 'item_type'];
    const values = [userId, itemId, itemType];

    if (uniqueId) {
        columns.push('uniqueid');
        values.push(uniqueId);
    };
    if (level !== undefined) {
        columns.push('level');
        values.push(level);
    };
    if (ascension !== undefined) {
        columns.push('ascension');
        values.push(ascension);
    };

    const placeholders = values.map((_, i) => `$${i + 1}`).join(', ');
    const exec = client ? client.query.bind(client) : query;
    const { rows: [weapon] } = await exec(
        `INSERT INTO weapons (${columns.join(', ')}) VALUES (${placeholders}) RETURNING *`,
        values
    ) as { rows: WeaponSchema[]; };

    return weapon;
};

export const insertNewTrade = async (id: string, receiver: string, type: "coins" | "char", sent: number): Promise<TradeSchema> => {
    const { rows: [trade] } = await query(`INSERT INTO trades (id, receiver, type, sent) VALUES ($1, $2, $3, $4) RETURNING *`, [id, receiver, type, sent]) as { rows: TradeSchema[]; };
    return trade;
};

export const insertNewStampede = async (client?: PoolClient): Promise<number> => {
    const values = {
        type: 0,
        bosshp: 183_728_460,
        bosshpmax: 183_728_460,
        generalhp: 1_582_760,
        generalhpmax: 1_582_760,
        generalstotal: 486,
        generalsleft: 486,
        monsterstotal: 0,
        monstersleft: 0
    };

    const exec = client ? client.query.bind(client) : query;
    const { rows: [inserted] } = await exec(`INSERT INTO stampedes (type, bosshp, bosshpmax, generalhp, generalhpmax, generalstotal, generalsleft, monsterstotal, monstersleft) values ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING rowid`, [values.type, values.bosshp, values.bosshpmax, values.generalhp, values.generalhpmax, values.generalstotal, values.generalsleft, values.monsterstotal, values.monstersleft]) as { rows: { rowid: string | number; }[]; };
    return Number(inserted.rowid);
};

export const insertNewRaid = async (guildId: string, raidId: number, enemyHp: number, rank: string): Promise<RaidSchema> => {
    const { rows: [raid] } = await query(`INSERT INTO raids (guildid, raidid, enemy_hp, enemy_hpmax, rank_letter) VALUES ($1, $2, $3, $4, $5) RETURNING *`, [guildId, raidId, enemyHp, enemyHp, rank]) as { rows: RaidSchema[]; };
    if (raid) {
        fixBigintForRaid(raid);
    };
    return raid;
};

export const insertNewGuild = async (name: string, guildMaster: string): Promise<GuildSchema> => {
    const { rows: [guild] } = await query(`INSERT INTO guilds (name, master, members) VALUES ($1, $2, $3) RETURNING *`, [name, guildMaster, [guildMaster]]) as { rows: GuildSchema[]; };
    if (guild) {
        fixBigintForGuild(guild);
    };
    return guild;
};

export const insertNewParty = async (name: string, members: string[]): Promise<PartySchema> => {
    const { rows: [party] } = await query(`INSERT INTO parties (name, members, created) VALUES ($1, $2, $3) RETURNING *`, [name, members, new Date()]) as { rows: PartySchema[]; };
    return party;
};

export const insertNewFAQ = async (id: string, name: string, body: string): Promise<FAQSchema> => {
    const { rows: [faq] } = await query(`INSERT INTO faq (id, name, body) VALUES ($1, $2, $3) RETURNING *`, [id, name, body]) as { rows: FAQSchema[]; };
    return faq;
};

export const insertNewCharacter = async (userid: string, charId: number, rarity: number, is_tradeable?: boolean): Promise<CharacterSchema> => {
    const { rows: [character] } = await query(`INSERT INTO characters (id, charid, rarity, is_tradeable) VALUES ($1, $2, $3, $4) RETURNING *`, [userid, charId, rarity, is_tradeable ?? true]) as { rows: CharacterSchema[]; };
    invalidateCharacterCache(userid);
    return character;
};

export const insertNewAuction = async (type: "char", itemid: number, ends_at: Date, print?: number): Promise<AuctionSchema> => {
    const { rows: [auction] } = await query(`INSERT INTO auctions (type, itemid, ends_at, print) VALUES ($1, $2, $3, $4) RETURNING *`, [type, itemid, ends_at, print ?? null]) as { rows: AuctionSchema[]; };
    return auction;
};

export const insertNewAuctionBid = async (auctionid: number, userid: string, amount: number): Promise<AuctionBidSchema> => {
    const { rows: [bid] } = await query(
        `INSERT INTO auction_bids (auctionid, userid, amount) 
        VALUES ($1, $2, $3) 
        ON CONFLICT (auctionid, userid) 
        DO UPDATE SET amount = EXCLUDED.amount
        WHERE auction_bids.amount < EXCLUDED.amount
        RETURNING *`,
        [auctionid, userid, amount]
    ) as { rows: AuctionBidSchema[]; };
    return bid;
};


//-------------------------------------------//
//             DELETE STATEMENTS             //
//-------------------------------------------//

export const deleteGuild = async (guildId: string): Promise<void> => {
    await query(`DELETE FROM guilds WHERE id = $1`, [guildId]);
};

export const deleteParty = async (partyId: string): Promise<void> => {
    await query(`DELETE FROM parties WHERE id = $1`, [partyId]);
};

export const deleteFAQ = async (name: string): Promise<void> => {
    await query(`DELETE FROM faq WHERE name = $1`, [name]);
};

export const deleteWeapon = async (uniqueId: string): Promise<WeaponSchema | undefined> => {
    const { rows: [weapon] } = await query(`DELETE FROM weapons WHERE uniqueid = $1 RETURNING *`, [uniqueId]) as { rows: WeaponSchema[]; };
    return weapon;
};

export const deleteWeapons = async (uniqueIds: string[]): Promise<void> => {
    await query(`DELETE FROM weapons WHERE uniqueid = ANY($1)`, [uniqueIds]);
};

export const deleteWeaponsByItemId = async (itemId: number, userId?: string): Promise<number> => {
    let result;
    if (userId) {
        result = await query(`DELETE FROM weapons WHERE itemid = $1 AND id = $2`, [itemId, userId]);
    } else {
        result = await query(`DELETE FROM weapons WHERE itemid = $1`, [itemId]);
    }
    return (result as any).rowCount ?? 0;
};

export const countWeaponsByItemId = async (itemId: number, userId?: string): Promise<number> => {
    const [row] = await query(
        `SELECT COUNT(*) AS count FROM weapons WHERE itemid = $1 ${userId ? 'AND id = $2' : ''}`,
        userId ? [itemId, userId] : [itemId]
    ) as [{ count: string; }];
    return parseInt(row.count);
};

export const countGenericItemsByItemId = async (itemId: number, userId?: string): Promise<{ totalItems: number; totalUsers: number; }> => {
    if (userId) {
        const [row] = await query(`SELECT items->>$1 AS count FROM users WHERE id = $2`, [itemId.toString(), userId]) as [{ count: string | null; }];
        const count = row?.count ? parseInt(row.count) : 0;
        return { totalItems: count, totalUsers: count > 0 ? 1 : 0 };
    } else {
        const rows = await query(`SELECT items->>$1 AS count FROM users WHERE items ? $2`, [itemId.toString(), itemId.toString()]) as { count: string; }[];
        let totalItems = 0, totalUsers = 0;
        for (const row of rows) {
            const count = row.count ? parseInt(row.count) : 0;
            if (count > 0) {
                totalItems += count;
                totalUsers++;
            }
        }
        return { totalItems, totalUsers };
    }
};

export const getAffectedUserIdsByItemId = async (itemId: number, category: string): Promise<string[]> => {
    if (category === "weapon" || category === "armor" || category === "ring") {
        const rows = await query(`SELECT DISTINCT id FROM weapons WHERE itemid = $1`, [itemId]) as { id: string; }[];
        return rows.map(r => r.id);
    } else {
        const rows = await query(`SELECT id FROM users WHERE items ? $1`, [itemId.toString()]) as { id: string; }[];
        return rows.map(r => r.id);
    }
};

export const deleteGenericItemsByItemIdProper = async (itemId: number, userIds: string | string[] | "*"): Promise<void> => {
    const itemIdStr = itemId.toString();
    if (userIds === "*") {
        await query(
            `UPDATE users SET items = (
                SELECT jsonb_object_agg(key, value)
                FROM jsonb_each(items)
                WHERE key != $1
            ) WHERE items ? $1`,
            [itemIdStr]
        );
    } else {
        const ids = Array.isArray(userIds) ? userIds : [userIds];
        const placeholders = ids.map((_, i) => `$${i + 2}`).join(',');
        await query(
            `UPDATE users SET items = (
                SELECT jsonb_object_agg(key, value)
                FROM jsonb_each(items)
                WHERE key != $1
            ) WHERE id IN (${placeholders}) AND items ? $1`,
            [itemIdStr, ...ids]
        );
    }
};

export const deleteCharacter = async (userId: string, charId: number, print: number): Promise<CharacterSchema | undefined> => {
    const { rows: [character] } = await query(
        `DELETE FROM characters WHERE id = $1 AND charid = $2 AND print = $3 RETURNING *`,
        [userId, charId, print]
    ) as { rows: CharacterSchema[]; };
    if (character) invalidateCharacterCache(userId);
    return character;
};

export const sellCharacterCopies = async (
    userId: string,
    normalCharacterIds: number[],
    vipCharacters: Pick<CharacterSchema, "charid" | "print">[],
    rewards: Pick<UserSchema, "coins" | "ssshard" | "sshard" | "ashard" | "bshard" | "cshard" | "dshard">,
): Promise<boolean> => {
    try {
        await withTransaction(async (client) => {
            const { rows: [user] } = await client.query<{ chars: number[]; }>(`SELECT chars FROM users WHERE id = $1 FOR UPDATE`, [userId]);
            if (!user) throw new Error(`User ${userId} not found while selling characters`);

            const remainingNormalCharacters = [...user.chars];
            for (const charId of normalCharacterIds) {
                const index = remainingNormalCharacters.indexOf(charId);
                if (index === -1) throw new Error(`Normal character ${charId} is no longer owned by ${userId}`);
                remainingNormalCharacters.splice(index, 1);
            };

            if (vipCharacters.length) {
                const charIds = vipCharacters.map((character) => character.charid);
                const prints = vipCharacters.map((character) => character.print);
                const { rowCount } = await client.query(
                    `DELETE FROM characters c
                    USING unnest($2::int[], $3::int[]) AS requested(charid, print)
                    WHERE c.id = $1 AND c.charid = requested.charid AND c.print = requested.print`,
                    [userId, charIds, prints]
                );
                if (rowCount !== vipCharacters.length) throw new Error(`VIP inventory changed while ${userId} was selling characters`);
            };

            await client.query(
                `UPDATE users SET chars = $2, coins = coins + $3, ssshard = ssshard + $4,
                    sshard = sshard + $5, ashard = ashard + $6, bshard = bshard + $7,
                    cshard = cshard + $8, dshard = dshard + $9
                WHERE id = $1`,
                [userId, remainingNormalCharacters, rewards.coins, rewards.ssshard, rewards.sshard, rewards.ashard, rewards.bshard, rewards.cshard, rewards.dshard]
            );
        });
        if (vipCharacters.length) invalidateCharacterCache(userId);
        return true;
    } catch (error) {
        console.error(error);
        return false;
    };
};

//---------------------------------------------//
//             TRANSFER STATEMENTS             //
//---------------------------------------------//

export const transferAccount = async (oldId: string, newId: string): Promise<void> => {
    await query(`DELETE FROM trades WHERE id = $1 OR receiver = $1`, [newId]);
    await query(`DELETE FROM weapons WHERE id = $1`, [newId]);
    await query(`DELETE FROM users WHERE id = $1`, [newId]);

    await query(`UPDATE users SET id = $1 WHERE id = $2`, [newId, oldId]);
    await query(`UPDATE weapons SET id = $1, uniqueid = SUBSTRING(uniqueid, 1, POSITION(':' IN uniqueid)) || $1 WHERE id = $2`, [newId, oldId]);
    await query(`UPDATE trades SET id = $1 WHERE id = $2`, [newId, oldId]);
    await query(`UPDATE trades SET receiver = $1 WHERE receiver = $2`, [newId, oldId]);
    invalidateCharacterCache(oldId, newId);

    const stats = await getUserSchema(newId);
    if (stats) {
        // Guild
        const guild = stats.guild ? await getGuildSchema(stats.guild) : undefined;
        if (guild) {
            // Update guild members
            guild.members = guild.members.filter(e => e !== oldId);
            guild.members.push(newId);

            // Update guild elders
            if (guild.elders.includes(oldId)) {
                guild.elders = guild.elders.filter(e => e !== oldId);
                guild.elders.push(newId);
            };

            // Update guilds table
            if (guild.master === oldId) {
                await updateGuilds(guild.id, {
                    master: { type: "set", value: newId },
                    members: { type: "set", value: guild.members },
                    elders: { type: "set", value: guild.elders }
                });
            } else {
                await updateGuilds(guild.id, {
                    members: { type: "set", value: guild.members },
                    elders: { type: "set", value: guild.elders }
                });
            };
        };

        // Party
        const party = stats.party ? await getPartySchema(stats.party) : undefined;
        if (party) {
            party.members = party.members.filter(e => e !== oldId);
            party.members.push(newId);

            await updateParties(party.id, {
                members: { type: "set", value: party.members }
            });
        };
    };
};

export const transferCharacter = async (userid: string, charId: number, print: number): Promise<CharacterSchema | undefined> => {
    const previous = await getCharacterSchema(charId, print);
    const { rows: [character] } = await query(`UPDATE characters SET id = $1 WHERE charid = $2 AND print = $3 RETURNING *`, [userid, charId, print]) as { rows: CharacterSchema[]; };
    if (character) invalidateCharacterCache(userid, ...(previous ? [previous.id] : []));
    return character;
};

export const transferCharacterCopies = async (
    giverId: string,
    receiverId: string,
    normalCharacterIds: number[],
    vipCharacters: Pick<CharacterSchema, "charid" | "print">[],
): Promise<boolean> => {
    try {
        await withTransaction(async (client) => {
            const { rows: [giver] } = await client.query<{ chars: number[]; }>(`SELECT chars FROM users WHERE id = $1 FOR UPDATE`, [giverId]);
            if (!giver) throw new Error(`User ${giverId} not found while giving characters`);

            const remainingNormalCharacters = [...giver.chars];
            for (const charId of normalCharacterIds) {
                const index = remainingNormalCharacters.indexOf(charId);
                if (index === -1) throw new Error(`Normal character ${charId} is no longer owned by ${giverId}`);
                remainingNormalCharacters.splice(index, 1);
            };

            if (vipCharacters.length) {
                const { rowCount } = await client.query(
                    `UPDATE characters c
                    SET id = $1
                    FROM unnest($2::int[], $3::int[]) AS requested(charid, print)
                    WHERE c.id = $4 AND c.charid = requested.charid AND c.print = requested.print`,
                    [receiverId, vipCharacters.map((character) => character.charid), vipCharacters.map((character) => character.print), giverId]
                );
                if (rowCount !== vipCharacters.length) throw new Error(`VIP inventory changed while ${giverId} was giving characters`);
            };

            await client.query(
                `UPDATE users SET chars = $2 WHERE id = $1`,
                [giverId, remainingNormalCharacters]
            );
            if (normalCharacterIds.length) {
                await client.query(
                    `UPDATE users SET chars = array_cat(chars, $2) WHERE id = $1`,
                    [receiverId, normalCharacterIds]
                );
            };
        });
        invalidateCharacterCache(giverId, receiverId);
        return true;
    } catch (error) {
        console.error(error);
        return false;
    };
};

//-------------------------------------------//
//             UPDATE STATEMENTS             //
//-------------------------------------------//

export const addUserToServer = async (serverId: string, userId: string): Promise<void> => {
    await query(`UPDATE servers SET user_ids = array_append(user_ids, $1) WHERE id = $2 AND NOT $1 = ANY(user_ids)`, [userId, serverId]);
};

export const addGuildDonation = async (guildId: string, userId: string, type: "coins" | "gems", amount: number, client?: PoolClient): Promise<void> => {

    const week = Math.ceil((Date.now() - donationWeekStart.getTime()) / (7 * 24 * 60 * 60 * 1000));
    const exec = client ? client.query.bind(client) : query;

    // UPDATE/INSERT return the same QueryResult shape through either executor,
    // unlike SELECT (the pool wrapper unwraps rows but PoolClient does not).
    const updated = await exec(`UPDATE guild_donations SET amount = amount + $1 WHERE userid = $2 AND guildid = $3 AND week = $4 AND type = $5`, [amount, userId, guildId, week, type]) as { rowCount: number | null; };
    if (!updated.rowCount) {
        await exec(`INSERT INTO guild_donations (userid, guildid, week, type, amount) values ($1, $2, $3, $4, $5)`, [userId, guildId, week, type, amount]);
    };

    // Update guilds table through the same connection when a transaction is supplied.
    const treasuryColumn = type === "coins" ? "treasury" : "treasury_gems";
    await exec(`UPDATE guilds SET ${treasuryColumn} = ${treasuryColumn} + $1 WHERE id = $2`, [amount, guildId]);
};

export const resetDailyResponses = async (client: Client): Promise<void> => {
    await query(`UPDATE users SET dungeon_responsetime = ARRAY[]::timestamp[] WHERE array_length(dungeon_responsetime, 1) < 200`);

    client.userCache.clear();
};

export const resetDungeonLimit = async (client: Client): Promise<void> => {
    await query(`UPDATE users
        SET dungeon_limit = CASE
            WHEN premium = 7 THEN 
                CASE 
                    WHEN dungeon_limit > 20 THEN 0
                    WHEN dungeon_limit < -20 THEN -40
                    ELSE dungeon_limit - 20
                END
            ELSE 0
        END
    `);

    client.userCache.clear();
};

export const updateFAQBody = async (name: string, body: string): Promise<void> => {
    await query(`UPDATE faq SET body = $1 WHERE name = $2`, [body, name]);
};

export const cancelRaid = async (rowid: number): Promise<"success" | "error"> => {
    const { rows: [raid] } = await query(`UPDATE raids SET end_date = CURRENT_TIMESTAMP WHERE rowid = $1 RETURNING *`, [rowid]) as { rows: RaidSchema[]; };
    if (raid.end_date) return "success";
    return "error";
};

/**
 * Records damage for every party member and, for King fights, the King damage
 * that is weighted at 50% during prize distribution. Both writes happen in one
 * statement to avoid a second round-trip per fight.
 */
export const updateStampedeDamage = async (
    stampedeRowId: number,
    userId: string,
    partyMemberIds: string[],
    damage: number,
    rounds: number,
    kingDamage = 0,
): Promise<boolean> => {
    const safeDamage = Math.max(0, damage);
    const safeKingDamage = Math.max(0, kingDamage);
    const members = partyMemberIds.length > 0 ? partyMemberIds : [userId];

    // stampede.participation[string]: [0: damage, 1: rounds played]
    const participation = members.reduce<Record<string, [number, number]>>((acc, e) => ({
        ...acc,
        [e]: [safeDamage, e === userId ? rounds : 0],
    }), {});

    const kingDamageMap = safeKingDamage > 0
        ? members.reduce<Record<string, number>>((acc, e) => ({ ...acc, [e]: safeKingDamage }), {})
        : null;

    const res = await query(`
        UPDATE stampedes
        SET participation = (
            SELECT jsonb_object_agg(
                key,
                CASE
                    WHEN participation->key IS NOT NULL AND $2::jsonb->key IS NOT NULL THEN
                        jsonb_build_array(
                            (COALESCE((participation->key->>0)::numeric, 0) + COALESCE(($2::jsonb->key->>0)::numeric, 0)),
                            (COALESCE((participation->key->>1)::numeric, 0) + COALESCE(($2::jsonb->key->>1)::numeric, 0))
                        )
                    WHEN $2::jsonb->key IS NOT NULL THEN
                        $2::jsonb->key
                    ELSE
                        participation->key
                END
            )
            FROM jsonb_each(COALESCE(participation, '{}'::jsonb) || $2::jsonb)
        ),
        kingdamage = CASE
            WHEN $3::jsonb IS NULL THEN kingdamage
            ELSE COALESCE((
                SELECT jsonb_object_agg(
                    key,
                    CASE
                        WHEN kingdamage->key IS NOT NULL AND $3::jsonb->key IS NOT NULL
                            AND jsonb_typeof(kingdamage->key) = 'number'
                            AND jsonb_typeof($3::jsonb->key) = 'number' THEN
                                to_jsonb(GREATEST(0, (kingdamage->key)::numeric + ($3::jsonb->key)::numeric))
                        WHEN $3::jsonb->key IS NOT NULL THEN
                            $3::jsonb->key
                        ELSE
                            kingdamage->key
                    END
                )
                FROM jsonb_each(COALESCE(kingdamage, '{}'::jsonb) || $3::jsonb)
            ), '{}'::jsonb)
        END
        WHERE rowid = $1 AND rewardssent = FALSE
    `, [stampedeRowId, participation, kingDamageMap]) as unknown as { rowCount: number | null; };

    return (res?.rowCount ?? 0) > 0;
};

/**
 * Atomically applies General damage. When the damage kills the current
 * General, `generalsleft` drops and the next General starts at full HP (the
 * last one stays at 0). Damage never carries over to the next General.
 */
export const applyStampedeGeneralDamage = async (stampedeRowId: number, damage: number): Promise<{
    generalsleft: number;
    generalhp: number;
    generalhpmax: number;
} | null> => {
    const { rows: [result] } = await query(`
        UPDATE stampedes
        SET generalsleft = CASE
                WHEN generalhp - $2 <= 0 THEN GREATEST(0, generalsleft - 1)
                ELSE generalsleft
            END,
            generalhp = CASE
                WHEN generalhp - $2 > 0 THEN generalhp - $2
                WHEN generalsleft > 1 THEN generalhpmax
                ELSE 0
            END
        WHERE rowid = $1
          AND rewardssent = FALSE
          AND generalsleft > 0
        RETURNING generalsleft, generalhp, generalhpmax
    `, [stampedeRowId, Math.max(0, damage)]) as { rows: { generalsleft: number; generalhp: number; generalhpmax: number; }[]; };

    if (!result) return null;
    return {
        generalsleft: Number(result.generalsleft),
        generalhp: Number(result.generalhp),
        generalhpmax: Number(result.generalhpmax),
    };
};

/**
 * Appends one reward mail per player in a single statement. The mail message
 * contains the settlement key (`Stampede Rewards (#<rowid>)`), so re-running a
 * partially completed settlement cannot deliver the same reward twice.
 */
export const appendStampedeRewardMails = async (
    mails: { id: string; mail: UserSchema["mailbox"][number]; }[],
    client?: PoolClient,
): Promise<number> => {
    if (mails.length === 0) return 0;

    const exec = client ? client.query.bind(client) : query;
    const res = await exec(`
        WITH incoming AS (
            SELECT entry->>'id' AS id, entry->'mail' AS mail
            FROM jsonb_array_elements($1::jsonb) AS entry
        )
        UPDATE users
        SET mailbox = array_cat(COALESCE(users.mailbox, ARRAY[]::JSONB[]), ARRAY[incoming.mail])
        FROM incoming
        WHERE users.id = incoming.id
            AND NOT EXISTS (
                SELECT 1
                FROM unnest(users.mailbox) AS existing
                WHERE existing->>'message' = incoming.mail->>'message'
            )
    `, [JSON.stringify(mails)]) as unknown as { rowCount: number | null; };

    return res?.rowCount ?? 0;
};

/**
 * Consumes one King attempt atomically. Returns false when the player has
 * already used all attempts, which closes the race between two overlapping
 * interactions that both passed the in-memory check.
 */
export const incrementStampedeKingAttempt = async (stampedeRowId: number, userId: string, maxAttempts: number): Promise<boolean> => {
    const res = await query(`
        UPDATE stampedes
        SET kingattempts = jsonb_set(
            COALESCE(kingattempts, '{}'::jsonb),
            ARRAY[$2::text],
            to_jsonb(COALESCE((kingattempts->>$2::text)::int, 0) + 1)
        )
        WHERE rowid = $1
            AND COALESCE((kingattempts->>$2::text)::int, 0) < $3
    `, [stampedeRowId, userId, maxAttempts]) as unknown as { rowCount: number | null; };

    return (res?.rowCount ?? 0) > 0;
};

export const updateRaidParticipation = async (raidRowId: number, userId: string, damage: number): Promise<void> => {

    const participation = {
        [userId]: [damage, 1]
    };

    await query(`
        UPDATE raids 
        SET enemy_hp = enemy_hp - $3,
            participation = (
                SELECT jsonb_object_agg(
                    key,
                    CASE
                        WHEN participation->key IS NOT NULL AND $2::jsonb->key IS NOT NULL THEN
                            jsonb_build_array(
                                (COALESCE((participation->key->>0)::numeric, 0) + COALESCE(($2::jsonb->key->>0)::numeric, 0)),
                                (COALESCE((participation->key->>1)::numeric, 0) + COALESCE(($2::jsonb->key->>1)::numeric, 0))
                            )
                        WHEN $2::jsonb->key IS NOT NULL THEN
                            $2::jsonb->key
                        ELSE
                            participation->key
                    END
                )
                FROM jsonb_each(COALESCE(participation, '{}'::jsonb) || $2::jsonb)
            )
        WHERE rowid = $1
    `, [raidRowId, participation, damage]);
};

export const updateRaidParticipationBulk = async (raidRowId: number, userId: string, damage: number, attempts: number): Promise<void> => {

    const participation = {
        [userId]: [damage, attempts]
    };

    await query(`
        UPDATE raids 
        SET enemy_hp = enemy_hp - $3,
            participation = (
                SELECT jsonb_object_agg(
                    key,
                    CASE
                        WHEN participation->key IS NOT NULL AND $2::jsonb->key IS NOT NULL THEN
                            jsonb_build_array(
                                (COALESCE((participation->key->>0)::numeric, 0) + COALESCE(($2::jsonb->key->>0)::numeric, 0)),
                                (COALESCE((participation->key->>1)::numeric, 0) + COALESCE(($2::jsonb->key->>1)::numeric, 0))
                            )
                        WHEN $2::jsonb->key IS NOT NULL THEN
                            $2::jsonb->key
                        ELSE
                            participation->key
                    END
                )
                FROM jsonb_each(COALESCE(participation, '{}'::jsonb) || $2::jsonb)
            )
        WHERE rowid = $1
    `, [raidRowId, participation, damage]);
};

export const refundRaidAttempts = async (raidRowId: number, userId: string, count: number): Promise<{ before: number; after: number; } | undefined> => {
    // participation[string]: [0: damage, 1: attempts used]. Only attempts are refunded, damage and enemy_hp are left untouched.
    // Participants missing from the target raid never get an entry created; they report back as undefined instead.
    const { rows: [raid] } = await query(`
        WITH prev AS (
            SELECT rowid, (participation->$1->>1)::numeric AS attempts
            FROM raids
            WHERE rowid = $4 AND participation ? $1
            FOR UPDATE
        )
        UPDATE raids
        SET participation = jsonb_set(
            participation,
            $2,
            jsonb_build_array(
                COALESCE((participation->$1->>0)::numeric, 0),
                GREATEST(0, COALESCE((participation->$1->>1)::numeric, 0) - $3::numeric)
            ),
            false
        )
        FROM prev
        WHERE raids.rowid = prev.rowid
        RETURNING prev.attempts AS before, (raids.participation->$1->>1)::numeric AS after
    `, [userId, `{${userId}}`, count, raidRowId]) as { rows: { before: string | null; after: string | null; }[]; };

    if (!raid || raid.before === null || raid.after === null) return undefined;
    return { before: Number(raid.before), after: Number(raid.after) };
};

export const updateRaidPhase = async (raidRowId: number, newRaidId: number, newEnemyHp: number): Promise<RaidSchema | undefined> => {
    const { rows: [raid] } = await query(`UPDATE raids SET raidid = $1, enemy_hp = $2, enemy_hpmax = $2 WHERE rowid = $3 RETURNING *`, [newRaidId, newEnemyHp, raidRowId]) as { rows: RaidSchema[]; };
    if (raid.raidid === newRaidId) return undefined;

    if (raid) fixBigintForRaid(raid);
    return raid;
};

export const updateRaidEnded = async (raidRowId: number): Promise<void> => {
    await query(`UPDATE raids SET end_date = CURRENT_TIMESTAMP WHERE rowid = $1`, [raidRowId]);
};


// export const updateUsers = async (userIds: string | string[] | "*", updates: { [K in keyof Partial<UserSchema>]: { value: UserSchema[K], additive?: boolean; }; }): Promise<void> => {
//     const setStatements = Object.entries(updates)
//         .map(([key, { value, additive }], index) => {
//             if (additive) {
//                 return `${key} = ${key} + $${index + 2}`;
//             }
//             return `${key} = $${index + 2}`;
//         })
//         .join(', ');

//     const values = Object.values(updates).map(update => update.value);

//     if (userIds === "*") {
//         await query(
//             `UPDATE users SET ${setStatements}`,
//             values
//         );
//     } else {
//         const ids = Array.isArray(userIds) ? userIds : [userIds];
//         await query(
//             `UPDATE users SET ${setStatements} WHERE id = ANY($1)`,
//             [ids, ...values]
//         );
//     }
// };

// export const updateUsersAppend = async (userIds: string | string[] | "*", updates: Partial<{ [K in keyof Pick<UserSchema, { [P in keyof UserSchema]: UserSchema[P] extends any[] ? P : never }[keyof UserSchema]>]: { value: UserSchema[K], unique?: boolean; }; }>): Promise<void> => {
//     const setStatements = Object.entries(updates)
//         .map(([key, { unique }], index) => {
//             if (unique) {
//                 return `${key} = array(select distinct unnest(array_cat(${key}, $${index + 2})))`;
//             };
//             return `${key} = array_cat(${key}, $${index + 2})`;
//         })
//         .join(', ');

//     const values = Object.values(updates).map(update => update.value);

//     if (userIds === "*") {
//         await query(
//             `UPDATE users SET ${setStatements}`,
//             values
//         );
//     } else {
//         const ids = Array.isArray(userIds) ? userIds : [userIds];
//         await query(
//             `UPDATE users SET ${setStatements} WHERE id = ANY($1)`,
//             [ids, ...values]
//         );
//     }
// };

// export const updateUsersRemove = async (userIds: string | string[] | "*", updates: Partial<{ [K in keyof Pick<UserSchema, { [P in keyof UserSchema]: UserSchema[P] extends any[] ? P : never }[keyof UserSchema]>]: { value: UserSchema[K], removeAll?: boolean; }; }>): Promise<void> => {
//     const setStatements = Object.entries(updates)
//         .map(([key, { removeAll }], index) => {
//             if (removeAll) {
//                 return `${key} = (SELECT array_agg(elem) FROM unnest(${key}) elem WHERE NOT elem = ANY($${index + 2}::int[]))`;
//             };
//             return `${key} = array_remove(${key}, $${index + 2})`;
//         })
//         .join(', ');

//     const values = Object.values(updates).map(update => update.value);

//     if (userIds === "*") {
//         await query(
//             `UPDATE users SET ${setStatements}`,
//             values
//         );
//     } else {
//         const ids = Array.isArray(userIds) ? userIds : [userIds];
//         await query(
//             `UPDATE users SET ${setStatements} WHERE id = ANY($1)`,
//             [ids, ...values]
//         );
//     }
// };

export type AscendCharacterResult = "success" | "success-ticket" | "missing-user" | "not-owned" | "duplicate-required" | "ticket-required" | "max-rank" | "rank-changed";

export const ascendCharacter = async (userId: string, charId: number, expectedRank: number, maxRank: number, ticketItemId?: number): Promise<AscendCharacterResult> => {
    return withTransaction(async (client) => {
        const { rows: [user] } = await client.query<{ chars: number[]; char_ascension: Record<string, number> | null; items: Record<string, number> | null; }>(
            `SELECT chars, char_ascension, items FROM users WHERE id = $1 FOR UPDATE`,
            [userId]
        );
        if (!user) return "missing-user";

        const storedRank = Number(user.char_ascension?.[charId] ?? 0);
        const currentRank = Number.isFinite(storedRank) ? Math.min(Math.max(storedRank, 0), maxRank) : 0;
        if (currentRank >= maxRank) return "max-rank";
        if (currentRank !== expectedRank) return "rank-changed";

        if (!user.chars.includes(charId)) return "not-owned";

        // A ticket substitutes for the duplicate copy, so the owned copy is kept.
        if (ticketItemId !== undefined) {
            const tickets = Number(user.items?.[ticketItemId] ?? 0);
            if (!Number.isFinite(tickets) || tickets < 1) return "ticket-required";

            await client.query(
                `UPDATE users
                 SET char_ascension = jsonb_set(COALESCE(char_ascension, '{}'::jsonb), ARRAY[$2::text], to_jsonb($3::integer), true),
                     items = jsonb_set(COALESCE(items, '{}'::jsonb), ARRAY[$4::text], to_jsonb(GREATEST(0, COALESCE((items->>$4)::numeric, 0) - 1)), true)
                 WHERE id = $1`,
                [userId, String(charId), currentRank + 1, String(ticketItemId)]
            );

            return "success-ticket";
        };

        const index = user.chars.indexOf(charId);
        if (index === -1) return "not-owned";

        const remainingChars = [...user.chars];
        remainingChars.splice(index, 1);
        if (!remainingChars.includes(charId)) return "duplicate-required";

        await client.query(
            `UPDATE users SET chars = $2, char_ascension = jsonb_set(COALESCE(char_ascension, '{}'::jsonb), ARRAY[$3::text], to_jsonb($4::integer), true) WHERE id = $1`,
            [userId, remainingChars, String(charId), currentRank + 1]
        );

        return "success";
    });
};

export type WeaponUpgradeResult =
    | { status: "ok"; weapon: WeaponSchema; }
    | { status: "missing-user" }
    | { status: "missing-weapon" }
    | { status: "state-changed" }
    | { status: "max-level" }
    | { status: "max-ascension" }
    | { status: "invalid" }
    | { status: "insufficient"; itemId: number; have: number; need: number; };

/**
 * Applies a weapon/armor level-up (and optional auto-ascensions) atomically.
 *
 * A confirmation prompt is only valid for the weapon state it was built from.
 * Locking the user and weapon rows and checking `expectedLevel`/`expectedAscension`
 * means a second open prompt cannot re-apply the same plan after the first one
 * commits. Material deduction and the weapon increment happen in one transaction.
 */
export const applyWeaponUpgrade = async ({
    userId,
    uniqueid,
    expectedLevel,
    expectedAscension,
    xpGain,
    ascensionGain,
    costs,
    maxLevelXp,
    maxAscension,
}: {
    userId: string;
    uniqueid: string;
    expectedLevel: number;
    expectedAscension: number;
    xpGain: number;
    ascensionGain: number;
    costs: Record<string, number>;
    maxLevelXp: number;
    maxAscension: number;
}): Promise<WeaponUpgradeResult> => {
    if (!Number.isInteger(xpGain) || !Number.isInteger(ascensionGain) || xpGain < 0 || ascensionGain < 0) {
        return { status: "invalid" };
    };

    return withTransaction(async (client) => {
        // Lock the user first so inventory changes serialize with other updates.
        const { rows: [user] } = await client.query<{ items: Record<string, number> | null; }>(
            `SELECT items FROM users WHERE id = $1 FOR UPDATE`,
            [userId]
        );
        if (!user) return { status: "missing-user" };

        const { rows: [weapon] } = await client.query<WeaponSchema>(
            `SELECT * FROM weapons WHERE uniqueid = $1 AND id = $2 FOR UPDATE`,
            [uniqueid, userId]
        );
        if (!weapon) return { status: "missing-weapon" };
        if (weapon.level !== expectedLevel || weapon.ascension !== expectedAscension) {
            return { status: "state-changed" };
        };
        if (ascensionGain > 0 && weapon.ascension + ascensionGain > maxAscension) return { status: "max-ascension" };
        if (weapon.level + xpGain > maxLevelXp) return { status: "max-level" };

        const inventory = user.items ?? {};
        for (const [itemId, amount] of Object.entries(costs)) {
            if (!(amount > 0)) continue;
            const have = Number(inventory[itemId] ?? 0);
            if (!Number.isFinite(have) || have < amount) {
                return { status: "insufficient", itemId: Number(itemId), have: Number.isFinite(have) ? have : 0, need: amount };
            };
        };

        const deductions: Record<string, number> = {};
        for (const [itemId, amount] of Object.entries(costs)) {
            if (amount > 0) deductions[itemId] = -amount;
        };

        // Upgrade first: the conditional update is what blocks a stale prompt.
        const updated = await client.query<WeaponSchema>(
            `UPDATE weapons
             SET level = level + $1, ascension = ascension + $2
             WHERE uniqueid = $3 AND id = $4 AND level = $5 AND ascension = $6
             RETURNING *`,
            [xpGain, ascensionGain, uniqueid, userId, expectedLevel, expectedAscension]
        );
        if (!updated.rowCount) return { status: "state-changed" };

        // Deduct only after the upgrade is guaranteed, so an early return can never
        // commit the costs without the level/ascension gain.
        if (Object.keys(deductions).length) {
            await client.query(`UPDATE users SET items = (
                SELECT jsonb_object_agg(key,
                    CASE
                        WHEN items->key IS NOT NULL AND $1::jsonb->key IS NOT NULL
                            AND jsonb_typeof(items->key) = 'number'
                            AND jsonb_typeof($1::jsonb->key) = 'number' THEN
                                to_jsonb(GREATEST(0, (items->key)::numeric + ($1::jsonb->key)::numeric))
                        WHEN items->key IS NULL AND $1::jsonb->key IS NOT NULL THEN
                            $1::jsonb->key
                        ELSE
                            items->key
                    END
                )
                FROM jsonb_each(COALESCE(items, '{}'::jsonb) || $1::jsonb)
            ) WHERE id = $2`, [JSON.stringify(deductions), userId]);
        };

        return { status: "ok", weapon: updated.rows[0] };
    });
};

export type RingAscensionResult =
    | { status: "ok"; weapon: WeaponSchema; }
    | { status: "missing-user" }
    | { status: "missing-weapon" }
    | { status: "state-changed" }
    | { status: "max-level" }
    | { status: "missing-duplicate" }
    | { status: "wrong-item" };

/**
 * Ring ascension consumes a duplicate ring and raises the main ring by one.
 * Locking the user first serializes all ring ascensions for that user, and the
 * expected-level check makes a second open prompt a no-op.
 */
export const ascendRingWithDuplicate = async ({
    userId,
    uniqueid,
    expectedLevel,
    itemId,
    duplicateUniqueid,
    maxLevel,
}: {
    userId: string;
    uniqueid: string;
    expectedLevel: number;
    itemId: number;
    duplicateUniqueid: string;
    maxLevel: number;
}): Promise<RingAscensionResult> => {
    return withTransaction(async (client) => {
        const { rows: [user] } = await client.query<{ id: string; }>(
            `SELECT id FROM users WHERE id = $1 FOR UPDATE`,
            [userId]
        );
        if (!user) return { status: "missing-user" };

        const { rows: [ring] } = await client.query<WeaponSchema>(
            `SELECT * FROM weapons WHERE uniqueid = $1 AND id = $2 FOR UPDATE`,
            [uniqueid, userId]
        );
        if (!ring) return { status: "missing-weapon" };
        if (ring.itemid !== itemId) return { status: "wrong-item" };
        if (ring.level !== expectedLevel) return { status: "state-changed" };
        if (ring.level + 1 >= maxLevel) return { status: "max-level" };

        const { rows: [duplicate] } = await client.query<WeaponSchema>(
            `SELECT * FROM weapons WHERE uniqueid = $1 AND id = $2 FOR UPDATE`,
            [duplicateUniqueid, userId]
        );
        if (!duplicate || duplicate.itemid !== itemId || duplicate.uniqueid === ring.uniqueid) {
            return { status: "missing-duplicate" };
        };

        const { rows: [updated] } = await client.query<WeaponSchema>(
            `UPDATE weapons SET level = level + 1 WHERE uniqueid = $1 AND level = $2 RETURNING *`,
            [uniqueid, expectedLevel]
        );
        if (!updated) return { status: "state-changed" };

        // Only consume the duplicate once the conditional level update succeeded,
        // otherwise returning early would commit the deletion without the upgrade.
        await client.query(`DELETE FROM weapons WHERE uniqueid = $1`, [duplicateUniqueid]);

        return { status: "ok", weapon: updated };
    });
};

export const updateUsers = async (
    userIds: string | string[] | "*",
    updates: UpdateUserOptions,
    condition?: string,
): Promise<number> => {
    const setStatements = Object.entries(updates)
        .map(([key, { type, value }], index) => {
            const paramIndex = index + (userIds === "*" ? 1 : 2);

            switch (type) {
                case 'set':
                    return `${key} = $${paramIndex}`;
                case 'increment':
                    return `${key} = ${key} + $${paramIndex}`;
                case 'append':
                    // if (Array.isArray(value) && value.length === 1) {
                    //     return `${key} = array_append(${key}, ($${paramIndex}::anyarray)[1])`;
                    // } else {
                    // return `${key} = array_cat(${key}, $${paramIndex})`;
                    // };
                    return `${key} = array_cat(${key}, $${paramIndex})`;
                case 'append_unique':
                    return `${key} = array(select distinct unnest(array_cat(${key}, $${paramIndex})))`;
                case 'remove':
                    const elemType = Array.isArray(value) && value.length > 0
                        ? typeof value[0] === 'number'
                            ? 'integer'
                            : 'text'
                        : 'text';
                    return `${key} = COALESCE((
                        SELECT array_agg(orig.elem ORDER BY orig.idx)
                        FROM (
                            SELECT elem,
                                ROW_NUMBER() OVER (PARTITION BY elem ORDER BY idx) AS rn,
                                idx
                            FROM unnest(${key}) WITH ORDINALITY AS t(elem, idx)
                        ) AS orig
                        LEFT JOIN (
                            SELECT elem,
                                ROW_NUMBER() OVER (PARTITION BY elem ORDER BY idx) AS rn
                            FROM unnest($${paramIndex}::${elemType}[]) WITH ORDINALITY AS t(elem, idx)
                        ) AS rem
                        ON orig.elem = rem.elem
                        AND orig.rn = rem.rn
                        WHERE rem.elem IS NULL
                    ), '{}')`;
                case 'remove_all':
                    const arrayType = Array.isArray(value) && value.length > 0
                        ? typeof value[0] === 'number'
                            ? 'integer[]'
                            : 'text[]'
                        : 'text[]';
                    return `${key} = COALESCE((
                        SELECT array_agg(elem) 
                        FROM unnest(${key}) elem 
                        WHERE NOT elem = ANY($${paramIndex}::${arrayType})
                    ), '{}')`;
                case 'set_json':
                    return `${key} = $${paramIndex}::jsonb`;
                case 'merge_json':
                    return `${key} = COALESCE((
                        SELECT jsonb_object_agg(key,
                            CASE
                                WHEN ${key}->key IS NOT NULL AND $${paramIndex}::jsonb->key IS NOT NULL 
                                    AND jsonb_typeof(${key}->key) = 'number' 
                                    AND jsonb_typeof($${paramIndex}::jsonb->key) = 'number' THEN
                                        to_jsonb(GREATEST(0, (${key}->key)::numeric + ($${paramIndex}::jsonb->key)::numeric))
                                WHEN $${paramIndex}::jsonb->key IS NOT NULL THEN
                                    $${paramIndex}::jsonb->key
                                ELSE
                                    ${key}->key
                            END
                        )
                        FROM jsonb_each(COALESCE(${key}, '{}'::jsonb) || $${paramIndex}::jsonb)
                    ), '{}'::jsonb)`;
                default:
                    throw new Error(`Unknown update type: ${type}`);
            };
        })
        .join(', ');

    const values = Object.values(updates).map(update => {
        const value = update.value;
        // For set_json/merge_json, if value is an object, stringify it; if already string, pass as-is
        if ((update.type === 'set_json' || update.type === 'merge_json') && typeof value === 'object' && value !== null) {
            return JSON.stringify(value);
        }
        return value;
    });

    if (userIds === "*") {
        const res = await query(
            `UPDATE users SET ${setStatements} ${condition ? `WHERE ${condition}` : ""}`,
            values
        ) as unknown as { rowCount: number | null; };
        return res?.rowCount ?? 0;
    } else {
        const ids = Array.isArray(userIds) ? userIds : [userIds];
        const res = await query(
            `UPDATE users SET ${setStatements} WHERE id = ANY($1) ${condition ? `AND ${condition}` : ""}`,
            [ids, ...values]
        ) as unknown as { rowCount: number | null; };
        return res?.rowCount ?? 0;
    };
};

export const advanceBossHuntStage = async ({
    guildId,
    stage,
    bossHp,
    memberIds,
    maxStage,
    memberReward,
}: {
    guildId: string;
    stage: number;
    bossHp: [number, number, number, number];
    memberIds: string[];
    maxStage: number;
    memberReward: { coins: number; gems: number; };
}): Promise<boolean> => {
    return withTransaction(async (client) => {
        const advanced = await client.query(
            `UPDATE guilds
             SET treasury = treasury + $2,
                 boss1 = $3,
                 boss2 = $4,
                 boss3 = $5,
                 boss4 = $6,
                 bosshuntstage = bosshuntstage + 1
             WHERE id = $1 AND bosshuntstage = $7`,
            [guildId, stage <= 30 ? stage * 10000 : 0, ...bossHp, stage]
        );

        if (!advanced.rowCount) return false;

        await client.query(
            `UPDATE users
             SET bosshuntrevreceived = bosshuntrevreceived + 1,
                 coins = coins + $3,
                 gems = gems + $4
             WHERE id = ANY($1) AND bosshuntrevreceived < $2`,
            [memberIds, maxStage, memberReward.coins, memberReward.gems]
        );

        return true;
    });
};

export const updateUsersAndCache = async (client: Client, userIds: string | string[] | "*", { updates, condition, evictCache }: {
    updates: UpdateUserOptions,
    condition?: string,
    evictCache?: boolean,
}): Promise<number | undefined> => {
    try {
        const applied = await updateUsers(userIds, updates, condition);
        if (userIds === "*") {
            client.userCache.clear();
        } else if (applied > 0) {
            const ids = Array.isArray(userIds) ? userIds : [userIds];
            if (evictCache || (Array.isArray(userIds) && userIds.length > 20)) {
                for (const id of ids) {
                    client.userCache.delete(id);
                };
            } else {
                for (const id of ids) {
                    const user = client.userCache.get(id);
                    if (user) {
                        const entries = Object.entries(updates);
                        for (const [key, { type, value }] of entries) {
                            if (!(key in user.o)) continue;
                            switch (type) {
                                case 'set':
                                    //@ts-ignore
                                    user.o[key] = value;
                                    break;
                                case 'increment':
                                    //@ts-ignore
                                    user.o[key] = user.o[key] + value;
                                    break;
                                case 'append':
                                    //@ts-ignore
                                    user.o[key]?.push(...(Array.isArray(value) ? value : [value]));
                                    break;
                                case 'append_unique':
                                    //@ts-ignore
                                    user.o[key]?.push(...(Array.isArray(value) ? value : [value]));
                                    //@ts-ignore
                                    user.o[key] = [...new Set(user.o[key])];
                                    break;
                                case 'remove':
                                    if (Array.isArray((user.o as any)[key])) {
                                        const values = Array.isArray(value) ? value : [value];
                                        for (const entry of values) {
                                            const entryIndex = (user.o as any)[key].indexOf(entry);
                                            if (entryIndex !== -1) (user.o as any)[key].splice(entryIndex, 1);
                                        };
                                    };
                                    break;
                                case 'remove_all':
                                    if (Array.isArray((user.o as any)[key])) {
                                        const values = new Set<any>(Array.isArray(value) ? value : [value]);
                                        (user.o as any)[key] = (user.o as any)[key].filter((item: any) => !values.has(item));
                                    };
                                    break;
                                case 'set_json':
                                    //@ts-ignore
                                    user.o[key] = typeof value === 'string' ? JSON.parse(value) : value;
                                    break;
                                case 'merge_json':
                                    //@ts-ignore
                                    const mergeValue = typeof value === 'string' ? JSON.parse(value) : value;
                                    //@ts-ignore
                                    const mergedJson = { ...user.o[key], ...mergeValue };
                                    //@ts-ignore
                                    for (const [k, v] of Object.entries(mergeValue)) {
                                        //@ts-ignore
                                        mergedJson[k] = Math.max(0, (user.o[key][k] ?? 0) + v);
                                    };
                                    //@ts-ignore
                                    user.o[key] = mergedJson;
                                    break;
                            };
                        };
                    };
                };
            };
        };
        return applied;
    } catch (error) {
        console.error(`Error updating users and cache: ${error}`);
        return undefined;
    };
};

export const updateWeapons = async (
    uniqueIds: string | string[] | "*",
    updates: UpdateWeaponOptions
): Promise<void> => {
    const setStatements = Object.entries(updates)
        .map(([key, { type, value }], index) => {
            const paramIndex = index + 2;

            switch (type) {
                case 'set':
                    return `${key} = $${paramIndex}`;
                case 'increment':
                    return `${key} = ${key} + $${paramIndex}`;
                default:
                    throw new Error(`Unknown update type: ${type}`);
            };
        })
        .join(', ');

    const values = Object.values(updates).map(update => update.value);

    if (uniqueIds === "*") {
        await query(
            `UPDATE weapons SET ${setStatements}`,
            values
        );
    } else {
        const ids = Array.isArray(uniqueIds) ? uniqueIds : [uniqueIds];
        await query(
            `UPDATE weapons SET ${setStatements} WHERE uniqueid = ANY($1)`,
            [ids, ...values]
        );
    };
};

export const updateGuilds = async (
    guildIds: string | string[] | "*",
    updates: UpdateGuildOptions,
    condition?: string,
): Promise<number> => {
    const setStatements = Object.entries(updates)
        .map(([key, { type, value }], index) => {
            const paramIndex = index + 2;

            switch (type) {
                case 'set':
                    return `${key} = $${paramIndex}`;
                case 'increment':
                    return `${key} = ${key} + $${paramIndex}`;
                case 'append':
                    return `${key} = array_cat(${key}, $${paramIndex})`;
                case 'append_unique':
                    return `${key} = array(select distinct unnest(array_cat(${key}, $${paramIndex})))`;
                case 'remove':
                    const elemType = Array.isArray(value) && value.length > 0
                        ? typeof value[0] === 'number'
                            ? 'integer'
                            : 'text'
                        : 'text';
                    return `${key} = COALESCE((
                        SELECT array_agg(orig.elem ORDER BY orig.idx)
                        FROM (
                            SELECT elem,
                                ROW_NUMBER() OVER (PARTITION BY elem ORDER BY idx) AS rn,
                                idx
                            FROM unnest(${key}) WITH ORDINALITY AS t(elem, idx)
                        ) AS orig
                        LEFT JOIN (
                            SELECT elem,
                                ROW_NUMBER() OVER (PARTITION BY elem ORDER BY idx) AS rn
                            FROM unnest($${paramIndex}::${elemType}[]) WITH ORDINALITY AS t(elem, idx)
                        ) AS rem
                        ON orig.elem = rem.elem
                        AND orig.rn = rem.rn
                        WHERE rem.elem IS NULL
                    ), '{}')`;
                case 'remove_all':
                    const arrayType = Array.isArray(value) && value.length > 0
                        ? typeof value[0] === 'number'
                            ? 'integer[]'
                            : 'text[]'
                        : 'text[]';
                    return `${key} = COALESCE((
                        SELECT array_agg(elem) 
                        FROM unnest(${key}) elem 
                        WHERE NOT elem = ANY($${paramIndex}::${arrayType})
                    ), '{}')`;
                case 'set_json':
                    return `${key} = $${paramIndex}::jsonb`;
                case 'merge_json':
                    return `${key} = COALESCE((
                        SELECT jsonb_object_agg(key,
                            CASE
                                WHEN ${key}->key IS NOT NULL AND $${paramIndex}::jsonb->key IS NOT NULL 
                                    AND jsonb_typeof(${key}->key) = 'number' 
                                    AND jsonb_typeof($${paramIndex}::jsonb->key) = 'number' THEN
                                        to_jsonb(GREATEST(0, (${key}->key)::numeric + ($${paramIndex}::jsonb->key)::numeric))
                                WHEN $${paramIndex}::jsonb->key IS NOT NULL THEN
                                    $${paramIndex}::jsonb->key
                                ELSE
                                    ${key}->key
                            END
                        )
                        FROM jsonb_each(COALESCE(${key}, '{}'::jsonb) || $${paramIndex}::jsonb)
                    ), '{}'::jsonb)`;
                default:
                    throw new Error(`Unknown update type: ${type}`);
            };
        })
        .join(', ');

    const values = Object.values(updates).map(update => update.value);

    if (guildIds === "*") {
        const res = await query(
            `UPDATE guilds SET ${setStatements} ${condition ? `WHERE ${condition}` : ""}`,
            values
        ) as unknown as { rowCount: number | null; };
        return res?.rowCount ?? 0;
    } else {
        const ids = Array.isArray(guildIds) ? guildIds : [guildIds];
        const res = await query(
            `UPDATE guilds SET ${setStatements} WHERE id = ANY($1) ${condition ? `AND ${condition}` : ""}`,
            [ids, ...values]
        ) as unknown as { rowCount: number | null; };
        return res?.rowCount ?? 0;
    };
};

export const updateParties = async (
    partyIds: string | string[] | "*",
    updates: UpdatePartyOptions,
    condition?: string,
): Promise<void> => {
    const setStatements = Object.entries(updates)
        .map(([key, { type, value }], index) => {
            const paramIndex = index + 2;

            switch (type) {
                case 'set':
                    return `${key} = $${paramIndex}`;
                case 'increment':
                    return `${key} = ${key} + $${paramIndex}`;
                case 'append':
                    return `${key} = array_cat(${key}, $${paramIndex})`;
                case 'append_unique':
                    return `${key} = array(select distinct unnest(array_cat(${key}, $${paramIndex})))`;
                case 'remove':
                    const elemType = Array.isArray(value) && value.length > 0
                        ? typeof value[0] === 'number'
                            ? 'integer'
                            : 'text'
                        : 'text';
                    return `${key} = COALESCE((
                        SELECT array_agg(orig.elem ORDER BY orig.idx)
                        FROM (
                            SELECT elem,
                                ROW_NUMBER() OVER (PARTITION BY elem ORDER BY idx) AS rn,
                                idx
                            FROM unnest(${key}) WITH ORDINALITY AS t(elem, idx)
                        ) AS orig
                        LEFT JOIN (
                            SELECT elem,
                                ROW_NUMBER() OVER (PARTITION BY elem ORDER BY idx) AS rn
                            FROM unnest($${paramIndex}::${elemType}[]) WITH ORDINALITY AS t(elem, idx)
                        ) AS rem
                        ON orig.elem = rem.elem
                        AND orig.rn = rem.rn
                        WHERE rem.elem IS NULL
                    ), '{}')`;
                case 'remove_all':
                    const arrayType = Array.isArray(value) && value.length > 0
                        ? typeof value[0] === 'number'
                            ? 'integer[]'
                            : 'text[]'
                        : 'text[]';
                    return `${key} = COALESCE((
                        SELECT array_agg(elem) 
                        FROM unnest(${key}) elem 
                        WHERE NOT elem = ANY($${paramIndex}::${arrayType})
                    ), '{}')`;
                case 'set_json':
                    return `${key} = $${paramIndex}::jsonb`;
                case 'merge_json':
                    return `${key} = COALESCE((
                        SELECT jsonb_object_agg(key,
                            CASE
                                WHEN ${key}->key IS NOT NULL AND $${paramIndex}::jsonb->key IS NOT NULL 
                                    AND jsonb_typeof(${key}->key) = 'number' 
                                    AND jsonb_typeof($${paramIndex}::jsonb->key) = 'number' THEN
                                        to_jsonb(GREATEST(0, (${key}->key)::numeric + ($${paramIndex}::jsonb->key)::numeric))
                                WHEN $${paramIndex}::jsonb->key IS NOT NULL THEN
                                    $${paramIndex}::jsonb->key
                                ELSE
                                    ${key}->key
                            END
                        )
                        FROM jsonb_each(COALESCE(${key}, '{}'::jsonb) || $${paramIndex}::jsonb)
                    ), '{}'::jsonb)`;
                default:
                    throw new Error(`Unknown update type: ${type}`);
            };
        })
        .join(', ');

    const values = Object.values(updates).map(update => update.value);

    if (partyIds === "*") {
        await query(
            `UPDATE parties SET ${setStatements} ${condition ? `WHERE ${condition}` : ""}`,
            values
        );
    } else {
        const ids = Array.isArray(partyIds) ? partyIds : [partyIds];
        await query(
            `UPDATE parties SET ${setStatements} WHERE id = ANY($1) ${condition ? `AND ${condition}` : ""}`,
            [ids, ...values]
        );
    };
};



export const updateStampedes = async (
    stampedeRowIds: number | number[] | "*",
    updates: UpdateStampedeOptions,
    condition?: string,
): Promise<number> => {
    const setStatements = Object.entries(updates)
        .map(([key, { type, value }], index) => {
            const paramIndex = index + (stampedeRowIds === "*" ? 1 : 2);

            switch (type) {
                case 'set':
                    return `${key} = $${paramIndex}`;
                case 'increment':
                    return `${key} = ${key} + $${paramIndex}`;
                case 'set_json':
                    return `${key} = $${paramIndex}::jsonb`;
                case 'merge_json':
                    return `${key} = COALESCE((
                        SELECT jsonb_object_agg(key,
                            CASE
                                WHEN ${key}->key IS NOT NULL AND $${paramIndex}::jsonb->key IS NOT NULL 
                                    AND jsonb_typeof(${key}->key) = 'number' 
                                    AND jsonb_typeof($${paramIndex}::jsonb->key) = 'number' THEN
                                        to_jsonb(GREATEST(0, (${key}->key)::numeric + ($${paramIndex}::jsonb->key)::numeric))
                                WHEN $${paramIndex}::jsonb->key IS NOT NULL THEN
                                    $${paramIndex}::jsonb->key
                                ELSE
                                    ${key}->key
                            END
                        )
                        FROM jsonb_each(COALESCE(${key}, '{}'::jsonb) || $${paramIndex}::jsonb)
                    ), '{}'::jsonb)`;
                default:
                    throw new Error(`Unknown update type: ${type}`);
            };
        })
        .join(', ');

    const values = Object.values(updates).map(update => update.value);

    if (stampedeRowIds === "*") {
        const res = await query(
            `UPDATE stampedes SET ${setStatements} ${condition ? `WHERE ${condition}` : ""}`,
            values
        ) as unknown as { rowCount: number | null; };
        return res?.rowCount ?? 0;
    } else {
        const ids = Array.isArray(stampedeRowIds) ? stampedeRowIds : [stampedeRowIds];
        const res = await query(
            `UPDATE stampedes SET ${setStatements} WHERE rowid = ANY($1) ${condition ? `AND ${condition}` : ""}`,
            [ids, ...values]
        ) as unknown as { rowCount: number | null; };
        return res?.rowCount ?? 0;
    };
};

export const updateGuildDonationsGuildId = async (guildId: string, newGuildId: string): Promise<void> => {
    await query(`UPDATE guild_donations SET guildid = $1 WHERE guildid = $2`, [newGuildId, guildId]);
};

export const updateRaidsGuildId = async (guildId: string, newGuildId: string): Promise<void> => {
    await query(`UPDATE raids SET guildid = $1 WHERE guildid = $2`, [newGuildId, guildId]);
};

//---------------------------------//
//        WORLD BOSS QUERIES       //
//---------------------------------//

// const BOSS_ID_CHARS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-";

// function generateBossIdPart(len: number): string {
//     let gen = "";
//     for (let i = 0; i < len; i++) gen += BOSS_ID_CHARS[Math.floor(Math.random() * BOSS_ID_CHARS.length)];
//     return gen;
// };

// async function generateWorldBossId(): Promise<string> {
//     let len = 2;
//     for (let attempt = 0; attempt < 100; attempt++) {
//         const gen = generateBossIdPart(len);
//         const exists = await query(`SELECT 1 FROM world_bosses WHERE id = $1`, [gen]) as any[];
//         if (!exists || exists.length === 0) return gen;
//         if (attempt % 10 === 0) len++;
//     }
//     for (let attempt = 0; attempt < 100; attempt++) {
//         const fallback = generateBossIdPart(8);
//         const exists = await query(`SELECT 1 FROM world_bosses WHERE id = $1`, [fallback]) as any[];
//         if (!exists || exists.length === 0) return fallback;
//     }
//     throw new Error("Failed to generate unique world boss ID");
// };

// export const insertWorldBoss = async (summonerId: string, enemyId: number, enemyHp: number, rank: string, expiresAt: Date, visibility: "public" | "private" = "public", posModifier: number = 1, negModifier: number = 1): Promise<WorldBossSchema | undefined> => {
//     const id = await generateWorldBossId();
//     // A user may only ever have one active personal boss
//     const { rows: [boss] } = await query(`INSERT INTO world_bosses (id, summoner_id, enemy_id, enemy_hp, enemy_hpmax, rank_letter, participation, banned_users, visibility, pos_modifier, neg_modifier, expires_at) SELECT $1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb, $9, $10, $11, $12 WHERE NOT EXISTS (SELECT 1 FROM world_bosses WHERE (summoner_id = $2 OR participation ? $2) AND status = 'active' AND expires_at > NOW() AND type <> 'global') RETURNING *`, [id, summonerId, enemyId, enemyHp, enemyHp, rank, JSON.stringify({ [summonerId]: [0, 0, 0, 0] }), '[]', visibility, posModifier, negModifier, expiresAt]) as { rows: WorldBossSchema[]; };
//     if (boss) fixBigintForWorldBoss(boss);
//     return boss;
// };

// export const insertGlobalWorldBoss = async (enemyId: number, enemyHp: number, rank: string, expiresAt: Date, posModifier: number, negModifier: number): Promise<WorldBossSchema | undefined> => {
//     const id = await generateWorldBossId();
//     const { rows: [boss] } = await query(`INSERT INTO world_bosses (id, summoner_id, enemy_id, enemy_hp, enemy_hpmax, rank_letter, participation, banned_users, visibility, type, pos_modifier, neg_modifier, expires_at) VALUES ($1, NULL, $2, $3, $4, $5, '{}'::jsonb, '[]'::jsonb, 'global', 'global', $6, $7, $8) RETURNING *`, [id, enemyId, enemyHp, enemyHp, rank, posModifier, negModifier, expiresAt]) as { rows: WorldBossSchema[]; };
//     if (boss) fixBigintForWorldBoss(boss);
//     return boss;
// };

// export const getGlobalWorldBoss = async (): Promise<WorldBossSchema | undefined> => {
//     const [boss] = await query(`SELECT * FROM world_bosses WHERE type = 'global' AND expires_at > NOW() LIMIT 1`) as WorldBossSchema[];
//     if (boss) fixBigintForWorldBoss(boss);
//     return boss;
// };

// export const deleteGlobalWorldBoss = async (): Promise<void> => {
//     await query(`DELETE FROM world_bosses WHERE type = 'global'`);
// };

// export const getWorldBoss = async (bossId: string): Promise<WorldBossSchema | undefined> => {
//     const [boss] = await query(`SELECT * FROM world_bosses WHERE id = $1`, [bossId]) as WorldBossSchema[];
//     if (boss) fixBigintForWorldBoss(boss);
//     return boss;
// };

// export const getUserWorldBosses = async (userId: string): Promise<WorldBossSchema[]> => {
//     const bosses = await query(`SELECT * FROM world_bosses WHERE expires_at > NOW() AND (summoner_id = $1 OR participation ? $1) ORDER BY created_at ASC`, [userId]) as WorldBossSchema[];
//     bosses.forEach(fixBigintForWorldBoss);
//     return bosses;
// };

// export const changeWorldBossAttempts = async (userId: string, delta: number): Promise<boolean> => {
//     const { rows } = await query(`UPDATE users SET worldboss_attempts = GREATEST(0, LEAST(12, worldboss_attempts + $2)) WHERE id = $1 AND worldboss_attempts + $2 >= 0 RETURNING 1`, [userId, delta]) as { rows: unknown[]; };
//     return rows.length > 0;
// };

// // A user may only ever have one active personal boss
// export const joinWorldBoss = async (bossId: string, userId: string): Promise<boolean> => {
//     const participation = { [userId]: [0, 0, 0, 0] };
//     const result = await query(`UPDATE world_bosses SET participation = participation || $1::jsonb WHERE id = $2 AND status = 'active' AND expires_at > NOW() AND NOT (participation ? $3) AND NOT (banned_users ? $3) AND (summoner_id IS NULL OR summoner_id != $3) AND NOT EXISTS (SELECT 1 FROM world_bosses WHERE (summoner_id = $3 OR participation ? $3) AND status = 'active' AND expires_at > NOW() AND type <> 'global' AND id <> $2)`, [JSON.stringify(participation), bossId, userId]);
//     return ((result as any).rowCount ?? 0) > 0;
// };

// export const updateWorldBossParticipation = async (bossId: string, userId: string, damage: number, roundsDelta: number): Promise<{ enemy_hp: number; status: string } | undefined> => {
//     const participation = {
//         [userId]: [damage, roundsDelta, 0, 1]
//     };

//     const { rows: [result] } = await query(`
//         UPDATE world_bosses
//         SET enemy_hp = GREATEST(enemy_hp - $2, 0),
//             status = CASE WHEN GREATEST(enemy_hp - $2, 0) <= 0 THEN 'defeated' ELSE status END,
//             participation = (
//                 SELECT jsonb_object_agg(
//                     key,
//                     CASE
//                         WHEN participation->key IS NOT NULL AND $3::jsonb->key IS NOT NULL THEN
//                             jsonb_build_array(
//                                 (COALESCE((participation->key->>0)::numeric, 0) + COALESCE(($3::jsonb->key->>0)::numeric, 0)),
//                                 (COALESCE((participation->key->>1)::numeric, 0) + COALESCE(($3::jsonb->key->>1)::numeric, 0)),
//                                 (COALESCE((participation->key->>2)::numeric, 0)),
//                                 (COALESCE((participation->key->>3)::numeric, 0) + COALESCE(($3::jsonb->key->>3)::numeric, 0))
//                             )
//                         WHEN $3::jsonb->key IS NOT NULL THEN
//                             $3::jsonb->key
//                         ELSE
//                             participation->key
//                     END
//                 )
//                 FROM jsonb_each(COALESCE(participation, '{}'::jsonb) || $3::jsonb)
//             )
//         WHERE id = $1 AND status = 'active' AND expires_at > NOW() AND COALESCE((participation->$4->>3)::int, 0) < 3
//         RETURNING enemy_hp, status
//     `, [bossId, damage, participation, userId]) as { rows: { enemy_hp: number; status: string }[]; };

//     if (result) fixBigintForWorldBoss(result as any);
//     return result;
// };

// export const claimWorldBossRewards = async (bossId: string, userId: string): Promise<boolean> => {
//     const path = `{${userId},2}`;
//     const result = await query(`UPDATE world_bosses SET participation = jsonb_set(participation, $1, '1'::jsonb) WHERE id = $2 AND participation->$3->>2 = '0' AND status = 'defeated'`, [path, bossId, userId]);
//     return ((result as any).rowCount ?? 0) > 0;
// };

// export const deleteExpiredWorldBosses = async (): Promise<void> => {
//     await query(`DELETE FROM world_bosses WHERE expires_at <= NOW() AND type != 'global'`);
// };

// export const forfeitWorldBoss = async (bossId: string, userId: string): Promise<void> => {
//     await query(`UPDATE world_bosses SET participation = participation - $2, banned_users = banned_users || jsonb_build_array($2), summoner_id = CASE WHEN summoner_id = $2 THEN NULL ELSE summoner_id END, visibility = CASE WHEN summoner_id = $2 THEN 'public' ELSE visibility END WHERE id = $1 AND status = 'active'`, [bossId, userId]);
// };

// export const forfeitWorldBossRewards = async (bossId: string, userId: string): Promise<void> => {
//     await query(`UPDATE world_bosses SET participation = participation - $2 WHERE id = $1 AND status = 'defeated'`, [bossId, userId]);
// };

// export const toggleWorldBossVisibility = async (bossId: string, summonerId: string): Promise<"public" | "private" | undefined> => {
//     const { rows: [result] } = await query(`UPDATE world_bosses SET visibility = CASE WHEN visibility = 'public' THEN 'private' ELSE 'public' END WHERE id = $1 AND summoner_id = $2 AND status = 'active' RETURNING visibility`, [bossId, summonerId]) as { rows: { visibility: string }[]; };
//     return result?.visibility as "public" | "private" | undefined;
// };

// export const getPublicWorldBosses = async (userId: string): Promise<WorldBossSchema[]> => {
//     const bosses = await query(`SELECT * FROM world_bosses WHERE status = 'active' AND expires_at > NOW() AND (visibility = 'public' OR visibility = 'global') AND (summoner_id IS NULL OR summoner_id != $1) AND NOT (participation ? $1) AND NOT (banned_users ? $1)`, [userId]) as WorldBossSchema[];
//     bosses.forEach(fixBigintForWorldBoss);
//     return bosses;
// };

// export const deleteAllWorldBosses = async (): Promise<number> => {
//     const result = await query(`DELETE FROM world_bosses`);
//     return (result as any).rowCount ?? 0;
// };

// export const inviteToWorldBoss = async (bossId: string, summonerId: string, targetUserId: string): Promise<boolean> => {
//     const participation = { [targetUserId]: [0, 0, 0, 0] };
//     const result = await query(`UPDATE world_bosses SET participation = participation || $1::jsonb WHERE id = $2 AND summoner_id = $3 AND status = 'active' AND expires_at > NOW() AND NOT (participation ? $4) AND NOT (banned_users ? $4) AND NOT EXISTS (SELECT 1 FROM world_bosses WHERE (summoner_id = $4 OR participation ? $4) AND status = 'active' AND expires_at > NOW() AND type <> 'global' AND id <> $2)`, [JSON.stringify(participation), bossId, summonerId, targetUserId]);
//     return ((result as any).rowCount ?? 0) > 0;
// };
