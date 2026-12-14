import { collectComponentUpdates } from "../Modules/buttonInteractions";
import fs from 'fs';
import { EmbedBuilder, ComponentType } from "discord.js";
import { achievements } from "../Modules/achievements";
import charInfo, { characters } from "../Modules/chars";
import { userLevel, search, formatNumberWithQuotes, searchItem } from "../Modules/functions";
import { OfferRow } from "../Modules/components";
import { CharacterSchema, CompactUserSchema, SlashCommand } from '../types';
import { getCharacterSchemasOfUser, getOwnedCharacterIds, getUserSchema, insertNewTrade, transferCharacterCopies, updateUsersAndCache } from '../Modules/queries';
import { countOwnedCharacters, expeditionBusyWarning, getBusyCharacterReasons, lastCopyBusyIds, removeCharactersFromExpeditionTeams } from '../Modules/expedition/state';
// import { gadgetInfo } from "../Modules/items";

type GiftCharacter = {
    char: charInfo;
    print?: number;
    isTradeable?: boolean;
};

function parsePrintChoice(choice: string) {
    const match = choice.trim().match(/^(.*?)`?\s*#\s*(\d+)`?$/);
    if (!match) return { name: choice.trim() };
    return { name: match[1].trim(), print: Number(match[2]) };
};

function formatGiftCharacter(entry: GiftCharacter) {
    return `${entry.char.name}${entry.print !== undefined ? `#${entry.print}` : ""}`;
};

function resolveGiftCharacter(choice: string, stats: CompactUserSchema, vipChars: CharacterSchema[], interaction: Parameters<SlashCommand["execute"]>[0]["interaction"], silent = true): GiftCharacter | undefined {
    const parsed = parsePrintChoice(choice);
    const char = search(choice, stats.chars, interaction, silent);
    if (!char) return;

    if (parsed.print !== undefined) {
        if (char.rarity !== "VIP") return;
        const vipChar = vipChars.find((e) => e.charid === char.id && e.print === parsed.print);
        if (vipChar) return { char, print: parsed.print, isTradeable: vipChar.is_tradeable };
        return;
    };

    if (stats.chars.includes(char.id)) return { char };
};

