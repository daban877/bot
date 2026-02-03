const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require('discord.js');

module.exports = {
    customId: 'suggest_select_menu',

    async execute(interaction) {
        const category = interaction.values[0];

        const modal = new ModalBuilder()
            .setCustomId(`suggestion_modal_${category}`)
            .setTitle(`New ${category}`);

        // Only add IGN field if not anonymous
        if (category !== 'Anonymous') {
            const ignInput = new TextInputBuilder()
                .setCustomId('ign')
                .setLabel('In-Game Name')
                .setStyle(TextInputStyle.Short)
                .setPlaceholder('Your Minecraft/Game Username...')
                .setMaxLength(50)
                .setRequired(true);

            modal.addComponents(new ActionRowBuilder().addComponents(ignInput));
        }

        const ideaInput = new TextInputBuilder()
            .setCustomId('idea')
            .setLabel('Suggestion')
            .setStyle(TextInputStyle.Paragraph)
            .setPlaceholder('Type your suggestion here...')
            .setMaxLength(1000)
            .setRequired(true);

        modal.addComponents(new ActionRowBuilder().addComponents(ideaInput));

        await interaction.showModal(modal);
    },
};
