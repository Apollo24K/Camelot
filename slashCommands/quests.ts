import { dailies } from "../Modules/dailyQuests";
import { characters } from "../Modules/chars";
import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType, EmbedBuilder, StringSelectMenuBuilder } from "discord.js";
import { SlashCommand, CompactUserSchema } from '../types';
import { currencyEmojis } from '../Modules/components';
import { getOwnedCharacterIds, updateUsersAndCache, getCachedUserSchema, getUserSchema, getUserWeapons } from '../Modules/queries';
import { collectComponentUpdates } from '../Modules/buttonInteractions';
import { newbieCategories, getNewbieQuests, newbieChains, claimNewbieQuests, formatNewbieRewards, NewbieCategory, NewbieData, newbieQuestInfo } from '../Modules/newbieQuests';
import { eventCategories, getEventQuests, getEventQuestChains, claimEventQuests, formatEventRewards, eventQuestInfo } from '../Modules/eventQuests';
import { formatEventCountdown, getBossUnlockAt, getEventStartsIn, getEventTimeLeft, getPhantasmEventPhase, isBossUnlocked, isPhantasmEventActive } from '../Modules/phantasmEvent';
import { phantasmagoriaBosses } from '../Modules/enemies';
import { phantasmaStrategies } from '../Modules/phantasmaStrategies';

const BUTTON_TAB_DAILY = "quest_tab_daily";
const BUTTON_TAB_NEWBIE = "quest_tab_newbie";
const BUTTON_TAB_EVENT = "quest_tab_event";
const BUTTON_EVENT_PREV = "event_page_prev";
const BUTTON_EVENT_NEXT = "event_page_next";
const BUTTON_CLAIM = "newbie_claim";
const SELECT_CATEGORY = "newbie_category";
const SELECT_EVENT_BOSS = "event_boss";

const EVENT_CHAINS_PER_PAGE = 5;

const MAX_MESSAGE_LENGTH = 1900;

function chunkByLine(text: string, maxLength = MAX_MESSAGE_LENGTH): string[] {
    const chunks: string[] = [];
    let current = "";
    for (const line of text.split("\n")) {
        if (current.length && current.length + line.length + 1 > maxLength) {
            chunks.push(current);
            current = line;
        } else {
            current = current.length ? `${current}\n${line}` : line;
        };
    };
    if (current.length) chunks.push(current);
    return chunks;
};

function getHash(key: string, hash: number) {
    for (let i = 0; i < key.length; i++) {
        hash = ((hash << 5) - hash) + key.charCodeAt(i);
        hash |= 0;
    };
    return hash;
};

function getQuests(id: string, len: number) {
    const quests = new Set<number>();
    const key = new Intl.DateTimeFormat('en-UK', { timeZone: 'Etc/GMT-2' }).format(new Date()).split("/").reverse().join("-") + id;
    let i = 0;
    while (quests.size < 4 && i < 100) {
        const hash = getHash(key, i++);
        quests.add(Math.abs(hash) % len);
    };
    return [...quests].map((e) => dailies[e]);
};

