const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const { db } = require('../database/db');

module.exports = {
    name: 'roleUpdate',
    async execute(oldRole, newRole, client) {
        // Check if admin permission changed
        const hadAdmin = oldRole.permissions.has(PermissionFlagsBits.Administrator);
        const hasAdmin = newRole.permissions.has(PermissionFlagsBits.Administrator);

        if (hadAdmin === hasAdmin) return;

        const channelId = await db.getConfig('log_server');
        if (!channelId) return;

        const logChannel = newRole.guild.channels.cache.get(channelId);
        if (!logChannel) return;

        const embed = new EmbedBuilder()
            .setTitle('Critical Role Update')
            .setDescription(`${newRole} permissions updated.`)
            .setColor(0xFFD700)
            .addFields({
                name: 'Admin Status',
                value: hasAdmin ? 'Gained Admin' : 'Lost Admin',
            })
            .setTimestamp();

        await logChannel.send({ embeds: [embed] });
    },
};
