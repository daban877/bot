module.exports = {
    name: 'interactionCreate',
    async execute(interaction, client) {
        // --- Slash Commands ---
        if (interaction.isChatInputCommand()) {
            const command = client.commands.get(interaction.commandName);
            if (!command) return;

            try {
                await command.execute(interaction, client);
            } catch (error) {
                console.error(`Error in command ${interaction.commandName}:`, error);
                const reply = {
                    content: 'An error occurred while executing this command.',
                    ephemeral: true,
                };
                if (interaction.replied || interaction.deferred) {
                    await interaction.followUp(reply);
                } else {
                    await interaction.reply(reply);
                }
            }
            return;
        }

        // --- Buttons ---
        if (interaction.isButton()) {
            const customId = interaction.customId;

            // Handle dynamic button IDs (e.g., order_approve_TX123)
            let handler = client.buttons.get(customId);

            // Check for prefix matches
            if (!handler) {
                for (const [key, btn] of client.buttons) {
                    if (btn.startsWith && customId.startsWith(key)) {
                        handler = btn;
                        break;
                    }
                }
            }

            if (handler) {
                try {
                    await handler.execute(interaction, client);
                } catch (error) {
                    console.error(`Error in button ${customId}:`, error);
                }
            }
            return;
        }

        // --- Select Menus ---
        if (interaction.isStringSelectMenu()) {
            const handler = client.selectMenus.get(interaction.customId);
            if (handler) {
                try {
                    await handler.execute(interaction, client);
                } catch (error) {
                    console.error(`Error in select menu ${interaction.customId}:`, error);
                }
            }
            return;
        }

        // --- Modals ---
        if (interaction.isModalSubmit()) {
            const customId = interaction.customId;

            // Handle dynamic modal IDs
            let handler = client.modals.get(customId);

            if (!handler) {
                for (const [key, modal] of client.modals) {
                    if (modal.startsWith && customId.startsWith(key)) {
                        handler = modal;
                        break;
                    }
                }
            }

            if (handler) {
                try {
                    await handler.execute(interaction, client);
                } catch (error) {
                    console.error(`Error in modal ${customId}:`, error);
                }
            }
            return;
        }
    },
};