const exportCommand: SlashCommand = {
    name: 'quests',
    async execute({ interaction, author }) {

        const user = interaction.options.getUser('user') ?? interaction.user;

        const stats = author.schema;

        // Check if already voted
        if ((Date.now() - (stats.lastvote?.getTime() ?? 0)) < 12 * 60 * 60 * 1000) {
            await updateUsersAndCache(interaction.client, interaction.user.id, {
                updates: {
                    season_keys: { type: "increment", value: "10" in stats.dailies ? 0 : 5 },
                    dailies: { type: "merge_json", value: { 10: 0 } },
                },
            });

            dailies[10].update(undefined, interaction.client, 1, { id: interaction.user.id }); // Knight's Ballot
            stats.dailies[10] = 1;
        };
        if ((Date.now() - (stats.lastvoteserver?.getTime() ?? 0)) < 12 * 60 * 60 * 1000) {
            await updateUsersAndCache(interaction.client, interaction.user.id, {
                updates: {
                    season_keys: { type: "increment", value: "12" in stats.dailies ? 0 : 5 },
                    dailies: { type: "merge_json", value: { 12: 0 } },
                },
            });

            dailies[12].update(undefined, interaction.client, 1, { id: interaction.user.id }); // Guild's Ballot
            stats.dailies[12] = 1;
        };

        const isSelf = user.id === interaction.user.id;
        let questStats: CompactUserSchema = stats;
        if (!isSelf) {
            const otherStats = await getCachedUserSchema(user.id, interaction.client);
            if (!otherStats) return interaction.reply(`**${user.username}** hasn't started playing yet`);
            questStats = otherStats;
        };

        const todaysQuests = getQuests(user.id, dailies.length);

        let ownedCharacterIds: number[] | undefined;
        const getOwnedIds = async () => {
            if (!ownedCharacterIds) ownedCharacterIds = await getOwnedCharacterIds(user.id, questStats.chars);
            return ownedCharacterIds;
        };

        let thumbnail = "https://i.imgur.com/Ta2YDBN.png";
        const favoriteId = questStats.favchar;
        const favorite = favoriteId !== null ? characters[favoriteId] : undefined;
        if (favoriteId !== null && favorite) thumbnail = favorite.getImage(questStats.premium, questStats.custom_skins[favoriteId], questStats.char_skin[favoriteId]);
        else {
            const ids = await getOwnedIds();
            const ownedId = ids[Math.floor(Math.random() * ids.length)];
            if (ownedId !== undefined) thumbnail = characters[ownedId]?.image || thumbnail;
        };

        function achvmBar(ratio: number, sep = "\n") {
            let step = 1 / 14;
            if (ratio >= 1) return sep + "<:bar_ld:943133923674820608><:bar_d:943133923007930379><:bar_d:943133923007930379><:bar_d:943133923007930379><:bar_d:943133923007930379><:bar_d:943133923007930379><:bar_d:943133923007930379><:bar_d:943133923007930379><:bar_d:943133923007930379><:bar_d:943133923007930379><:bar_d:943133923007930379><:bar_d:943133923007930379><:bar_d:943133923007930379><:bar_rd:943133923490299965>";
            else if (ratio > 0) sep += "<:bar_l:942597277606895707>";
            else return sep + "<:bar_lh:942597277548171355><:bar_h:942597277665599499><:bar_h:942597277665599499><:bar_h:942597277665599499><:bar_h:942597277665599499><:bar_h:942597277665599499><:bar_h:942597277665599499><:bar_h:942597277665599499><:bar_h:942597277665599499><:bar_h:942597277665599499><:bar_h:942597277665599499><:bar_h:942597277665599499><:bar_h:942597277665599499><:bar_rh:942597277627863081>";

            ratio > step ? ratio -= step : ratio = 0;
            let ret = 12;
            while (ret--) {
                if (ratio) sep += "<:bar:942597277854359632>";
                else sep += "<:bar_h:942597277665599499>";
                ratio > step ? ratio -= step : ratio = 0;
            };

            return sep + "<:bar_rh:942597277627863081>";
        };

        function progress(id: number) {
            if (dailies[id].check(questStats.dailies[id])) return achvmBar(1);
            switch (id) {
                case 0: return achvmBar((questStats.dailies[id] || 0) / 20, ` (${questStats.dailies[id] || 0}/20)\n`);
                case 1: return achvmBar((questStats.dailies[id] || 0) / 50, ` (${questStats.dailies[id] || 0}/50)\n`);
                case 2: return achvmBar((questStats.dailies[id] || 0) / 20, ` (${questStats.dailies[id] || 0}/20)\n`);
                case 3: return achvmBar((questStats.dailies[id] || 0) / 3, ` (${questStats.dailies[id] || 0}/3)\n`);
                case 4:
                case 5:
                case 6:
                case 13:
                case 14: return achvmBar(0);
                case 7: return achvmBar((questStats.dailies[id] || 0) / 5, ` (${questStats.dailies[id] || 0}/5)\n`);
                case 8: return achvmBar(0);
                case 9: return achvmBar((questStats.dailies[id] || 0) / 2000, ` (${questStats.dailies[id] || 0}/2000)\n`);
                case 10: return achvmBar(0);
                case 11: return achvmBar((questStats.dailies[id] || 0) / 3, ` (${questStats.dailies[id] || 0}/3)\n`);
                default: return achvmBar(0);
            };
        };

        let questData: NewbieData | undefined;
        let questDataPromise: Promise<NewbieData> | undefined;
        const ensureQuestData = async (): Promise<NewbieData> => {
            if (questData) return questData;
            if (!questDataPromise) {
                questDataPromise = Promise.all([
                    getUserWeapons(user.id),
                    getOwnedIds(),
                ]).then(([weapons, ownedCharacterIds]) => {
                    const data = { weapons, ownedCharacterIds };
                    questData = data;
                    return data;
                }).finally(() => {
                    questDataPromise = undefined;
                });
            };
            return questDataPromise;
        };

        let activeTab: "daily" | "newbie" | "event" = "daily";
        let activeCategory: NewbieCategory = "progression";
        let activeEventBoss = 0;
        let activeEventPage = 0;

        const buildDailyEmbed = () => new EmbedBuilder()
            .setColor(0xbbffff)
            .setTitle(`Daily Quests (${todaysQuests.reduce((count, e) => count + (e.check(questStats.dailies[e.id]) ? 1 : 0), 0)}/4)`)
            .setDescription(`**Completion Rewards**: 5 ${currencyEmojis.season_keys}, 500<:coins:872926669055356939>, 2<:genesis_gems:1034179687720681492>, 10XP ${todaysQuests.reduce((count, e) => count + (e.check(questStats.dailies[e.id]) ? 1 : 0), 0) === 4 ? "<a:check:873196253276700682>" : ""}\nㅤ`)
            .setThumbnail(thumbnail)
            .addFields(
                { name: todaysQuests[0].title, value: `> ${todaysQuests[0].description + progress(todaysQuests[0].id)}`, inline: true },
                { name: `Rewards ${todaysQuests[0].check(questStats.dailies[todaysQuests[0].id]) ? "<a:check:873196253276700682>" : ""}`, value: `${[10, 12].includes(todaysQuests[0].id) ? `**5** ${currencyEmojis.season_keys}, ` : ""}**500**<:coins:872926669055356939>, **2**<:genesis_gems:1034179687720681492>, 10XP`, inline: true },
                { name: '\u200B', value: '_ _', inline: true },
                { name: todaysQuests[1].title, value: `> ${todaysQuests[1].description + progress(todaysQuests[1].id)}`, inline: true },
                { name: `Rewards ${todaysQuests[1].check(questStats.dailies[todaysQuests[1].id]) ? "<a:check:873196253276700682>" : ""}`, value: `${[10, 12].includes(todaysQuests[1].id) ? `**5** ${currencyEmojis.season_keys}, ` : ""}**500**<:coins:872926669055356939>, **2**<:genesis_gems:1034179687720681492>, 10XP`, inline: true },
                { name: '\u200B', value: '_ _', inline: true },
                { name: todaysQuests[2].title, value: `> ${todaysQuests[2].description + progress(todaysQuests[2].id)}`, inline: true },
                { name: `Rewards ${todaysQuests[2].check(questStats.dailies[todaysQuests[2].id]) ? "<a:check:873196253276700682>" : ""}`, value: `${[10, 12].includes(todaysQuests[2].id) ? `**5** ${currencyEmojis.season_keys}, ` : ""}**500**<:coins:872926669055356939>, **2**<:genesis_gems:1034179687720681492>, 10XP`, inline: true },
                { name: '\u200B', value: '_ _', inline: true },
                { name: todaysQuests[3].title, value: `> ${todaysQuests[3].description + progress(todaysQuests[3].id)}`, inline: true },
                { name: `Rewards ${todaysQuests[3].check(questStats.dailies[todaysQuests[3].id]) ? "<a:check:873196253276700682>" : ""}`, value: `${[10, 12].includes(todaysQuests[3].id) ? `**5** ${currencyEmojis.season_keys}, ` : ""}**500**<:coins:872926669055356939>, **2**<:genesis_gems:1034179687720681492>, 10XP`, inline: true },
                { name: '\u200B', value: '_ _', inline: true },
            )
            .setFooter({ text: `dailies reset in ${(23 - new Date().getHours()) ? `${23 - new Date().getHours()}h ` : ""}${60 - new Date().getMinutes()}min\nneed help? ➜ see /support` });

        const newbieProgress = (quest: newbieQuestInfo, data: NewbieData) => {
            if (quest.check(questStats, data)) return achvmBar(1);
            const { value, target } = quest.progress(questStats, data);
            return achvmBar(Math.max(0, Math.min(0.999, target > 0 ? value / target : 0)), ` (${value}/${target})\n`);
        };

        const eventProgress = (quest: eventQuestInfo) => {
            if (quest.check(questStats)) return achvmBar(1);
            const { value, target } = quest.progress(questStats);
            return achvmBar(Math.max(0, Math.min(0.999, target > 0 ? value / target : 0)), ` (${value}/${target})\n`);
        };

        const claimableCount = (source: CompactUserSchema, data?: NewbieData) => {
            if (activeTab === "event") {
                const claimed = source.phantasm_event_quests ?? [];
                return getEventQuests(activeEventBoss).filter((quest) => !claimed.includes(quest.id) && quest.check(source)).length;
            };
            if (!data) return 0;
            return getNewbieQuests(activeCategory).filter((quest) => !source.newbie.includes(quest.id) && quest.check(source, data)).length;
        };

        const buildNewbieEmbed = (data: NewbieData) => {
            const questList = getNewbieQuests(activeCategory);
            const claimed = questList.filter((quest) => questStats.newbie.includes(quest.id)).length;
            const category = newbieCategories.find((e) => e.id === activeCategory)!;

            const Embed = new EmbedBuilder()
                .setColor(0xbbffff)
                .setTitle(`Beginner Quests — ${category.label} (${claimed}/${questList.length})`)
                .setThumbnail(thumbnail)
                .setDescription(`${category.description}\nCompleted quests can be collected with the **Claim Rewards** button below.\nㅤ`);

            for (const chain of newbieChains(activeCategory)) {
                let dots = "";
                let next: newbieQuestInfo | undefined;
                for (const quest of chain.quests) {
                    const claimedQuest = questStats.newbie.includes(quest.id);
                    dots += claimedQuest ? "<:st:942946747334918216>" : "<:st_h:942946747452387408>";
                    if (!claimedQuest && !next) next = quest;
                };
                const target = next ?? chain.quests[chain.quests.length - 1];

                Embed.addFields(
                    { name: `${chain.title} ${dots}`, value: next ? `> ${next.description}${newbieProgress(next, data)}` : `> All milestones collected!${achvmBar(1)}`, inline: true },
                    { name: `Rewards${next ? "" : " <a:check:873196253276700682>"}`, value: formatNewbieRewards(target), inline: true },
                    { name: '\u200B', value: '_ _', inline: true },
                );
            };

            return Embed;
        };

        const eventChains = () => getEventQuestChains(activeEventBoss);
        const eventPageCount = () => Math.max(1, Math.ceil(eventChains().length / EVENT_CHAINS_PER_PAGE));

        const buildEventEmbed = () => {
            const chains = eventChains();
            const questList = getEventQuests(activeEventBoss);
            const claimedIds = questStats.phantasm_event_quests ?? [];
            const claimed = questList.filter((quest) => claimedIds.includes(quest.id)).length;
            const boss = phantasmagoriaBosses[activeEventBoss];
            const locked = !isBossUnlocked(activeEventBoss);
            const eventPhase = getPhantasmEventPhase();

            const status = eventPhase === "ended"
                ? "**The Phantasm event has ended.**"
                : eventPhase === "upcoming"
                    ? `**The Phantasm event hasn't started yet** — starts in **${formatEventCountdown(getEventStartsIn())}**`
                    : locked
                        ? `🔒 **${boss?.name ?? "This boss"}** unlocks in **${formatEventCountdown(getBossUnlockAt(activeEventBoss) - Date.now())}**`
                        : `Event ends in **${formatEventCountdown(getEventTimeLeft())}**`;

            const Embed = new EmbedBuilder()
                .setColor(0x7A8CE6)
                .setTitle(`Phantasm Event — ${boss?.name ?? "Unknown"} (${claimed}/${questList.length})`)
                .setThumbnail(boss?.image[0] ?? thumbnail)
                .setDescription(`Clear milestones with the listed strategy to earn Echoes and exclusive event loot!\n${status}\nCompleted quests can be collected with the **Claim Rewards** button below.\nㅤ`);

            const pageStart = activeEventPage * EVENT_CHAINS_PER_PAGE;

            for (const chain of chains.slice(pageStart, pageStart + EVENT_CHAINS_PER_PAGE)) {
                const strategy = phantasmaStrategies.find((s) => s.id === chain.strategyId);
                let dots = "";
                let next: eventQuestInfo | undefined;
                for (const quest of chain.quests) {
                    const isClaimed = claimedIds.includes(quest.id);
                    dots += isClaimed ? "<:st:942946747334918216>" : "<:st_h:942946747452387408>";
                    if (!isClaimed && !next) next = quest;
                };
                const target = next ?? chain.quests[chain.quests.length - 1];

                Embed.addFields(
                    { name: `${strategy?.emoji ?? "❔"} ${strategy?.name ?? `Strategy ${chain.strategyId}`} ${dots}`, value: next ? `> ${next.description}${eventProgress(next)}` : `> All milestones collected!${achvmBar(1)}`, inline: true },
                    { name: `Rewards${next ? "" : " <a:check:873196253276700682>"}`, value: formatEventRewards(target), inline: true },
                    { name: '\u200B', value: '_ _', inline: true },
                );
            };

            return Embed;
        };

        const buildTabRow = () => {
            const row = new ActionRowBuilder<ButtonBuilder>()
                .addComponents(
                    new ButtonBuilder().setCustomId(BUTTON_TAB_DAILY).setLabel("Daily").setStyle(activeTab === "daily" ? ButtonStyle.Primary : ButtonStyle.Secondary),
                    new ButtonBuilder().setCustomId(BUTTON_TAB_NEWBIE).setLabel("Newbie").setStyle(activeTab === "newbie" ? ButtonStyle.Primary : ButtonStyle.Secondary),
                );
            if (isPhantasmEventActive()) {
                row.addComponents(new ButtonBuilder().setCustomId(BUTTON_TAB_EVENT).setLabel("Event").setStyle(activeTab === "event" ? ButtonStyle.Primary : ButtonStyle.Secondary));
            };
            return row;
        };

        const buildCategoryRow = () => {
            if (activeTab === "event") {
                return new ActionRowBuilder<StringSelectMenuBuilder>()
                    .addComponents(
                        new StringSelectMenuBuilder()
                            .setCustomId(SELECT_EVENT_BOSS)
                            .setPlaceholder(`Boss: ${eventCategories[activeEventBoss]?.label ?? "Event boss"}`)
                            .addOptions(eventCategories.map((e, index) => ({
                                label: e.label,
                                description: isBossUnlocked(index) ? e.description : "🔒 Not unlocked yet",
                                value: e.id,
                                emoji: e.emoji,
                            }))),
                    );
            };
            return new ActionRowBuilder<StringSelectMenuBuilder>()
                .addComponents(
                    new StringSelectMenuBuilder()
                        .setCustomId(SELECT_CATEGORY)
                        .setPlaceholder(`Category: ${newbieCategories.find((e) => e.id === activeCategory)!.label}`)
                        .addOptions(newbieCategories.map((e) => ({ label: e.label, description: e.description, value: e.id, emoji: e.emoji }))),
                );
        };

        const buildClaimRow = (data?: NewbieData) => {
            if (!isSelf) return [];
            const claimable = claimableCount(questStats, data);
            return [new ActionRowBuilder<ButtonBuilder>().addComponents(
                new ButtonBuilder().setCustomId(BUTTON_CLAIM).setLabel(claimable ? `Claim Rewards (${claimable})` : "Claim Rewards").setStyle(ButtonStyle.Success).setDisabled(!claimable),
            )];
        };

        const buildEventPageRow = () => {
            if (activeTab !== "event") return [];
            const pages = eventPageCount();
            if (pages <= 1) return [];
            return [new ActionRowBuilder<ButtonBuilder>().addComponents(
                new ButtonBuilder().setCustomId(BUTTON_EVENT_PREV).setLabel("◀ Prev").setStyle(ButtonStyle.Secondary).setDisabled(activeEventPage <= 0),
                new ButtonBuilder().setCustomId("event_page_indicator").setLabel(`Page ${activeEventPage + 1}/${pages}`).setStyle(ButtonStyle.Secondary).setDisabled(true),
                new ButtonBuilder().setCustomId(BUTTON_EVENT_NEXT).setLabel("Next ▶").setStyle(ButtonStyle.Secondary).setDisabled(activeEventPage >= pages - 1),
            )];
        };

        const render = async () => {
            if (activeTab === "event" && !isPhantasmEventActive()) activeTab = "daily";
            if (activeTab === "daily") return { embeds: [buildDailyEmbed()], components: [buildTabRow()] };
            if (activeTab === "event") {
                activeEventPage = Math.max(0, Math.min(activeEventPage, eventPageCount() - 1));
                return { embeds: [buildEventEmbed()], components: [buildTabRow(), buildCategoryRow(), ...buildEventPageRow(), ...buildClaimRow()] };
            };
            const data = await ensureQuestData();
            return { embeds: [buildNewbieEmbed(data)], components: [buildTabRow(), buildCategoryRow(), ...buildClaimRow(data)] };
        };

        return interaction.reply({ ...(await render()), fetchReply: true }).then(msg => {

            const buttonCollector = msg.createMessageComponentCollector({ filter: (r) => r.user.id === interaction.user.id && [BUTTON_TAB_DAILY, BUTTON_TAB_NEWBIE, BUTTON_TAB_EVENT, BUTTON_EVENT_PREV, BUTTON_EVENT_NEXT, BUTTON_CLAIM].includes(r.customId), componentType: ComponentType.Button, time: 120000 });

            collectComponentUpdates(buttonCollector, async r => {
                if (r.customId === BUTTON_TAB_DAILY) activeTab = "daily";
                else if (r.customId === BUTTON_TAB_NEWBIE) activeTab = "newbie";
                else if (r.customId === BUTTON_TAB_EVENT) {
                    if (!isPhantasmEventActive()) {
                        await r.followUp({ content: "The Phantasm event is not active right now.", ephemeral: true }).catch(() => { });
                        activeTab = "daily";
                    } else {
                        activeTab = "event";
                        activeEventPage = 0;
                    };
                } else if (r.customId === BUTTON_EVENT_PREV) {
                    activeEventPage = Math.max(0, activeEventPage - 1);
                } else if (r.customId === BUTTON_EVENT_NEXT) {
                    activeEventPage = Math.min(eventPageCount() - 1, activeEventPage + 1);
                } else if (r.customId === BUTTON_CLAIM && activeTab === "event") {
                    const { claimed, failed, expired, stats: freshStats } = await claimEventQuests(interaction.client, interaction.user.id, getEventQuests(activeEventBoss));
                    if (failed) {
                        await r.followUp({ content: "Something went wrong while claiming your rewards. Please check your quests and try again in a moment.", ephemeral: true }).catch(() => { });
                    } else if (expired) {
                        const claimExpiry = getPhantasmEventPhase() === "ended"
                            ? "The Phantasm event has ended, so these quests can no longer be claimed."
                            : "The Phantasm event hasn't started yet, so these quests can't be claimed yet.";
                        await r.followUp({ content: claimExpiry, ephemeral: true }).catch(() => { });
                        activeTab = "daily";
                    } else if (!claimed.length) {
                        if (freshStats) questStats = freshStats;
                        await r.followUp({ content: "You have no event quests to claim right now.", ephemeral: true }).catch(() => { });
                    } else {
                        const updatedStats = await getUserSchema(interaction.user.id);
                        if (updatedStats) questStats = updatedStats;
                        const summary = claimed.map((quest) => `> **${quest.title}**: ${quest.description} — ${formatEventRewards(quest)}`).join("\n");
                        if (interaction.channel?.isSendable()) {
                            for (const chunk of chunkByLine(summary)) {
                                await interaction.channel.send(`<a:starsL:942573254730715246> Phantasm event quests completed! <a:starsR:942573194802511923>\n${chunk}`);
                            };
                        };
                    };
                } else if (r.customId === BUTTON_CLAIM) {
                    const { claimed, failed, stats: freshStats } = await claimNewbieQuests(interaction.client, interaction.user.id, getNewbieQuests(activeCategory));
                    if (failed) {
                        await r.followUp({ content: "Something went wrong while claiming your rewards. Please check your quests and try again in a moment.", ephemeral: true }).catch(() => { });
                    } else if (!claimed.length) {
                        if (freshStats) questStats = freshStats;
                        await r.followUp({ content: "You have no beginner quests to claim right now.", ephemeral: true }).catch(() => { });
                    } else {
                        const updatedStats = await getUserSchema(interaction.user.id);
                        if (updatedStats) questStats = updatedStats;
                        const summary = claimed.map((quest) => `> **${quest.title}**: ${quest.description} — ${formatNewbieRewards(quest)}`).join("\n");
                        if (interaction.channel?.isSendable()) {
                            for (const chunk of chunkByLine(summary)) {
                                await interaction.channel.send(`<a:starsL:942573254730715246> Beginner quests completed! <a:starsR:942573194802511923>\n${chunk}`);
                            };
                        };
                    };
                };
                await msg.edit(await render());
            }, msg.id);

            const categoryCollector = msg.createMessageComponentCollector({ filter: (r) => r.user.id === interaction.user.id && r.customId === SELECT_CATEGORY, componentType: ComponentType.StringSelect, time: 120000 });

            collectComponentUpdates(categoryCollector, async r => {
                const value = r.values[0];
                if (!newbieCategories.some((e) => e.id === value)) return;
                activeCategory = value as NewbieCategory;
                await msg.edit(await render());
            }, msg.id);

            const eventBossCollector = msg.createMessageComponentCollector({ filter: (r) => r.user.id === interaction.user.id && r.customId === SELECT_EVENT_BOSS, componentType: ComponentType.StringSelect, time: 120000 });

            collectComponentUpdates(eventBossCollector, async r => {
                const bossIndex = parseInt(r.values[0]);
                if (!Number.isInteger(bossIndex) || !eventCategories.some((e) => e.id === String(bossIndex))) return;
                activeEventBoss = bossIndex;
                activeEventPage = 0;
                await msg.edit(await render());
            }, msg.id);

            const stripComponents = () => { msg.edit({ components: [] }).catch(() => { }); };
            buttonCollector.on('end', stripComponents);
            categoryCollector.on('end', stripComponents);
            eventBossCollector.on('end', stripComponents);
        });
    },
};

export default exportCommand;
