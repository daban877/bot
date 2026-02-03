const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require('discord.js');

module.exports = {
    customId: 'order_deny_',
    startsWith: true,

    async execute(interaction) {
        const txId = interaction.customId.replace('order_deny_', '');

        const modal = new ModalBuilder()
            .setCustomId(`order_deny_modal_${txId}`)
            .setTitle('Deny Order');

        const reasonInput = new TextInputBuilder()
            .setCustomId('reason')
            .setLabel('Reason')
            .setStyle(TextInputStyle.Paragraph)
            .setRequired(true);

        modal.addComponents(new ActionRowBuilder().addComponents(reasonInput));

        await interaction.showModal(modal);
    },
};
