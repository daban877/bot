const { EmbedBuilder } = require('discord.js');
const { db } = require('../../database/db');
const { getConfigIds } = require('../../utils/permissions');

module.exports = {
    customId: 'claim_ticket',

    async execute(interaction) {
        const ticket = await db.getTicket(interaction.channel.id);

        if (!ticket) {
            return interaction.reply({ content: 'Ticket not found in database.', ephemeral: true });
        }

        // Check if already claimed
        if (ticket.claimed_by) {
            return interaction.reply({
                content: `This ticket is already claimed by <@${ticket.claimed_by}>.`,
                ephemeral: true
            });
        }

        // Prevent ticket creator from claiming
        if (interaction.user.id === ticket.user_id?.toString()) {
            return interaction.reply({
                content: 'You cannot claim your own ticket.',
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
                content: 'You do not have the required Staff role to claim this ticket.',
                ephemeral: true
            });
        }

        // Update database
        await db.updateTicket(interaction.channel.id, { claimed_by: interaction.user.id });

        // Update embed
        const oldEmbed = interaction.message.embeds[0];
        const newEmbed = EmbedBuilder.from(oldEmbed);

        // Update the "Claimed By" field
        const fields = newEmbed.data.fields || [];
        const claimFieldIndex = fields.findIndex(f => f.name === 'Claimed By');
        if (claimFieldIndex !== -1) {
            fields[claimFieldIndex].value = interaction.user.toString();
        }
        newEmbed.setFields(fields);
        newEmbed.setColor(0x57F287); // Green to indicate claimed

        // Disable claim button
        const row = interaction.message.components[0];
        const claimBtn = row.components.find(c => c.data.custom_id === 'claim_ticket');
        if (claimBtn) claimBtn.data.disabled = true;

        await interaction.message.edit({ embeds: [newEmbed], components: [row] });

        // Rename channel to show claimer
        try {
            const newName = `${interaction.channel.name}-${interaction.user.username}`.slice(0, 100);
            await interaction.channel.setName(newName);
        } catch (error) {
            // Ignore rename errors
        }

        await interaction.reply({ content: `✅ Ticket claimed by ${interaction.user}!` });
    },
};
