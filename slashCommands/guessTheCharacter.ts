import { collectComponentUpdates } from "../Modules/buttonInteractions";
import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ModalBuilder, TextInputBuilder, ComponentType, ButtonStyle, TextInputStyle } from "discord.js";
import charInfo, { characters, charactersSS, charactersS, charactersA, charactersB, charactersC, charactersD } from "../Modules/chars";
import { rarityColor, splitTitle } from "../Modules/functions";
import { dailies } from "../Modules/dailyQuests";
import { SlashCommand } from "../types";
import { getUserSchema, updateUsersAndCache } from "../Modules/queries";
import { resolveEmbedLocal } from "../Modules/imageCache";

const row = new ActionRowBuilder<ButtonBuilder>()
    .addComponents(
        new ButtonBuilder()
            .setCustomId('letter')
            .setLabel('Letter')
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId('anime')
            .setLabel('Anime')
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId('ignore_defer-guess')
            .setLabel('Guess')
            .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
            .setCustomId('skip')
            .setLabel('Skip')
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId('ignore_defer-showimage')
            .setLabel('Show Image')
            .setStyle(ButtonStyle.Secondary),
    );

function getModal(uid: string) {
    return new ModalBuilder()
        .setCustomId('gtc_modal' + uid)
        .setTitle('Guess the Character')
        .addComponents([
            new ActionRowBuilder<TextInputBuilder>().addComponents(
                new TextInputBuilder()
                    .setCustomId('gtc_input')
                    .setLabel("What's the characters name?")
                    .setStyle(TextInputStyle.Short)
                    .setMinLength(1)
                    .setMaxLength(30)
                    .setPlaceholder('type name here...')
                    .setRequired(true),
            ),
        ]);
};

function gtcSearch(name: string) {
    let cArgs = name.split(" ");

    let fastCheck = characters.filter((e) => e.name.toLowerCase() === cArgs.join(' ') || e.alias.some((a) => a.toLowerCase() === cArgs.join(' ')));
    if (fastCheck[0] !== undefined) return fastCheck[0];

    let fArray = characters.filter((e) => e.name.toLowerCase()[0] === cArgs[0][0] || e.alias.some((a) => a.toLowerCase()[0] === cArgs[0][0]));

    let letter = 0;
    for (let word = 0; word < cArgs.length; word++) {
        let { length: wl } = cArgs[word];

        while (wl--) {
            fArray = fArray.filter((e) => e.name.toLowerCase().split(" ")[word] === undefined ? false : e.name.toLowerCase().split(" ")[word][letter] === cArgs[word][letter] || e.alias.some((a) => a.toLowerCase()[letter] === cArgs[word][letter]));
            letter++;
        };

        if (fArray.length < 2) break;
        letter = 0;
    };

    if (fArray.length === 0 || fArray.length > 1) return;
    return fArray[0];
};

function msgFilter(response: string, choice: number) {
    let char = gtcSearch(response.trim().toLowerCase().split(/ +/g).join(" "));
    return char?.id === choice;
};

