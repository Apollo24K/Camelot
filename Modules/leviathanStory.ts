import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType, EmbedBuilder } from "discord.js";
import type { ChatInputCommandInteraction } from "discord.js";
import type { CompactUserSchema } from "../types";
import { collectComponentUpdates } from "./buttonInteractions";
import { items } from "./items";
import { isPhantasmEventActive } from "./phantasmEvent";
import { getUserSchema, updateUsersAndCache } from "./queries";
import { withTransaction } from "../postgres";

export const LEVIATHAN_EVENT_FISH_IDS = [869, 870, 871] as const;

const KOI_ID = 32;
const REWARD_ID = 872;
const MAX_ADMIRATION = 20;
const STARTING_LUCK = 0.10;
const COIN_COST = 3000;

const BUTTON_LABELS = [
    ["Luminous?", "An EX pull!!", "A megalodon please??!!", "SKIP"],
    ["MINE MINE MINE", "Calmly reel it in", "Throw a Koi at it", "SKIP"],
    ["Stare back aggressively", "Close your eyes", "Throw another Koi at it.", "ALL IN!"],
    ["Stay neutral", "Support the LEVIATHAN", "Support the MEGALODON", "Defend yourself with a Koi"],
] as const;

const CHOICES = ["a", "b", "c", "d"] as const;
type Choice = typeof CHOICES[number];

const INTRO_TEXT = "You see a distant light in the far... wait... Is that-";
const REVEAL_TEXT = "ACK! That's a REALLY funky looking... __LEVIATHAN__??!!";
const CURIOSITY_TEXT = "It now looks at you, curiously.";
const MEGALODON_TEXT = "The __MEGALODON__ JUST EMERGED! It seems to be itching for a FIGHT with you... or the __LEVIATHAN__??!!";
const SUCCESS_TEXT = "The __LEVIATHAN__ happily flaps its tail, chewing on its remains. It stops, looking back at you in... delight? You seem to have gotten certain *admiration*...";
const FAILURE_TEXT = "The __LEVIATHAN__ storms off in its Christmas hat, the jolly tune leaving the ocean, until all returns to silence. There was no fish, no you, no nothing. Just your legs against the icy water. Perhaps it was all a *dream*.";

export async function tryStartLeviathanStory(
    interaction: ChatInputCommandInteraction,
    author: { schema: CompactUserSchema; },
): Promise<boolean> {
    if (!isPhantasmEventActive()) return false;

    // The fishing command uses a 5-minute user cache; only pay for a fresh read
    // when the cached inventory suggests an encounter is possible.
    const cachedFishCount = LEVIATHAN_EVENT_FISH_IDS.reduce(
        (total, id) => total + (author.schema.items[id] ?? 0),
        0,
    );
    if (cachedFishCount <= 0) return false;

    const fresh = await getUserSchema(interaction.user.id);
    if (!fresh) return false;
    if ((fresh.leviathan_admiration ?? 0) >= MAX_ADMIRATION) return false;

    const fishCount = LEVIATHAN_EVENT_FISH_IDS.reduce(
        (total, id) => total + (fresh.items[id] ?? 0),
        0,
    );
    if (fishCount <= 0) return false;

    // 20% at 25 combined event fish.
    const chance = Math.min(0.2, fishCount / 125);
    if (Math.random() >= chance) return false;

    await startLeviathanStory(interaction, { schema: fresh });
    return true;
};

