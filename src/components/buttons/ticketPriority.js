const { EmbedBuilder } = require('discord.js');
const { db } = require('../../database/db');
const { getConfigIds } = require('../../utils/permissions');

module.exports = {
    customId: 'priority_ticket',

    async execute(interaction) {
        const ticket = await db.getTicket(interaction.channel.id);

        if (!ticket) {
            return interaction.reply({ content: 'Ticket not found in database.', ephemeral: true });
        }

        // Prevent ticket creator from escalating
        if (interaction.user.id === ticket.user_id?.toString()) {
            return interaction.reply({
                content: 'You cannot escalate your own ticket. Please wait for a staff member.',
                ephemeral: true
            });
        }

        // Check for staff role
        const conf = await getConfigIds();
        const roleMap = {
            'Support': 'role_support',
            'Ban Appeal': 'role_appeal',
            'Application': 'role_application',
            'Report': 'role_report',
        };

        const requiredRoleId = conf[roleMap[ticket.category] || 'role_support'];
        const hasRole = requiredRoleId && interaction.member.roles.cache.has(requiredRoleId);

        if (!hasRole && !interaction.member.permissions.has('Administrator')) {
            return interaction.reply({
                content: 'You do not have the required Staff role to escalate this.',
                ephemeral: true
            });
        }

        // Update embed
        const oldEmbed = interaction.message.embeds[0];
        const newEmbed = EmbedBuilder.from(oldEmbed)
            .setTitle(`HIGH PRIORITY: ${oldEmbed.title}`);

        // Update channel name
        try {
            await interaction.channel.setName(`🔥-${interaction.channel.name}`);
        } catch (error) {
            // Ignore
        }

        // Update database
        await db.updateTicket(interaction.channel.id, { priority: 'High' });

        // Disable button
        const row = interaction.message.components[0];
        const priorityBtn = row.components.find(c => c.customId === 'priority_ticket');
        if (priorityBtn) priorityBtn.data.disabled = true;

        await interaction.message.edit({ embeds: [newEmbed], components: [row] });
        await interaction.reply({ content: `Ticket escalated to **High Priority** by ${interaction.user}!` });
    },
};
