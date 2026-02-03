const { EmbedBuilder } = require('discord.js');
const { db } = require('../database/db');

module.exports = {
    name: 'emojiCreate',
    async execute(emoji, client) {
        const channelId = await db.getConfig('log_server');
        if (!channelId) return;

        const logChannel = emoji.guild.channels.cache.get(channelId);
        if (!logChannel) return;

        const embed = new EmbedBuilder()
            .setTitle('Emoji Added')
            .setColor(0x57F287)
            .setDescription(`${emoji} \`:${emoji.name}:\``)
            .setThumbnail(emoji.url)
            .setTimestamp();

        await logChannel.send({ embeds: [embed] });
    },
};
