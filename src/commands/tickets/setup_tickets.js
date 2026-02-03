const {
    SlashCommandBuilder,
    EmbedBuilder,
    ActionRowBuilder,
    StringSelectMenuBuilder,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    PermissionFlagsBits
} = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('setup_tickets')
        .setDescription('Create the main Ticket Panel')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        // Show modal for customization
        const modal = new ModalBuilder()
            .setCustomId('ticket_panel_modal')
            .setTitle('Design Ticket Panel');

        const titleInput = new TextInputBuilder()
            .setCustomId('panel_title')
            .setLabel('Embed Title')
            .setStyle(TextInputStyle.Short)
            .setValue('Nishtiman Support')
            .setMaxLength(100)
            .setRequired(true);

        const descInput = new TextInputBuilder()
            .setCustomId('panel_desc')
            .setLabel('Embed Description')
            .setStyle(TextInputStyle.Paragraph)
            .setValue('Select a category below.')
            .setMaxLength(1000)
            .setRequired(true);

        const imageInput = new TextInputBuilder()
            .setCustomId('panel_image')
            .setLabel('Image URL (Footer)')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('https://...')
            .setRequired(false);

        modal.addComponents(
            new ActionRowBuilder().addComponents(titleInput),
            new ActionRowBuilder().addComponents(descInput),
            new ActionRowBuilder().addComponents(imageInput)
        );

        await interaction.showModal(modal);
    },
};
