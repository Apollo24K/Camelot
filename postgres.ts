import { Pool, PoolClient } from 'pg';
import dotenv from 'dotenv';
import { measurePoolQuery, withMeasuredClient } from './Modules/databaseTiming';
import { BOSS_BASE_HP, bossMaxHP, legacyStageMultiplier, stageMultiplier } from './Modules/bossHuntScaling';
dotenv.config();

const pool = new Pool({
    user: process.env.PG_USER,
    host: 'localhost',
    database: process.env.PG_DATABASE,
    password: process.env.PG_PASSWORD,
    port: parseInt(process.env.PG_PORT || '5432'),
    max: 20,                          // Maximum pool size
    // idleTimeoutMillis: 30000,      // Close idle clients after 30s
    // connectionTimeoutMillis: 2000, // Return error after 2s if no connection available
    // statement_timeout: 30000,      // Cancel queries after 30 seconds
});

export const query = async (text: string, params?: any[]) => {
    try {
        const res = await measurePoolQuery(pool, () => pool.query(text, params));
        if (text.toUpperCase().startsWith("SELECT")) return res.rows;
        return res;
    } catch (error) {
        console.error(error);
        throw error;
    };
};


async function createTables() {
    // Users table
    await query(`CREATE SEQUENCE IF NOT EXISTS users_rowid_seq`);
    await query(`CREATE TABLE IF NOT EXISTS users (
        rowid BIGINT NOT NULL DEFAULT nextval('users_rowid_seq'::regclass),
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        xp INT DEFAULT 0 NOT NULL,
        coins BIGINT DEFAULT 0 NOT NULL,
        lilies INT DEFAULT 0 NOT NULL,
        season_keys INT DEFAULT 0 NOT NULL,
        favchar INT,
        battlechar INT,
        lootbox INT DEFAULT 0 NOT NULL,
        lastvote TIMESTAMP,
        lastvoteserver TIMESTAMP,
        weeklyclaimed INT DEFAULT 0 NOT NULL,
        dailyclaimed INT DEFAULT 0 NOT NULL,
        dailystreak INT DEFAULT 0 NOT NULL,
        lastdaily TIMESTAMP,
        lastonline TIMESTAMP,
        pullcount INT DEFAULT 0 NOT NULL,
        pullstacks INT DEFAULT 0 NOT NULL,
        pullstacksinterval INT DEFAULT 0 NOT NULL,
        pullstotal INT DEFAULT 0 NOT NULL,
        lastss INT DEFAULT 0 NOT NULL,
        lasts INT DEFAULT 0 NOT NULL,
        premium INT DEFAULT 0 NOT NULL,
        pullresets INT DEFAULT 0 NOT NULL,
        ssshard INT DEFAULT 0 NOT NULL,
        sshard INT DEFAULT 0 NOT NULL,
        ashard INT DEFAULT 0 NOT NULL,
        bshard INT DEFAULT 0 NOT NULL,
        cshard INT DEFAULT 0 NOT NULL,
        dshard INT DEFAULT 0 NOT NULL,
        ssticket INT DEFAULT 0 NOT NULL,
        sticket INT DEFAULT 0 NOT NULL,
        aticket INT DEFAULT 0 NOT NULL,
        bticket INT DEFAULT 0 NOT NULL,
        cticket INT DEFAULT 0 NOT NULL,
        dticket INT DEFAULT 0 NOT NULL,
        votestotal INT DEFAULT 0 NOT NULL,
        arenawins INT DEFAULT 0 NOT NULL,
        arenalosses INT DEFAULT 0 NOT NULL,
        arenastreak INT DEFAULT 0 NOT NULL,
        arenastreakhighest INT DEFAULT 0 NOT NULL,
        animationdelay INT DEFAULT 200 NOT NULL,
        achievements INT[] DEFAULT ARRAY[]::INT[] NOT NULL,
        newbie INT[] DEFAULT ARRAY[]::INT[] NOT NULL,
        lastpull TIMESTAMP,
        pullreminder INT DEFAULT 0 NOT NULL,
        votereminder INT DEFAULT 1 NOT NULL,
        items JSONB DEFAULT '{}' NOT NULL,
        skins INT[] DEFAULT ARRAY[]::INT[] NOT NULL,
        hpbars INT[] DEFAULT ARRAY[]::INT[] NOT NULL,
        hpbar INT,
        eventpts INT DEFAULT 0 NOT NULL,
        eventpts2 INT DEFAULT 0 NOT NULL,
        brbest INT DEFAULT 0 NOT NULL,
        mailbox JSONB[] DEFAULT ARRAY[]::JSONB[] NOT NULL,
        eventrewreceived INT DEFAULT 0 NOT NULL,
        gems BIGINT DEFAULT 0 NOT NULL,
        tutorial INT[] DEFAULT ARRAY[]::INT[] NOT NULL,
        transactions JSONB[] DEFAULT ARRAY[]::JSONB[] NOT NULL,
        dailies JSONB DEFAULT '{}' NOT NULL,
        guild TEXT,
        donatedtotal BIGINT DEFAULT 0 NOT NULL,
        genesispity INT DEFAULT 0 NOT NULL,
        genesisdupepity INT DEFAULT 0 NOT NULL,
        presets JSONB[] DEFAULT ARRAY[]::JSONB[] NOT NULL,
        itemlock TEXT[] DEFAULT ARRAY[]::TEXT[] NOT NULL,
        party TEXT,
        stampedechar INT,
        bosshuntchar INT,
        mailreceived INT DEFAULT 0,
        class INT,
        aboutme TEXT,
        profilecolor TEXT,
        jades BIGINT DEFAULT 0 NOT NULL,
        pass INT DEFAULT 0 NOT NULL,
        passlevel INT DEFAULT 0 NOT NULL,
        freepassclaimed INT DEFAULT 0 NOT NULL,
        premiumpassclaimed INT DEFAULT 0 NOT NULL,
        celebrateclaimed BIGINT DEFAULT 0 NOT NULL,
        expulls INT DEFAULT 0 NOT NULL,
        chestsopened INT DEFAULT 0 NOT NULL,
        lootboxesopened INT DEFAULT 0 NOT NULL,
        ticketsopened INT DEFAULT 0 NOT NULL,
        level INT DEFAULT 1 NOT NULL,
        bank BIGINT DEFAULT -1 NOT NULL,
        charxp BIGINT DEFAULT 0 NOT NULL,
        feedlimit INT DEFAULT 0 NOT NULL,
        findoption INT DEFAULT 1 NOT NULL,
        referred_by TEXT,
        referred_gems INT DEFAULT 0 NOT NULL,
        referrals_claimed INT DEFAULT 0 NOT NULL,
        passpurchaselimit INT DEFAULT 0 NOT NULL,
        expity INT DEFAULT 0 NOT NULL,
        expity_standard INT DEFAULT 0 NOT NULL,
        expity_rateup INT DEFAULT 0 NOT NULL,
        expity_limited INT DEFAULT 0 NOT NULL,
        exguarantee BOOLEAN DEFAULT FALSE NOT NULL,
        exguarantee_rateup BOOLEAN DEFAULT FALSE NOT NULL,
        exguarantee_limited BOOLEAN DEFAULT FALSE NOT NULL,
        exspark_rateup INT DEFAULT 0 NOT NULL,
        exspark_limited INT DEFAULT 0 NOT NULL,
        exspark_rotation_rateup TEXT DEFAULT '' NOT NULL,
        exspark_rotation_limited TEXT DEFAULT '' NOT NULL,
        craze_equipment JSONB DEFAULT '{}' NOT NULL,
        equipment JSONB DEFAULT '{}' NOT NULL,
        trial_equipment JSONB DEFAULT '{}' NOT NULL,
        craze_levels JSONB DEFAULT '{}' NOT NULL,
        shield_slot INT DEFAULT 0 NOT NULL,
        lastguildjoin TIMESTAMP,
        valentine TEXT,
        bosshuntruns INT DEFAULT 0 NOT NULL,
        bosshuntrevreceived INT DEFAULT 0 NOT NULL,
        bosshuntdamage BIGINT DEFAULT 0 NOT NULL,
        monthlyshop JSONB DEFAULT '{}' NOT NULL,
        itemwishlist INT[] DEFAULT ARRAY[]::INT[] NOT NULL,
        stampedeenergy INT DEFAULT 0 NOT NULL,
        background TEXT,
        backgrounds TEXT[] DEFAULT ARRAY[]::TEXT[] NOT NULL,
        charlock INT[] DEFAULT ARRAY[]::INT[] NOT NULL,
        animelock INT[] DEFAULT ARRAY[]::INT[] NOT NULL,
        cow_participation INT,
        cow_chars INT[] DEFAULT ARRAY[]::INT[] NOT NULL,
        cow_timer BIGINT,
        cow_rolled_today INT DEFAULT 0 NOT NULL,
        rankscore BIGINT DEFAULT 0 NOT NULL,
        guild_marks BIGINT DEFAULT 0 NOT NULL,
        created TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        image_credits INT DEFAULT 0 NOT NULL,
        skill_tree JSONB DEFAULT '{}' NOT NULL,
        skill_points INT DEFAULT 0 NOT NULL,
        raid_supports INT[] DEFAULT ARRAY[]::INT[] NOT NULL,
        stamps INT DEFAULT 0 NOT NULL,
        user_settings JSONB DEFAULT '{}' NOT NULL,
        custom_skins JSONB DEFAULT '{}' NOT NULL,
        discovered_via TEXT,

        -- Frostbound Yule event
        yule_chapter INT DEFAULT 0 NOT NULL,
        yule_chapter_failed BOOLEAN DEFAULT FALSE NOT NULL,
        yule_timestamp TIMESTAMP,
        perpetual_fire INT DEFAULT 0 NOT NULL,
        perpetual_fragments INT DEFAULT 0 NOT NULL,

        -- Christmas / Leviathan event
        leviathan_admiration INT DEFAULT 0 NOT NULL,

        -- Characters table columns
        chars INT[] DEFAULT ARRAY[]::INT[] NOT NULL,
        char_ref JSONB DEFAULT '{}' NOT NULL,          -- renamed from 'ref' to avoid conflicts
        char_ascension JSONB DEFAULT '{}' NOT NULL,    -- charId -> dupe-ascension rank
        char_fragmenta JSONB DEFAULT '{}' NOT NULL,    -- charId -> Fragmenta post-refinement level (0-30)
        char_level JSONB DEFAULT '{}' NOT NULL,        -- renamed from 'level' to avoid conflicts
        char_class JSONB DEFAULT '{}' NOT NULL,        -- renamed from 'class' to avoid conflicts
        char_skin JSONB DEFAULT '{}' NOT NULL,         -- renamed from 'skin' to avoid conflicts
        char_equipment JSONB DEFAULT '{}' NOT NULL,    -- renamed from 'equipment' to avoid conflicts

        -- Dungeon table columns
        dungeon_floors JSONB DEFAULT '{"1":0}' NOT NULL,            -- renamed from 'floors' to avoid conflicts
        dungeon_limit INT DEFAULT 0 NOT NULL,                       -- renamed from 'limit' to avoid conflicts
        dungeon_classes INT[] DEFAULT ARRAY[]::INT[] NOT NULL,      -- renamed from 'classes' to avoid conflicts
        dungeon_classlevels JSONB DEFAULT '{}' NOT NULL,            -- renamed from 'classlevels' to avoid conflicts
        dungeon_responsetime TIMESTAMP[] DEFAULT ARRAY[]::TIMESTAMP[] NOT NULL,              -- renamed from 'responsetime' to avoid conflicts
        hidden_dungeon JSONB DEFAULT '{}' NOT NULL,                                         -- hidden dungeon (floors 1-20)
        stampede_responsetime TIMESTAMP[] DEFAULT ARRAY[]::TIMESTAMP[] NOT NULL,             -- renamed from 's_responsetime' to avoid conflicts

        -- Expedition
        expedition_attempts INT DEFAULT 3 NOT NULL,
        expedition_state JSONB DEFAULT '{}'::jsonb NOT NULL
    )`);

    // Servers table
    await query(`CREATE SEQUENCE IF NOT EXISTS servers_rowid_seq`);
    await query(`CREATE TABLE IF NOT EXISTS servers (
        rowid BIGINT NOT NULL DEFAULT nextval('servers_rowid_seq'::regclass),
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        user_ids TEXT[] NOT NULL
    )`);

    // Global bot state (refill markers, one-time migration markers, etc.)
    await query(`CREATE TABLE IF NOT EXISTS bot_state (
        key TEXT PRIMARY KEY NOT NULL,
        value BIGINT NOT NULL
    )`);

    // Weapons table
    await query(`CREATE SEQUENCE IF NOT EXISTS weapons_rowid_seq`);
    await query(`CREATE TABLE IF NOT EXISTS weapons (
        rowid BIGINT NOT NULL DEFAULT nextval('weapons_rowid_seq'::regclass),
        id TEXT NOT NULL,
        itemid INT NOT NULL,
        uniqueid TEXT PRIMARY KEY NOT NULL,
        level INT DEFAULT 0 NOT NULL,
        ascension INT DEFAULT 0 NOT NULL,
        character INT,
        item_type TEXT NOT NULL
    )`);

    // Guilds table
    await query(`CREATE SEQUENCE IF NOT EXISTS guilds_rowid_seq`);
    await query(`CREATE TABLE IF NOT EXISTS guilds (
        rowid BIGINT NOT NULL DEFAULT nextval('guilds_rowid_seq'::regclass),
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        description TEXT DEFAULT '' NOT NULL,
        color TEXT,
        level INT DEFAULT 1 NOT NULL,
        icon TEXT,
        banner TEXT,
        treasury BIGINT DEFAULT 0,
        treasury_gems BIGINT DEFAULT 0,
        tax INT DEFAULT 10 NOT NULL,
        canjoin INT DEFAULT 1 NOT NULL,
        tokens INT DEFAULT 1 NOT NULL,
        membercap INT DEFAULT 0 NOT NULL,
        xpbuff INT DEFAULT 0 NOT NULL,
        lootbuff INT DEFAULT 0 NOT NULL,
        cdreduction INT DEFAULT 0 NOT NULL,
        atkbuff INT DEFAULT 0 NOT NULL,
        hpbuff INT DEFAULT 0 NOT NULL,
        defbuff INT DEFAULT 0 NOT NULL,
        master TEXT NOT NULL,
        elders TEXT[] DEFAULT ARRAY[]::TEXT[] NOT NULL,
        members TEXT[] DEFAULT ARRAY[]::TEXT[] NOT NULL,
        banned TEXT[] DEFAULT ARRAY[]::TEXT[] NOT NULL,

        eventpoints INT DEFAULT 0 NOT NULL,
        bosshuntstage INT DEFAULT 1 NOT NULL,
        boss1 BIGINT DEFAULT 138688 NOT NULL,
        boss2 BIGINT DEFAULT 185086 NOT NULL,
        boss3 BIGINT DEFAULT 133892 NOT NULL,
        boss4 BIGINT DEFAULT 164604 NOT NULL,
        
        lastlevelup TIMESTAMP,

        raidid INT,
        raid_distribute_equally BOOLEAN DEFAULT FALSE NOT NULL
    )`);

    // Guild donations table
    await query(`CREATE SEQUENCE IF NOT EXISTS guild_donations_rowid_seq`);
    await query(`CREATE TABLE IF NOT EXISTS guild_donations (
        rowid BIGINT NOT NULL DEFAULT nextval('guild_donations_rowid_seq'::regclass),
        userid TEXT NOT NULL,
        guildid TEXT NOT NULL,
        week INT NOT NULL,
        type TEXT NOT NULL,
        amount BIGINT DEFAULT 0 NOT NULL
    )`);

    // Stampedes table
    await query(`CREATE SEQUENCE IF NOT EXISTS stampedes_rowid_seq`);
    await query(`CREATE TABLE IF NOT EXISTS stampedes (
        rowid BIGINT NOT NULL DEFAULT nextval('stampedes_rowid_seq'::regclass),
        type INT DEFAULT 0 NOT NULL,
        bosshp BIGINT NOT NULL,
        bosshpmax BIGINT NOT NULL,
        generalhp BIGINT NOT NULL,
        generalhpmax BIGINT NOT NULL,
        generalstotal INT NOT NULL,
        generalsleft INT NOT NULL,
        monsterstotal INT NOT NULL,
        monstersleft INT NOT NULL,
        participation JSONB DEFAULT '{}' NOT NULL,
        kingphaseends TIMESTAMPTZ,
        kingdamage JSONB DEFAULT '{}'::jsonb NOT NULL,
        kingattempts JSONB DEFAULT '{}'::jsonb NOT NULL,
        rewardssent BOOLEAN DEFAULT FALSE NOT NULL
    )`);

    // Parties table
    await query(`CREATE SEQUENCE IF NOT EXISTS parties_rowid_seq`);
    await query(`CREATE TABLE IF NOT EXISTS parties (
        rowid BIGINT NOT NULL DEFAULT nextval('parties_rowid_seq'::regclass),
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        description TEXT DEFAULT '' NOT NULL,
        color TEXT,
        icon TEXT,
        banner TEXT,
        members TEXT[] DEFAULT ARRAY[]::TEXT[] NOT NULL,
        created TIMESTAMP
    )`);

    // Trades table
    await query(`CREATE SEQUENCE IF NOT EXISTS trades_rowid_seq`);
    await query(`CREATE TABLE IF NOT EXISTS trades (
        rowid BIGINT NOT NULL DEFAULT nextval('trades_rowid_seq'::regclass),
        id TEXT NOT NULL,
        receiver TEXT NOT NULL,
        type TEXT NOT NULL,
        sent BIGINT NOT NULL,
        sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);

    // FAQ table
    await query(`CREATE SEQUENCE IF NOT EXISTS faq_rowid_seq`);
    await query(`CREATE TABLE IF NOT EXISTS faq (
        rowid BIGINT NOT NULL DEFAULT nextval('faq_rowid_seq'::regclass),
        id TEXT NOT NULL,
        name TEXT NOT NULL,
        body TEXT NOT NULL,
        created TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);

    // Raids table
    await query(`CREATE SEQUENCE IF NOT EXISTS raids_rowid_seq`);
    await query(`CREATE TABLE IF NOT EXISTS raids (
        rowid BIGINT NOT NULL DEFAULT nextval('raids_rowid_seq'::regclass),
        guildid TEXT NOT NULL,
        raidid INT NOT NULL,
        rank_letter TEXT NOT NULL DEFAULT 'A+',
        enemy_hp BIGINT NOT NULL,
        enemy_hpmax BIGINT NOT NULL,
        participation JSONB DEFAULT '{}' NOT NULL,
        start_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        end_date TIMESTAMP
    )`);

    // Characters table
    await query(`CREATE TABLE IF NOT EXISTS characters (
        rowid BIGSERIAL PRIMARY KEY,
        id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
        charid INT NOT NULL,
        print INT NOT NULL,
        rarity INT NOT NULL, -- { D: 0, C: 1, B: 2, A: 3, S: 4, SS: 5, EX: 6, VIP: 7 }
        is_tradeable BOOLEAN DEFAULT TRUE NOT NULL,

        CONSTRAINT unique_charid_print UNIQUE(charid, print)
    )`);

    // Auctions table
    await query(`CREATE TABLE IF NOT EXISTS auctions (
        rowid BIGSERIAL PRIMARY KEY,
        type TEXT NOT NULL, -- "char"
        itemid INT NOT NULL, -- currently only character ID
        print INT, -- only for VIP characters
        
        starts_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        ends_at TIMESTAMP
    )`);

    // Auction bids table
    await query(`CREATE TABLE IF NOT EXISTS auction_bids (
        rowid BIGSERIAL PRIMARY KEY,
        auctionid BIGINT NOT NULL REFERENCES auctions(rowid) ON DELETE CASCADE ON UPDATE CASCADE,
        userid TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
        amount BIGINT NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

        CONSTRAINT unique_auctionid_userid UNIQUE(auctionid, userid)
    )`);

    // Forum thread locks table
    await query(`CREATE TABLE IF NOT EXISTS forum_thread_locks (
        thread_id TEXT PRIMARY KEY NOT NULL,
        unlock_at TIMESTAMPTZ NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW()
    )`);

    // // World Bosses table
    // await query(`CREATE SEQUENCE IF NOT EXISTS world_bosses_rowid_seq`);
    // await query(`CREATE TABLE IF NOT EXISTS world_bosses (
    //     rowid BIGINT NOT NULL DEFAULT nextval('world_bosses_rowid_seq'::regclass),
    //     id TEXT UNIQUE NOT NULL,
    //     summoner_id TEXT,
    //     enemy_id INT NOT NULL,
    //     enemy_hp BIGINT NOT NULL,
    //     enemy_hpmax BIGINT NOT NULL,
    //     rank_letter TEXT NOT NULL DEFAULT 'A+',
    //     participation JSONB DEFAULT '{}' NOT NULL,
    //     banned_users JSONB DEFAULT '[]' NOT NULL,
    //     status TEXT DEFAULT 'active' NOT NULL,
    //     visibility TEXT DEFAULT 'public' NOT NULL,
    //     type TEXT DEFAULT 'personal' NOT NULL,
    //     pos_modifier INT DEFAULT 1 NOT NULL,
    //     neg_modifier INT DEFAULT 1 NOT NULL,
    //     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    //     expires_at TIMESTAMP NOT NULL
    // )`);

};

async function createIndexes() {
    // Create indexes for frequently accessed columns
    await query(`CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_id ON users(id)`);
    await query(`CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_rowid ON users(rowid)`);
    await query(`CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_party ON users(party)`);
    await query(`CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_pullcount ON users(pullcount) WHERE pullcount > 0`);
    await query(`CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_lastpull ON users(lastpull) WHERE lastpull IS NOT NULL`);
    await query(`CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_premium ON users(premium)`);
    await query(`CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_battlechar ON users(battlechar) WHERE battlechar IS NOT NULL`);
    await query(`CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_battlechar_rowid ON users(rowid, battlechar) WHERE battlechar IS NOT NULL`);
    await query(`CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_stampedeenergy ON users(stampedeenergy)`);
    await query(`CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_servers_id ON servers(id)`);
    await query(`CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_weapons_id ON weapons(id)`);
    await query(`CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_guild_donations_userid ON guild_donations(userid)`);
    await query(`CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_guild_donations_guildid ON guild_donations(guildid)`);
    await query(`CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_trades_receiver ON trades(receiver)`);
    await query(`CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_characters_owner_charid ON characters(id, charid)`);
    // await query(`CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_world_bosses_status_expires ON world_bosses(status, expires_at)`);
    // await query(`CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_world_bosses_summoner ON world_bosses(summoner_id, status)`);
    // await query(`CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_world_bosses_expires ON world_bosses(expires_at)`);
    // await query(`ALTER TABLE world_bosses ADD COLUMN IF NOT EXISTS visibility TEXT DEFAULT 'public' NOT NULL`);
    // await query(`ALTER TABLE world_bosses ALTER COLUMN summoner_id DROP NOT NULL`);
    // await query(`ALTER TABLE world_bosses ADD COLUMN IF NOT EXISTS banned_users JSONB DEFAULT '[]' NOT NULL`);
    // await query(`ALTER TABLE world_bosses ADD COLUMN IF NOT EXISTS type TEXT DEFAULT 'personal' NOT NULL`);
    // await query(`ALTER TABLE world_bosses ADD COLUMN IF NOT EXISTS pos_modifier INT DEFAULT 1 NOT NULL`);
    // await query(`ALTER TABLE world_bosses ADD COLUMN IF NOT EXISTS neg_modifier INT DEFAULT 1 NOT NULL`);
};

export const withTransaction = async <T>(callback: (client: PoolClient) => Promise<T>): Promise<T> => {
    return withMeasuredClient(pool, async client => {
        try {
            await client.query('BEGIN');
            const result = await callback(client);
            await client.query('COMMIT');
            return result;
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        };
    });
};

async function createTriggerWeaponUniqueId() {
    // Create a function to generate random strings
    await query(`
        CREATE OR REPLACE FUNCTION generate_random_string(length INT) RETURNS TEXT AS $$
        DECLARE
            chars TEXT := '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
            result TEXT := '';
            i INT;
        BEGIN
            FOR i IN 1..length LOOP
                result := result || substr(chars, floor(random() * length(chars) + 1)::integer, 1);
            END LOOP;
            RETURN result;
        END;
        $$ LANGUAGE plpgsql;
    `);

    // Create a function for the trigger
    await query(`
        CREATE OR REPLACE FUNCTION generate_weapon_uniqueid()
        RETURNS TRIGGER AS $$
        DECLARE
            gen TEXT;
            full_id TEXT;
            len INT := 2;
            max_attempts INT := 100;
            attempt INT := 0;
        BEGIN
            LOOP
                gen := generate_random_string(len);
                full_id := gen || ':' || NEW.id;
                
                -- Check if the generated ID exists
                IF NOT EXISTS (SELECT 1 FROM weapons WHERE uniqueid = full_id) THEN
                    NEW.uniqueid := full_id;
                    RETURN NEW;
                END IF;
                
                attempt := attempt + 1;
                
                -- Increase length after some attempts
                IF attempt % 10 = 0 THEN
                    len := len + 1;
                END IF;
                
                -- Prevent infinite loops
                IF attempt >= max_attempts THEN
                    RAISE EXCEPTION 'Could not generate unique ID after % attempts', max_attempts;
                END IF;
            END LOOP;
        END;
        $$ LANGUAGE plpgsql;
    `);

    // Create the trigger
    await query(`
        DROP TRIGGER IF EXISTS weapon_uniqueid_trigger ON weapons;
        CREATE TRIGGER weapon_uniqueid_trigger
        BEFORE INSERT ON weapons
        FOR EACH ROW
        WHEN (NEW.uniqueid IS NULL)
        EXECUTE FUNCTION generate_weapon_uniqueid();
    `);
};

async function createTriggerGuildId() {
    // Create a function for the guild ID trigger
    await query(`
        CREATE OR REPLACE FUNCTION generate_guild_id()
        RETURNS TRIGGER AS $$
        DECLARE
            gen TEXT;
            len INT := 5;  -- Default length of 5 characters
            max_attempts INT := 100;
            attempt INT := 0;
        BEGIN
            LOOP
                gen := generate_random_string(len);
                
                -- Check if the generated ID exists
                IF NOT EXISTS (SELECT 1 FROM guilds WHERE id = gen) THEN
                    NEW.id := gen;
                    RETURN NEW;
                END IF;
                
                attempt := attempt + 1;
                
                -- Increase length after some attempts
                IF attempt % 10 = 0 THEN
                    len := len + 1;
                END IF;
                
                -- Prevent infinite loops
                IF attempt >= max_attempts THEN
                    RAISE EXCEPTION 'Could not generate unique guild ID after % attempts', max_attempts;
                END IF;
            END LOOP;
        END;
        $$ LANGUAGE plpgsql;
    `);

    // Create the trigger
    await query(`
        DROP TRIGGER IF EXISTS guild_id_trigger ON guilds;
        CREATE TRIGGER guild_id_trigger
        BEFORE INSERT ON guilds
        FOR EACH ROW
        WHEN (NEW.id IS NULL)
        EXECUTE FUNCTION generate_guild_id();
    `);
};

// ... existing code ...

async function createTriggerPartyId() {
    // Create a function for the party ID trigger
    await query(`
        CREATE OR REPLACE FUNCTION generate_party_id()
        RETURNS TRIGGER AS $$
        DECLARE
            gen TEXT;
            len INT := 5;  -- Default length of 5 characters
            max_attempts INT := 100;
            attempt INT := 0;
        BEGIN
            LOOP
                gen := generate_random_string(len);
                
                -- Check if the generated ID exists
                IF NOT EXISTS (SELECT 1 FROM parties WHERE id = gen) THEN
                    NEW.id := gen;
                    RETURN NEW;
                END IF;
                
                attempt := attempt + 1;
                
                -- Increase length after some attempts
                IF attempt % 10 = 0 THEN
                    len := len + 1;
                END IF;
                
                -- Prevent infinite loops
                IF attempt >= max_attempts THEN
                    RAISE EXCEPTION 'Could not generate unique party ID after % attempts', max_attempts;
                END IF;
            END LOOP;
        END;
        $$ LANGUAGE plpgsql;
    `);

    // Create the trigger
    await query(`
        DROP TRIGGER IF EXISTS party_id_trigger ON parties;
        CREATE TRIGGER party_id_trigger
        BEFORE INSERT ON parties
        FOR EACH ROW
        WHEN (NEW.id IS NULL)
        EXECUTE FUNCTION generate_party_id();
    `);
};

async function createCharacterPrintTrigger() {
    await query(`-- Create trigger function to automatically set print value
    CREATE OR REPLACE FUNCTION set_character_print_value()
    RETURNS TRIGGER AS $$
    DECLARE
        next_print INT;
    BEGIN
        -- Find the smallest missing print value for the given charid
        SELECT MIN(a.print + 1) 
        INTO next_print
        FROM (
            SELECT t1.print
            FROM characters t1
            LEFT JOIN characters t2 ON t1.charid = t2.charid AND t1.print = t2.print - 1
            WHERE t1.charid = NEW.charid AND t2.print IS NULL
        ) a;

        -- If no missing print value found, set it to the max print + 1 for the given charid
        IF next_print IS NULL THEN
            SELECT COALESCE(MAX(print), 0) + 1 INTO next_print FROM characters WHERE charid = NEW.charid;
        END IF;

        -- Set the new print value
        NEW.print := next_print;
        RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
    `);

    // Create the trigger
    await query(`
        DROP TRIGGER IF EXISTS set_character_print_value_trigger ON characters;
        CREATE TRIGGER set_character_print_value_trigger
        BEFORE INSERT ON characters
        FOR EACH ROW EXECUTE FUNCTION set_character_print_value()
    `);
};

async function createTriggers() {
    await createTriggerWeaponUniqueId();
    await createTriggerGuildId();
    await createTriggerPartyId();
    await createCharacterPrintTrigger();
};

async function alterTables() {
    // Example:
    await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS phantasmagoria_supports INT[] DEFAULT ARRAY[]::INT[] NOT NULL;');
    await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS phantasmagoria_boss_data JSONB DEFAULT \'{}\'::jsonb NOT NULL;');
    await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS phantasmagoria_selected_boss INT DEFAULT 0 NOT NULL;');
    await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS echo INT DEFAULT 0 NOT NULL');
    await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS chestsopened INT DEFAULT 0 NOT NULL');
    await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS lootboxesopened INT DEFAULT 0 NOT NULL');
    await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS ticketsopened INT DEFAULT 0 NOT NULL');
    // Legacy Phantasm damage columns predate `phantasmagoria_boss_data`. Phantasm records are
    // event-scoped and cleared via `/admin reset phantasmagoria`, so there is nothing to migrate.
    // Drop them so stale values can't be resurrected into the ranking on startup.
    await query('ALTER TABLE users DROP COLUMN IF EXISTS phantasmagoria_best_damage;');
    await query('ALTER TABLE users DROP COLUMN IF EXISTS phantasmagoria_best_phases;');
    await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS echo_purchases JSONB DEFAULT \'{}\' NOT NULL');
    await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS phantasmagoria_strategy INT DEFAULT 0 NOT NULL');
    await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS phantasmagoria_class INT DEFAULT NULL');
    await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS phantasmagoria_equipment JSONB DEFAULT \'{}\'::jsonb NOT NULL');
    await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS phantasm_event_quests INT[] DEFAULT ARRAY[]::INT[] NOT NULL');
    await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS leviathan_admiration INT DEFAULT 0 NOT NULL');
    await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS hidden_dungeon JSONB DEFAULT \'{}\' NOT NULL');
    await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS newbie INT[] DEFAULT ARRAY[]::INT[] NOT NULL;');
    await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS bosshuntchar INT;');
    await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS bosshuntchanged BIGINT DEFAULT 0 NOT NULL;');
    await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS bosshuntdamage BIGINT DEFAULT 0 NOT NULL;');
    // Button-response animation delay now defaults to 200ms (was 1200ms). Set the column default so
    // new users inherit it, then backfill existing rows once. The marker keeps this from
    // overriding anyone who deliberately picks 1200 via /delay later.
    await query('ALTER TABLE users ALTER COLUMN animationdelay SET DEFAULT 200;');
    await query(`
        WITH marker AS (
            INSERT INTO bot_state(key, value)
            VALUES ('animation_delay_200_migrated', 1)
            ON CONFLICT (key) DO NOTHING
            RETURNING key
        )
        UPDATE users
        SET animationdelay = 200
        WHERE EXISTS (SELECT 1 FROM marker)
            AND animationdelay = 1200
    `);
    await query('ALTER TABLE guilds ALTER COLUMN boss1 SET DEFAULT 138688');
    await query('ALTER TABLE guilds ALTER COLUMN boss2 SET DEFAULT 185086');
    await query('ALTER TABLE guilds ALTER COLUMN boss3 SET DEFAULT 133892');
    await query('ALTER TABLE guilds ALTER COLUMN boss4 SET DEFAULT 164604');
    await query(`DO $$
    BEGIN
        IF NOT EXISTS (SELECT 1 FROM bot_state WHERE key = 'boss_stage1_hp_migrated') THEN
            INSERT INTO bot_state(key, value) VALUES ('boss_stage1_hp_migrated', 1) ON CONFLICT (key) DO NOTHING;
            IF FOUND THEN
                UPDATE guilds
                SET boss1 = ROUND(boss1 * 1.1)::bigint,
                    boss2 = ROUND(boss2 * 1.1)::bigint,
                    boss3 = ROUND(boss3 * 1.1)::bigint,
                    boss4 = ROUND(boss4 * 1.1)::bigint
                WHERE bosshuntstage = 1;
            END IF;
        END IF;
    END$$;`);
    // Boss Hunt curve rework: stages 26-30 were spawned with the old cap-30 curve, whose
    // multipliers are far above the current curve. Rescale those rows once so stored HP matches
    // the max the new curve displays, keeping the fraction of HP the guild had already removed.
    // Rows that already fit the current curve, and defeated bosses, are left untouched. Stages
    // above 30 never held legacy data (the old cap was 30).
    await withTransaction(async (client) => {
        const alreadyMigrated = await client.query(`SELECT 1 FROM bot_state WHERE key = 'boss_hp_scaling_v2_migrated' LIMIT 1`);
        if (alreadyMigrated.rowCount) return;

        for (let stage = 26; stage <= 30; stage++) {
            const maxHp = BOSS_BASE_HP.map((baseHp) => bossMaxHP(baseHp, stage));
            const ratio = stageMultiplier(stage) / legacyStageMultiplier(stage);
            await client.query(
                `UPDATE guilds
                 SET boss1 = CASE WHEN boss1 > $1 THEN GREATEST(1::bigint, ROUND(boss1::numeric * $5::numeric)::bigint) ELSE boss1 END,
                     boss2 = CASE WHEN boss2 > $2 THEN GREATEST(1::bigint, ROUND(boss2::numeric * $5::numeric)::bigint) ELSE boss2 END,
                     boss3 = CASE WHEN boss3 > $3 THEN GREATEST(1::bigint, ROUND(boss3::numeric * $5::numeric)::bigint) ELSE boss3 END,
                     boss4 = CASE WHEN boss4 > $4 THEN GREATEST(1::bigint, ROUND(boss4::numeric * $5::numeric)::bigint) ELSE boss4 END
                 WHERE bosshuntstage = $6`,
                [...maxHp, ratio, stage]
            );
        }

        await client.query(`INSERT INTO bot_state(key, value) VALUES ('boss_hp_scaling_v2_migrated', 1) ON CONFLICT (key) DO NOTHING`);
    });
    await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS char_ascension JSONB DEFAULT '{}' NOT NULL`);
    await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS char_fragmenta JSONB DEFAULT '{}' NOT NULL`);
    await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS expedition_state JSONB DEFAULT '{}'::jsonb NOT NULL`);
    await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS expedition_attempts INT DEFAULT 3 NOT NULL`);
    await query(`ALTER TABLE stampedes ADD COLUMN IF NOT EXISTS kingphaseends TIMESTAMPTZ`);
    await query(`ALTER TABLE stampedes ADD COLUMN IF NOT EXISTS kingdamage JSONB DEFAULT '{}'::jsonb NOT NULL`);
    await query(`ALTER TABLE stampedes ADD COLUMN IF NOT EXISTS kingattempts JSONB DEFAULT '{}'::jsonb NOT NULL`);
    await query(`ALTER TABLE stampedes ADD COLUMN IF NOT EXISTS rewardssent BOOLEAN DEFAULT FALSE NOT NULL`);
    // One-time backfill: rows that existed before the King-phase rework belong to
    // finished events and were already handled by the old flow. Participation
    // alone does not prove that an event is historical, so require a newer event
    // with participation before marking a row settled. This protects the live
    // event even when an empty future-event row has already been created.
    await query(`
        WITH marker AS (
            INSERT INTO bot_state(key, value)
            VALUES ('stampede_legacy_rewards_backfill', 1)
            ON CONFLICT (key) DO NOTHING
            RETURNING key
        )
        UPDATE stampedes
        SET rewardssent = TRUE
        WHERE EXISTS (SELECT 1 FROM marker)
            AND participation IS NOT NULL
            AND participation <> '{}'::jsonb
            AND EXISTS (
                SELECT 1 FROM stampedes newer
                WHERE newer.rowid > stampedes.rowid
                    AND newer.participation IS NOT NULL
                    AND newer.participation <> '{}'::jsonb
            )
    `);
    await query(`CREATE UNIQUE INDEX IF NOT EXISTS idx_stampedes_rowid ON stampedes(rowid)`);

    // EX banner rework: pity is now tracked per banner, and a separate flag remembers that the
    // next EX is owed to the on-banner character. The data migration has to run only once, so it's
    // keyed off the column not existing yet rather than being replayed on every boot.
    await query(`DO $$
    BEGIN
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'expity_standard') THEN
            ALTER TABLE users ADD COLUMN IF NOT EXISTS expity_standard INT DEFAULT 0 NOT NULL;
            ALTER TABLE users ADD COLUMN IF NOT EXISTS expity_rateup INT DEFAULT 0 NOT NULL;
            ALTER TABLE users ADD COLUMN IF NOT EXISTS expity_limited INT DEFAULT 0 NOT NULL;
            ALTER TABLE users ADD COLUMN IF NOT EXISTS exguarantee BOOLEAN DEFAULT FALSE NOT NULL;
            -- Carry the old single counter (cap 24) into the limited banner pity (cap 80),
            -- preserving the proportion of progress. Capped at 79 so nobody lands on an
            -- immediately-firing pity.
            UPDATE users SET expity_limited = LEAST(79, ROUND(expity / 24.0 * 80)::int) WHERE expity > 0;
        END IF;
    END$$;`);

    // The on-banner guarantee is now tracked per featured banner instead of a single shared
    // exguarantee. The Standard banner has no on-banner character, so it has no guarantee. Guarded
    // on the new Rate-up column so it runs exactly once, and backfills any outstanding guarantee.
    await query(`DO $$
    BEGIN
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'exguarantee_rateup') THEN
            ALTER TABLE users ADD COLUMN IF NOT EXISTS exguarantee_rateup BOOLEAN DEFAULT FALSE NOT NULL;
            ALTER TABLE users ADD COLUMN IF NOT EXISTS exguarantee_limited BOOLEAN DEFAULT FALSE NOT NULL;
            UPDATE users SET exguarantee_rateup = exguarantee, exguarantee_limited = exguarantee WHERE exguarantee = TRUE;
        END IF;
    END$$;`);
    // EX banner 120-pull milestone: the Rate-up and Event banners each track a pull counter for
    // the current rotation, plus the rotation it belongs to so a new rotation starts from zero.
    await query(`DO $$
    BEGIN
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'exspark_rateup') THEN
            ALTER TABLE users ADD COLUMN IF NOT EXISTS exspark_rateup INT DEFAULT 0 NOT NULL;
            ALTER TABLE users ADD COLUMN IF NOT EXISTS exspark_limited INT DEFAULT 0 NOT NULL;
            ALTER TABLE users ADD COLUMN IF NOT EXISTS exspark_rotation_rateup TEXT DEFAULT '' NOT NULL;
            ALTER TABLE users ADD COLUMN IF NOT EXISTS exspark_rotation_limited TEXT DEFAULT '' NOT NULL;
        END IF;
    END$$;`);

    // await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS worldboss_attempts INT DEFAULT 12 NOT NULL');
    // await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS coins INT DEFAULT 0 NOT NULL');

    // add genesisdupepity INT DEFAULT 0 NOT NULL,
    // await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS genesisdupepity INT DEFAULT 0 NOT NULL');
    // await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS user_settings JSONB DEFAULT '{}' NOT NULL`);

    // New with seasonal shop update
    // await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS lastonline TIMESTAMP;');
    // await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS season_keys INT DEFAULT 0 NOT NULL;');
    // await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS hpbars INT[] DEFAULT ARRAY[]::INT[] NOT NULL;');
    // await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS hpbar INT;');

    // await query('ALTER TABLE guilds ADD COLUMN IF NOT EXISTS raid_distribute_equally BOOLEAN DEFAULT FALSE NOT NULL;');

    // await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS arenastreak INT DEFAULT 0 NOT NULL');
    // await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS arenastreakhighest INT DEFAULT 0 NOT NULL');

    // await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS discovered_via TEXT;');

    // await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS lastvoteserver TIMESTAMP;');
    // await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS custom_skins JSONB DEFAULT '{}' NOT NULL;`);

    // // Frostbound Yule event
    // await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS yule_chapter INT DEFAULT 0 NOT NULL;');
    // await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS yule_chapter_failed BOOLEAN DEFAULT FALSE NOT NULL;');
    // await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS yule_timestamp TIMESTAMP;');
    // await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS perpetual_fire INT DEFAULT 0 NOT NULL;');
    // await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS perpetual_fragments INT DEFAULT 0 NOT NULL;');



    // await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS image_credits INT DEFAULT 0 NOT NULL');
    // await query("ALTER TABLE users ADD COLUMN IF NOT EXISTS skill_tree JSONB DEFAULT '{}' NOT NULL");
    // await query("ALTER TABLE users ADD COLUMN IF NOT EXISTS skill_points INT DEFAULT 0 NOT NULL");
    // await query("ALTER TABLE guilds ADD COLUMN IF NOT EXISTS atkbuff INT DEFAULT 0 NOT NULL");
    // await query("ALTER TABLE guilds ADD COLUMN IF NOT EXISTS hpbuff INT DEFAULT 0 NOT NULL");
    // await query("ALTER TABLE guilds ADD COLUMN IF NOT EXISTS defbuff INT DEFAULT 0 NOT NULL");
};

