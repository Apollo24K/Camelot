import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType, EmbedBuilder } from "discord.js";
import { collectComponentUpdates } from "../Modules/buttonInteractions";
import { armorInfo, itemInfo, items } from "../Modules/items";
import { abilities } from "../Modules/abilities";
import charInfo, { characters } from "../Modules/chars";
import { classes } from "../Modules/classes";
import { getOwnedCharacterIds, getUserWeapons } from "../Modules/queries";
import { streamMeta, streamOrder, Stream } from "../Modules/streams";
import { SlashCommand } from "../types";

const MAX_ABILITY_ENTRIES = 20;
const MAX_CLASS_ENTRIES = 20;
const MAX_ITEM_ENTRIES = 15;

const CHECK = "<:check_icon:683671903143067743> ";
const STOP = "<:stop_icon:683671917353369600> ";

const resolveStream = (input: string): Stream | undefined => {
    const needle = input.trim().toLowerCase();
    return streamOrder.find((stream) => stream === needle || streamMeta[stream].name.toLowerCase() === needle);
};

const exportCommand: SlashCommand = {
    name: 'stream',
    async execute({ interaction, author }) {
        const stats = author.schema;

        const requested = interaction.options.getString('stream');
        let current = 0;
        if (requested) {
            const resolved = resolveStream(requested);
            if (!resolved) {
                const valid = streamOrder.map((stream) => `\`${streamMeta[stream].name}\``).join(", ");
                await interaction.reply({ content: `Couldn't find a stream for \`${requested}\`. Valid streams: ${valid}`, ephemeral: true });
                return;
            }
            current = streamOrder.indexOf(resolved);
        }

        let showOwnership = false;
        let ownedCharacters: Set<number> | undefined;
        let ownedGear: Set<number> | undefined;
        let ownedItems: Set<number> | undefined;

        const loadOwnership = async () => {
            if (ownedCharacters) return;
            const [characterIds, weapons] = await Promise.all([
                getOwnedCharacterIds(interaction.user.id, stats.chars),
                getUserWeapons(interaction.user.id),
            ]);
            ownedCharacters = new Set(characterIds);
            ownedGear = new Set(weapons.map((weapon) => weapon.itemid));
            ownedItems = new Set(
                Object.entries(stats.items)
                    .filter(([, count]) => count > 0)
                    .map(([id]) => Number(id))
            );
        };

        const isOwnedItem = (item: itemInfo) => {
            if (!ownedCharacters) return false;
            if (item.category === "rune") return ownedItems?.has(item.id) ?? false;
            return ownedGear?.has(item.id) ?? false;
        };

        const isOwnedSet = (setname: string) => {
            if (!ownedGear) return false;
            return items.some((item) => item instanceof armorInfo && item.setname === setname && ownedGear?.has(item.id));
        };

        const marker = (owned: boolean) => showOwnership ? (owned ? CHECK : STOP) : "";
        const format = (entries: string[], cap: number) => {
            if (!entries.length) return "None";
            const shown = entries.slice(0, cap);
            return shown.join(", ") + (entries.length > cap ? `, +${entries.length - cap} more` : "");
        };

        const itemLabel = (item: itemInfo) => `${marker(isOwnedItem(item))}${item.emoji}`;
        const charLabel = (char: charInfo) => `${marker(ownedCharacters?.has(char.id) ?? false)}${char.name}`;
        const byGrade = (a: itemInfo, b: itemInfo) => b.gradeValue - a.gradeValue || a.name.localeCompare(b.name);

        const buildEmbed = () => {
            const stream = streamOrder[current];
            const meta = streamMeta[stream];
            const streamItems = items.filter((item) => item.streams.includes(stream));

            const streamChars = Object.entries(abilities)
                .filter(([, ability]) => ability.streams?.includes(stream))
                .map(([id]) => characters[Number(id)])
                .filter((char): char is charInfo => !!char && (char.rarity === "EX" || char.rarity === "SS"))
                .sort((a, b) => b.rarityValue - a.rarityValue || a.name.localeCompare(b.name));

            const weapons = streamItems
                .filter((item) => item.category === "weapon" && item.type !== "shield")
                .sort(byGrade);
            const shields = streamItems
                .filter((item) => item.type === "shield")
                .sort(byGrade);
            const rings = streamItems
                .filter((item) => item.category === "ring")
                .sort(byGrade);
            const runes = streamItems
                .filter((item) => item.category === "rune")
                .sort(byGrade);

            const armorBySet = new Map<string, armorInfo>();
            for (const item of streamItems) {
                if (!(item instanceof armorInfo)) continue;
                const helmet = items.find((candidate): candidate is armorInfo =>
                    candidate instanceof armorInfo
                    && candidate.type === "helmet"
                    && candidate.setname === item.setname
                );
                if (helmet && !armorBySet.has(item.setname)) armorBySet.set(item.setname, helmet);
            }
            const armor = [...armorBySet.values()].sort(byGrade);

            const ex = streamChars.filter((char) => char.rarity === "EX");
            const ss = streamChars.filter((char) => char.rarity === "SS");

            const masters = classes
                .filter((cls) => cls.tier === 3 && cls.streams.includes(stream))
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((cls) => `${marker(stats.dungeon_classes.includes(cls.id))}${cls.emblem} ${cls.name}`);

            const description = [
                `**Stream — ${meta.name} ${meta.emoji}**`,
                "",
                "**Character abilities (✨)**",
                `- <a:ex:1542903901320122368>: ${format(ex.map(charLabel), MAX_ABILITY_ENTRIES)}`,
                `- <:SSTier:869316489931546644>: ${format(ss.map(charLabel), MAX_ABILITY_ENTRIES)}`,
                "",
                "**Classes**",
                `- ${format(masters, MAX_CLASS_ENTRIES)}`,
                "",
                "**Items**",
                `- Weapons: ${format(weapons.map(itemLabel), MAX_ITEM_ENTRIES)}`,
                `- Shield: ${format(shields.map(itemLabel), MAX_ITEM_ENTRIES)}`,
                `- Armor: ${format(armor.map((item) => `${marker(isOwnedSet(item.setname))}${item.emoji}`), MAX_ITEM_ENTRIES)}`,
                `- Rings: ${format(rings.map(itemLabel), MAX_ITEM_ENTRIES)}`,
                `- Runes: ${format(runes.map(itemLabel), MAX_ITEM_ENTRIES)}`,
            ].join("\n");

            return new EmbedBuilder()
                .setColor(0xbbffff)
                .setDescription(description)
                .addFields({ name: "About", value: meta.description })
                .setFooter({ text: `Stream ${current + 1}/${streamOrder.length}` });
        };

        const buildRow = () => new ActionRowBuilder<ButtonBuilder>().addComponents(
            new ButtonBuilder()
                .setCustomId("stream_prev")
                .setEmoji("⬅️")
                .setStyle(ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId("stream_own")
                .setLabel(showOwnership ? "Hide ownership" : "Check what you own")
                .setStyle(showOwnership ? ButtonStyle.Success : ButtonStyle.Primary),
            new ButtonBuilder()
                .setCustomId("stream_next")
                .setEmoji("➡️")
                .setStyle(ButtonStyle.Secondary),
        );

        const message = await interaction.reply({
            embeds: [buildEmbed()],
            components: [buildRow()],
            fetchReply: true,
        });

        const collector = message.createMessageComponentCollector({
            filter: (r) => r.user.id === interaction.user.id,
            componentType: ComponentType.Button,
            time: 90000,
        });

        collectComponentUpdates(collector, async (r) => {
            if (r.customId === "stream_prev") {
                current = (current - 1 + streamOrder.length) % streamOrder.length;
            } else if (r.customId === "stream_next") {
                current = (current + 1) % streamOrder.length;
            } else if (r.customId === "stream_own") {
                try {
                    await loadOwnership();
                    showOwnership = !showOwnership;
                } catch {
                    await r.followUp({ content: "Couldn't load your inventory, please try again.", ephemeral: true });
                    return;
                }
            }

            await interaction.editReply({ embeds: [buildEmbed()], components: [buildRow()] });
        });
    },
    async autocomplete({ interaction }) {
        const needle = interaction.options.getFocused().trim().toLowerCase();

        const ranked = streamOrder
            .map((stream) => ({ name: streamMeta[stream].name, value: stream, key: stream }))
            .map((entry) => ({
                ...entry,
                needle: entry.name.toLowerCase(),
            }));
        const exact = ranked.filter((entry) => entry.needle === needle || entry.key === needle);
        const starts = ranked.filter((entry) => entry.needle !== needle && entry.key !== needle && entry.needle.startsWith(needle));
        const includes = ranked.filter((entry) => !entry.needle.startsWith(needle) && entry.needle.includes(needle));

        return [...exact, ...starts, ...includes].map(({ name, value }) => ({ name, value }));
    },
};

export default exportCommand;
