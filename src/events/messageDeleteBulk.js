const { EmbedBuilder, AttachmentBuilder } = require('discord.js');
const { db } = require('../database/db');

module.exports = {
    name: 'messageDeleteBulk',
    async execute(messages, channel, client) {
        if (!channel.guild) return;

        const channelId = await db.getConfig('log_messages');
        if (!channelId) return;

        const logChannel = channel.guild.channels.cache.get(channelId);
        if (!logChannel) return;

        // Generate transcript
        let transcript = `--- BULK DELETE TRANSCRIPT ---\n`;
        transcript += `Channel: #${channel.name} (${channel.id})\n`;
        transcript += `Date: ${new Date().toISOString()}\n`;
        transcript += `Total Messages: ${messages.size}\n`;
        transcript += '-'.repeat(40) + '\n\n';

        // Sort by oldest first
        const sorted = [...messages.values()].sort((a, b) => a.createdTimestamp - b.createdTimestamp);

        for (const m of sorted) {
            const time = m.createdAt.toISOString().replace('T', ' ').slice(0, 19);
            const author = `${m.author?.tag || 'Unknown'} (${m.author?.id || 'N/A'})`;
            let content = m.content || '[No Text Content]';

            if (m.attachments.size > 0) {
                const attNames = [...m.attachments.values()].map(a => a.name).join(', ');
                content += ` [Attachments: ${attNames}]`;
            }

            transcript += `[${time}] ${author}: ${content}\n`;
        }

        // Create file
        const buffer = Buffer.from(transcript, 'utf-8');
        const filename = `purge_log_${channel.name}_${Date.now()}.txt`;
        const file = new AttachmentBuilder(buffer, { name: filename });

        const embed = new EmbedBuilder()
            .setTitle('Bulk Delete Detected')
            .setDescription(`**${messages.size} messages** were removed from ${channel}.`)
            .setColor(0xFF6B6B)
            .addFields({ name: 'Transcript', value: 'Download the file below to view the deleted messages.', inline: false })
            .setFooter({ text: 'Log System • Bulk Delete' })
            .setTimestamp();

        await logChannel.send({ embeds: [embed], files: [file] });
    },
};
