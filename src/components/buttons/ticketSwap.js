const { ActionRowBuilder, StringSelectMenuBuilder, EmbedBuilder } = require('discord.js');
const { db } = require('../../database/db');

module.exports = {
    customId: 'swap_ticket',

    async execute(interaction) {
        const ticket = await db.getTicket(interaction.channel.id);

        if (!ticket) {
            return interaction.reply({ content: 'This is not a valid ticket channel.', ephemeral: true });
        }

        // Check if user is the ticket owner
        if (ticket.user_id?.toString() !== interaction.user.id) {
            return interaction.reply({ content: 'Only the ticket owner can swap categories.', ephemeral: true });
        }

        // Check if already swapped
        if (ticket.swapped) {
            return interaction.reply({ content: 'You can only swap categories **once** per ticket.', ephemeral: true });
        }

        // Get current category to exclude from options
        const currentCategory = ticket.category;
        const allCategories = ['Support', 'Ban Appeal', 'Application', 'Report'];
        const availableCategories = allCategories.filter(cat => cat !== currentCategory);

        const selectMenu = new StringSelectMenuBuilder()
            .setCustomId('swap_ticket_select')
            .setPlaceholder('Select new category')
            .addOptions(
                availableCategories.map(cat => ({
                    label: cat,
                    value: cat,
                    description: `Switch to ${cat} category`
                }))
            );

        const row = new ActionRowBuilder().addComponents(selectMenu);

        await interaction.reply({
            content: `**Current category:** ${currentCategory}\n\nSelect a new category below. You can only do this **once**.`,
            components: [row],
            ephemeral: true
        });
    },
};
