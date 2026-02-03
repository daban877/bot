const { EmbedBuilder, AuditLogEvent } = require('discord.js');
const { db } = require('../database/db');

module.exports = {
    name: 'guildAuditLogEntryCreate',
    async execute(entry, guild, client) {
        const channelId = await db.getConfig('log_moderation');
        if (!channelId) return;

        const logChannel = guild.channels.cache.get(channelId);
        if (!logChannel) return;

        // Handle Ban
        if (entry.action === AuditLogEvent.MemberBanAdd) {
            const embed = new EmbedBuilder()
                .setTitle('Manual Ban')
                .setColor(0x8B0000)
                .addFields(
                    { name: 'Target', value: `${entry.target}`, inline: true },
                    { name: 'Mod', value: `${entry.executor}`, inline: true },
                    { name: 'Reason', value: entry.reason || 'None', inline: false },
                )
                .setTimestamp();

            await db.addCase(guild.id, entry.target.id, entry.executor.id, 'Ban', entry.reason || 'No reason');
            await logChannel.send({ embeds: [embed] });
        }

        // Handle Unban
        if (entry.action === AuditLogEvent.MemberBanRemove) {
            const embed = new EmbedBuilder()
                .setTitle('Manual Unban')
                .setColor(0x57F287)
                .addFields(
                    { name: 'Target', value: `${entry.target.username}`, inline: true },
                    { name: 'Mod', value: `${entry.executor}`, inline: true },
                )
                .setTimestamp();

            await db.addCase(guild.id, entry.target.id, entry.executor.id, 'Unban', 'Manual Unban');
            await logChannel.send({ embeds: [embed] });
        }
    },
};
