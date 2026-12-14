import { collectComponentUpdates } from "../Modules/buttonInteractions";
import { EmbedBuilder, ComponentType } from "discord.js";
import { search, getDetailedStats, rarityColor, FRAGMENTA_MAX_LEVEL, getFragmentaCost, getFragmentaLevel, formatNumberWithQuotes } from "../Modules/functions";
import { OfferRow } from "../Modules/components";
import { SlashCommand } from "../types";
import { ownsCharacter } from '../Modules/queries';
import { withTransaction } from '../postgres';
import { achievements } from '../Modules/achievements';
import { items } from '../Modules/items';

const exportCommand: SlashCommand = {
    name: 'refine',
    async execute({ interaction, author }) {

        const maxRefinedCount = Object.values(author.schema.char_ref).filter(refinement => refinement >= 6).length;
        for (const id of [109, 110, 111, 112]) await achievements[id].check(interaction, interaction.user, maxRefinedCount);

        const choice = interaction.options.getString('character') ?? "";
        const flag = interaction.options.getString('flag');

        let char = search(choice, author.schema.chars, interaction);
        if (!char?.name) return;
        if (!(await ownsCharacter(interaction.user.id, author.schema.chars, char.id))) return interaction.reply(`You don't have a copy of **${char.name}**`);

        let stats = await getDetailedStats(char.id, author.schema, author.schema.dungeon_classlevels);
        const fragLevel = getFragmentaLevel(author.schema, char.id);
        const fragmentaMode = char.rarity === "EX" && stats.ref >= 6;

        if (stats.ref > 5 && !fragmentaMode) return interaction.reply(`**${char.name}** has already reached the max refinement level`);

        if (fragmentaMode) {
            if (fragLevel >= FRAGMENTA_MAX_LEVEL) return interaction.reply(`**${char.name}** has already reached the maximum Fragmenta level`);

            const fragmenta = items[860];
            const fragmentaOwned = author.schema.items[860] ?? 0;
            const nextCost = getFragmentaCost(fragLevel + 1);

            let levels = 1;
            let fragmentaCost = nextCost;
            if (flag === "max") {
                levels = 0;
                fragmentaCost = 0;
                for (let level = fragLevel + 1; level <= FRAGMENTA_MAX_LEVEL; level++) {
                    const cost = getFragmentaCost(level);
                    if (fragmentaCost + cost > fragmentaOwned || fragmentaCost + cost > author.schema.ssshard) break;
                    fragmentaCost += cost;
                    levels++;
                };
                if (levels === 0) return interaction.reply(`You don't have enough ${fragmenta.emoji} **__${fragmenta.name}__** or <:ss_shard:917203009543503892> **SS shards** for the next level (${fragmenta.emoji}**x${nextCost}** + <:ss_shard:917203009543503892>**x${nextCost}**)`);
            };

            const shardCost = fragmentaCost;
            if (fragmentaOwned < fragmentaCost) return interaction.reply(`You don't have enough ${fragmenta.emoji} **__${fragmenta.name}__** (**${fragmentaOwned}**/${fragmentaCost})`);
            if (author.schema.ssshard < shardCost) return interaction.reply(`You don't have enough shards (**${author.schema.ssshard}**/${shardCost}<:ss_shard:917203009543503892>)`);

            const targetLevel = fragLevel + levels;
            const preview = {
                ...author.schema,
                char_fragmenta: { ...(author.schema.char_fragmenta ?? {}), [char.id]: targetLevel },
            };
            const stats2 = await getDetailedStats(char.id, preview, author.schema.dungeon_classlevels);
            const thumbnail = char.getImage(author.schema.premium, author.schema.custom_skins[char.id], author.schema.char_skin[char.id]);

            const Embed = new EmbedBuilder()
                .setTitle(char.name.slice(0, 256))
                .setColor(rarityColor(char.rarity))
                .setDescription(`Raising ${fragmenta.emoji} **Fragmenta Lv. ${fragLevel} ➜ ${targetLevel}** for ${fragmenta.emoji}**x${fragmentaCost}** and <:ss_shard:917203009543503892>**x${shardCost}**${levels > 1 ? `\n**Levels gained**: **${levels}**` : ""}\n-# Each level grants **+3 HP**, **+1 ATK**, and **+1 DEF** to base stats.`)
                .addFields(
                    { name: 'HP ️️️💖', value: `${stats.hp} -> **${stats2.hp}**`, inline: true },
                    { name: 'ATK ️️⚔️', value: `${stats.atk} -> **${stats2.atk}**`, inline: true },
                    { name: 'DEF ️️️🛡️', value: `${stats.def} -> **${stats2.def}**`, inline: true },
                )
                .setThumbnail(thumbnail)
                .setFooter({ text: `EP: ${formatNumberWithQuotes(stats.ep)} -> ${formatNumberWithQuotes(stats2.ep)}\nFragmenta: ${targetLevel}/${FRAGMENTA_MAX_LEVEL}` });

            interaction.reply({ embeds: [Embed], components: [OfferRow], fetchReply: true }).then(msg => {

                const confirm = msg.createMessageComponentCollector({ filter: (r) => r.user.id === interaction.user.id && r.customId === "confirm", componentType: ComponentType.Button, time: 30000 });
                const cancel = msg.createMessageComponentCollector({ filter: (r) => r.user.id === interaction.user.id && r.customId === "cancel", componentType: ComponentType.Button, time: 30000 });

                collectComponentUpdates(confirm, async () => {
                    confirm.stop(), cancel.stop();

                    try {
                        const result = await withTransaction(async (client) => {
                            const { rows: [user] } = await client.query(
                                `SELECT ssshard, char_ref, char_fragmenta, items FROM users WHERE id = $1 FOR UPDATE`,
                                [interaction.user.id]
                            );
                            if (!user) return { error: "missing-user" as const };

                            const currentRef = Number(user.char_ref?.[char.id] ?? 0);
                            const currentFrag = Number(user.char_fragmenta?.[char.id] ?? 0);
                            if (currentRef !== stats.ref || currentRef < 6 || currentFrag !== fragLevel) return { error: "stale" as const };
                            if (currentFrag >= FRAGMENTA_MAX_LEVEL) return { error: "maxed" as const };

                            const owned = Number(user.items?.[860] ?? 0);
                            if (owned < fragmentaCost) return { error: "fragmenta" as const, balance: owned };
                            if (Number(user.ssshard) < shardCost) return { error: "shards" as const, balance: Number(user.ssshard) };

                            await client.query(
                                `UPDATE users
                                 SET ssshard = ssshard - $2,
                                     items = jsonb_set(COALESCE(items, '{}'::jsonb), ARRAY[$3::text], to_jsonb(GREATEST(0, COALESCE((items->>$3)::int, 0) - $4))),
                                     char_fragmenta = jsonb_set(COALESCE(char_fragmenta, '{}'::jsonb), ARRAY[$5::text], to_jsonb($6::int))
                                 WHERE id = $1`,
                                [interaction.user.id, shardCost, "860", fragmentaCost, String(char.id), targetLevel]
                            );

                            return { targetLevel };
                        });

                        if ("error" in result) {
                            if (!interaction.channel?.isSendable()) return;
                            switch (result.error) {
                                case "missing-user":
                                case "stale": return interaction.channel.send(`An error occurred, please try again`);
                                case "maxed": return interaction.channel.send(`**${char.name}** has already reached the maximum Fragmenta level`);
                                case "fragmenta": return interaction.channel.send(`You don't have enough ${fragmenta.emoji} **__${fragmenta.name}__** (**${result.balance}**/${fragmentaCost})`);
                                case "shards": return interaction.channel.send(`You don't have enough shards (**${result.balance}**/${shardCost}<:ss_shard:917203009543503892>)`);
                            };
                            return;
                        };

                        interaction.client.userCache.delete(interaction.user.id);
                        if (interaction.channel?.isSendable()) interaction.channel.send(`Raised **${char.name}**'s Fragmenta level${levels > 1 ? ` by **${levels}**` : ""} to **${targetLevel}** successfully!`);
                    } catch (e) {
                        console.error('Fragmenta refine transaction failed:', e);
                        if (interaction.channel?.isSendable()) interaction.channel.send("An error occurred, please try again");
                    };
                });

                collectComponentUpdates(cancel, async () => {
                    confirm.stop(), cancel.stop();
                    if (interaction.channel?.isSendable()) interaction.channel.send("Action cancelled");
                });

                confirm.on('end', () => {
                    interaction.editReply({ components: [] });
                });

            });

            return;
        };

        let shardRarity = char.rarity === "EX" || char.rarity === "VIP" ? "ss" : char.rarity.toLowerCase();
        let shardType = shardRarity + "shard" as 'ssshard' | 'sshard' | 'ashard' | 'bshard' | 'cshard' | 'dshard';
        let shardAmount = 0, price = 0, shardStr = "", basePrice = 0;
        switch (char.rarity) {
            case "VIP":
            case "EX": shardStr = "<:ss_shard:917203009543503892>"; basePrice = 2500; break;
            case "SS": shardStr = "<:ss_shard:917203009543503892>"; basePrice = 1500; break;
            case "S": shardStr = "<:s_shard:917202925514817566>"; basePrice = 750; break;
            case "A": shardStr = "<:a_shard:917202904862052392>"; basePrice = 500; break;
            case "B": shardStr = "<:b_shard:917202862851899392>"; basePrice = 300; break;
            case "C": shardStr = "<:c_shard:917202862499582002>"; basePrice = 200; break;
            case "D": shardStr = "<:d_shard:917202840563363891>"; basePrice = 100; break;
            default: shardStr = "<:ss_shard:917203009543503892>"; basePrice = 999999999; break;
        };

        // Refine once by default, or as many times as affordable with the max flag
        let levels = 1;
        if (flag === "max") {
            levels = 0;
            for (let i = stats.ref; i < 6; i++) {
                const nextShards = shardAmount + 16 * (i + 1);
                const nextPrice = price + basePrice * (i + 1);
                if (nextShards > author.schema[shardType] || nextPrice > author.schema.coins) break;
                shardAmount = nextShards;
                price = nextPrice;
                levels++;
            };
            if (levels === 0) return interaction.reply(`You don't have enough shards or coins to refine **${char.name}**`);
        } else {
            shardAmount = 16 * (stats.ref + 1);
            price = basePrice * (stats.ref + 1);
        };

        if (author.schema[shardType] < shardAmount) return interaction.reply(`You don't have enough shards (**${author.schema[shardType]}**/${shardAmount}${shardStr})`);
        if (author.schema.coins < price) return interaction.reply(`You don't have enough coins. You need ${price}`);

        const targetRef = stats.ref + levels;
        const preview = { ...author.schema, char_ref: { ...author.schema.char_ref, [char.id]: targetRef } };
        let stats2 = await getDetailedStats(char.id, preview, author.schema.dungeon_classlevels);

        // Thumbnail
        const thumbnail = char.getImage(author.schema.premium, author.schema.custom_skins[char.id], author.schema.char_skin[char.id]);

        const Embed = new EmbedBuilder()
            .setTitle(char.name.slice(0, 256))
            .setColor(rarityColor(char.rarity))
            .setDescription(`Raising ${targetRef === 6 ? "<:refinement_gold:1046869941011365899>" : "<:refinement:869132309125824552>"} for ${shardStr}**x${shardAmount}** and **${price}**<:coins:872926669055356939>${levels > 1 ? `\n**Ref**. ${stats.ref} ➜ **${targetRef}**` : ""}`)
            .addFields(
                { name: 'HP ️️️💖', value: `${stats.hp} -> **${stats2.hp}**`, inline: true },
                { name: 'ATK ️️⚔️', value: `${stats.atk} -> **${stats2.atk}**`, inline: true },
                { name: 'DEF ️️️🛡️', value: `${stats.def} -> **${stats2.def}**`, inline: true },
            )
            .setThumbnail(thumbnail)
            .setFooter({ text: `EP: ${formatNumberWithQuotes(stats.ep)} -> ${formatNumberWithQuotes(stats2.ep)}${targetRef === 6 ? `\nExpertise: ${stats.expertise} -> ${stats2.expertise}` : ""}` });
        interaction.reply({ embeds: [Embed], components: [OfferRow], fetchReply: true }).then(msg => {

            const confirm = msg.createMessageComponentCollector({ filter: (r) => r.user.id === interaction.user.id && r.customId === "confirm", componentType: ComponentType.Button, time: 30000 });
            const cancel = msg.createMessageComponentCollector({ filter: (r) => r.user.id === interaction.user.id && r.customId === "cancel", componentType: ComponentType.Button, time: 30000 });

            collectComponentUpdates(confirm, async () => {
                confirm.stop(), cancel.stop();
                if (!char) return;

                try {
                    // Lock the user row so the validation and the update happen atomically
                    const result = await withTransaction(async (client) => {
                        const { rows: [user] } = await client.query(
                            `SELECT coins, ${shardType}, char_ref FROM users WHERE id = $1 FOR UPDATE`,
                            [interaction.user.id]
                        );
                        if (!user) return { error: "missing-user" as const };

                        const currentRef = Number(user.char_ref?.[char.id] ?? 0);
                        if (currentRef !== stats.ref) return { error: "stale" as const };
                        if (currentRef > 5) return { error: "maxed" as const };

                        const shardBalance = Number(user[shardType] ?? 0);
                        if (shardBalance < shardAmount) return { error: "shards" as const, balance: shardBalance };
                        if (Number(user.coins) < price) return { error: "coins" as const, balance: Number(user.coins) };

                        const charRef: Record<number, number> = { ...user.char_ref, [char.id]: currentRef + levels };

                        await client.query(
                            `UPDATE users SET coins = coins - $2, ${shardType} = ${shardType} - $3, char_ref = $4::jsonb WHERE id = $1`,
                            [interaction.user.id, price, shardAmount, JSON.stringify(charRef)]
                        );

                        return { charRef };
                    });

                    if ("error" in result) {
                        if (!interaction.channel?.isSendable()) return;
                        switch (result.error) {
                            case "missing-user":
                            case "stale": return interaction.channel.send(`An error occurred, please try again`);
                            case "maxed": return interaction.channel.send(`**${char.name}** has already reached the max refinement level`);
                            case "shards": return interaction.channel.send(`You don't have enough shards (**${result.balance}**/${shardAmount}${shardStr})`);
                            case "coins": return interaction.channel.send(`You don't have enough coins (**${result.balance}**/${price})`);
                        };
                        return;
                    };

                    interaction.client.userCache.delete(interaction.user.id);

                    const updatedMaxRefinedCount = Object.values(result.charRef).filter(refinement => refinement >= 6).length;
                    for (const id of [109, 110, 111, 112]) await achievements[id].check(interaction, interaction.user, updatedMaxRefinedCount);

                    if (interaction.channel?.isSendable()) interaction.channel.send(`Raised **${char.name}**'s refinement level${levels > 1 ? ` to **${targetRef}**` : ""} successfully!`);
                } catch (e) {
                    console.error('Refine transaction failed:', e);
                    if (interaction.channel?.isSendable()) interaction.channel.send("An error occurred, please try again");
                };
            });

            collectComponentUpdates(cancel, async () => {
                confirm.stop(), cancel.stop();
                if (interaction.channel?.isSendable()) interaction.channel.send("Action cancelled");
            });

            confirm.on('end', () => {
                interaction.editReply({ components: [] });
            });

        });
    },
};

export default exportCommand;
