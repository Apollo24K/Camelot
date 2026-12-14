import fs from 'fs';
import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType, AttachmentBuilder, User, ContainerBuilder, MessageFlags } from "discord.js";
import { characters } from "../Modules/chars";
import { collectComponentUpdates, deferButtonUpdate } from "../Modules/buttonInteractions";
import { classLevelToXP, rarityColor, search, searchItem, showPage, userLevel } from "../Modules/functions";
import { OfferRow, PageRow, activeAuctions, auctionChannelId, cowSettings } from "../Modules/components";
import { requestVerification, dungeonTempBan } from "../Modules/components";
import { armorInfo, entryInfo, /*gadgetInfo,*/ items, ringInfo, weaponInfo } from "../Modules/items";
import { AuctionSchema, CharacterSchema, SlashCommand, UserSchema } from '../types';
import { countGenericItemsByItemId, countWeaponsByItemId, deleteCharacter, deleteGenericItemsByItemIdProper, deleteWeapon, deleteWeaponsByItemId, doesUserExist, getAffectedUserIdsByItemId, getGuildSchema, getLatestRaid, getPastSettledStampedes, getPastStampedes, getResponseTimes, getReferredUsers, getUserSchema, getUserTransaction, getUserTransactions, insertNewAuction, insertNewCharacter, insertNewWeapon, refundRaidAttempts, transferAccount, updateUsers, updateUsersAndCache/*, deleteAllWorldBosses, getGlobalWorldBoss, insertGlobalWorldBoss*/ } from '../Modules/queries';
import { query } from '../postgres';
import { MANUAL_RUNS_PER_DAY } from "../Modules/expedition/core";
import { releaseManualLock, withExpeditionAccount } from "../Modules/expedition/state";
import { createResponseGraph, getResponseData } from '../Modules/responseGraph';
import { startRollingCow } from '../Modules/rollingCowEvent';
// import { worldBosses, GLOBAL_BOSS_HP, GLOBAL_BOSS_CHANNEL_ID } from '../Modules/worldBoss';
// import { posWorldBossModifiers, negWorldBossModifiers } from '../Modules/worldBossModifiers';
// import { formatNumberWithQuotes } from '../Modules/functions';