async function dropTables() {
    // await query('DROP TABLE IF EXISTS users CASCADE');
    // await query('DROP TABLE IF EXISTS servers CASCADE');
    // await query('DROP TABLE IF EXISTS characters CASCADE');
    // await query('DROP TABLE IF EXISTS dungeon CASCADE');
    // await query('DROP TABLE IF EXISTS weapons CASCADE');
    // await query('DROP TABLE IF EXISTS guilds CASCADE');
    // await query('DROP TABLE IF EXISTS guild_donations CASCADE');
    // await query('DROP TABLE IF EXISTS stampedes CASCADE');
    // await query('DROP TABLE IF EXISTS parties CASCADE');
    // await query('DROP TABLE IF EXISTS trades CASCADE');
    // await query('DROP TABLE IF EXISTS faq CASCADE');
    // await query('DROP TABLE IF EXISTS raids CASCADE');
};

//* Start migration
// import { migrateData } from './migration';
async function resetDatabase(migrate: boolean = false) {
    // await dropTables();
    // console.log('Dropped tables');
    // await createTables();
    // console.log('Created tables');
    // await createIndexes();
    // console.log('Created indexes');
    // await alterTables();
    // console.log('Altered tables');
    // await createTriggers();
    // console.log('Created triggers');
    // if (migrate) await migrateData().catch(console.error);
    // console.log('Migrated data');
};

// Self-executing async function to initialize database
(async () => {
    try {
        await createTables();
        await createIndexes();
        await alterTables();
        await createTriggers();

        const [{ size }] = await query(`SELECT pg_size_pretty(pg_database_size(current_database())) AS size;`) as [{ size: string; }];

        console.log(`Database initialization complete (db size: ${size})`);
    } catch (error) {
        console.error('Database initialization failed:', error);
    };
})();
