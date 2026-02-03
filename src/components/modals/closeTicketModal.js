const { EmbedBuilder, AttachmentBuilder } = require('discord.js');
const { db } = require('../../database/db');
const { getConfigIds } = require('../../utils/permissions');
const { createTranscript } = require('../../utils/transcript');

module.exports = {
    customId: 'close_ticket_modal',

    async execute(interaction, client) {
        await interaction.deferReply();

        const reason = interaction.fields.getTextInputValue('reason') || 'Resolved';
        const channel = interaction.channel;

        const ticket = await db.getTicket(channel.id);
        const category = ticket?.category || 'Support';
        const userId = ticket?.user_id;

        // Generate transcript
        const transcriptBuffer = await createTranscript(channel);

        const embed = new EmbedBuilder()
            .setTitle('Ticket Closed')
            .setColor(0xEAB307)
            .addFields(
                { name: 'Category', value: category, inline: true },
                { name: 'Closed By', value: `${interaction.user}`, inline: true },
                { name: 'Reason', value: reason, inline: true }
            );

        // Get log channel
        const conf = await getConfigIds();
        const logKeyMap = {
            'Support': 'log_support',
            'Ban Appeal': 'log_appeal',
            'Application': 'log_application',
            'Report': 'log_report',
        };

        const logId = conf[logKeyMap[category] || 'log_support'];

        // Send to log channel
        if (logId && transcriptBuffer) {
            const logChannel = interaction.guild.channels.cache.get(logId);
            if (logChannel) {
                const file = new AttachmentBuilder(transcriptBuffer, {
                    name: `transcript-${channel.name}.html`
                });
                await logChannel.send({ embeds: [embed], files: [file] });
            }
        }

        // DM user
        if (userId && transcriptBuffer) {
            try {
                const user = await client.users.fetch(userId.toString());
                const dmFile = new AttachmentBuilder(transcriptBuffer, {
                    name: `transcript-${channel.name}.html`
                });
                await user.send({ embeds: [embed], files: [dmFile] });
            } catch (error) {
                // DMs may be closed
            }
        }

        // Delete ticket from database
        await db.deleteTicket(channel.id);

        await interaction.followUp({ content: 'Closing ticket...' });

        // Delete channel after a short delay
        setTimeout(async () => {
            try {
                await channel.delete();
            } catch (error) {
                // Channel may already be deleted
            }
        }, 3000);
    },
};
