const { EmbedBuilder } = require('discord.js');
const { db } = require('../database/db');

module.exports = {
    name: 'channelCreate',
    async execute(channel, client) {
        if (!channel.guild) return;

        const channelId = await db.getConfig('log_server');
        if (!channelId) return;

        const logChannel = channel.guild.channels.cache.get(channelId);
        if (!logChannel) return;

        const embed = new EmbedBuilder()
            .setTitle('Channel Created')
            .setColor(0x57F287)
            .addFields(
                { name: 'Info', value: `${channel}\nID: \`${channel.id}\``, inline: true },
                { name: 'Type', value: String(channel.type).toUpperCase(), inline: true },
            )
            .setTimestamp();

        await logChannel.send({ embeds: [embed] });
    },
};
