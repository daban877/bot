const { EmbedBuilder, AttachmentBuilder } = require('discord.js');
const { db } = require('../database/db');
const https = require('https');
const http = require('http');

module.exports = {
    name: 'messageDelete',
    async execute(message, client) {
        if (message.author?.bot || !message.guild) return;

        const channelId = await db.getConfig('log_messages');
        if (!channelId) return;

        const logChannel = message.guild.channels.cache.get(channelId);
        if (!logChannel) return;

        // Recover attachments
        const files = [];
        if (message.attachments.size > 0) {
            for (const attachment of message.attachments.values()) {
                try {
                    const buffer = await fetchBuffer(attachment.proxyURL || attachment.url);
                    if (buffer) {
                        files.push(new AttachmentBuilder(buffer, { name: attachment.name }));
                    }
                } catch (error) {
                    // Failed to recover
                }
            }
        }

        const embed = new EmbedBuilder()
            .setColor(0xFF6B6B)
            .setAuthor({
                name: `${message.author.username} • Message Deleted`,
                iconURL: message.author.displayAvatarURL(),
            })
            .addFields(
                { name: 'Channel', value: `${message.channel}`, inline: true },
                { name: 'Author', value: `${message.author}`, inline: true },
                { name: 'ID', value: `\`${message.id}\``, inline: true },
            )
            .setFooter({ text: `User ID: ${message.author.id}` })
            .setTimestamp();

        let content = message.content || '*[No Text Content]*';
        if (content.length > 1000) content = content.slice(0, 1000) + '...';
        embed.addFields({ name: 'Content', value: `>>> ${content}`, inline: false });

        if (files.length > 0) {
            embed.addFields({ name: 'Attachments', value: `**${files.length} Recovered**`, inline: false });
        }

        await logChannel.send({ embeds: [embed], files });
    },
};

// Helper to fetch file buffer
function fetchBuffer(url) {
    return new Promise((resolve) => {
        const protocol = url.startsWith('https') ? https : http;
        protocol.get(url, (res) => {
            const chunks = [];
            res.on('data', chunk => chunks.push(chunk));
            res.on('end', () => resolve(Buffer.concat(chunks)));
            res.on('error', () => resolve(null));
        }).on('error', () => resolve(null));
    });
}
