const { EmbedBuilder } = require('discord.js');
const { db } = require('../database/db');

module.exports = {
    name: 'voiceStateUpdate',
    async execute(oldState, newState, client) {
        const member = oldState.member || newState.member;
        if (!member || member.user.bot) return;

        const guild = oldState.guild || newState.guild;
        const userId = member.id;
        const guildId = guild.id;

        // --- VC Session Tracking for Economy ---
        // Joined VC
        if (!oldState.channel && newState.channel) {
            await db.startVCSession(userId, guildId, newState.channel.id);
        }
        // Left VC
        else if (oldState.channel && !newState.channel) {
            await db.endVCSession(userId, guildId);
        }
        // Moved channels
        else if (oldState.channel && newState.channel && oldState.channelId !== newState.channelId) {
            await db.startVCSession(userId, guildId, newState.channel.id);
        }

        // --- Logging ---
        const channelId = await db.getConfig('log_voice');
        if (!channelId) return;

        const logChannel = guild.channels.cache.get(channelId);
        if (!logChannel) return;

        const embed = new EmbedBuilder()
            .setAuthor({
                name: member.user.username,
                iconURL: member.displayAvatarURL(),
            })
            .setTimestamp();

        // Joined voice
        if (!oldState.channel && newState.channel) {
            embed.setTitle('Voice Joined');
            embed.setColor(0x57F287);
            embed.setDescription(`**Channel:** ${newState.channel}`);
        }
        // Left voice
        else if (oldState.channel && !newState.channel) {
            embed.setTitle('Voice Left');
            embed.setColor(0xED4245);
            embed.setDescription(`**Channel:** ${oldState.channel}`);
        }
        // Moved channels
        else if (oldState.channel && newState.channel && oldState.channelId !== newState.channelId) {
            embed.setTitle('Voice Moved');
            embed.setColor(0x5865F2);
            embed.setDescription(`${oldState.channel} → ${newState.channel}`);
        }
        // Started streaming
        else if (!oldState.streaming && newState.streaming) {
            embed.setTitle('Stream Started');
            embed.setColor(0x9B59B6);
            embed.setDescription(`in ${newState.channel}`);
        }
        // No significant change
        else {
            return;
        }

        await logChannel.send({ embeds: [embed] });
    },
};
