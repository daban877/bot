const { EmbedBuilder } = require('discord.js');
const { db } = require('../database/db');

module.exports = {
    name: 'emojiDelete',
    async execute(emoji, client) {
        const channelId = await db.getConfig('log_server');
        if (!channelId) return;

        const logChannel = emoji.guild.channels.cache.get(channelId);
        if (!logChannel) return;

        const embed = new EmbedBuilder()
            .setTitle('Emoji Deleted')
            .setColor(0xED4245)
            .setDescription(`\`:${emoji.name}:\``)
            .setThumbnail(emoji.url)
            .setTimestamp();

        await logChannel.send({ embeds: [embed] });
    },
};
