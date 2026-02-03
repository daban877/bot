const { EmbedBuilder } = require('discord.js');
const { db } = require('../database/db');

module.exports = {
    name: 'channelDelete',
    async execute(channel, client) {
        if (!channel.guild) return;

        const channelId = await db.getConfig('log_server');
        if (!channelId) return;

        const logChannel = channel.guild.channels.cache.get(channelId);
        if (!logChannel) return;

        const embed = new EmbedBuilder()
            .setTitle('Channel Deleted')
            .setColor(0xED4245)
            .addFields(
                { name: 'Name', value: `#${channel.name}`, inline: true },
                { name: 'ID', value: `\`${channel.id}\``, inline: true },
            )
            .setTimestamp();

        await logChannel.send({ embeds: [embed] });

        // Also clean up any tickets in this channel
        await db.deleteTicket(channel.id);
    },
};
