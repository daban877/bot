const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require('discord.js');

module.exports = {
    customId: 'sug_deny',

    async execute(interaction) {
        const modal = new ModalBuilder()
            .setCustomId('sug_deny_modal')
            .setTitle('Reason for Denial');

        const reasonInput = new TextInputBuilder()
            .setCustomId('reason')
            .setLabel('Reason')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('e.g. Duplicate, Not possible...')
            .setMaxLength(200)
            .setRequired(true);

        modal.addComponents(new ActionRowBuilder().addComponents(reasonInput));

        await interaction.showModal(modal);
    },
};
