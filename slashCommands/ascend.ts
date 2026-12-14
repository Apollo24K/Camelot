import { collectComponentUpdates } from "../Modules/buttonInteractions";
import { EmbedBuilder, ComponentType } from "discord.js";
import { search, rarityColor, showPage } from "../Modules/functions";
import { OfferRow, PageRow } from "../Modules/components";
import { SlashCommand } from "../types";
import { ascendCharacter, getUserSchema, ownsCharacter } from '../Modules/queries';
import { ascensions, formatAscensionNodes, getAscensionRank } from '../Modules/ascensions';
import { characters } from '../Modules/chars';
import { items } from '../Modules/items';

// Guards against two confirmations (from separate /ascend runs) validating against
// the same pre-write state and each consuming a duplicate in the same instant.
const ascendInProgress = new Set<string>();

const exportCommand: SlashCommand = {
    name: 'ascend',
    async execute({ interaction, author }) {

        const subcommand = interaction.options.getSubcommand();
        const choice = interaction.options.getString('character') ?? "";
        const useTicket = interaction.options.getBoolean('use-ticket') ?? false;

        // View a character's ascension path. Public info: the path itself is visible to anyone,
        // while rank/dupes/effective state are only shown for characters the viewer owns.
        if (subcommand === "view") {
            // No character given: list every character that has an ascension path.
            if (!choice) {
                const ascendable = Object.keys(ascensions)
                    .map((id) => characters[Number(id)])
                    .filter((char) => char?.name)
                    .sort((a, b) => a.name.localeCompare(b.name));

                if (ascendable.length < 1) return interaction.reply("No characters have an ascension path yet.");

                const owned = new Set(author.schema.chars);
                const lines: string[] = [];
                const animeNames = [...new Set(ascendable.map((char) => char.anime))].sort();

                for (const animeName of animeNames) {
                    lines.push(`**${animeName}**`);
                    for (const char of ascendable.filter((c) => c.anime === animeName)) {
                        const nodes = ascensions[char.id];
                        const isOwned = owned.has(char.id);
                        const rank = isOwned ? getAscensionRank(char.id, author.schema) : 0;
                        lines.push(`> ${char.name}${isOwned ? ` — **${rank}/${nodes.length}** <a:check:873196253276700682>` : ""}`);
                    }
                    lines.push("");
                }
                if (lines[lines.length - 1] === "") lines.pop();

                const elementsPerPage = 15;
                const pagesTotal = Math.max(1, Math.ceil(lines.length / elementsPerPage));
                let currPage = 1;
                let showLines = showPage(currPage, lines, elementsPerPage);
                const hint = "Use `/ascend view <character>` to see a character's full path.";
                const thumbnail = ascendable[Math.floor(Math.random() * ascendable.length)].image;

                const listEmbed = () => new EmbedBuilder()
                    .setTitle(`Characters with Ascension Paths (${ascendable.length})`)
                    .setColor(0xbbffff)
                    .setDescription(`${hint}\n\n${showLines.join("\n")}`)
                    .setFooter({ text: `Page ${currPage}/${pagesTotal}` })
                    .setThumbnail(thumbnail);

                if (pagesTotal < 2) return interaction.reply({ embeds: [listEmbed()] });

                return interaction.reply({ embeds: [listEmbed()], components: [PageRow], fetchReply: true }).then(msg => {
                    const collector = msg.createMessageComponentCollector({ filter: (r) => r.user.id === interaction.user.id, componentType: ComponentType.Button, time: 90000 });

                    collectComponentUpdates(collector, async (r) => {
                        if (r.customId === "prev") {
                            if (currPage > 1) currPage--;
                            else currPage = pagesTotal;
                        } else {
                            if (currPage < pagesTotal) currPage++;
                            else currPage = 1;
                        }

                        showLines = showPage(currPage, lines, elementsPerPage);
                        await interaction.editReply({ embeds: [listEmbed()] });
                    });
                });
            };

            const char = search(choice, author.schema.chars, interaction);
            if (!char?.name) return;

            const nodes = ascensions[char.id];
            if (!nodes) return interaction.reply(`<a:MeguStaff:1045097287782768650> **${char.name}**'s ability can't be ascended, so it has no ascension path to view.`);

            const rank = getAscensionRank(char.id, author.schema);
            const owned = author.schema.chars.includes(char.id);
            const dupes = author.schema.chars.filter(e => e === char.id).length;
            const tickets = Number(author.schema.items?.[873] ?? 0);
            const ticketItem = items[873];

            let description = formatAscensionNodes(char.id, rank);
            if (owned) {
                description = `**Ascension Rank**: **${rank}/${nodes.length}**\n\n${description}`;
                if (rank >= nodes.length) description += `\n\n<a:ClaraClap:1034899841521815562> **${char.name}**'s ability has reached the max ascension rank.`;
                else if (dupes < 2) {
                    description += `\n\nYou need at least **2** copies of **${char.name}** to ascend — you own **${dupes}**.`;
                    if (tickets > 0) description += ` You own **${tickets}** ${ticketItem.emoji} **Ascension Tickets** — use \`/ascend sacrifice ${char.name} use-ticket:true\` to ascend without a duplicate.`;
                    else description += ` You don't have any Ascension Tickets either.`;
                } else {
                    description += `\n\nYou own **${dupes}** copies of **${char.name}** — sacrifice one with \`/ascend sacrifice ${char.name}\` to unlock the next node.`;
                    if (tickets > 0) description += ` You can also spend **1** ${ticketItem.emoji} **Ascension Ticket** with \`/ascend sacrifice ${char.name} use-ticket:true\` to keep your copies.`;
                };
            } //else {
            //     description = `<:LuminousPsssh:1071574041116295328> You don't own **${char.name}**, but here's their ascension path:\n\n${description}`;
            // };

            const thumbnail = char.getImage(author.schema.premium, author.schema.custom_skins[char.id], author.schema.char_skin[char.id]);

            const Embed = new EmbedBuilder()
                .setTitle(`${char.name}'s Ability Ascension`.slice(0, 256))
                .setColor(rarityColor(char.rarity))
                .setDescription(description)
                .setThumbnail(thumbnail);
            return interaction.reply({ embeds: [Embed] });
        };

        // Sacrifice a duplicate to unlock the next ascension node.
        const char = search(choice, author.schema.chars, interaction);
        if (!char?.name) return;
        if (!(await ownsCharacter(interaction.user.id, author.schema.chars, char.id))) return interaction.reply(`You don't have a copy of **${char.name}**`);

        const nodes = ascensions[char.id];
        if (!nodes) return interaction.reply(`**${char.name}**'s ability can't be ascended. Use \`/ability ${char.name}\` for more information.`);
        const maxRank = nodes.length;

        if (author.schema.charlock.includes(char.id) || author.schema.animelock.includes(char.animeInfo.id)) return interaction.reply(`⚠️ You're trying to ascend a locked character, please \`/unlock\` **${char.name}** first.`);

        const dupes = author.schema.chars.filter(e => e === char.id).length;
        const rank = getAscensionRank(char.id, author.schema);
        const tickets = Number(author.schema.items?.[873] ?? 0);
        const ticketItem = items[873];
        if (rank >= maxRank) return interaction.reply(`<a:check:873196253276700682> **${char.name}**'s ability has already reached the max ascension rank`);

        if (useTicket) {
            if (tickets < 1) return interaction.reply(`You don't have any ${ticketItem.emoji} **Ascension Tickets**.`);
        } else if (dupes < 2) {
            return interaction.reply(`You need a duplicate copy of **${char.name}** to ascend their ability (**${dupes}**/2).${tickets > 0 ? ` You own **${tickets}** ${ticketItem.emoji} **Ascension Ticket${tickets === 1 ? "" : "s"}** — rerun with \`use-ticket:true\` to use one instead.` : ` You don't have any Ascension Tickets either.`}`);
        };

        const next = nodes[rank];

        const thumbnail = char.getImage(author.schema.premium, author.schema.custom_skins[char.id], author.schema.char_skin[char.id]);

        const costLine = useTicket
            ? `Using **1** ${ticketItem.emoji} **__${ticketItem.name}__** instead of a duplicate (you own **${tickets}**) — all **${dupes}** ${dupes === 1 ? "copy" : "copies"} of **${char.name}** are kept.`
            : `Sacrificing a duplicate costs **1** copy of **${char.name}** (you own **${dupes}**)${tickets > 0 ? `\n-# You also own **${tickets}** ${ticketItem.emoji} **Ascension Ticket${tickets === 1 ? "" : "s"}** — rerun with \`use-ticket:true\` to use one instead.` : ""}.`;

        const Embed = new EmbedBuilder()
            .setTitle(`${char.name}'s Ascension`.slice(0, 256))
            .setColor(rarityColor(char.rarity))
            .setDescription(`**Ascension Rank**: **${rank}/${maxRank}**\n\n${formatAscensionNodes(char.id, rank)}\n\n**Currently unlocking:**\n✨ **${rank + 1}${next.name ? `. ${next.name}` : ""}**\n> ${next.desc}\n\n${costLine}`)
            .setThumbnail(thumbnail);
        interaction.reply({ embeds: [Embed], components: [OfferRow], fetchReply: true }).then(msg => {

            const confirm = msg.createMessageComponentCollector({ filter: (r) => r.user.id === interaction.user.id && r.customId === "confirm", componentType: ComponentType.Button, time: 30000 });
            const cancel = msg.createMessageComponentCollector({ filter: (r) => r.user.id === interaction.user.id && r.customId === "cancel", componentType: ComponentType.Button, time: 30000 });

            collectComponentUpdates(confirm, async () => {
                confirm.stop(), cancel.stop();

                if (ascendInProgress.has(interaction.user.id)) {
                    if (interaction.channel?.isSendable()) interaction.channel.send("You already have an ascension being processed, please wait a moment.");
                    return;
                };
                ascendInProgress.add(interaction.user.id);
                try {

                    const invCheck = await getUserSchema(interaction.user.id);
                    if (!invCheck) {
                        if (interaction.channel?.isSendable()) interaction.channel.send("An error occurred, please try again");
                        return;
                    };

                    if (invCheck.charlock.includes(char.id) || invCheck.animelock.includes(char.animeInfo.id)) {
                        if (interaction.channel?.isSendable()) interaction.channel.send(`⚠️ **${char.name}** is locked, please \`/unlock\` them first.`);
                        return;
                    };

                    const result = await ascendCharacter(interaction.user.id, char.id, rank, maxRank, useTicket ? 873 : undefined);

                    if (result === "success" || result === "success-ticket") {
                        // The command cache holds the pre-ascension schema; drop it so the next command re-reads.
                        interaction.client.userCache.delete(interaction.user.id);

                        const source = result === "success-ticket"
                            ? `Used **1** ${ticketItem.emoji} **__${ticketItem.name}__**`
                            : `Sacrificed a duplicate of **${char.name}**`;
                        if (interaction.channel?.isSendable()) interaction.channel.send(`<a:KannaFire:1045096950070001687> ${source}. Their ability ascended to rank **${rank + 1}/${maxRank}**${nodes[rank].name ? ` — **${nodes[rank].name}** unlocked!` : ''}`);
                    } else if (result === "ticket-required") {
                        if (interaction.channel?.isSendable()) interaction.channel.send(`You don't have an ${ticketItem.emoji} **Ascension Ticket** to use.`);
                    } else if (result === "max-rank") {
                        if (interaction.channel?.isSendable()) interaction.channel.send(`<a:check:873196253276700682> **${char.name}**'s ability has already reached the max ascension rank`);
                    } else if (result === "duplicate-required") {
                        if (interaction.channel?.isSendable()) interaction.channel.send(`You don't have a duplicate copy of **${char.name}** to sacrifice`);
                    } else if (result === "not-owned") {
                        if (interaction.channel?.isSendable()) interaction.channel.send(`You don't have a copy of **${char.name}**`);
                    } else if (result === "rank-changed") {
                        if (interaction.channel?.isSendable()) interaction.channel.send(`Your ascension rank changed while this confirmation was open — please run \`/ascend\` again.`);
                    } else {
                        if (interaction.channel?.isSendable()) interaction.channel.send("An error occurred, please try again");
                    };
                } finally {
                    ascendInProgress.delete(interaction.user.id);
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