const exportCommand: SlashCommand = {
    name: 'admin',
    async execute({ interaction }) {

        let action = interaction.options.getString('action', true);
        let user = interaction.options.getUser('user');
        const ephemeral = interaction.options.getBoolean('ephemeral') ?? true;

        let args = action.trim().split(/ +/g);
        const cmd = args.shift()?.toLowerCase();

        // Return if not owner
        if (!process.env.ADMINS.split(",").includes(interaction.user.id)) {
            return interaction.reply({ content: "You're not allowed to use this command", ephemeral });
        };

        // List all actions
        if (cmd === "list" || cmd === "ls") {
            return interaction.reply({ content: ">>> `list`\n`reset pulls`\n`reset daily`\n`reset weekly`\n`reset dungeon`\n`reset expedition`\n`reset expedition team`\n`reset phantasmagoria`\n`reset worldboss`\n`refresh wbattempt`\n`spawn globalwb`\n`guilds`\n`add vote`\n`set <key> <value>`\n`raid refund [count]`\n`referral <add|remove|info> <referrer_id> [user]`\n`grant entry <name|all>`\n`remove item <itemID|itemName> [user]`\n`remove weapon <uniqueid> user`\n`did`", ephemeral });
        };

        // DB size
        if (cmd === "db_size") {
            const [{ db_size }] = await query(`SELECT pg_size_pretty(pg_database_size(current_database())) AS db_size`) as { db_size: string; }[];

            const breakdown = await query(`SELECT relname AS table_name, pg_size_pretty(pg_total_relation_size(relid)) AS total_size FROM pg_catalog.pg_statio_user_tables ORDER BY pg_total_relation_size(relid) DESC;`) as { table_name: string, total_size: string; }[];

            return interaction.reply({ content: `DB size: ${db_size}\n\n**Breakdown**:\n>>> ` + breakdown.slice(0, 30).map((e) => `${e.table_name}: ${e.total_size}`).join("\n"), ephemeral });
        };

        // Table size
        if (cmd === "table_size") {
            const table = args.shift()?.toLowerCase() || 'users';
            if (!table) return interaction.reply({ content: "missing table name", ephemeral });

            await interaction.deferReply({ ephemeral });

            // Get table columns
            const tableColumns = await query(`SELECT column_name FROM information_schema.columns WHERE table_schema = 'public'   AND table_name   = '${table}' ORDER BY ordinal_position;`) as { column_name: string; }[];

            // Get column sizes
            const sql = tableColumns.map((col) => {
                return `SELECT '${col.column_name}' AS column_name, SUM(pg_column_size(${col.column_name})) AS bytes, pg_size_pretty(SUM(pg_column_size(${col.column_name}))) AS total_size FROM ${table}`;
            }).join(' UNION ALL ') + ` ORDER BY bytes DESC`;

            const res = await query(sql) as { column_name: string, bytes: string, total_size: string; }[];
            const totalBytes = res.filter((e) => e.bytes !== null).reduce((acc, curr) => acc + Number(curr.bytes), 0);
            const sum_pretty = (await query(`SELECT pg_size_pretty($1::bigint) AS size`, [totalBytes]) as { size: string; }[])[0].size;

            // Return table size
            return interaction.editReply({ content: `**Total**: ${sum_pretty}\n\n**Breakdown**:\n>>> ` + res.filter((e) => e.bytes !== null).slice(0, 30).map((e) => `${e.column_name}: ${e.total_size}`).join("\n") });
        };

        if (cmd === "repair") {

            // Repair backgrounds
            if (args[0] === "backgrounds" || args[0] === "bg") {
                const stats = await query(`SELECT id, backgrounds FROM users`) as { id: string, backgrounds: string[]; }[];

                for (const stat of stats) {
                    const arr: string[] = JSON.parse(stat.backgrounds.join(",") || "[]") || [];

                    // Update users table
                    await updateUsers(stat.id, {
                        backgrounds: { type: "set", value: arr }
                    });
                };

                return interaction.reply({ content: "Action Successful: Repaired backgrounds", ephemeral });
            };

        };

        // Load dungeon_responsetime
        if (action === "resp") {

            // read file ../response.txt, which is a list of timestamps
            const timestamps = fs.readFileSync("./response.txt", "utf8").split(",").filter(Boolean).map(Number);

            // convert each timestamp to a date object
            const dates = timestamps.map(timestamp => new Date(timestamp));

            // store it to the db
            await updateUsers("130630780069085184", {
                dungeon_responsetime: { type: "set", value: dates }
            });
            return interaction.reply({ content: "Action Successful: Loaded dungeon_responsetime", ephemeral });
        };

        // Auctions
        if (cmd === "auction" || cmd === "auctions") {
            if (!(args[0])) return interaction.reply({ content: `**Usage:** \`/admin auction new <id> --t:{hours}\``, ephemeral });

            // Start a new auction
            if (args[0] === "new") {
                if (!(args[1])) return interaction.reply({ content: `**Usage:** \`/admin auction new <id> --t:{hours}\``, ephemeral });

                const charId = parseInt(args[1]);
                const char = characters[charId];
                if (!char) return interaction.reply({ content: `**Error:** Character with ID \`${charId}\` not found`, ephemeral });

                const duration = args.find(arg => arg.startsWith("--t:"))?.split(":")[1];
                const hours = duration ? parseFloat(duration) : 0;
                if (isNaN(hours)) return interaction.reply({ content: `**Usage:** \`/admin auction new <id> --t={hours}\``, ephemeral });
                if (hours < 0) return interaction.reply({ content: `**Usage:** \`/admin auction new <id> --t={hours}\``, ephemeral });

                // Create print if VIP character
                let character: CharacterSchema | undefined;
                if (char.rarity === "VIP") {
                    try {
                        character = await insertNewCharacter('706183309943767112', char.id, char.rarityValue);
                    } catch (error) {
                        console.error(error);
                        return interaction.reply({ content: `**Error:** Failed to create VIP character`, ephemeral });
                    };
                    if (!character) return interaction.reply({ content: `**Error:** Failed to return VIP character`, ephemeral });
                };

                // Create auction
                let auction: AuctionSchema | undefined;
                try {
                    const ends_at = hours === 0
                        ? new Date(Date.now() + 3 * 24 * 60 * 60 * 1000) // default 3 days
                        : new Date(Date.now() + hours * 60 * 60 * 1000); // custom duration
                    auction = await insertNewAuction("char", char.id, ends_at, character?.print);
                } catch (error) {
                    console.error(error);
                    return interaction.reply({ content: `**Error:** Failed to create auction`, ephemeral });
                };
                if (!auction) return interaction.reply({ content: `**Error:** Failed to return auction`, ephemeral });

                // Prepare auction channel
                const chnl = interaction.client.channels.cache.get(auctionChannelId);
                if (!chnl?.isSendable()) return interaction.reply({ content: `**Error:** Failed to find auction channel`, ephemeral });

                // Send auction message
                const Container = new ContainerBuilder()
                    .setAccentColor(rarityColor(char.rarity))
                    .addSectionComponents(section => section
                        .addTextDisplayComponents(text => text
                            .setContent(
                                `-# <:auction:1490459181956726784> New Auction` +
                                `\n### **${char.name}**${character ? `#${character.print}` : ""}` +
                                `\n<@&1490459581443342336>`
                            )
                        )
                        .setThumbnailAccessory(thumbnail => thumbnail.setURL(char.rarityImageSquare))
                    )
                    // .addSeparatorComponents(separator => separator)
                    .addMediaGalleryComponents(media => media
                        .addItems(item => item.setURL(char.image))
                    )
                    .addSectionComponents(section => section
                        .addTextDisplayComponents(text => text
                            .setContent(
                                `-# Bid using \`/auction bid\`` +
                                `\n-# Ends in: <t:${Math.floor(new Date((auction && auction.ends_at) ? auction.ends_at : new Date()).getTime() / 1000)}:R>`
                            )
                        )
                        .setButtonAccessory(button => button
                            .setCustomId(`auction_help`)
                            .setLabel('Rules')
                            .setEmoji({ id: '1506327355608662036' })
                            .setStyle(ButtonStyle.Secondary)
                        )
                    );

                // const ButtonRow = new ActionRowBuilder<ButtonBuilder>()
                //     .addComponents(
                //         new ButtonBuilder()
                //             .setCustomId(`bid_${auction.rowid}`)
                //             .setEmoji('<:auction:1490459181956726784>')
                //             .setLabel('Place Bid')
                //             .setStyle(ButtonStyle.Secondary),
                //     );

                // Send the auction message
                await chnl.send({ components: [Container], flags: MessageFlags.IsComponentsV2 });

                // Cache the auction
                if (auction.ends_at) activeAuctions.set(auction.rowid, new Date(auction.ends_at));

                // Acknowledge the command
                return interaction.reply({ content: `Action Successful: Created auction for **${char.name}**${character ? `#${character.print}` : ""}`, ephemeral });
            };

        };

        // Reset Pulls
        if (action === "reset pulls") {
            await updateUsers(user ? user.id : "*", {
                pullcount: { type: "set", value: 0 }
            });

            return interaction.reply({ content: `Action Successful: Reset pulls for ${user ? user.toString() : "all users"}`, ephemeral });
        };

        // Reset Dailies
        if (action === "reset daily") {
            const now = new Date();
            const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")} 00:00:00`;
            const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);

            await updateUsersAndCache(interaction.client, user ? user.id : "*", {
                updates: {
                    dailyclaimed: { type: "set", value: 0 },
                    lastdaily: { type: "set", value: yesterday },
                },
                condition: `lastdaily >= '${today}'`,
                evictCache: true,
            });

            return interaction.reply({ content: `Action Successful: Reset daily for ${user ? user.toString() : "all users"}`, ephemeral });
        };

        // Reset Weeklies
        if (action === "reset weekly") {
            await updateUsers(user ? user.id : "*", {
                weeklyclaimed: { type: "set", value: 0 }
            });
            return interaction.reply({ content: `Action Successful: Reset weekly for ${user ? user.toString() : "all users"}`, ephemeral });
        };

        // Reset Dungeon
        if (action === "reset dungeon") {
            await updateUsers(user ? user.id : "*", {
                dungeon_limit: { type: "set", value: 0 }
            });
            return interaction.reply({ content: `Action Successful: Reset dungeon for ${user ? user.toString() : "all users"}`, ephemeral });
        };

        // Reset Expedition attempts
        if (action === "reset expedition") {
            await updateUsersAndCache(interaction.client, user ? user.id : "*", {
                updates: {
                    expedition_attempts: { type: "set", value: MANUAL_RUNS_PER_DAY },
                },
                evictCache: true,
            });
            return interaction.reply({ content: `Action Successful: Reset expedition attempts for ${user ? user.toString() : "all users"}`, ephemeral });
        };

        // Reset Expedition teams and any active dispatch
        if (action === "reset expedition team") {
            if (!user) return interaction.reply({ content: "Choose a user for this action.", ephemeral });
            await withExpeditionAccount(user.id, async ({ state }) => {
                state.loadout = null;
                state.dispatchTeam = null;
                state.dispatch = null;
            });
            releaseManualLock(user.id);
            interaction.client.userCache.delete(user.id);
            return interaction.reply({ content: `Action Successful: Reset expedition teams for ${user.toString()}`, ephemeral });
        };

        // Reset Phantasmagoria
        if (action === "reset phantasmagoria") {
            const confirmRow = new ActionRowBuilder<ButtonBuilder>()
                .addComponents(
                    new ButtonBuilder().setCustomId('confirm').setLabel('Confirm').setStyle(ButtonStyle.Danger),
                    new ButtonBuilder().setCustomId('cancel').setLabel('Cancel').setStyle(ButtonStyle.Secondary),
                );
            const targetLabel = user ? user.toString() : "**All Users**";
            const promptEmbed = new EmbedBuilder()
                .setColor(0xff4444)
                .setTitle("⚠️ Confirm Phantasmagoria Reset")
                .setDescription(`This will reset the following for ${targetLabel}:\n\n• Damage → \`0\`\n• Phases → \`0\`\n• Supports → \`Cleared\`\n• Echo → \`0\`\n• Purchase History → \`Cleared\`\n• Strategy → \`None\`\n• Class → \`None\`\n• Equipment → \`Cleared\`\n• Event Quest Progress → \`Cleared\``)
                .setFooter({ text: `Requested by ${interaction.user.tag}` });
            const msg = await interaction.reply({ embeds: [promptEmbed], components: [confirmRow], ephemeral, fetchReply: true });
            const btn = await msg.awaitMessageComponent({ filter: (r) => r.user.id === interaction.user.id, componentType: ComponentType.Button, time: 30000 }).catch(() => null);
            if (btn && !await deferButtonUpdate(btn)) return;
            if (!btn || btn.customId === 'cancel') {
                return interaction.editReply({ embeds: [new EmbedBuilder().setColor(0x888888).setTitle("Cancelled").setDescription("Reset was not performed.")], components: [] });
            };
            const target = user ? user.id : "*";
            await updateUsers(target, {
                phantasmagoria_boss_data: { type: "set", value: {} },
                phantasmagoria_selected_boss: { type: "set", value: 0 },
                phantasmagoria_supports: { type: "set", value: [] },
                echo: { type: "set", value: 0 },
                echo_purchases: { type: "set", value: {} },
                phantasmagoria_strategy: { type: "set", value: 0 },
                phantasmagoria_class: { type: "set", value: null },
                phantasmagoria_equipment: { type: "set", value: {} },
                phantasm_event_quests: { type: "set", value: [] },
            });
            const resultEmbed = new EmbedBuilder()
                .setColor(0xbbffff)
                .setTitle("Phantasmagoria Reset")
                .addFields(
                    { name: "Target", value: targetLabel, inline: true },
                    { name: "Damage", value: "`0`", inline: true },
                    { name: "Phases", value: "`0`", inline: true },
                    { name: "Supports", value: "`Cleared`", inline: true },
                    { name: "Echo", value: "`0`", inline: true },
                    { name: "Purchase History", value: "`Cleared`", inline: true },
                    { name: "Strategy", value: "`None`", inline: true },
                    { name: "Class", value: "`None`", inline: true },
                    { name: "Equipment", value: "`Cleared`", inline: true },
                    { name: "Event Quests", value: "`Cleared`", inline: true },
                )
                .setFooter({ text: `Executed by ${interaction.user.tag}` });
            return interaction.editReply({ embeds: [resultEmbed], components: [] });
        };

        // Reset World Bosses
        // if (action === "reset worldboss") {
        //     const deleted = await deleteAllWorldBosses();
        //     return interaction.reply({ content: `Action Successful: Deleted **${deleted}** world boss instance(s). Everyone starts fresh.`, ephemeral });
        // };

        // // Refresh World Boss Attempts
        // if (action === "refresh wbattempt") {
        //     if (!user) return interaction.reply({ content: "Error: missing user object\n\nUsage: `/admin refresh wbattempt user:@user`", ephemeral });

        //     await updateUsers(user.id, {
        //         worldboss_attempts: { type: "set", value: 12 },
        //     });

        //     return interaction.reply({ content: `Action Successful: Refreshed world boss attempts to **12** for ${user.toString()}`, ephemeral });
        // };

        // // Spawn Global World Boss
        // if (action === "spawn globalwb") {
        //     const existing = await getGlobalWorldBoss();
        //     if (existing) return interaction.reply({ content: `Error: A global world boss already exists (ID: \`${existing.id}\`). Defeat or wait for it to expire first.`, ephemeral });

        //     const wbIndex = Math.floor(Math.random() * worldBosses.length);
        //     const wb = worldBosses[wbIndex];
        //     const posMod = posWorldBossModifiers[Math.floor(Math.random() * posWorldBossModifiers.length)];
        //     const negMod = negWorldBossModifiers[Math.floor(Math.random() * negWorldBossModifiers.length)];
        //     const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000);

        //     const boss = await insertGlobalWorldBoss(wbIndex, GLOBAL_BOSS_HP, "A-", expiresAt, posMod.id, negMod.id);
        //     if (!boss) return interaction.reply({ content: "Error: Failed to spawn global world boss", ephemeral });

        //     const bossChannel = interaction.client.channels.cache.get(GLOBAL_BOSS_CHANNEL_ID);
        //     if (bossChannel?.isSendable()) {
        //         bossChannel.send({
        //             embeds: [new EmbedBuilder()
        //                 .setColor(wb.accentColor as any)
        //                 .setTitle("Global World Boss Spawned!")
        //                 .setDescription(`### ${wb.name}\n**HP**: ${formatNumberWithQuotes(GLOBAL_BOSS_HP)}\n**Duration**: 2 hours\n\n${posMod.emoji} **${posMod.name}**: ${posMod.description}\n${negMod.emoji} **${negMod.name}**: ${negMod.description}\n\nUse \`/world-boss\` to join the fight!`)
        //                 .setThumbnail(wb.enemy.image[0])
        //             ]
        //         });
        //     }

        //     return interaction.reply({ content: `Action Successful: Spawned global world boss **${wb.name}** (ID: \`${boss.id}\`)`, ephemeral });
        // };

        // List Guilds
        if (action === "guilds") {
            let guildArr: string[] = [];
            let membersTotal = 0;
            interaction.client.guilds.cache.each(guild => {
                guildArr.push(guild.name + " | " + guild.id + " | " + guild.memberCount + " Members");
                membersTotal += guild.memberCount;
            });
            guildArr.sort((a, b) => Number(b.match(/\d+(?=\D*$)/)?.[0] ?? 0) - Number(a.match(/\d+(?=\D*$)/)?.[0] ?? 0));

            const elementsPerPage = 15;
            const pagesTotal = Math.ceil(guildArr.length / elementsPerPage);
            let currPage = 1;

            let showAnime = showPage(currPage, guildArr, elementsPerPage);

            const Embed = new EmbedBuilder()
                .setTitle(`Guilds Total (${guildArr.length} | ${membersTotal})`)
                .setColor(0xbbffff)
                .setThumbnail("https://i.imgur.com/WWM4K98.png")
                .setDescription(showAnime.join("\n"));
            return interaction.reply({ embeds: [Embed], components: [PageRow], ephemeral }).then((msg) => {
                const collector = msg.createMessageComponentCollector({ filter: (r) => r.user.id === interaction.user.id, componentType: ComponentType.Button, time: 90000 });

                collectComponentUpdates(collector, async r => {
                    if (r.customId === "prev") {
                        if (currPage > 1) currPage--;
                        else currPage = pagesTotal;
                    } else {
                        if (currPage < pagesTotal) currPage++;
                        else currPage = 1;
                    };

                    showAnime = showPage(currPage, guildArr, elementsPerPage);

                    Embed.setDescription(showAnime.join("\n")).setFooter({ text: `Page ${currPage}/${pagesTotal}` });
                    await interaction.editReply({ embeds: [Embed] });
                });
            });
        };

        // Add vote
        if (action === "add vote") {
            if (!user) return interaction.reply({ content: "missing user object", ephemeral });

            await updateUsers(user.id, {
                pullresets: { type: "increment", value: 1 },
                votestotal: { type: "increment", value: 1 },
                lootbox: { type: "increment", value: 1 },
                lastvote: { type: "set", value: new Date() }
            });

            return interaction.reply({ content: "Action Successful", ephemeral });
        };

        // Set db
        if (action.startsWith("set")) {
            const key = action.split(" ")[1].toLowerCase();
            const value = action.split(" ")[2];

            await updateUsersAndCache(interaction.client, user ? user.id : "*", {
                updates: {
                    [key]: { type: "set", value: isNaN(parseInt(value)) ? value : parseInt(value) },
                },
                evictCache: true,
            });

            return interaction.reply({ content: `Action Successful: Set \`${key}\` to **${value}** for ${user ? user.toString() : "all users"}`, ephemeral });
        };

        // Add vote
        if (action === "did") {
            let names = characters.map((e) => e.name).sort();
            let len = names.length - 1, res = "";
            while (len--) if (names[len - 1] === names[len]) res += names[len--] + "\n";
            return interaction.reply({ content: res ? `Yes, he did!\n\n${res}` : "All's fine!", ephemeral });
        };

        // Add char
        if (action.startsWith("add char")) {
            const usage = "Usage: `/admin add char <name> [quantity] user:@user`\n\n**Options**\n`name`: Name or ID of the character to be added\n`quantity`: Number of copies to add, from `1` to `1000`. Defaults to `1`";

            if (!user) return interaction.reply({ content: `Error: missing user object\n\n${usage}`, ephemeral });

            args.shift();

            // The name itself may end with a number (e.g. "Android 18"), so only
            // treat the trailing number as a quantity when the full string isn't a character
            let quantity = 1;
            let char = search(args.join(" "), [0], interaction, true);
            if (!char && args.length > 1 && /^\d+$/.test(args[args.length - 1])) {
                quantity = parseInt(args.pop() as string);
                if (isNaN(quantity) || quantity < 1 || quantity > 1000) return interaction.reply({ content: `Error: \`quantity\` must be a whole number between 1 and 1000\n\n${usage}`, ephemeral });
                char = search(args.join(" "), [0], interaction, true);
            };

            if (!char) return interaction.reply({ content: `Error: Couldn't find character "${args.join(" ")}"\n\n${usage}`, ephemeral });

            // Defer since adding many VIP prints takes multiple queries
            await interaction.deferReply({ ephemeral });

            if (char.rarity === "VIP") {
                for (let i = 0; i < quantity; i++) await insertNewCharacter(user.id, char.id, char.rarityValue);
            } else {
                await updateUsers(user.id, {
                    chars: { type: "append", value: Array(quantity).fill(char.id) },
                });
            };

            return interaction.editReply({ content: `Action Successful: Added **${char.name}**${quantity > 1 ? ` **x${quantity}**` : ""} to ${user.toString()}` });
        };

        // Add all chars
        if (action.startsWith("add all chars")) {
            if (!user) return interaction.reply({ content: `Error: missing user object\n\nUsage: \`/admin add all chars user:@user\`\n\n**Options**\n\`user\`: User to add the characters to`, ephemeral });

            // Get all character IDs at once
            const allCharIds = characters.filter((char) => char.rarity !== "VIP").map((char) => char.id);

            // Single database call to append all characters
            await updateUsers(user.id, {
                chars: { type: "append", value: allCharIds }
            });

            for (const char of characters.filter((entry) => entry.rarity === "VIP")) {
                await insertNewCharacter(user.id, char.id, char.rarityValue);
            };

            return interaction.reply({ content: `Action Successful: Added all characters to ${user.toString()}`, ephemeral });
        };

        // Remove char
        if (action.startsWith("remove char")) {
            if (!user) return interaction.reply({ content: `Error: missing user object\n\nUsage: \`/admin remove char <name> user:@user\`\n\n**Options**\n\`name\`: Name or ID of the character to be removed`, ephemeral });

            args.shift();
            const char = search(args.join(" "), [0], interaction, true);
            if (!char) return interaction.reply({ content: `Error: Couldn't find character "${args.join(" ")}"\n\nUsage: \`/admin remove char <name> user:@user\`\n\n**Options**\n\`name\`: Name or ID of the character to be removed`, ephemeral });

            if (char.rarity === "VIP") {
                const print = Number(args.join(" ").match(/#\s*(\d+)$/)?.[1]);
                if (!print || !(await deleteCharacter(user.id, char.id, print))) return interaction.reply({ content: `**ERROR**: ${user.toString()} does not have that VIP print. Use \`${char.name}#<print>\`.`, ephemeral });
            } else {
                const inv = await getUserSchema(user.id);
                if (!inv?.chars.includes(char.id)) return interaction.reply({ content: `**ERROR**: ${user.toString()} does not have a copy of **${char.name}**`, ephemeral });
                await updateUsers(user.id, {
                    chars: { type: "remove", value: [char.id] },
                });
            };

            return interaction.reply({ content: `Action Successful: Removed **${char.name}** from ${user.toString()}`, ephemeral });
        };

        // Add weapon
        if (action.startsWith("add weapon")) {
            if (!user) return interaction.reply({ content: `Error: missing user object\n\nUsage: \`/admin add weapon <name> user:@user [--id:string] [--level:number]\`\n\n**Options**\n\`name\`: Name or ID of the item to be added\n\`--id\`: Custom ID for the item\n\`--level\`: Starting level for the item`, ephemeral });

            // Extract flags
            const flags = args.filter(arg => arg.startsWith("--")).map(flag => flag.slice(2));
            args = args.filter(arg => !arg.startsWith("--"));

            // Remove "char" from args
            args.shift();

            // Parse flags
            const customId = flags.find(f => f.startsWith("id:"))?.split(":")[1];
            const level = Math.max(0, Math.min(170, parseInt(flags.find(f => f.startsWith("level:"))?.split(":")[1] ?? "1")));

            // Validate custom ID if provided
            if (customId) {
                if (customId.length > 5) return interaction.reply({ content: `Item codes can't be longer than 5 characters (current length: ${customId.length})`, ephemeral });
                const allowedChars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_".split("");
                if (!customId.split("").every((e) => allowedChars.includes(e))) return interaction.reply({ content: `You can only use the characters a-z, A-Z, 0-9, - and _ in item codes.`, ephemeral });
            };

            // Search for item
            const item = searchItem(args.join(" "), interaction, true);
            if (!item?.name) return interaction.reply({ content: `Error: Couldn't find item "${args.join(" ")}"\n\nUsage: \`/admin add weapon <name> user:@user [--id:string] [--level:number]\`\n\n**Options**\n\`name\`: Name or ID of the item to be added\n\`--id\`: Custom ID for the item\n\`--level\`: Starting level for the item`, ephemeral });

            if (!(item.category === "weapon" || item.category === "armor" || item.category === "ring")) return interaction.reply({ content: `Error: Item must be a weapon, an armor piece or a ring`, ephemeral });

            // Calculate XP and required ascension if level provided
            let xp = 0;
            let ascension = 0;
            if (level && level > 1) {
                ascension = level <= 30 ? 0 : Math.ceil((level - 30) / 10) + 1;

                // Calculate total XP needed
                for (let i = 1; i < level; i++) {
                    xp += Math.floor(20 * Math.pow(i, 1.290349));
                };
            };

            try {
                // Insert new weapon
                const drop = await insertNewWeapon(user.id, item.id, item.category, customId ? `${customId}:${user.id}` : undefined, xp, ascension);
                return interaction.reply({ content: `Action Successful: Added ${item.emoji} **${item.name}** (ID: \`${drop.uniqueid.split(":")[0]}\`${level ? `, Level: ${level}, Ascension: ${ascension}` : ""}) to ${user.toString()}`, ephemeral });
            } catch {
                if (customId) return interaction.reply({ content: `Error: Item with ID \`${customId}\` possibly exists for this user`, ephemeral });
                return interaction.reply({ content: `Error while adding item to ${user.toString()}`, ephemeral });
            };
        };

        // Add all weapons
        if (action.startsWith("add all weapons")) {
            if (!user) return interaction.reply({ content: `Error: missing user object\n\nUsage: \`/admin add all weapons user:@user\`\n\n**Options**\n\`user\`: User to add the weapons to`, ephemeral });

            const flags = args.filter(arg => arg.startsWith("--")).map(flag => flag.slice(2));

            const weapons = items.filter(item => item.category === "weapon" || item.category === "armor") as (weaponInfo | armorInfo)[];

            let level = 120, xp = 0, ascension = 0;
            if (level && level > 1) {
                ascension = level <= 30 ? 0 : Math.ceil((level - 30) / 10) + 1;

                // Calculate total XP needed
                for (let i = 1; i < level; i++) {
                    xp += Math.floor(20 * Math.pow(i, 1.290349));
                };
            };

            for (const weapon of weapons) {
                await insertNewWeapon(user.id, weapon.id, weapon.category, undefined, flags.includes("max") ? xp : undefined, flags.includes("max") ? ascension : undefined);
            };

            return interaction.reply({ content: `Action Successful: Added all weapons to ${user.toString()}`, ephemeral });
        };

        // Add all rings
        if (action.startsWith("add all rings")) {
            if (!user) return interaction.reply({ content: `Error: missing user object\n\nUsage: \`/admin add all rings user:@user\`\n\n**Options**\n\`user\`: User to add the rings to`, ephemeral });

            const flags = args.filter(arg => arg.startsWith("--")).map(flag => flag.slice(2));

            const rings = items.filter(item => item.category === "ring") as ringInfo[];

            for (const ring of rings) {
                await insertNewWeapon(user.id, ring.id, ring.category, undefined, flags.includes("max") ? (ring.maxlevel - 1) : undefined);
            };

            return interaction.reply({ content: `Action Successful: Added all rings to ${user.toString()}`, ephemeral });
        };

        // Add all runes
        if (action.startsWith("add all runes")) {
            if (!user) return interaction.reply({ content: `Error: missing user object\n\nUsage: \`/admin add all runes user:@user\`\n\n**Options**\n\`user\`: User to add the runes to`, ephemeral });

            const inv = await getUserSchema(user.id);

            // Only add runes the user doesn't already own
            const missingRunes = items.filter(item => item.category === "rune" && !inv?.items[item.id]);
            if (!missingRunes.length) return interaction.reply({ content: `${user.toString()} already owns every rune`, ephemeral });

            const addItems: Record<string, number> = {};
            for (const rune of missingRunes) {
                addItems[rune.id] = 1;
            };

            await updateUsersAndCache(interaction.client, user.id, {
                updates: {
                    items: { type: "merge_json", value: addItems },
                },
            });

            return interaction.reply({ content: `Action Successful: Added **${missingRunes.length}** rune${missingRunes.length === 1 ? "" : "s"} to ${user.toString()}`, ephemeral });
        };

        // Grant entry item(s)
        if (action.startsWith("grant entry")) {
            if (!user) return interaction.reply({ content: `Error: missing user object\n\nUsage: \`/admin grant entry <name|all> user:@user\`\n\n**Options**\n\`name\`: Name or ID of the entry item to grant, or \`all\` to grant every entry item`, ephemeral });

            args.shift(); // Remove "entry"
            const entryArg = args.join(" ").trim().toLowerCase();

            // Grant all entry items
            if (entryArg === "all") {
                const entryItems = items.filter((item): item is entryInfo => item instanceof entryInfo);
                const addItems: Record<string, number> = {};
                for (const item of entryItems) {
                    addItems[item.id] = (addItems[item.id] ?? 0) + 1;
                };

                await updateUsersAndCache(interaction.client, user.id, {
                    updates: {
                        items: { type: "merge_json", value: addItems },
                    },
                });

                return interaction.reply({ content: `Action Successful: Granted **${entryItems.length}** entry items to ${user.toString()}`, ephemeral });
            };

            // Grant a specific entry item
            const item = searchItem(args.join(" "), interaction, true);
            if (!item) return interaction.reply({ content: `Error: Couldn't find entry item "${args.join(" ")}"\n\nUsage: \`/admin grant entry <name|all> user:@user\`\n\n**Options**\n\`name\`: Name or ID of the entry item to grant`, ephemeral });

            if (!(item instanceof entryInfo)) return interaction.reply({ content: `Error: **${item.name}** is not an entry item`, ephemeral });

            await updateUsersAndCache(interaction.client, user.id, {
                updates: {
                    items: { type: "merge_json", value: { [item.id]: 1 } },
                },
            });

            return interaction.reply({ content: `Action Successful: Granted ${item.emoji} **${item.name}** to ${user.toString()}`, ephemeral });
        };

        // Grant gadget item(s)
        // if (action.startsWith("grant gadget")) {
        //     if (!user) return interaction.reply({ content: `Error: missing user object\n\nUsage: \`/admin grant gadget <name|all> user:@user\`\n\n**Options**\n\`name\`: Name or ID of the gadget to grant, or \`all\` to grant every gadget`, ephemeral });

        //     args.shift(); // Remove "gadget"
        //     const gadgetArg = args.join(" ").trim().toLowerCase();

        // Grant all gadgets
        // if (gadgetArg === "all") {
        //     const gadgets = items.filter((item): item is gadgetInfo => item instanceof gadgetInfo);
        //     const addItems: Record<string, number> = {};
        //     for (const item of gadgets) {
        //         addItems[item.id] = (addItems[item.id] ?? 0) + 1;
        //     };

        //     await updateUsersAndCache(interaction.client, user.id, {
        //         updates: {
        //             items: { type: "merge_json", value: addItems },
        //         },
        //     });

        //     return interaction.reply({ content: `Action Successful: Granted **${gadgets.length}** gadgets to ${user.toString()}`, ephemeral });
        // };

        // Grant a specific gadget
        // const item = searchItem(args.join(" "), interaction, true);
        // if (!item) return interaction.reply({ content: `Error: Couldn't find gadget "${args.join(" ")}"\n\nUsage: \`/admin grant gadget <name|all> user:@user\`\n\n**Options**\n\`name\`: Name or ID of the gadget to grant`, ephemeral });

        // if (!(item instanceof gadgetInfo)) return interaction.reply({ content: `Error: **${item.name}** is not a gadget`, ephemeral });

        // await updateUsersAndCache(interaction.client, user.id, {
        //     updates: {
        //         items: { type: "merge_json", value: { [item.id]: 1 } },
        //     },
        // });

        // return interaction.reply({ content: `Action Successful: Granted ${item.emoji} **${item.name}** to ${user.toString()}`, ephemeral });
        //};

        // Remove weapon
        if (action.startsWith("remove weapon")) {
            if (!user) return interaction.reply({ content: `Error: missing user object\n\nUsage: \`/admin remove weapon <uniqueid> user:@user\`\n\n**Options**\n\`uniqueid\`: Unique ID of the item to be removed`, ephemeral });

            args.shift(); // Remove "weapon" from args
            const itemId = args[0];
            if (!itemId) return interaction.reply({ content: `Error: missing item ID\n\nUsage: \`/admin remove weapon <uniqueid> user:@user\`\n\n**Options**\n\`uniqueid\`: Unique ID of the item to be removed`, ephemeral });

            // Try to delete the weapon
            const deletedWeapon = await deleteWeapon(`${itemId}:${user.id}`);

            if (deletedWeapon) {
                const item = items[deletedWeapon.itemid];
                return interaction.reply({ content: `Action Successful: Removed ${item.emoji} **${item.name}** (ID: \`${itemId}\`) from ${user.toString()}`, ephemeral });
            } else {
                return interaction.reply({ content: `Error: Item with ID \`${itemId}\` not found for ${user.toString()}`, ephemeral });
            };
        };

        // Remove item (by item ID/name from specific user or all users)
        if (action.startsWith("remove item")) {
            args.shift(); // Remove "item" from args
            if (args.length === 0) return interaction.reply({ content: `Error: missing item ID or name\n\nUsage: \`/admin remove item <itemID|itemName> [user:@user]\`\n\n**Options**\n\`itemID|itemName\`: Numeric ID or name of the item to remove\n\`user\`: Optional target user. If omitted, removes from ALL users.`, ephemeral });

            // Parse item identifier (first arg) and optional user mention
            const itemIdentifier = args[0];
            const targetUser = interaction.options.getUser('user');
            const isAllUsers = !targetUser;

            // Search for item by ID or name
            const item = searchItem(itemIdentifier, interaction, true);
            if (!item?.name) return interaction.reply({ content: `Error: Couldn't find item "${itemIdentifier}"`, ephemeral });

            const itemId = item.id;
            const itemName = item.name;
            const itemGrade = item.grade;
            const itemCategory = item.category;
            const itemEmoji = item.emoji;
            const itemType = item.type;
            const itemBar = item.bar;

            // Get affected user IDs for accurate count
            let affectedUserIds: string[];
            if (targetUser) {
                affectedUserIds = [targetUser.id];
            } else {
                affectedUserIds = await getAffectedUserIdsByItemId(itemId, itemCategory);
            }

            // Get total item count across affected users
            let totalItems = 0;
            if (itemCategory === "weapon" || itemCategory === "armor" || itemCategory === "ring") {
                const count = await countWeaponsByItemId(itemId, targetUser?.id);
                totalItems = count;
            } else {
                const counts = await countGenericItemsByItemId(itemId, targetUser?.id);
                totalItems = counts.totalItems;
            }

            if (totalItems === 0) {
                return interaction.reply({ content: `No copies of ${itemBar}${itemEmoji} **${itemName}** found for ${isAllUsers ? "any user" : targetUser!.toString()}.`, ephemeral });
            }

            // Build confirmation embed
            const targetLabel = isAllUsers ? `**ALL USERS (${affectedUserIds.length} users)**` : targetUser!.toString();
            const confirmRow = new ActionRowBuilder<ButtonBuilder>()
                .addComponents(
                    new ButtonBuilder().setCustomId('confirm_delete_item').setLabel('Confirm').setStyle(ButtonStyle.Danger),
                    new ButtonBuilder().setCustomId('cancel_delete_item').setLabel('Cancel').setStyle(ButtonStyle.Secondary),
                );

            const confirmEmbed = new EmbedBuilder()
                .setColor(0xff4444)
                .setTitle("⚠️ Confirm Item Deletion")
                .setDescription(`Delete **${totalItems}** copies of ${itemBar}${itemEmoji} **${itemName}** (${itemGrade}, ${itemType}) from ${targetLabel}?`)
                .addFields(
                    { name: "Item ID", value: `\`${itemId}\``, inline: true },
                    { name: "Category", value: itemCategory, inline: true },
                    { name: "Target", value: targetLabel, inline: true },
                    { name: "Users Affected", value: `\`${affectedUserIds.length}\``, inline: true }
                )
                .setFooter({ text: `Requested by ${interaction.user.tag}` });

            const msg = await interaction.reply({ embeds: [confirmEmbed], components: [confirmRow], ephemeral, fetchReply: true });

            const btn = await msg.awaitMessageComponent({ filter: (r) => r.user.id === interaction.user.id, componentType: ComponentType.Button, time: 30000 }).catch(() => null);
            if (btn && !await deferButtonUpdate(btn)) return;
            if (!btn || btn.customId === 'cancel_delete_item') {
                return interaction.editReply({ embeds: [new EmbedBuilder().setColor(0x888888).setTitle("Cancelled").setDescription("Deletion was not performed.")], components: [] });
            };

            // Evict cache first to ensure fresh DB reads
            for (const userId of affectedUserIds) {
                interaction.client.userCache.delete(userId);
            }

            // Execute deletion - only deletes the item itself, no equipment/preset/itemlock cleanup
            let deletedCount = 0;

            try {
                if (itemCategory === "weapon" || itemCategory === "armor" || itemCategory === "ring") {
                    deletedCount = await deleteWeaponsByItemId(itemId, targetUser?.id);
                } else {
                    await deleteGenericItemsByItemIdProper(itemId, affectedUserIds.length === 1 ? affectedUserIds[0] : affectedUserIds);
                    deletedCount = totalItems;
                }
            } catch (error) {
                console.error(`Error deleting item ${itemId}:`, error);
                return interaction.editReply({ embeds: [new EmbedBuilder().setColor(0xff4444).setTitle("❌ Deletion Failed").setDescription(`An error occurred: ${error instanceof Error ? error.message : String(error)}`)], components: [] });
            }

            const resultEmbed = new EmbedBuilder()
                .setColor(0xbbffff)
                .setTitle("<a:check:873196253276700682> Item Deletion Complete")
                .addFields(
                    { name: "Item", value: `${itemBar}${itemEmoji} **${itemName}**`, inline: true },
                    { name: "Copies Deleted", value: `\`${deletedCount}\``, inline: true },
                    { name: "Users Affected", value: `\`${affectedUserIds.length}\``, inline: true }
                )
                .setFooter({ text: `Executed by ${interaction.user.tag}` });

            return interaction.editReply({ embeds: [resultEmbed], components: [] });
        };

        // Leave Server
        if (action.startsWith("leave server")) {
            let guild = interaction.client.guilds.cache.get(action.split(" ")[2]);
            if (!guild) return interaction.reply({ content: `Couldn't find guild ${action.split(" ")[2]}`, ephemeral });
            guild.leave();
            return interaction.reply({ content: `Left ${guild.name}`, ephemeral });
        };

        // Play
        if (cmd === "play") {
            return interaction.reply({ content: "Command currently disabled", ephemeral });

            // const connection = voice.joinVoiceChannel({
            //     channelId: "1055162421335035984",
            //     guildId: "927257132624130119",
            //     adapterCreator: interaction.guild.voiceAdapterCreator,
            // });
            // const audioplayer = voice.createAudioPlayer();
            // connection.subscribe(audioplayer);

            // let song;
            // switch (args[0]) {
            //     case "snow": song = "white_white_snow"; break;
            //     default: song = args[0]; break;
            // };

            // const resource = voice.createAudioResource(fs.createReadStream(`./Audio/${song}.opus`), {
            //     inlineVolume: true
            // });
            // audioplayer.play(resource);
            // console.log("Voice connection has been successful!");

            // connection.on('stateChange', (oldState, newState) => {
            //     console.log(`Connection transitioned from ${oldState.status} to ${newState.status}`);
            // });
            // audioplayer.on('stateChange', (oldState, newState) => {
            //     console.log(`Audio player transitioned from ${oldState.status} to ${newState.status}`);
            //     if (newState.status === "idle") {
            //         audioplayer.play(voice.createAudioResource(fs.createReadStream(`./Audio/${song}.opus`), { inlineVolume: true }));
            //     };
            // });
            // return interaction.reply({ content: "Action Successful", ephemeral });
        };

        // Stop
        if (cmd === "stop") {
            return interaction.reply({ content: "Command currently disabled", ephemeral });

            // const connection = voice.getVoiceConnection("927257132624130119");
            // if (connection) {
            //     connection.destroy();
            //     console.log('Disconnected from voice!');
            // };
            // return interaction.reply({ content: "Action Successful", ephemeral });
        };

        // Mail
        if (cmd === "mail" || cmd === "mailbox" || cmd === "gift") {
            args = args.join(" ").split("-BR-");
            if (!args[0] || !args[1] || !args[2]) return interaction.reply({ content: "Sending Gifts\n> `/admin gift <type>-BR-<rewards>-BR-<message>`\n> `/admin cmd args[0] args[1] args.slice(2)`\n\nTypes:\n> 1 = xp\n> 2 = coins\n> 3 = ss shard|s shard|a shard|b shard|c shard|d shard\n> 4 = ss ticket|s ticket|a ticket|b ticket|c ticket|d ticket\n> 5 = lb\n> 6 = char\n> 7 = skin\n> 8 = item\n> 9 = gems\n> 10 = marks\n> 11 = skillpts\n\nExamples:\n> `/admin gift 1,2,8-BR-xp|50,coins|500,item|458|3-BR-Thank you for playing!`", ephemeral });

            const mail = { "type": args[0], "rewards": args[1], "message": args.slice(2).join(""), "date": new Date().getTime() };

            // Update users table
            await updateUsers(user ? user.id : "*", {
                mailbox: { type: "append", value: [mail] }
            });

            return interaction.reply({ content: `Action Successful: Sent mail to ${user ? user.toString() : "all users"}`, ephemeral });
        };

        // Mail
        if (cmd === "giftguild") {
            const guildid = args.shift();
            args = args.join(" ").split("-BR-");
            if (!args[0] || !args[1] || !args[2]) return interaction.reply({ content: "Sending Gifts\n> `/admin giftguild <guild_id> <type>-BR-<rewards>-BR-<message>`\n> `/admin cmd args[0] args[1] args[2] args.slice(3)`\n\nTypes:\n> 1 = xp\n> 2 = coins\n> 3 = ss shard|s shard|a shard|b shard|c shard|d shard\n> 4 = ss ticket|s ticket|a ticket|b ticket|c ticket|d ticket\n> 5 = lb\n> 6 = char\n> 7 = skin\n> 8 = item\n> 9 = gems\n\nExamples:\n> `/admin giftguild 12wG2 1,2,8-BR-xp|50,coins|500,item|458|3-BR-Thank you for playing!`", ephemeral });

            const guild = guildid ? await getGuildSchema(guildid) : undefined;
            if (!guild) return interaction.reply({ content: `Couldn't find guild \`${guildid}\``, ephemeral });

            const mail = { "type": args[0], "rewards": args[1], "message": args.slice(2).join(""), "date": new Date().getTime() };

            // Update users table
            await updateUsers(guild.members, {
                mailbox: { type: "append", value: [mail] }
            });

            return interaction.reply({ content: `Action Successful: Sent mail to guild **${guild.name}**`, ephemeral });
        };

        // Set Class Level
        if (cmd === "clvl") {
            if (!user || !args[0]) return interaction.reply({ content: `format: \`/admin clvl <cid> <level>\``, ephemeral });

            const stats = await getUserSchema(user.id);
            if (!stats || !(args[0] in stats.dungeon_classlevels)) return interaction.reply({ content: `${user.username} doesn't have class ${args[0]}`, ephemeral });

            stats.dungeon_classlevels[args[0]] = classLevelToXP(parseInt(args[1]));

            // Update users table
            await updateUsers(user.id, {
                dungeon_classlevels: { type: "set", value: stats.dungeon_classlevels }
            });

            return interaction.reply({ content: "Action Successful", ephemeral });
        };

        // Send DM
        if (cmd === "dm") {
            if (user) {
                try {
                    await user.send(args.join(" "));
                    return interaction.reply({ content: "Action Successful", ephemeral });
                } catch {
                    return interaction.reply({ content: "Action Failed", ephemeral });
                };
            } else {
                return interaction.reply({ content: "Please specify a user to send a DM to", ephemeral });
            };
        };

        // Query DB
        if (cmd === "query") {
            const flags = args.filter(arg => arg.startsWith("--")).map(flag => flag.slice(2));
            args = args.filter(arg => !arg.startsWith("--"));

            if (args[0].toUpperCase() === "DROP") return interaction.reply({ content: "not allowed", ephemeral });
            const res = await query(args.join(" ") + (user ? ` WHERE id = '${user.id}'` : ""));

            // Clear user cache
            if (user) interaction.client.userCache.delete(user.id);
            else interaction.client.userCache.clear();

            if (Array.isArray(res)) {
                if (flags.includes("txt")) {
                    const attachment = new AttachmentBuilder(Buffer.from(JSON.stringify(res, null, 2) ?? "", 'utf-8'), { name: 'data.txt' });
                    return interaction.reply({ files: [attachment], content: JSON.stringify(res).slice(0, 2000), ephemeral });
                };
                return interaction.reply({ content: JSON.stringify(res).slice(0, 2000), ephemeral });
            };
            return interaction.reply({ content: "Action Successful", ephemeral });
        };

        // Get DB Size
        if (cmd === "db_size") {
            const [res] = await query(`SELECT pg_size_pretty(pg_database_size($1)) as size`, ["earnalot"]) as any[];
            return interaction.reply({ content: `DB size: ${res.size}`, ephemeral });
        };

        // See transactions
        if (action === "transactions" || action === "purchased" || action === "paid") {
            if (user) {
                const stats = await getUserTransaction(user.id);
                if (!stats) return interaction.reply({ content: `User ${user.toString()} is not a player.`, ephemeral });
                return interaction.reply({ content: `**${user.username}'s transactions**\n\nTransactions: ${stats.transactions.length}\nDonated total: $${stats.transactions.reduce((acc, transaction) => acc + parseInt(transaction.price), 0)}`, ephemeral });
            };

            // Leaderboard
            const stats: (Pick<UserSchema, "rowid" | "id" | "name" | "transactions"> & { donated?: number; })[] = await getUserTransactions("*");
            stats.forEach((stat) => { stat.donated = stat.transactions.reduce((acc, transaction) => acc + parseInt(transaction.price), 0); });
            stats.sort((a, b) => (b.donated ?? 0) - (a.donated ?? 0));

            return interaction.reply({ content: `**Top Donators** (total: $${stats.reduce((acc, stat) => acc + (stat.donated ?? 0), 0)})\n\n${stats.slice(0, 20).map((e, i) => `${i + 1}) ${e.name} ➜ $${e.donated}`).join("\n")}`, ephemeral });
        };

        // Ban Players
        if (cmd === "ban" || cmd === "blacklist" || cmd === "suspend") {
            if (!user || user.bot || process.env.ADMINS.split(",").includes(user.id)) return interaction.reply({ content: `No <:kek:927271748385243206>`, ephemeral });

            const reason = args.length ? ` ${args.join(" ")}` : "";

            interaction.client.blacklist.set(user.id, reason);

            fs.writeFile('Storage/blacklist.json', JSON.stringify(Object.fromEntries(interaction.client.blacklist)), (err) => {
                if (err) console.error(err);
            });

            return interaction.reply({ content: `${user.username} was banned from using Camelot`, ephemeral });
        };

        // Unban Players
        if (cmd === "unban") {
            if (!user || user.bot || process.env.ADMINS.split(",").includes(user.id)) return interaction.reply({ content: `Please specify a valid user to unban\nUsage: \`/admin unban user:<user>\``, ephemeral });

            interaction.client.blacklist.delete(user.id);

            fs.writeFile('Storage/blacklist.json', JSON.stringify(Object.fromEntries(interaction.client.blacklist)), (err) => {
                if (err) console.error(err);
            });

            return interaction.reply({ content: `${user.username} was unbanned`, ephemeral });
        };

        // Dungeon Ban Players
        if (cmd === "dban") {
            if (!user || user.bot) return interaction.reply({ content: `Please specify a valid user to dungeon ban\nUsage: \`/admin dban user:<user>\``, ephemeral });

            let bantime = parseInt(args[0] || "20");
            if (!bantime || bantime < 1) bantime = 20;

            requestVerification.set(user.id, { repeats: 4, timeout: setTimeout(() => requestVerification.delete(user?.id), 60 * 60 * 1000) });

            clearTimeout(dungeonTempBan.get(user.id)?.timeout);
            dungeonTempBan.set(user.id, { ends: Date.now() + (bantime * 60 * 1000), timeout: setTimeout(() => dungeonTempBan.delete(user?.id), bantime * 60 * 1000) });

            return interaction.reply({ content: `${user.username} was banned from using \`/dungeon\` for **${bantime}** min`, ephemeral });
        };

        // Dungeon Unban Players
        if (cmd === "dunban") {
            if (!user || user.bot) return interaction.reply({ content: `Please specify a valid user to dungeon unban\nUsage: \`/admin dunban user:<user>\``, ephemeral });

            clearTimeout(requestVerification.get(user.id)?.timeout);
            requestVerification.delete(user.id);

            clearTimeout(dungeonTempBan.get(user.id)?.timeout);
            dungeonTempBan.delete(user.id);

            return interaction.reply({ content: `${user.username} was unbanned from using \`/dungeon\``, ephemeral });
        };

        // See transactions
        if (cmd === "transfer") {
            if (!user || user.bot) return interaction.reply({ content: `**Usage**: \`/admin transfer <new_id> user:<old_user>\``, ephemeral });
            if (!args[0] || !/^\d+$/.test(args[0])) return interaction.reply({ content: `**Usage**: \`/admin transfer <new_id> user:<old_user>\``, ephemeral });

            const userExists = await doesUserExist(user.id);
            if (!userExists) return interaction.reply({ content: `User ${user.toString()} is not a player.`, ephemeral });

            return interaction.reply({ content: `Are you sure you want to proceed transferring account details?\nOld Account: ${user.toString()}\nNew Account: <@${args[0]}>`, components: [OfferRow], ephemeral }).then((msg) => {
                const collector = msg.createMessageComponentCollector({ filter: (r) => r.user.id === interaction.user.id, componentType: ComponentType.Button, time: 30000 });

                collectComponentUpdates(collector, async r => {
                    collector.stop();
                    if (r.customId === "cancel") return interaction.followUp({ content: "Action cancelled", ephemeral });
                    if (!user || !args[0]) return interaction.followUp({ content: "Action failed", ephemeral });

                    try {
                        await transferAccount(user.id, args[0]);
                        return interaction.followUp({ content: `Transfer successful!\nOld Account: ${user.toString()}\nNew Account: <@${args[0]}>`, ephemeral });
                    } catch {
                        return interaction.followUp({ content: `Transfer failed`, ephemeral });
                    };
                });
            });
        };

        // // Recover Deleted Items
        // if (cmd === "recover") {
        //     if (!user || user.bot) return interaction.reply({ content: `**Usage**: \`/admin recover user:<user>\``, ephemeral });

        //     db.serialize(async () => {
        //         if (args[0] === "--save") {
        //             // Write to JSON
        //             let recover = await query(`SELECT * FROM weapons WHERE id = '759855947920310393'`);

        //             fs.writeFile('Storage/recover.json', JSON.stringify(recover), (err) => {
        //                 if (err) console.error(err);
        //             });
        //             return interaction.reply({ content: `Saved **${user.username}**'s items to recover.json`, ephemeral });
        //         };

        //         let recover = JSON.parse(fs.readFileSync('Storage/recover.json', 'utf8'));

        //         await query(`DELETE FROM weapons WHERE id = ${user.id}`);

        //         for (const rec of recover) {
        //             await query(`INSERT INTO weapons (id, itemid, uniqueid, level, ascension, purity, character, substats) values ('${rec.id}', ${rec.itemid}, '${rec.uniqueid}', ${rec.level}, ${rec.ascension}, ${rec.purity}, ${rec.character}, ${rec.substats ? `'${rec.substats}'` : "NULL"})`);
        //         };

        //         return interaction.reply({ content: `Successfully recovered **${user.username}**'s items`, ephemeral });
        //     });
        // };

        // Give mod perms
        if (cmd === "promote") {
            if (!user || user.bot) return interaction.reply({ content: `Please specify a valid user to promote\nUsage: \`/admin promote <1-5> user:<user>\`\nExample: \`/admin promote 2 user:\``, ephemeral });
            if (!args[0] || isNaN(parseInt(args[0])) || parseInt(args[0]) > 5 || parseInt(args[0]) < 1) return interaction.reply({ content: `Please input a number between 1 (lowest) to 5 (highest)\nExample: \`/admin promote 2 user:\``, ephemeral });

            const moderators = JSON.parse(fs.readFileSync('Storage/moderators.json', 'utf8'));
            moderators[user.id] = parseInt(args[0]);

            fs.writeFile('Storage/moderators.json', JSON.stringify(moderators), (err) => {
                if (err) console.error(err);
            });

            return interaction.reply({ content: `${user.username} was promoted to ${args[0]}`, ephemeral });
        };

        // Take mod perms
        if (cmd === "demote") {
            if (!user || user.bot) return interaction.reply({ content: `Please specify a valid user to demote\nUsage: \`/admin demote user:<user>\``, ephemeral });

            const moderators = JSON.parse(fs.readFileSync('Storage/moderators.json', 'utf8'));
            delete moderators[user.id];
            fs.writeFile('Storage/moderators.json', JSON.stringify(moderators), (err) => {
                if (err) console.error(err);
            });
            return interaction.reply({ content: `${user.username} was demoted in mod rank`, ephemeral });
        };

        // Edit Rolling Cow
        if (cmd === "cow") {
            if (!args[0]) return interaction.reply({ content: `Start, cancel or edit \`/rolling cow\` settings\n\n**Usage**: \`/cow [start|cancel|view|edit] --flags:<param>\`\n\n**Flags**\n\`days\`: number\n\`rollsPerDay\`: number\n\`fightsPerCharacter\`: number\n\`timeInMinutes\`: number\n\`level\`: number\n\`clvl\`: number\n\`goldenCowChance\`: number (0-1)`, ephemeral });

            if (args[0] === "cancel") {
                const previousStart = cowSettings.start;
                const eventDays = Number.isFinite(Number(cowSettings.days)) ? Math.max(1, Math.floor(Number(cowSettings.days))) : 5;

                // Put the event beyond its reward day before clearing participants.
                cowSettings.start = Date.now() - ((eventDays + 1) * 24 * 60 * 60 * 1000);
                try {
                    await fs.promises.writeFile('Storage/rolling.json', JSON.stringify(cowSettings));
                } catch (err) {
                    cowSettings.start = previousStart;
                    console.error(err);
                    return interaction.reply({ content: `Failed to persist the Rolling Cow cancellation. No player data was changed.`, ephemeral });
                };

                await updateUsersAndCache(interaction.client, "*", {
                    updates: {
                        cow_participation: { type: "set", value: null },
                        cow_chars: { type: "set", value: [] },
                        cow_timer: { type: "set", value: null },
                        cow_rolled_today: { type: "set", value: 0 },
                    },
                });

                return interaction.reply({ content: `Cancelled \`/rolling cow\` without sending rewards. Player event data was cleared and parties were unlocked.`, ephemeral });
            };

            if (args[0] === "start") {
                await startRollingCow(interaction.client);

                return interaction.reply({ content: `Reset and started \`/rolling cow\` with settings:\n\n${JSON.stringify(cowSettings)}`, ephemeral });
            };

            // View raw settings
            if (args[0] === "view") {
                return interaction.reply({ content: `Rolling Cow Settings:\n\n${JSON.stringify(cowSettings)}`, ephemeral });
            };

            // Update flags
            if (args[0] === "edit") {
                const flags = args.filter((s) => s.startsWith("--")).map((s) => s.slice(2));

                for (const flag of flags) {
                    const [key, val] = flag.split(":");
                    if (key in cowSettings) {
                        cowSettings[key] = isNaN(parseFloat(val)) ? val : parseFloat(val);
                    };
                };

                fs.writeFile('Storage/rolling.json', JSON.stringify(cowSettings), (err) => {
                    if (err) console.error(err);
                });

                return interaction.reply({ content: `Edited \`/rolling cow\` settings:\n\n${JSON.stringify(cowSettings)}`, ephemeral });
            };
        };

        // Repeat text
        if (cmd === "say") {
            if (interaction.channel?.isSendable()) {
                interaction.channel.send(args.join(" "));
                return interaction.reply({ content: "Message sent", ephemeral });
            } else {
                return interaction.reply({ content: "Cannot send messages in this channel", ephemeral });
            };
        };

        // Stampede participation
        if (cmd === "participation") {
            if (!user || user.bot || (args[0] !== undefined && (isNaN(args[0] as any) || (args[0] as any) < 1))) return interaction.reply({ content: `Retrieve stampede participation points and damage\n\n**Usage**: \`/mod participation <past:number> user:\`\n\n**Options**\n\`past\`: Retrieve older stampede participations. 1 is the current stampede, 2 the previous one, 3 the one before that etc. Leaving it empty will default to 1`, ephemeral });
            const past = parseInt(args[0]) || 1;

            const stampedes = await getPastSettledStampedes(past);
            if (past > stampedes.length) return interaction.reply({ content: `There are no older logs`, ephemeral });
            const participation = stampedes[past - 1].participation; // [0: damage, 1: rounds played]

            const damage = Array.isArray(participation[user.id]) ? participation[user.id]?.[0] : (participation[user.id] as any) ?? 0;
            const global = Object.values(participation).reduce((acc, cur) => acc + (Array.isArray(cur) ? cur[0] : cur), 0);

            return interaction.reply({ content: `Stampede #${stampedes[past - 1].rowid} - Participation of ${user.username}\nDamage: ${damage}\nParticipation: ${participation[user.id]?.[1] ?? 0}\nGlobal share: ${Math.floor(10000 * damage / global) / 100}% (${damage}/${global})`, ephemeral });
        };

        // Refund raid attempts
        if (cmd === "raid") {
            const usage = "Refund raid attempts\n\n**Usage**: `/admin action:raid refund [count] user:<user>`\n\n**Options**\n`count`: Number of attempts to refund. Defaults to `1`\n`user`: User whose attempts will be refunded. The raid targeted is the latest raid of their guild";

            if (args[0] !== "refund") return interaction.reply({ content: usage, ephemeral });

            if (!user || user.bot) return interaction.reply({ content: `Error: missing user object\n\n${usage}`, ephemeral });

            if (args[1] !== undefined && !/^\d+$/.test(args[1])) return interaction.reply({ content: `Error: \`count\` must be a whole number of at least 1\n\n${usage}`, ephemeral });

            const count = args[1] === undefined ? 1 : parseInt(args[1]);
            if (isNaN(count) || count < 1) return interaction.reply({ content: `Error: \`count\` must be a number of at least 1\n\n${usage}`, ephemeral });

            const stats = await getUserSchema(user.id);
            if (!stats?.guild) return interaction.reply({ content: `Error: ${user.toString()} is not in a guild, so there is no raid to refund attempts for`, ephemeral });

            const raid = await getLatestRaid(stats.guild);
            if (!raid) return interaction.reply({ content: `Error: ${user.toString()}'s guild has no recent raid`, ephemeral });

            const attemptsUsed = raid.participation[user.id]?.[1] ?? 0;
            if (attemptsUsed === 0) return interaction.reply({ content: `Error: ${user.toString()} has no recorded attempts in raid \`#${raid.rowid}\``, ephemeral });

            // 4 = DAILY_RAID_ATTEMPTS in raid.ts
            const attemptsTotal = Math.min(5, Math.floor((Date.now() - new Date(raid.start_date).getTime()) / (24 * 60 * 60 * 1000)) + 1) * 4;

            const refund = Math.min(count, attemptsUsed);
            const result = await refundRaidAttempts(raid.rowid, user.id, refund);
            if (!result) return interaction.reply({ content: `Error: failed to refund attempts for raid \`#${raid.rowid}\``, ephemeral });

            if (result.after >= result.before) return interaction.reply({ content: `Error: no attempts were refunded for ${user.toString()} in raid \`#${raid.rowid}\``, ephemeral });

            let notes = "";
            if (refund < count) notes += `\n> Clamped to **${refund}**; ${user.toString()} only had **${result.before}** attempt${result.before > 1 ? "s" : ""} used.`;
            if (raid.end_date) notes += `\n> Note: this raid has already ended, so the refunded attempts have no effect.`;

            return interaction.reply({ content: `Refunded **${result.before - result.after}** raid attempt${result.before - result.after > 1 ? "s" : ""} for ${user.toString()}\nRaid: \`#${raid.rowid}\`\nAttempts used: **${result.before}** -# **${result.after}**/${attemptsTotal} (${attemptsTotal - result.after} left)${notes}`, ephemeral });
        };

        // Referral management
        if (cmd === "referral") {
            const usage = "Manually assign or clear a player's referrer\n\n**Usage**: `/admin action:referral <add|remove|info> <referrer_id> user:<user>`\n\n**Options**\n`add`: Set the player's referrer. Requires the referrer's Discord ID in the action string\n`remove`: Clear the player's referrer\n`info`: Show the player's referrer and that referrer's claimable status\n\n**Flags**\n`--force`: Overwrite an existing referrer (add only)";

            const flags = args.filter(arg => arg.startsWith("--")).map(flag => flag.slice(2));
            args = args.filter(arg => !arg.startsWith("--"));

            const sub = args.shift()?.toLowerCase();
            const referrerId = args[0];

            if (!user || user.bot) return interaction.reply({ content: `Error: missing user object\n\n${usage}`, ephemeral });
            if (!sub || !["add", "remove", "info"].includes(sub)) return interaction.reply({ content: `Error: must be one of \`add\`, \`remove\` or \`info\`\n\n${usage}`, ephemeral });

            const stats = await getUserSchema(user.id);
            if (!stats) return interaction.reply({ content: `Error: ${user.toString()} is not a player.`, ephemeral });

            // Keep a referrer's claimed reward count in sync with the referrals they actually have left.
            // Removing or reassigning a referral otherwise leaves their count too high, which permanently
            // blocks them from claiming rewards for the referrals they still own.
            const clampReferrerClaims = async (referrer: string, action: "removed" | "reassigned"): Promise<string> => {
                const referrerStats = await getUserSchema(referrer);
                if (!referrerStats) return "";

                const referred = await getReferredUsers(referrer);
                referred.forEach((e) => e.level = userLevel(e.xp));
                const qualified = referred.filter((e) => e.level >= 25 && e.floor >= 30).length;
                if (referrerStats.referrals_claimed <= qualified) return "";

                const before = referrerStats.referrals_claimed;
                const applied = await updateUsersAndCache(interaction.client, referrer, {
                    updates: {
                        referrals_claimed: { type: "set", value: qualified },
                    },
                    evictCache: true,
                });

                if (applied === undefined || applied < 1) return `\n> ⚠️ Failed to adjust <@${referrer}>'s claimed reward count, still **${before}** with **${qualified}** qualified referral(s).`;

                // Exactly one over-claimed reward means the referral we just took away was rewarded already
                const overClaimed = before - qualified;
                const duplicate = overClaimed === 1
                    ? `\n> ⚠️ <@${referrer}> had already claimed the reward for the referral that was just ${action}; pointing the player back at them would grant it a second time.`
                    : `\n> ⚠️ <@${referrer}> was over-claimed by **${overClaimed}** reward(s), which may already have been sent to their mailbox.`;

                return `\n> Adjusted <@${referrer}>'s claimed reward count from **${before}** to **${qualified}** to match the referrals they have left.${duplicate}`;
            };

            // Show referral status
            if (sub === "info") {
                let referrer = stats.referred_by;

                // Optionally inspect the claimable status of some other referrer
                if (referrerId) {
                    if (!/^\d+$/.test(referrerId)) return interaction.reply({ content: `Error: \`referrer_id\` must be a valid Discord ID\n\n${usage}`, ephemeral });
                    if (referrerId === user.id) return interaction.reply({ content: "Error: A player can't be their own referrer.", ephemeral });
                    if (!await doesUserExist(referrerId)) return interaction.reply({ content: `Error: No player with ID \`${referrerId}\`. Ask them for their \`/referral\` ID.`, ephemeral });
                    referrer = referrerId;
                };

                if (!referrer) return interaction.reply({ content: `${user.toString()} was not referred by anyone.\n\nPass a referrer ID to inspect that referrer's claimable rewards.`, ephemeral });

                const referred = await getReferredUsers(referrer);
                referred.forEach((e) => e.level = userLevel(e.xp));
                const passed = referred.filter((e) => e.level >= 25 && e.floor >= 30);

                const referrerStats = await getUserSchema(referrer);
                const claimed = referrerStats?.referrals_claimed ?? 0;
                const unclaimed = Math.max(0, passed.length - claimed);
                const stale = claimed > passed.length ? `\n> ⚠️ Their claimed count (**${claimed}**) is higher than their qualified referrals (**${passed.length}**), likely a leftover from a removed or reassigned referral.` : "";

                const header = referrerId
                    ? (stats.referred_by
                        ? `${user.toString()} is referred by <@${stats.referred_by}>.\n\nInspecting <@${referrer}>, as requested.`
                        : `${user.toString()} was not referred by anyone.\n\nInspecting <@${referrer}>, as requested.`)
                    : `${user.toString()} was referred by <@${referrer}>`;

                return interaction.reply({ content: `${header}\n\n**Referrer status** (<@${referrer}>)\n- Referred: **${referred.length}** (**${passed.length}** qualified, **${referred.length - passed.length}** pending)\n- Rewards already claimed: **${claimed}**\n- Unclaimed rewards: **${unclaimed}**${stale}`, ephemeral });
            };

            // Assign a referrer
            if (sub === "add") {
                if (!referrerId || !/^\d+$/.test(referrerId)) return interaction.reply({ content: `Error: \`referrer_id\` must be a valid Discord ID\n\n${usage}`, ephemeral });
                if (referrerId === user.id) return interaction.reply({ content: "Error: A player can't refer themselves.", ephemeral });

                const referrerStats = await getUserSchema(referrerId);
                if (!referrerStats) return interaction.reply({ content: `Error: No player with ID \`${referrerId}\`. Ask them for their \`/referral\` ID.`, ephemeral });

                // Walk the referrer's chain of referrers: if it leads back to this player the assignment would
                // create a referral loop, letting already-progressed players qualify each other for rewards.
                // Chains are only a couple of links deep in practice, so this stays well within the reply budget.
                let ancestor: string | null = referrerStats.referred_by;
                const chain: string[] = [referrerId];
                while (ancestor && chain.length < 10) {
                    if (ancestor === user.id) return interaction.reply({ content: `Error: <@${referrerId}> is already referred by ${user.toString()}, so they can't refer each other.`, ephemeral });
                    if (chain.includes(ancestor)) break; // pre-existing loop in the data
                    chain.push(ancestor);
                    ancestor = (await getUserSchema(ancestor))?.referred_by ?? null;
                };

                if (stats.referred_by) {
                    if (!flags.includes("force")) return interaction.reply({ content: `Error: ${user.toString()} was already referred by <@${stats.referred_by}>. Pass \`--force\` to overwrite it.`, ephemeral });
                    if (stats.referred_by === referrerId) return interaction.reply({ content: `${user.toString()} is already referred by <@${referrerId}>.`, ephemeral });
                };

                const previous = stats.referred_by;

                const applied = await updateUsersAndCache(interaction.client, user.id, {
                    updates: {
                        referred_by: { type: "set", value: referrerId },
                    },
                    evictCache: true,
                });

                if (applied === undefined) return interaction.reply({ content: "Error: Failed to write to the database.", ephemeral });
                if (applied < 1) return interaction.reply({ content: `Error: ${user.toString()} is not a player.`, ephemeral });

                const referred = await getReferredUsers(referrerId);
                referred.forEach((e) => e.level = userLevel(e.xp));
                const passed = referred.filter((e) => e.level >= 25 && e.floor >= 30);
                const unclaimed = Math.max(0, passed.length - referrerStats.referrals_claimed);

                // The previous referrer keeps their claim count otherwise, which costs them a future reward
                const notes = previous && previous !== referrerId ? await clampReferrerClaims(previous, "reassigned") : "";

                return interaction.reply({ content: `Action Successful: ${user.toString()} was referred by <@${referrerId}>${previous ? ` (previously <@${previous}>)` : ""}\n\n<@${referrerId}> now has **${referred.length}** referred players (**${passed.length}** qualified) and **${unclaimed}** unclaimed reward(s). This only unlocks their \`/referral\` claim once they reach level 25 and floor 30.${notes}`, ephemeral });
            };

            // Clear a referrer
            if (sub === "remove") {
                if (!stats.referred_by) return interaction.reply({ content: `Error: ${user.toString()} was not referred by anyone.`, ephemeral });

                const previous = stats.referred_by;

                const applied = await updateUsersAndCache(interaction.client, user.id, {
                    updates: {
                        referred_by: { type: "set", value: null },
                    },
                    evictCache: true,
                });

                if (applied === undefined) return interaction.reply({ content: "Error: Failed to write to the database.", ephemeral });
                if (applied < 1) return interaction.reply({ content: `Error: ${user.toString()} is not a player.`, ephemeral });

                // The referrer keeps their claim count otherwise, which costs them a future reward
                const notes = await clampReferrerClaims(previous, "removed");

                return interaction.reply({ content: `Action Successful: Cleared <@${previous}> as ${user.toString()}'s referrer.${notes}`, ephemeral });
            };
        };

        // Response Time
        if (cmd === "r" || cmd === "response" || cmd === "s_response") {
            const flags = args.filter((s) => s.startsWith("--")).map((s) => s.slice(2));

            if (!user && !flags.includes("rank")) return interaction.reply({ content: "Usage: `/mod response --[flag] user?:`\n\n**Flags**\n`graph`: Draw a graph\n`rank`: Rank users by std\n`range:<num1>:<num2>`: Slice the sample from `num1` to `num2` (optional)\n`interval:<repeat>`: Group repeated runs together to simplify patterns (usage: `interval:2`, `ìnterval:5:averaged`)\n`txt:<param>`: Output a txt file with the specified parameters (usage: `txt`, `txt:raw`, `txt:cleaned`, `txt:sessions`, `txt:timestamps`)", ephemeral });

            if (flags.includes("rank")) {
                return interaction.reply({ content: "Command temporarily disabled", ephemeral });

                // interaction.reply({ content: "loading...", ephemeral });

                // let results = await query(`SELECT id, ${flags.includes("stampede") ? "s_responsetime" : "responsetime"} as rtime FROM dungeon`);

                // results = results.filter((e) => e.rtime);

                // const final: { id: string, var: number, idx: number; }[] = [];
                // for (const res of results) {
                //     const timestamps = res.rtime.split(",").map((e) => parseInt(e));
                //     const resp = timestamps.map((e, i) => timestamps[i + 1] - e).slice(0, -2);
                //     let cleaned = resp.filter((e) => e < 60 * 60 * 1000);
                //     if (cleaned.length < 100) continue;

                //     let minVar = 1 / 0, idx = -1;
                //     for (let i = 0; i < cleaned.length - 100; i += 10) {
                //         if (math.variance(cleaned.slice(i, i + 100)) < minVar) {
                //             minVar = math.variance(cleaned.slice(i, i + 100));
                //             idx = i;
                //         };
                //     };
                //     final.push({ id: res.id, var: minVar, idx });
                // };
                // setTimeout(() => {
                //     interaction.editReply({ content: final.sort((a, b) => a.var - b.var).slice(0, 20).map((e) => `${e.id} ➜ std: ${Math.round(Math.sqrt(e.var) / 10) / 100}s, var: ${Math.round(e.var / 10000) / 100}s²`).join("\n"), ephemeral });
            } else {
                const { reply, imageBuffer } = await getResponseData(user, flags);
                if (!reply && !imageBuffer) return interaction.reply({ content: "An error occured: No data available", ephemeral });

                if (!flags.find((e) => e.startsWith("txt"))) {
                    const attachment = imageBuffer ? [new AttachmentBuilder(imageBuffer, { name: 'graph.png' })] : undefined;
                    return interaction.reply({ content: reply, files: attachment, ephemeral });
                };

                const attachment = new AttachmentBuilder(Buffer.from(reply ?? "", 'utf-8'), { name: 'response.txt' });
                return interaction.reply({ files: [attachment], ephemeral });
            };
        };

        async function sendDmWarning(user: User, type: string) {
            if (type === "botting") {
                user.send(`Hey ${user.username}, you've been caught botting (using self-bots, macros, scripts or similar to automate your progress) which is strictly against our [Terms of Service](<https://rank.top/bot/camelot?page=terms>). Your account has been penalized accordingly. Please refrain from breaking any more terms in the future. Thank you for your understanding <a:GabrielBow:1045095869306912881>\n\n-# If you want to appeal this decision, please open a ticket on our [Support Server](<https://discord.gg/myy9PBCdEW>). Keep in mind that false appeals can increase your penalty.`);

                const chnl = user.client.channels.cache.find(channel => channel.id === "1148646565276299405");

                const { reply } = await getResponseData(user);
                if (chnl?.isSendable()) chnl.send(reply ?? "error getting response data");
                const { imageBuffer } = await getResponseData(user, ["graph"]);
                if (chnl?.isSendable()) {
                    const attachment = imageBuffer ? [new AttachmentBuilder(imageBuffer, { name: 'graph.png' })] : undefined;
                    if (attachment) chnl.send({ files: attachment });
                };

                // Update users table

                await updateUsers(user.id, {
                    dungeon_responsetime: { type: "set", value: [] },
                });
            };

            if (type === "alting") {
                user.send(`Hey ${user.username}, you've been caught alting (using alternative accounts to help your main account progress) which is strictly against our [Terms of Service](<https://rank.top/bot/camelot?page=terms>). Your account has been penalized accordingly. Please refrain from breaking any more terms in the future. Thank you for your understanding <a:GabrielBow:1045095869306912881>\n\n-# If you want to appeal this decision, please open a ticket on our [Support Server](<https://discord.gg/myy9PBCdEW>). Keep in mind that false appeals can increase your penalty.`);
            };

            if (type === "tos") {
                user.send(`Hey ${user.username}, you've been caught breaking our [Terms of Service](<https://rank.top/bot/camelot?page=terms>). Your account has been penalized accordingly. Please refrain from breaking any more terms in the future. Thank you for your understanding <a:GabrielBow:1045095869306912881>\n\n-# If you want to appeal this decision, please open a ticket on our [Support Server](<https://discord.gg/myy9PBCdEW>). Keep in mind that false appeals can increase your penalty.`);
            };

            return;
        };

        // Warn
        if (cmd === "warn") {
            if (!args[0] || !user) return interaction.reply({ content: "Usage: `/admin action:warn <option>`\n\n**Options**\n`botting`\n`alting`\n`tos`", ephemeral });

            await sendDmWarning(user, args[0]);

            switch (args[0]) {
                case "botting": return interaction.reply({ content: `Successfully warned ${user.username} for botting`, ephemeral });
                case "alting": return interaction.reply({ content: `Successfully warned ${user.username} for alting`, ephemeral });
                case "tos": return interaction.reply({ content: `Successfully warned ${user.username} for breaking the ToS`, ephemeral });
            };
        };

        // Penalize
        if (cmd === "penalize" || cmd === "punish" || cmd === "penalty") {
            if (!args[0] || !user) return interaction.reply({ content: "Usage: `/admin action:penalty <option>`\n\n**Options**\n`botting`\n`alting`\n`tos`", ephemeral });

            // Send DM
            await sendDmWarning(user, args[0]);

            // Apply penalties
            await updateUsers(user.id, {
                coins: { type: "set", value: 0 },
                bank: { type: "set", value: 0 },
            });

            if (args[0] === "botting") {
                const stats = await getUserSchema(user.id);
                if (stats && stats.class !== null) {
                    stats.dungeon_classlevels[stats.class] = Math.floor(stats.dungeon_classlevels[stats.class] * 0.4); // classLevelToXP(parseInt(args[1]));

                    // Update users table
                    await updateUsers(user.id, {
                        dungeon_classlevels: { type: "set", value: stats.dungeon_classlevels },
                    });
                };
            };

            // Return
            switch (args[0]) {
                case "botting": return interaction.reply({ content: `Successfully penalized ${user.username} for botting`, ephemeral });
                case "alting": return interaction.reply({ content: `Successfully penalized ${user.username} for alting`, ephemeral });
                case "tos": return interaction.reply({ content: `Successfully penalized ${user.username} for breaking the ToS`, ephemeral });
            };
        };

    },
};

export default exportCommand;