export async function startLeviathanStory(
    interaction: ChatInputCommandInteraction,
    author: { schema: CompactUserSchema; },
): Promise<void> {
    let stage = 0;
    let luck = STARTING_LUCK;
    let koi = author.schema.items[KOI_ID] ?? 0;
    let coins = author.schema.coins;
    let admiration = author.schema.leviathan_admiration ?? 0;

    const buildEmbed = (text: string) => new EmbedBuilder()
        .setColor(0x034f20)
        .setDescription(text)
        .setFooter({ text: `Admiration: ${admiration}/${MAX_ADMIRATION}` });

    const buildRow = (currentStage: number) => new ActionRowBuilder<ButtonBuilder>().addComponents(
        BUTTON_LABELS[currentStage].map((label, index) => new ButtonBuilder()
            .setCustomId(`leviathan_${currentStage}_${CHOICES[index]}`)
            .setLabel(label)
            .setStyle(index === 3 ? ButtonStyle.Secondary : ButtonStyle.Primary)),
    );

    const msg = await interaction.reply({
        embeds: [buildEmbed(INTRO_TEXT)],
        components: [buildRow(0)],
        fetchReply: true,
    });

    const collector = msg.createMessageComponentCollector({
        filter: (r) => r.user.id === interaction.user.id && r.customId.startsWith("leviathan_"),
        componentType: ComponentType.Button,
        time: 120_000,
    });

    const consumeKoi = async (): Promise<boolean> => {
        const applied = await updateUsersAndCache(interaction.client, interaction.user.id, {
            updates: { items: { type: "merge_json", value: { [KOI_ID]: -1 } } },
            condition: `COALESCE((items->>'${KOI_ID}')::int, 0) > 0`,
            evictCache: true,
        });

        if (applied) {
            koi = Math.max(0, koi - 1);
            return true;
        };

        koi = 0;
        return false;
    };

    const stealCoins = async () => {
        const amount = Math.min(COIN_COST, coins);
        if (amount <= 0) return;

        coins -= amount;
        await updateUsersAndCache(interaction.client, interaction.user.id, {
            updates: { coins: { type: "increment", value: -amount } },
        });
    };

    const finish = async (text: string) => {
        try {
            await interaction.editReply({ embeds: [buildEmbed(text)], components: [] });
        } finally {
            collector.stop();
        };
    };

    collectComponentUpdates(collector, async (r) => {
        const [, stagePart, choicePart] = r.customId.split("_");
        if (parseInt(stagePart) !== stage) return;
        const choice = choicePart as Choice;

        let text = "";

        if (stage === 0) {
            switch (choice) {
                case "a":
                    luck += 0.10;
                    text = "No way. Luminous' been stuck in the arena training 24/7. You actually hear jolly music!";
                    break;
                case "b":
                    luck += 0.05;
                    text = "The ocean's waves reverberate... you can roughly hear a no.";
                    break;
                case "c":
                    luck += 0.20;
                    text = "It's indeed a __FISH__!!! You take a closer look...";
                    break;
                case "d":
                    luck -= 0.10;
                    text = "This isn't dungeons!";
                    break;
            };

            stage = 1;
            await interaction.editReply({ embeds: [buildEmbed(`${text}\n\n${REVEAL_TEXT}`)], components: [buildRow(stage)] });
            return;
        };

        if (stage === 1) {
            switch (choice) {
                case "a":
                    luck -= 0.05;
                    text = "You scream- and the Leviathan doesn't care.";
                    break;
                case "b":
                    text = "You reel it in- just for it to break your fishing rod. Well, it's a tad bit too powerful for a normal rod, isn't it?";
                    break;
                case "c":
                    if (await consumeKoi()) {
                        luck += 0.40;
                        text = "It... WORKS? Its fins shake in certain excitement...";
                    } else {
                        text = "You go for your pockets just to realize you don't own a Koi.";
                    };
                    break;
                case "d":
                    luck -= 0.20;
                    await stealCoins();
                    text = "I've already warned you... You miss your chance to do anything. The __LEVIATHAN__ devours 3000 coins from you- perhaps it found those more interesting than you.";
                    break;
            };

            stage = 2;
            await interaction.editReply({ embeds: [buildEmbed(`${text}\n\n${CURIOSITY_TEXT}`)], components: [buildRow(stage)] });
            return;
        };

        if (stage === 2) {
            switch (choice) {
                case "a":
                    luck += 0.10;
                    text = "You stare back and actually arouse the __LEVIATHAN__'s curiosity further!";
                    break;
                case "b":
                    text = "You close your eyes and... by the time you open, nothing happened.";
                    break;
                case "c":
                    if (await consumeKoi()) {
                        luck -= 0.10;
                        text = "You sacrifice another Koi-- for naught. It doesn't seem amused, really.";
                    } else {
                        text = "You reach for another Koi, but your pockets are empty.";
                    };
                    break;
                case "d":
                    luck += 0.15;
                    text = "You close your left eye, open your right, and scavenge your pockets for another Koi, hurriedly-- The Leviathan seems to like the show you're playing off!";
                    break;
            };

            stage = 3;
            await interaction.editReply({ embeds: [buildEmbed(`${text}\n\n${MEGALODON_TEXT}`)], components: [buildRow(stage)] });
            return;
        };

        // Stage 3: the final choice.
        if (choice === "a") {
            await finish("You do nothing. The two fight... and the waters turn murky... You fall unconscious and when you wake up, you're rested by the shore.");
            return;
        };

        if (choice === "d") {
            await finish(koi > 0
                ? "You shake your Koi left and right (Honestly not sure what the Koi had done to you to deserve this). The fishes seemed equally disgusted and decided to depart."
                : "You don't have a Koi, so you shake your carp instead. The fishes seemed equally disgusted and decided to depart.");
            return;
        };

        if (choice === "b") {
            luck += 0.20;
            text = "You start cheering for the __LEVIATHAN__ in underwater bubbles. You doubled its ATK, and boosted its critical rate to **100%**. VICTORY IS IN SIGHT-- IT WON! <a:leviathan:1578412611223949342>";
        } else {
            luck += 0.20;
            text = "You start roaring for the __MEGALODON__, yet it seemed to hurt its ears. The __LEVIATHAN__ chonks its head off in one go.";
        };

        const success = Math.random() < luck;
        let rewardText = "";
        let capReached = false;

        if (success) {
            const outcome = await withTransaction(async (client) => {
                const { rows: [user] } = await client.query<{
                    leviathan_admiration: number;
                    items: Record<string, number>;
                }>(
                    `SELECT leviathan_admiration, items FROM users WHERE id = $1 FOR UPDATE`,
                    [interaction.user.id],
                );

                if (!user) return { admiration, status: "none" as const };
                if (user.leviathan_admiration >= MAX_ADMIRATION) {
                    return { admiration: user.leviathan_admiration, status: "capped" as const };
                };

                const newAdmiration = user.leviathan_admiration + 1;
                if (newAdmiration < MAX_ADMIRATION) {
                    await client.query(
                        `UPDATE users SET leviathan_admiration = $2 WHERE id = $1`,
                        [interaction.user.id, newAdmiration],
                    );
                    return { admiration: newAdmiration, status: "none" as const };
                };

                const currentItems = user.items ?? {};
                const alreadyOwned = (currentItems[REWARD_ID] ?? 0) > 0;

                if (alreadyOwned) {
                    await client.query(
                        `UPDATE users SET leviathan_admiration = $2 WHERE id = $1`,
                        [interaction.user.id, newAdmiration],
                    );
                    return { admiration: newAdmiration, status: "already-owned" as const };
                };

                const newItems = { ...currentItems };
                for (const id of LEVIATHAN_EVENT_FISH_IDS) newItems[id] = 0;
                newItems[REWARD_ID] = (newItems[REWARD_ID] ?? 0) + 1;

                await client.query(
                    `UPDATE users SET leviathan_admiration = $2, items = $3::jsonb WHERE id = $1`,
                    [interaction.user.id, newAdmiration, JSON.stringify(newItems)],
                );
                return { admiration: newAdmiration, status: "granted" as const };
            });

            admiration = outcome.admiration;
            capReached = outcome.status === "capped";
            interaction.client.userCache.delete(interaction.user.id);

            if (outcome.status === "granted") {
                rewardText = `\n\nThe __LEVIATHAN__ leaves behind a **${items[REWARD_ID].name}** ${items[REWARD_ID].emoji}!\n-# All ${items[869].name}, ${items[870].name}, and ${items[871].name} have been consumed.`;
            } else if (outcome.status === "already-owned") {
                rewardText = `\n\nThe __LEVIATHAN__ has already given you its gift.\n-# Your ${items[869].name}, ${items[870].name}, and ${items[871].name} were left untouched.`;
            };
        };

        text += `\n\n${success ? (capReached ? "The __LEVIATHAN__ stares at you, satisfied. It seems it has already given you all the admiration it can." : SUCCESS_TEXT) : FAILURE_TEXT}${rewardText}`;
        await finish(text);
    });

    collector.on("end", () => {
        void msg.edit({ components: [] }).catch(() => undefined);
    });
};
