import { Client, Events } from "discord.js";
import { BotHandler } from "../types";
import { startBulkWarm } from "../Modules/imageCache";

const DEFAULT_DELAY_MS = 30_000;

/**
 * Pre-warms the character-image cache in the background after the bot becomes
 * ready. The bulk job is idempotent and resumable; command handling never waits
 * for it and any failure is contained to this handler.
 */
const handler: BotHandler = {
    name: "ImageWarm",
    once: true,
    execute: (client: Client) => {
        void (async () => {
            if (process.env.IMAGE_WARM_ON_START === "0") {
                console.log("[imageCache] bulk warm disabled (IMAGE_WARM_ON_START=0)");
                return;
            }

            if (!client.isReady()) {
                await new Promise<void>((resolve) => client.once(Events.ClientReady, () => resolve()));
            }

            const configured = Number(process.env.IMAGE_WARM_DELAY_MS ?? DEFAULT_DELAY_MS);
            const delay = Number.isFinite(configured) && configured > 0 ? configured : DEFAULT_DELAY_MS;
            await new Promise((resolve) => setTimeout(resolve, delay));

            const stats = await startBulkWarm();
            console.log(`[imageCache] bulk warm complete: ${JSON.stringify(stats)}`);
        })().catch((error) => {
            console.error("[imageCache] warm failed", error);
        });
    },
};

export default handler;
