import { SlashCommand } from "../types";
import { ExpeditionError } from "../Modules/expedition/core";
import { handleExpeditionButton, handleTeamCommand, showMainScreen } from "../Modules/expedition/ui";

const exportCommand: SlashCommand = {
    name: "expedition",
    earlyAcknowledgement: "public",
    skipUserRefetch: true,
    skipServerRefetch: true,
    async execute({ interaction }) {
        try {
            if (interaction.options.getSubcommand() === "team") {
                await handleTeamCommand(interaction, interaction.user.id);
            } else {
                await showMainScreen(interaction, interaction.user.id);
            };
        } catch (error) {
            if (error instanceof ExpeditionError) {
                await interaction.editReply({ content: error.message }).catch(() => { });
                return;
            };
            throw error;
        };
    },

    async executeButtonInteraction({ interaction }) {
        await handleExpeditionButton(interaction);
    },
};

export default exportCommand;