const exportCommand: SlashCommand = {
    name: 'give',
    async execute({ interaction, author }) {

        const subcommand = interaction.options.getSubcommand();
        const user = interaction.options.getUser('user', true);
        if (user.bot) return interaction.reply("You can't send stuff to bots");
        if (user.id === interaction.user.id) return interaction.reply("no <:yogurtKek:794982064553328660>");

        const _stats = await getUserSchema(user.id);
        if (!_stats) return interaction.reply(`**${user.username}** hasn't started playing yet.`);

        // Give coins
        if (subcommand === "coins") {
            const amount = interaction.options.getInteger('amount', true);

            if (userLevel(author.schema.xp) < 25) return interaction.reply(`You must be level 25 or higher to give coins`);

            if (author.schema.coins < amount) return interaction.reply(`You dont have that much coins (your balance: **${author.schema.coins}**<:coins:872926669055356939>)`);
            if (amount < 1) return interaction.reply(`${formatNumberWithQuotes(amount)} coins? <:ConfusedSmug:868988282250346558>`);
            if (amount > 10000000) return interaction.reply(`You can't send more than 10'000'000<:coins:872926669055356939> at once.`);

            return interaction.reply({ content: `Are you sure you want to give **${user.username}** **${formatNumberWithQuotes(amount)}**<:coins:872926669055356939>?${userLevel(_stats.xp) < 25 ? `\n⚠️ **${user.username}** is below level 25 and won't be able to use \`/give\` commands until then.` : ""}`, components: [OfferRow] }).then(msg => {

                const confirm = msg.createMessageComponentCollector({ filter: (r) => r.user.id === interaction.user.id && r.customId === "confirm", componentType: ComponentType.Button, time: 15000 });
                const cancel = msg.createMessageComponentCollector({ filter: (r) => r.user.id === interaction.user.id && r.customId === "cancel", componentType: ComponentType.Button, time: 15000 });

                collectComponentUpdates(confirm, async () => {
                    confirm.stop(), cancel.stop();

                    const stats = await getUserSchema(interaction.user.id);
                    if (!stats) return;
                    if (stats.coins < amount) {
                        if (interaction.channel?.isSendable()) interaction.channel.send(`You dont have that much coins (your balance: **${formatNumberWithQuotes(stats.coins)}**<:coins:872926669055356939>)`);
                        return;
                    };

                    await updateUsersAndCache(interaction.client, interaction.user.id, {
                        updates: {
                            coins: { type: 'increment', value: -amount },
                        },
                    });
                    await updateUsersAndCache(interaction.client, user.id, {
                        updates: {
                            coins: { type: 'increment', value: amount },
                        },
                    });

                    if (interaction.channel?.isSendable()) interaction.channel.send(`${interaction.user.toString()} has sent **${formatNumberWithQuotes(amount)}**<:coins:872926669055356939> to ${user.toString()}`);

                    // Trade Log
                    await insertNewTrade(interaction.user.id, user.id, "coins", amount);
                    const chnl = interaction.client.channels.cache.find(channel => channel.id === "1042922243933622362");
                    const Embed = new EmbedBuilder()
                        .setColor(0xbbffff)
                        .setDescription(`${interaction.user.tag} sent **${formatNumberWithQuotes(amount)}**<:coins:872926669055356939> to **${user.tag}**\n${interaction.user.toString()} ➜ ${interaction.user.id}\n${user.toString()} ➜ ${user.id}`);
                    if (chnl?.isSendable()) chnl.send({ embeds: [Embed] });
                });

                collectComponentUpdates(cancel, async () => {
                    confirm.stop(), cancel.stop();
                    if (interaction.channel?.isSendable()) interaction.channel.send("Action cancelled");
                });

            });
        };

        // Give characters
        if (subcommand === "characters") {
            if (userLevel(author.schema.xp) < 25) return interaction.reply(`You must be level 25 or higher to give characters`);

            const choice = [...new Set((interaction.options.getString('characters') || "").split(",").map((e) => e.trim()))];
            const quantity = interaction.options.getInteger('quantity') ?? 1;
            if (quantity < 1) return interaction.reply(`You need to give at least 1 copy of each character`);

            const stats = author.schema;
            const formatCopy = (entry: GiftCharacter) => `${entry.print === undefined && quantity > 1 ? `${quantity}x ` : ""}${formatGiftCharacter(entry)}`;

            let hasLockedCharacters = false;
            let hasUntradeableCharacters = false;
            const vipChars = await getCharacterSchemasOfUser(interaction.user.id);
            const chars: GiftCharacter[] = [];
            for (const c of choice) {
                const entry = resolveGiftCharacter(c, stats, vipChars, interaction, true);
                if (!entry) continue;
                if (stats.charlock.includes(entry.char.id) || stats.animelock.includes(entry.char.animeInfo.id)) hasLockedCharacters = true;
                if (entry.isTradeable === false) hasUntradeableCharacters = true;
                if (!chars.some((e) => e.char.id === entry.char.id && e.print === entry.print) && !stats.charlock.includes(entry.char.id) && !stats.animelock.includes(entry.char.animeInfo.id) && entry.isTradeable !== false) chars.push(entry);
            };

            if (chars.length === 0) return interaction.reply(hasLockedCharacters ? "⚠️ You're trying to give locked characters, please unlock them first." : hasUntradeableCharacters ? "⚠️ You're trying to give VIP characters that are not tradeable." : `No match found`);

            const missingCopies = chars.find((entry) => (entry.print !== undefined ? 1 : stats.chars.filter((id) => id === entry.char.id).length) < quantity);
            if (missingCopies) return interaction.reply(`You don't have **${quantity}x** **${formatGiftCharacter(missingCopies)}** (you have **${missingCopies.print !== undefined ? 1 : stats.chars.filter((id) => id === missingCopies.char.id).length}**)`);

            const totalCopies = chars.reduce((total, entry) => total + (entry.print !== undefined ? 1 : quantity), 0);
            if (totalCopies > 200) return interaction.reply(`You can't give more than 200 chars at once`);

            const outgoing = new Map<number, number>();
            for (const entry of chars) {
                outgoing.set(entry.char.id, (outgoing.get(entry.char.id) ?? 0) + (entry.print !== undefined ? 1 : quantity));
            };
            const warnedIds = new Set(lastCopyBusyIds(
                await getBusyCharacterReasons(interaction.user.id),
                countOwnedCharacters(stats.chars, vipChars),
                outgoing,
            ));
            const expeditionWarning = warnedIds.size
                ? expeditionBusyWarning(chars.filter((entry) => warnedIds.has(entry.char.id)).map((entry) => formatGiftCharacter(entry)))
                : undefined;

            const charList = chars.map((c) => formatCopy(c).slice(0, 24)).join(", ");
            return interaction.reply({ content: `Are you sure you want to give **${charList.length > 1800 ? (charList + " __+ more__") : charList}** to **${user.username}**?${expeditionWarning ? `\n${expeditionWarning}` : ""}${hasLockedCharacters ? "\n⚠️ You're trying to give locked characters, please unlock them first." : ""}${hasUntradeableCharacters ? "\n⚠️ Some VIP characters were skipped because they are not tradeable." : ""}${userLevel(_stats.xp) < 25 ? `\n⚠️ **${user.username}** is below level 25 and won't be able to use \`/give\` commands until then.` : ""}`, components: [OfferRow] }).then(msg => {

                const confirm = msg.createMessageComponentCollector({ filter: (r) => r.user.id === interaction.user.id && r.customId === "confirm", componentType: ComponentType.Button, time: 15000 });
                const cancel = msg.createMessageComponentCollector({ filter: (r) => r.user.id === interaction.user.id && r.customId === "cancel", componentType: ComponentType.Button, time: 15000 });

                collectComponentUpdates(confirm, async () => {
                    confirm.stop(), cancel.stop();

                    const stats = await getUserSchema(interaction.user.id);
                    if (!stats) return;

                    const vipChars = await getCharacterSchemasOfUser(interaction.user.id);
                    const chars: GiftCharacter[] = [];
                    for (const c of choice) {
                        const entry = resolveGiftCharacter(c, stats, vipChars, interaction, true);
                        if (!entry) continue;
                        if (!chars.some((e) => e.char.id === entry.char.id && e.print === entry.print) && !stats.charlock.includes(entry.char.id) && !stats.animelock.includes(entry.char.animeInfo.id) && entry.isTradeable !== false) chars.push(entry);
                    };

                    if (chars.length === 0) {
                        if (interaction.channel?.isSendable()) interaction.channel.send(hasLockedCharacters ? "⚠️ You've tried giving locked characters, please unlock them first." : `No match found`);
                        return;
                    };

                    const missingCopies = chars.find((entry) => (entry.print !== undefined ? 1 : stats.chars.filter((id) => id === entry.char.id).length) < quantity);
                    if (missingCopies) {
                        if (interaction.channel?.isSendable()) interaction.channel.send(`You don't have **${quantity}x** **${formatGiftCharacter(missingCopies)}** (you have **${missingCopies.print !== undefined ? 1 : stats.chars.filter((id) => id === missingCopies.char.id).length}**)`);
                        return;
                    };

                    const totalCopies = chars.reduce((total, entry) => total + (entry.print !== undefined ? 1 : quantity), 0);
                    if (totalCopies > 200) {
                        if (interaction.channel?.isSendable()) interaction.channel.send(`You can't give more than 200 chars at once`);
                        return;
                    };

                    // A dispatch or manual run may have started since the prompt.
                    const outgoing = new Map<number, number>();
                    for (const entry of chars) {
                        outgoing.set(entry.char.id, (outgoing.get(entry.char.id) ?? 0) + (entry.print !== undefined ? 1 : quantity));
                    };
                    const newlyBusy = lastCopyBusyIds(
                        await getBusyCharacterReasons(interaction.user.id),
                        countOwnedCharacters(stats.chars, vipChars),
                        outgoing,
                    ).filter((id) => !warnedIds.has(id));

                    // Achievements
                    achievements[30].check(interaction, interaction.user, chars.some((e) => e.char.rarity === "S")), achievements[31].check(interaction, interaction.user, chars.some((e) => e.char.rarity === "SS")); // Shared Happiness
                    achievements[32].check(interaction, interaction.user, chars.some((e) => stats.chars[stats.chars.length - 1] === e.char.id && e.char.rarity === "SS")); // Shared Happiness

                    const normalCharacterIds = chars.filter((entry) => entry.print === undefined).flatMap((entry) => Array(quantity).fill(entry.char.id));
                    const printedChars = chars.filter((entry) => entry.print !== undefined);

                    // Update users table
                    const transferred = await transferCharacterCopies(interaction.user.id, user.id, normalCharacterIds, printedChars.map((entry) => ({ charid: entry.char.id, print: entry.print! })));
                    if (!transferred) {
                        if (interaction.channel?.isSendable()) interaction.channel.send("Your character inventory changed. Please try again.");
                        return;
                    };

                    interaction.client.userCache.delete(interaction.user.id);
                    interaction.client.userCache.delete(user.id);

                    // Drop characters that are no longer owned from saved expedition teams.
                    const outgoingIds = [...new Set([...normalCharacterIds, ...printedChars.map((entry) => entry.char.id)])];
                    const freshStats = await getUserSchema(interaction.user.id);
                    const ownedAfter = new Set(await getOwnedCharacterIds(interaction.user.id, freshStats?.chars ?? []));
                    const cleanupIds = outgoingIds.filter((id) => !ownedAfter.has(id));
                    if (cleanupIds.length) {
                        await removeCharactersFromExpeditionTeams(interaction.user.id, cleanupIds).catch((error) => {
                            console.error("ERROR give expedition team cleanup failed:", error);
                        });
                    };

                    for (const char of chars) {
                        // Log Trades
                        if (char.char.rarity === "SS" || char.char.rarity === "EX" || char.print !== undefined) {
                            for (let i = 0; i < (char.print !== undefined ? 1 : quantity); i++) {
                                await insertNewTrade(interaction.user.id, user.id, "char", char.char.id);
                            };
                        };
                    };

                    const charList = chars.map((c) => formatCopy(c).slice(0, 24)).join(", ");
                    const newlyBusyIds = [...new Set(newlyBusy)];
                    const notice = newlyBusyIds.length
                        ? `\n⚠️ ${newlyBusyIds.map((id) => `**${characters[id]?.name ?? `#${id}`}**`).join(", ")} ${newlyBusyIds.length === 1 ? "was" : "were"} on an expedition when they left your account.`
                        : "";
                    if (interaction.channel?.isSendable()) interaction.channel.send(`**${charList.length > 1800 ? (charList + " __+ more__") : charList}** ${chars.length === 1 && quantity === 1 ? "was" : "were"} gifted to **${user.toString()}**${notice}`);

                    // Achievements
                    achievements[1].check(interaction, user), achievements[2].check(interaction, user), achievements[3].check(interaction, user); // Collector
                    achievements[19].check(interaction, user), achievements[20].check(interaction, user), achievements[21].check(interaction, user), achievements[22].check(interaction, user), achievements[23].check(interaction, user); // Diligent

                    // Trade Log
                    const chnl = interaction.client.channels.cache.find(channel => channel.id === "1042922243933622362");
                    const Embed = new EmbedBuilder()
                        .setColor(0xbbffff)
                        .setDescription(`${interaction.user.tag} sent ${chars.map((entry) => `**${characters[entry.char.id].rarity}** **${formatCopy(entry).slice(0, 22)}**`).join(", ")} to **${user.tag}**\n${interaction.user.toString()} ➜ ${interaction.user.id}\n${user.toString()} ➜ ${user.id}`);
                    if (chnl?.isSendable()) chnl.send({ embeds: [Embed] });
                });

                collectComponentUpdates(cancel, async () => {
                    confirm.stop(), cancel.stop();
                    if (interaction.channel?.isSendable()) interaction.channel.send("Action cancelled");
                });

            });
        };

        // Give premium
        if (subcommand === "premium") {
            const tier = interaction.options.getInteger('tier', true);

            const premiumGift = JSON.parse(fs.readFileSync('Storage/premiumGift.json', 'utf8'));
            const premiumGifted = JSON.parse(fs.readFileSync('Storage/premiumGifted.json', 'utf8'));

            if (user.id === interaction.user.id) return interaction.reply("You can't give yourself premium <:Heh:869656740667469864>");

            const stats2 = await getUserSchema(user.id);
            if (!stats2) return interaction.reply(`**${user.username}** hasn't started playing the game yet.`);

            const stats = [author.schema, stats2];

            // If the gifter has no T3+ and isn't an admin return
            if (stats[0].premium < 3 && !process.env.ADMINS.split(",").includes(interaction.user.id)) return interaction.reply("You need to have at least T3 Premium to gift others premium. See our `/patreon` for more information.");
            if (!premiumGifted[interaction.user.id]) premiumGifted[interaction.user.id] = 0;
            let giftLimit = 0;
            let giftTier = 1;

            switch (stats[0].premium) {
                case 3: giftLimit = 1; break;
                case 4: giftLimit = 3; break;
                case 5: giftLimit = 3; break;
                case 6: giftLimit = 4; break;
                case 7: giftLimit = 2, giftTier = 2; break;
                default: false; break;
            };
            if (process.env.ADMINS.split(",").includes(interaction.user.id)) giftLimit = 999999;
            if (tier !== giftTier && !process.env.ADMINS.split(",").includes(interaction.user.id)) return interaction.reply(`You can't gift **T${tier}** premium. Try gifting **T${giftTier}**`);

            if (premiumGifted[interaction.user.id] >= giftLimit) return interaction.reply(`You can only give ${giftLimit} premium away. Premium gifts are resetted on every 1st of the month.${giftLimit === 5 ? "" : ` You can look up our \`/patreon\` if you need more.`}`);

            if (user.bot) return interaction.reply("You can't give premium to bots.");
            if (tier < 1 || tier > 7) return interaction.reply("Invalid tier");

            if (stats[1].premium > tier) return interaction.reply(`**${user.username}** already has premium.`);
            if (stats[1].premium >= tier && !process.env.ADMINS.split(",").includes(interaction.user.id)) return interaction.reply(`**${user.username}** already has premium.`);

            // Stack if Apollo is gifting
            let isStack = false;
            if (stats[1].premium === tier && process.env.ADMINS.split(",").includes(interaction.user.id)) {
                if (premiumGift[user.id]?.date && ((new Date().getTime() - premiumGift[user.id].date) < 1000 * 60 * 60 * 24 * 30)) {
                    premiumGift[user.id] = { "method": "gift", "date": (premiumGift[user.id].date + 1000 * 60 * 60 * 24 * 30) };
                    isStack = true;
                } else {
                    premiumGift[user.id] = { "method": "gift", "date": new Date().getTime() };
                };
            } else {
                premiumGift[user.id] = { "method": "gift", "date": new Date().getTime() };
            };

            // Increment gift count
            premiumGifted[interaction.user.id]++;

            // Write to files
            fs.writeFile('Storage/premiumGift.json', JSON.stringify(premiumGift), (err) => {
                if (err) console.error(err);
            });
            fs.writeFile('Storage/premiumGifted.json', JSON.stringify(premiumGifted), (err) => {
                if (err) console.error(err);
            });

            // Update users table
            await updateUsersAndCache(interaction.client, user.id, {
                updates: {
                    premium: { type: 'set', value: tier },
                },
            });

            return interaction.reply(`${user.toString()} has received ${isStack ? "an additional month of premium!" : "1 month of premium!"}`);
        };

        // Give pass
        if (subcommand === "pass") {
            const stats = author.schema;
            const stats2 = await getUserSchema(user.id);
            if (!stats2) return interaction.reply(`**${user.username}** hasn't started playing yet.`);

            if (stats.jades < 1000) return interaction.reply(`You dont have enough jades (**${stats.jades}**/1000<:eternal_jade:1256124504141201428>)`);
            if (stats.passpurchaselimit >= 5) return interaction.reply(`You can only gift up to 5 passes`);
            if (stats2.pass) return interaction.reply(`**${user.username}** already has a premium pass!`);

            return interaction.reply({ content: `Do you want to give **${user.username}** a premium pass for **1000**<:eternal_jade:1256124504141201428>?`, components: [OfferRow] }).then(msg => {

                const collector = msg.createMessageComponentCollector({ filter: (r) => r.user.id === interaction.user.id, componentType: ComponentType.Button, time: 15000 });

                collectComponentUpdates(collector, async r => {
                    collector.stop();
                    if (r.customId === "cancel") {
                        if (interaction.channel?.isSendable()) interaction.channel.send("Action cancelled");
                        return;
                    };

                    const stats = await getUserSchema(interaction.user.id);
                    const stats2 = await getUserSchema(user.id);
                    if (!stats || !stats2) return;

                    if (stats.jades < 1000) {
                        if (interaction.channel?.isSendable()) interaction.channel.send(`You dont have enough jades (**${stats.jades}**/1000<:eternal_jade:1256124504141201428>)`);
                        return;
                    };
                    if (stats.passpurchaselimit >= 5) {
                        if (interaction.channel?.isSendable()) interaction.channel.send(`You can only gift up to 5 passes`);
                        return;
                    };
                    if (stats2.pass) {
                        if (interaction.channel?.isSendable()) interaction.channel.send(`**${user.username}** already has a premium pass!`);
                        return;
                    };

                    // Charge the giver only if they can still afford it and are under the gift limit.
                    const charged = await updateUsersAndCache(interaction.client, interaction.user.id, {
                        updates: {
                            jades: { type: 'increment', value: -1000 },
                            passpurchaselimit: { type: 'increment', value: 1 },
                        },
                        condition: `jades >= 1000 AND passpurchaselimit < 5`,
                    });
                    if (!charged) {
                        if (interaction.channel?.isSendable()) interaction.channel.send(`You dont have enough jades or have reached the gift limit.`);
                        return;
                    };

                    // Only grant the pass if the recipient still does not have one.
                    const gifted = await updateUsersAndCache(interaction.client, user.id, {
                        updates: {
                            pass: { type: 'set', value: 1 },
                        },
                        condition: `pass = 0`,
                    });
                    if (!gifted) {
                        // Refund the giver because the pass was not delivered.
                        await updateUsersAndCache(interaction.client, interaction.user.id, {
                            updates: {
                                jades: { type: 'increment', value: 1000 },
                                passpurchaselimit: { type: 'increment', value: -1 },
                            },
                        });
                        if (interaction.channel?.isSendable()) interaction.channel.send(`**${user.username}** already has a premium pass!`);
                        return;
                    };

                    if (interaction.channel?.isSendable()) interaction.channel.send(`${user.toString()} has received a premium pass from ${interaction.user.toString()}!`);
                });

            });
        };

        // Give gadgets
        // if (subcommand === "gadget") {
        //     const choice = interaction.options.getString('gadget', true).trim();
        //     const amount = interaction.options.getInteger('amount') ?? 1;

        //     if (userLevel(author.schema.xp) < 25) return interaction.reply(`You must be level 25 or higher to give gadgets`);

        //     const gadget = searchItem(choice, interaction, true);
        //     if (!gadget) return;
        //     if (!(gadget instanceof gadgetInfo)) return interaction.reply(`**${gadget.name}** is not a gadget.`);

        //     const itemId = String(gadget.id);
        //     const giverCount = author.schema.items[itemId] ?? 0;
        //     if (giverCount < amount) return interaction.reply(`You don't have enough ${gadget.emoji} **${gadget.name}** (you have **${giverCount}**).`);
        //     if (amount < 1) return interaction.reply(`You need to give at least 1.`);

        //     return interaction.reply({ content: `Are you sure you want to give **${amount}x** ${gadget.emoji} **${gadget.name}** to **${user.username}**?${userLevel(_stats.xp) < 25 ? `\n⚠️ **${user.username}** is below level 25 and won't be able to use \`/give\` commands until then.` : ""}`, components: [OfferRow] }).then(msg => {

        //         const confirm = msg.createMessageComponentCollector({ filter: (r) => r.user.id === interaction.user.id && r.customId === "confirm", componentType: ComponentType.Button, time: 15000 });
        //         const cancel = msg.createMessageComponentCollector({ filter: (r) => r.user.id === interaction.user.id && r.customId === "cancel", componentType: ComponentType.Button, time: 15000 });

        //         confirm.on('collect', async () => {
        //             confirm.stop(), cancel.stop();

        //             const stats = await getUserSchema(interaction.user.id);
        //             if (!stats) return;
        //             const currentCount = stats.items[itemId] ?? 0;
        //             if (currentCount < amount) {
        //                 if (interaction.channel?.isSendable()) interaction.channel.send(`You don't have enough ${gadget.emoji} **${gadget.name}** (you have **${currentCount}**).`);
        //                 return;
        //             };

        //             await updateUsersAndCache(interaction.client, interaction.user.id, {
        //                 updates: {
        //                     items: { type: 'merge_json', value: { [itemId]: -amount } },
        //                 },
        //             });
        //             await updateUsersAndCache(interaction.client, user.id, {
        //                 updates: {
        //                     items: { type: 'merge_json', value: { [itemId]: amount } },
        //                 },
        //             });

        //             if (interaction.channel?.isSendable()) interaction.channel.send(`${interaction.user.toString()} has sent **${amount}x** ${gadget.emoji} **${gadget.name}** to ${user.toString()}`);

        //             // Trade Log
        //             await insertNewTrade(interaction.user.id, user.id, "coins", amount);
        //             const chnl = interaction.client.channels.cache.find(channel => channel.id === "1042922243933622362");
        //             const Embed = new EmbedBuilder()
        //                 .setColor(0xbbffff)
        //                 .setDescription(`${interaction.user.tag} sent **${amount}x** ${gadget.emoji} **${gadget.name}** to **${user.tag}**\n${interaction.user.toString()} ➜ ${interaction.user.id}\n${user.toString()} ➜ ${user.id}`);
        //             if (chnl?.isSendable()) chnl.send({ embeds: [Embed] });
        //         });

        //         cancel.on('collect', () => {
        //             confirm.stop(), cancel.stop();
        //             if (interaction.channel?.isSendable()) interaction.channel.send("Action cancelled");
        //         });

        //     });
        // };

        // Give gadgets
        // if (subcommand === "gadget") {
        //     const choice = interaction.options.getString('gadget', true).trim();
        //     const amount = interaction.options.getInteger('amount') ?? 1;

        //     if (userLevel(author.schema.xp) < 25) return interaction.reply(`You must be level 25 or higher to give gadgets`);

        //     const gadget = searchItem(choice, interaction, true);
        //     if (!gadget) return;
        //     if (!(gadget instanceof gadgetInfo)) return interaction.reply(`**${gadget.name}** is not a gadget.`);

        //     const itemId = String(gadget.id);
        //     const giverCount = author.schema.items[itemId] ?? 0;
        //     if (giverCount < amount) return interaction.reply(`You don't have enough ${gadget.emoji} **${gadget.name}** (you have **${giverCount}**).`);
        //     if (amount < 1) return interaction.reply(`You need to give at least 1.`);

        //     return interaction.reply({ content: `Are you sure you want to give **${amount}x** ${gadget.emoji} **${gadget.name}** to **${user.username}**?${userLevel(_stats.xp) < 25 ? `\n⚠️ **${user.username}** is below level 25 and won't be able to use \`/give\` commands until then.` : ""}`, components: [OfferRow] }).then(msg => {

        //         const confirm = msg.createMessageComponentCollector({ filter: (r) => r.user.id === interaction.user.id && r.customId === "confirm", componentType: ComponentType.Button, time: 15000 });
        //         const cancel = msg.createMessageComponentCollector({ filter: (r) => r.user.id === interaction.user.id && r.customId === "cancel", componentType: ComponentType.Button, time: 15000 });

        //         confirm.on('collect', async () => {
        //             confirm.stop(), cancel.stop();

        //             const stats = await getUserSchema(interaction.user.id);
        //             if (!stats) return;
        //             const currentCount = stats.items[itemId] ?? 0;
        //             if (currentCount < amount) {
        //                 if (interaction.channel?.isSendable()) interaction.channel.send(`You don't have enough ${gadget.emoji} **${gadget.name}** (you have **${currentCount}**).`);
        //                 return;
        //             };

        //             await updateUsersAndCache(interaction.client, interaction.user.id, {
        //                 updates: {
        //                     items: { type: 'merge_json', value: { [itemId]: -amount } },
        //                 },
        //             });
        //             await updateUsersAndCache(interaction.client, user.id, {
        //                 updates: {
        //                     items: { type: 'merge_json', value: { [itemId]: amount } },
        //                 },
        //             });

        //             if (interaction.channel?.isSendable()) interaction.channel.send(`${interaction.user.toString()} has sent **${amount}x** ${gadget.emoji} **${gadget.name}** to ${user.toString()}`);

        //             // Trade Log
        //             await insertNewTrade(interaction.user.id, user.id, "coins", amount);
        //             const chnl = interaction.client.channels.cache.find(channel => channel.id === "1042922243933622362");
        //             const Embed = new EmbedBuilder()
        //                 .setColor(0xbbffff)
        //                 .setDescription(`${interaction.user.tag} sent **${amount}x** ${gadget.emoji} **${gadget.name}** to **${user.tag}**\n${interaction.user.toString()} ➜ ${interaction.user.id}\n${user.toString()} ➜ ${user.id}`);
        //             if (chnl?.isSendable()) chnl.send({ embeds: [Embed] });
        //         });

        //         cancel.on('collect', () => {
        //             confirm.stop(), cancel.stop();
        //             if (interaction.channel?.isSendable()) interaction.channel.send("Action cancelled");
        //         });

        //     });
        // };

    },
};

export default exportCommand;
