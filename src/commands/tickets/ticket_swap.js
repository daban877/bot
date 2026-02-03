const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { db } = require('../../database/db');
const { getConfigIds } = require('../../utils/permissions');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ticket_swap')
        .setDescription('Move this ticket to a different category')
        .addStringOption(opt =>
            opt.setName('category')
                .setDescription('New category')
                .setRequired(true)
                .addChoices(
                    { name: 'Support', value: 'Support' },
                    { name: 'Ban Appeal', value: 'Ban Appeal' },
                    { name: 'Application', value: 'Application' },
                    { name: 'Report', value: 'Report' }
                )
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        const conf = await getConfigIds();
        const catId = conf.ticket_category;

        if (!catId || interaction.channel.parentId !== catId) {
            return interaction.reply({ content: 'Not a ticket channel.', ephemeral: true });
        }

        const ticket = await db.getTicket(interaction.channel.id);
        if (!ticket || ticket.swapped) {
            return interaction.reply({ content: 'Already transferred or invalid.', ephemeral: true });
        }

        const newCatName = interaction.options.getString('category');

        const roleMap = {
            'Support': 'role_support',
            'Ban Appeal': 'role_appeal',
            'Application': 'role_application',
            'Report': 'role_report',
        };

        // Remove old role permissions
        for (const key of Object.values(roleMap)) {
            const rid = conf[key];
            if (rid) {
                const role = interaction.guild.roles.cache.get(rid);
                if (role) {
                    await interaction.channel.permissionOverwrites.delete(role).catch(() => {});
                }
            }
        }

        // Add new role permissions
        const newRoleId = conf[roleMap[newCatName]];
        if (newRoleId) {
            const newRole = interaction.guild.roles.cache.get(newRoleId);
            if (newRole) {
                await interaction.channel.permissionOverwrites.edit(newRole, {
                    ViewChannel: true,
                    SendMessages: true,
                });
            }
        }

        // Rename channel
        try {
            const parts = interaction.channel.name.split('-');
            const userPart = parts[1] || 'user';
            const newName = `ticket-${userPart}-${newCatName.toLowerCase().replace(' ', '-')}`;
            await interaction.channel.setName(newName);
        } catch (error) {
            // Ignore rename errors
        }

        await db.updateTicket(interaction.channel.id, {
            category: newCatName,
            swapped: true,
        });

        await interaction.reply({ content: `**Transferred** to \`${newCatName}\`.` });
    },
};
