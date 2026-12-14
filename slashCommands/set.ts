import { getArea } from '../Modules/expedition/areas';
import { EXPEDITION_TRAITS, MAX_AREA_PROGRESS, MAX_TRAIT_LEVEL, TRAIT_NAMES } from '../Modules/expedition/core';
import { withExpeditionAccount } from '../Modules/expedition/state';
import { setTraitLevel } from '../Modules/expedition/traits';
import { classLevelToXP, formatNumberWithQuotes, userLevelToXP } from '../Modules/functions';
import { updateGuilds, updateUsers, updateUsersAndCache } from '../Modules/queries';
import { skillTree } from '../Modules/skillTree';
import { SlashCommand } from '../types';

const exportCommand: SlashCommand = {
    name: 'set',
    async execute({ interaction, author }) {

        // Command can only be used in the test bot
        if (interaction.client.user.id !== "1283335641563926559" && interaction.client.user.id !== "695286837568340119") return interaction.reply("This command can only be used in Elder");

        const subcommand = interaction.options.getSubcommand();

        if (subcommand === "level") {
            const value = interaction.options.getInteger('value', true);
            if (value < 1 || value > 2000) return interaction.reply("Please provide a value between 1 and 2'000");

            // Update users table and bypass cache
            await updateUsersAndCache(interaction.client, interaction.user.id, {
                updates: {
                    level: { type: "set", value },
                },
                evictCache: true,
            });

            return interaction.reply(`Successfully set your level to **${formatNumberWithQuotes(value)}**`);
        };

        if (subcommand === "clvl") {
            const value = interaction.options.getInteger('value', true);
            if (value < 1 || value > 15000) return interaction.reply("Please provide a value between 1 and 15'000");

            const currentClass = author.schema.class;
            if (!currentClass) return interaction.reply("You don't have a class equipped");

            // Update users table and cache immediately
            author.schema.dungeon_classlevels[currentClass] = classLevelToXP(value);
            await updateUsersAndCache(interaction.client, interaction.user.id, {
                updates: {
                    dungeon_classlevels: { type: "set", value: author.schema.dungeon_classlevels },
                },
                evictCache: true,
            });

            return interaction.reply(`Successfully set your class level to **${formatNumberWithQuotes(value)}**`);
        };

        if (subcommand === "acclvl") {
            const value = interaction.options.getInteger('value', true);
            if (value < 1 || value > 120) return interaction.reply("Please provide a value between 1 and 120");

            // Update users table
            await updateUsers(interaction.user.id, {
                xp: { type: "set", value: userLevelToXP(value) },
            });

            return interaction.reply(`Successfully set your account level to **${value}**`);
        };

        if (subcommand === "guildcoins") {
            const value = interaction.options.getInteger('value', true);
            if (value < 1 || value > 100_000_000) return interaction.reply("Please provide a value between 1 and 100'000'000");

            const guildId = author.schema.guild;
            if (!guildId) return interaction.reply("You are not in a guild");

            // Update users table
            await updateGuilds(guildId, {
                treasury: { type: "set", value },
            });

            return interaction.reply(`Successfully set your guild's treasury to **${formatNumberWithQuotes(value)}** <:coins:872926669055356939>`);
        };

        if (subcommand === "skill") {
            const strValue = interaction.options.getString('action', true);
            if (strValue === "max") {
                const maxSkillTree = skillTree.reduce((acc, skill) => {
                    acc[skill.id] = skill.maxLevel;
                    return acc;
                }, {} as Record<number, number>);

                await updateUsers(interaction.user.id, {
                    skill_tree: { type: "set", value: maxSkillTree },
                });

                return interaction.reply("Successfully set your skill tree to max");
            } else if (strValue === "reset") {
                await updateUsers(interaction.user.id, {
                    skill_tree: { type: "set", value: {} },
                });

                return interaction.reply("Successfully reset your skill tree");
            } else {
                return interaction.reply("Please provide a valid value: `max` or `reset`");
            };
        };

        if (subcommand === "dungeon") {
            const value = interaction.options.getInteger('value', true);
            if (value < 1 || value > 300) return interaction.reply("Please provide a value between 1 and 300");

            // Import floors to get winsNeeded values
            const { floors } = await import('../Modules/enemies');

            // Create dungeon_floors object simulating full clear up to specified floor
            const dungeonFloors: Record<string, number> = {};
            for (let i = 1; i <= value; i++) {
                const floorInfo = floors.find(f => f.floor === i);
                dungeonFloors[i] = (i === value) ? 0 : (floorInfo?.winsNeeded || 1); // Current floor: 0 progress, Previous floors: completed
            }

            // Update users table and cache immediately
            await updateUsersAndCache(interaction.client, interaction.user.id, {
                updates: {
                    dungeon_floors: { type: "set", value: dungeonFloors },
                },
                evictCache: true,
            });

            return interaction.reply(`Successfully set your dungeon progression to floor **${formatNumberWithQuotes(value)}**`);
        };

        if (subcommand === "expedition") {
            const areaId = parseInt(interaction.options.getString('area', true));
            const area = getArea(areaId);
            if (!area) return interaction.reply("That expedition area does not exist");

            const value = interaction.options.getInteger('value', true);
            if (value < 0 || value > MAX_AREA_PROGRESS) return interaction.reply(`Please provide a value between 0 and ${MAX_AREA_PROGRESS}`);

            await withExpeditionAccount(interaction.user.id, async ({ state }) => {
                state.areaProgress[area.id] = value;
            });

            return interaction.reply(`Successfully set **${area.name}** progress to **${value}/${MAX_AREA_PROGRESS}**`);
        };

        if (subcommand === "trait") {
            const traitOption = interaction.options.getString('trait', true);
            const trait = EXPEDITION_TRAITS.find((entry) => entry === traitOption);
            if (!trait) return interaction.reply("Please provide a valid expedition trait: duration, water, land, or resistance");

            const value = interaction.options.getInteger('value', true);
            if (!Number.isInteger(value) || value < 0 || value > MAX_TRAIT_LEVEL) return interaction.reply(`Please provide a value between 0 and ${MAX_TRAIT_LEVEL}`);

            await withExpeditionAccount(interaction.user.id, async ({ state }) => {
                setTraitLevel(state, trait, value);
            });
            interaction.client.userCache.delete(interaction.user.id);

            return interaction.reply(`Successfully set your **${TRAIT_NAMES[trait]}** expedition trait level to **${formatNumberWithQuotes(value)}**. Its XP has been reset to **0**.`);
        };

        if (subcommand === "dispatch") {
            let finished = false;
            await withExpeditionAccount(interaction.user.id, async ({ state }) => {
                if (state.dispatch) {
                    state.dispatch.readyAt = Date.now();
                    finished = true;
                };
            });

            if (!finished) return interaction.reply("You don't have an active dispatch.");
            return interaction.reply("<a:check:873196253276700682> Dispatch finished — it's ready to claim.");
        };

    },
};

export default exportCommand;