const exportCommand: SlashCommand = {
    name: 'guess',
    async execute({ interaction, author, locale, server, customFlag, reply, warn }) {

        const difficulty = interaction.options.getString('difficulty') ?? "easy";
        const isPrivate = interaction.options.getBoolean('private') ?? false;

        let charArray: charInfo[] = [];
        if (difficulty === "easy") charArray = charactersSS.concat(charactersS);
        else if (difficulty === "normal") charArray = charactersSS.concat(charactersS).concat(charactersA);
        else if (difficulty === "hard") charArray = charactersSS.concat(charactersS).concat(charactersA).concat(charactersB);
        else if (difficulty === "extreme") charArray = charactersSS.concat(charactersS).concat(charactersA).concat(charactersB).concat(charactersC);
        else charArray = charactersSS.concat(charactersS).concat(charactersA).concat(charactersB).concat(charactersC).concat(charactersD);

        const pick = charArray[Math.floor(Math.random() * charArray.length)];
        const image = await resolveEmbedLocal(pick.imagePath, pick.image, "display", "guess");
        const lettersRevealed: number[] = [];
        let points = 10;
        let animeTitle = "click on `Anime` to reveal";
        let scores = pick.name.replace(/[^ ]/g, "_").split(" ").map((e) => "\\" + e.split("").join(" \\")).join("ㅤ");
        let isPending = true;

        function revealLetter(index?: number) {
            if (index !== undefined && lettersRevealed.includes(index)) return;

            let reveal = index ?? Math.floor(Math.random() * pick.name.split(" ").join("").length);
            let limit = 0;
            while (lettersRevealed.includes(reveal) && limit < 100) {
                reveal = Math.floor(Math.random() * pick.name.split(" ").join("").length);
                limit++;
            };
            lettersRevealed.push(reveal);
            let idx = 0;
            for (let i = 0; i < scores.length; i++) {
                if ((scores[i] === "_" || pick.name.split(" ").join("").includes(scores[i])) && idx++ === reveal) {
                    scores = scores.substring(0, i - 1) + pick.name.split(" ").join("")[reveal] + scores.substring(i + 1);
                };
            };
        };

        // Reveal special symbols
        for (let i = 0; i < pick.name.split(" ").join("").length; i++) {
            if (["(", ")", ".", "-", "_", ":", ";", "'", "+", "*"].includes(pick.name.split(" ").join("")[i])) revealLetter(i);
        };

        const Embed = new EmbedBuilder()
            .setColor(rarityColor(pick.rarity))
            .setImage(image.url)
            .setTitle("Guess the Character")
            .setDescription(`**Anime**: ${animeTitle}\n${scores}`)
            .setFooter({ text: "Hints: letter (-2 points), anime (-6 points)" });
        return interaction[interaction.replied ? "followUp" : "reply"]({
            embeds: [Embed],
            components: [row],
            files: image.file ? [image.file] : undefined,
        }).then((emsg) => {

            // Keep the cached art attached when a hint edit rewrites the embed.
            const keepAttachments = "attachments" in emsg
                ? [...emsg.attachments.values()].map((attachment) => ({ id: attachment.id }))
                : [];

            const collector = emsg.createMessageComponentCollector({ filter: (component) => (isPrivate ? (component.user.id === interaction.user.id) : true) && component.customId === "ignore_defer-guess", componentType: ComponentType.Button, time: 60000 });
            const hintLetter = emsg.createMessageComponentCollector({ filter: (component) => (isPrivate ? (component.user.id === interaction.user.id) : true) && component.customId === "letter", componentType: ComponentType.Button, time: 60000 });
            const hintAnime = emsg.createMessageComponentCollector({ filter: (component) => (isPrivate ? (component.user.id === interaction.user.id) : true) && component.customId === "anime", componentType: ComponentType.Button, time: 60000 });
            const skip = emsg.createMessageComponentCollector({ filter: (component) => (component.user.id === interaction.user.id) && component.customId === "skip", componentType: ComponentType.Button, time: 60000 });
            const showImage = emsg.createMessageComponentCollector({ filter: (component) => (isPrivate ? (component.user.id === interaction.user.id) : true) && component.customId === "ignore_defer-showimage", componentType: ComponentType.Button, time: 60000 });
            const uid = `${Math.random()}`;

            let dailyPending = true;
            collector.on('collect', async component => {
                if (component.isButton() && isPending) {
                    await component.showModal(getModal(uid));

                    interaction.awaitModalSubmit({ filter: (r) => r.customId === ('gtc_modal' + uid), time: 60000 }).then(async modalInteraction => {
                        const response = modalInteraction.fields.getTextInputValue('gtc_input');
                        if (!msgFilter(response, pick.id)) {
                            modalInteraction.reply(`Wrong guess by **${modalInteraction.user.username}**: ${response}`);
                        } else {
                            isPending = false;
                            collector.stop(), hintAnime.stop(), hintLetter.stop(), showImage.stop();

                            const stats = await getUserSchema(modalInteraction.user.id);
                            if (!stats) return modalInteraction.reply(`You don't have an account yet. Start playing with \`/pull\``);

                            const wonArt = await resolveEmbedLocal(pick.imagePath, pick.image, "thumb", "won");
                            const Embed = new EmbedBuilder()
                                .setColor(rarityColor(pick.rarity))
                                .setThumbnail(wonArt.url)
                                .setTitle("You got it! 🎉")
                                .setDescription(`**Name**: ${pick.name}\n**Anime**: ${pick.anime}\nYou've gained **${points}** <:lilium:974057059618291732>`)
                                .setFooter({ text: `${modalInteraction.user.tag}`, iconURL: modalInteraction.user.displayAvatarURL({ size: 2048 }) });
                            modalInteraction.reply({ embeds: [Embed], files: wonArt.file ? [wonArt.file] : undefined });

                            // Update users table
                            await updateUsersAndCache(interaction.client, modalInteraction.user.id, {
                                updates: {
                                    lilies: { type: 'increment', value: points },
                                },
                            });

                            // Daily Quests
                            if (dailyPending) dailies[1].update(interaction, interaction.client, points, modalInteraction.user);
                            dailyPending = false;
                        };
                    }).catch();
                };
            });

            collectComponentUpdates(hintAnime, async () => {
                if (points < 6) {
                    if (interaction.channel?.isSendable()) interaction.channel.send("You've already used up all points <:BigSad:928369010217746442>");
                    return;
                };
                points -= 6;
                animeTitle = splitTitle(pick.anime);
                Embed.setDescription(`**Anime**: ${animeTitle}\n${scores}`);
                await emsg.edit({ embeds: [Embed], attachments: keepAttachments });
            });

            collectComponentUpdates(hintLetter, async () => {
                if (points < 2) {
                    if (interaction.channel?.isSendable()) interaction.channel.send("You've already used up all points <:BigSad:928369010217746442>");
                    return;
                };
                points -= 2;
                let reveal = Math.floor(Math.random() * pick.name.split(" ").join("").length);
                let limit = 0;
                while (lettersRevealed.includes(reveal) && limit < 100) {
                    reveal = Math.floor(Math.random() * pick.name.split(" ").join("").length);
                    limit++;
                };
                lettersRevealed.push(reveal);
                let idx = 0;
                for (let i = 0; i < scores.length; i++) {
                    if ((scores[i] === "_" || pick.name.split(" ").join("").includes(scores[i])) && idx++ === reveal) {
                        scores = scores.substring(0, i - 1) + pick.name.split(" ").join("")[reveal] + scores.substring(i + 1);
                    };
                };
                Embed.setDescription(`**Anime**: ${animeTitle}\n${scores}`);
                await emsg.edit({ embeds: [Embed], attachments: keepAttachments });
            });

            showImage.on('collect', async component => {
                const shown = await resolveEmbedLocal(pick.imagePath, pick.image, "display", "show");
                await component.reply({
                    content: shown.file ? undefined : shown.url,
                    files: shown.file ? [shown.file] : undefined,
                    ephemeral: true,
                });
            });

            collectComponentUpdates(skip, async () => {
                hintAnime.stop(), hintLetter.stop(), collector.stop(), skip.stop(), showImage.stop();

                exportCommand.execute({ interaction, author, locale, server, customFlag, reply, warn });
            });

            collector.on('end', async () => {
                if (isPending) {
                    isPending = false;
                    hintAnime.stop(), hintLetter.stop(), collector.stop(), showImage.stop();

                    const revealArt = await resolveEmbedLocal(pick.imagePath, pick.image, "thumb", "reveal");
                    const Embed = new EmbedBuilder()
                        .setColor(rarityColor(pick.rarity))
                        .setThumbnail(revealArt.url)
                        .setTitle("Time's up!")
                        .setDescription(`And no one got it right <:BigSad:928369010217746442>\n**Name**: ||${pick.name}||\n**Anime**: ${hintAnime.collected ? pick.anime : `||${pick.anime}||`}\nNo lilies were earned <:lilium:974057059618291732>`);
                    if (interaction.channel?.isSendable()) interaction.channel.send({
                        embeds: [Embed],
                        files: revealArt.file ? [revealArt.file] : undefined,
                    });
                };
            });

        });

    },
};

export default exportCommand;
