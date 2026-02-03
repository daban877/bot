const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const { db } = require('../../database/db');
const { getConfigIds } = require('../../utils/permissions');

module.exports = {
    customId: 'swap_ticket_select',

    async execute(interaction) {
        const ticket = await db.getTicket(interaction.channel.id);

        if (!ticket) {
            return interaction.reply({ content: 'This is not a valid ticket channel.', ephemeral: true });
        }

        // Double check ownership and swap status
        if (ticket.user_id?.toString() !== interaction.user.id) {
            return interaction.reply({ content: 'Only the ticket owner can swap categories.', ephemeral: true });
        }

        if (ticket.swapped) {
            return interaction.reply({ content: 'You have already swapped categories for this ticket.', ephemeral: true });
        }

        const newCategory = interaction.values[0];
        const oldCategory = ticket.category;
        const conf = await getConfigIds();
        const guild = interaction.guild;

        // Role mapping
        const roleKeyMap = {
            'Support': 'role_support',
            'Ban Appeal': 'role_appeal',
            'Application': 'role_application',
            'Report': 'role_report',
        };

        const oldRoleId = conf[roleKeyMap[oldCategory]];
        const newRoleId = conf[roleKeyMap[newCategory]];

        // Update channel permissions
        try {
            // Remove old staff role if exists
            if (oldRoleId) {
                const oldRole = guild.roles.cache.get(oldRoleId);
                if (oldRole) {
                    await interaction.channel.permissionOverwrites.delete(oldRole).catch(() => {});
                }
            }

            // Add new staff role if exists
            if (newRoleId) {
                const newRole = guild.roles.cache.get(newRoleId);
                if (newRole) {
                    await interaction.channel.permissionOverwrites.create(newRole, {
                        ViewChannel: true,
                        SendMessages: true
                    });
                }
            }

            // Rename channel
            const newChannelName = `ticket-${interaction.user.username}-${newCategory.toLowerCase().replace(' ', '-')}`;
            await interaction.channel.setName(newChannelName);

            // Update database
            await db.updateTicket(interaction.channel.id, {
                category: newCategory,
                swapped: true
            });

            // Find and update the original embed message
            const messages = await interaction.channel.messages.fetch({ limit: 10 });
            const botMessage = messages.find(m =>
                m.author.id === interaction.client.user.id &&
                m.embeds.length > 0 &&
                m.embeds[0].title?.includes('Ticket')
            );

            if (botMessage) {
                const oldEmbed = botMessage.embeds[0];
                const newStaffRole = newRoleId ? guild.roles.cache.get(newRoleId) : null;

                const newEmbed = EmbedBuilder.from(oldEmbed)
                    .setTitle(`${newCategory} Ticket`)
                    .spliceFields(0, 2,
                        { name: 'Category', value: newCategory, inline: true },
                        { name: 'Staff Team', value: newStaffRole ? newStaffRole.toString() : 'Admin', inline: true }
                    );

                // Disable the swap button
                const components = botMessage.components.map(row => {
                    const newRow = { type: row.type, components: [] };
                    newRow.components = row.components.map(btn => {
                        const btnData = { ...btn.data };
                        if (btnData.custom_id === 'swap_ticket') {
                            btnData.disabled = true;
                        }
                        return btnData;
                    });
                    return newRow;
                });

                // Mention new staff
                const mentionContent = newStaffRole
                    ? `${interaction.user} | ${newStaffRole}`
                    : `${interaction.user}`;

                await botMessage.edit({ content: mentionContent, embeds: [newEmbed], components });
            }

            // Send a new message to ping the new staff role
            const newStaffRole = newRoleId ? guild.roles.cache.get(newRoleId) : null;
            if (newStaffRole) {
                await interaction.channel.send({
                    content: `${newStaffRole} - This ticket has been transferred to your team.`
                });
            }

            await interaction.update({
                content: `Category swapped from **${oldCategory}** to **${newCategory}**.\n\nThe relevant staff team has been notified.`,
                components: []
            });

        } catch (error) {
            console.error('Swap error:', error);
            await interaction.reply({ content: `Failed to swap category: ${error.message}`, ephemeral: true });
        }
    },
};
