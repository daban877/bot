const { EmbedBuilder } = require('discord.js');
const { db } = require('../database/db');

module.exports = {
    name: 'messageUpdate',
    async execute(oldMessage, newMessage, client) {
        // Ignore bots, non-guild, same content
        if (oldMessage.author?.bot || !oldMessage.guild) return;
        if (oldMessage.content === newMessage.content) return;

        const channelId = await db.getConfig('log_messages');
        if (!channelId) return;

        const logChannel = oldMessage.guild.channels.cache.get(channelId);
        if (!logChannel) return;

        const embed = new EmbedBuilder()
            .setColor(0x54A0FF)
            .setAuthor({
                name: `${oldMessage.author.username} • Message Edited`,
                iconURL: oldMessage.author.displayAvatarURL(),
            })
            .setDescription(`**[Jump to Message](${newMessage.url})** in ${oldMessage.channel}`)
            .setFooter({ text: `User ID: ${oldMessage.author.id}` })
            .setTimestamp();

        const before = oldMessage.content?.slice(0, 900) || '*[Empty]*';
        const after = newMessage.content?.slice(0, 900) || '*[Empty]*';

        embed.addFields(
            { name: 'Old', value: `> ${before}`, inline: false },
            { name: 'New', value: `> ${after}`, inline: false },
        );

        await logChannel.send({ embeds: [embed] });
    },
};
