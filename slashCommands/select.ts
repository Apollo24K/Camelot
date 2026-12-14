import { EmbedBuilder } from "discord.js";
import { achievements } from "../Modules/achievements";
import { rarityColor, search } from "../Modules/functions";
import { SlashCommand, UpdateUserOptions } from '../types';
import { getCharacterSchemasOfUser, getGuildSchema, getPartyMembers, getUserSchemas, updateUsersAndCache } from '../Modules/queries';
import { loadActiveStampede, getStampedePhase } from '../Modules/stampedes';
import { isBossHuntOngoing } from '../Modules/components';

const dungeonInProgress = new Set();
const bossHuntInProgress = new Set();

const exportCommand: SlashCommand = {
    name: 'select',
    skipUserRefetch: true,
    skipServerRefetch: true,
    async execute({ interaction, author }) {

        const choice = interaction.options.getString('character', true);
        const mode = interaction.options.getString('mode');

        const stats = author.schema;

        const char = search(choice, stats.chars, interaction);
        if (!char) return;

        // Check ownership: normal chars from stats.chars[], VIP from characters table
        if (char.rarity === "VIP") {
            const vipChars = await getCharacterSchemasOfUser(interaction.user.id);
            if (!vipChars.some((e) => e.charid === char.id)) return interaction.reply(`You don't have a copy of **${char.name}**`);
        } else {
            if (!stats.chars.includes(char.id)) return interaction.reply(`You don't have a copy of **${char.name}**`);
        }

        let thumbnail = char.image;
        if (stats.favchar !== null) thumbnail = char.getImage(stats.premium, stats.custom_skins[char.id], stats.char_skin[char.id]);

        if (mode === "stampede" && stats.party !== null) {
            const members = await getPartyMembers(stats.party);
            const member = members.find((e) => e.stampedechar === char.id);
            if (member) return interaction.reply(`Someone in your party (${member.name}) has already selected **${char.name}**, please choose another character.`);
        };

        // Set up restrictions
        let lockBosshuntChange = false;
        if (mode === "stampede") {
            const stampede = await loadActiveStampede();
            if (!stampede) return interaction.reply("Couldn't find an active stampede.");
            const phase = getStampedePhase(stampede);
            if (phase === "king") {
                const ends = stampede.kingphaseends ? `<t:${Math.floor(new Date(stampede.kingphaseends).getTime() / 1000)}:R>` : "the King phase ends";
                return interaction.reply(`The King phase is active. Stampede character changes are locked until ${ends}.`);
            };
            if (phase !== "ended") {
                if (dungeonInProgress.has(interaction.user.id)) return interaction.reply("You need to wait 8h before you can change your character for stampedes again.");
                dungeonInProgress.add(interaction.user.id);
                setTimeout(() => dungeonInProgress.delete(interaction.user.id), 8 * 60 * 60 * 1000);
            };
        } else if (mode === "bosshunt") {
            if (!stats.guild) return interaction.reply("You need to be in a guild to select a boss hunt character.\nYou can find one using `/guild find` or create your own using `/guild create`.");
            const guild = await getGuildSchema(stats.guild);
            if (!guild) return interaction.reply("You need to be in a guild to select a boss hunt character.\nYou can find one using `/guild find` or create your own using `/guild create`.");
            const members = await getUserSchemas(guild.members);
            const member = members.find((e) => e.id !== interaction.user.id && e.bosshuntchar === char.id);
            if (member) return interaction.reply(`Someone in your guild (${member.name}) has already selected **${char.name}**, please choose another character.`);
            const changing = stats.bosshuntchar !== char.id;
            if (changing && isBossHuntOngoing()) {
                const elapsed = Date.now() - (stats.bosshuntchanged ?? 0);
                const cooldown = 8 * 60 * 60 * 1000;
                if (elapsed < cooldown) {
                    const left = cooldown - elapsed;
                    const hours = Math.floor(left / (60 * 60 * 1000));
                    const minutes = Math.ceil((left % (60 * 60 * 1000)) / 60000);
                    return interaction.reply(`You need to wait ${hours > 0 ? `${hours}h ` : ""}${minutes}m before you can change your character for boss hunts again.`);
                };
                lockBosshuntChange = true;
            };
        };

        const Embed = new EmbedBuilder()
            .setColor(rarityColor(char.rarity))
            .setDescription(`${mode === "stampede" ? "Stampede" : mode === "bosshunt" ? "Boss Hunt" : "Battle"} character set to \n**${char.name}**`)
            .setImage(thumbnail);
        interaction.reply({ embeds: [Embed] });

        // Update db
        const updates: UpdateUserOptions = {
            [mode === "stampede" ? "stampedechar" : mode === "bosshunt" ? "bosshuntchar" : "battlechar"]: { type: "set", value: char.id },
        };
        if (lockBosshuntChange) updates.bosshuntchanged = { type: "set", value: Date.now() };
        await updateUsersAndCache(interaction.client, interaction.user.id, { updates });

        // Achievements
        achievements[46].check(interaction); // First Steps
    },
};

export default exportCommand;
