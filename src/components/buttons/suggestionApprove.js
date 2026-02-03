const { EmbedBuilder } = require('discord.js');
const { db } = require('../../database/db');

module.exports = {
    customId: 'sug_approve',

    async execute(interaction, client) {
        const publicId = await db.getConfig('suggestion_public_channel_id');
        if (!publicId) {
            return interaction.reply({ content: 'Public channel not set.', ephemeral: true });
        }

        const publicChannel = interaction.guild.channels.cache.get(publicId);
        if (!publicChannel) {
            return interaction.reply({ content: 'Public channel not found.', ephemeral: true });
        }

        const staffEmbed = interaction.message.embeds[0];
        const fields = staffEmbed.fields;

        const submitter = fields[0]?.value || 'Unknown';
        const ign = fields[1]?.value || 'N/A';
        const type = fields[2]?.value || 'N/A';
        const idea = fields[3]?.value || 'N/A';

        // Get suggestion ID from title
        const sId = staffEmbed.title?.split('#').pop() || 'N/A';

        // Get user ID from footer
        const footer = staffEmbed.footer?.text || '';
        const userIdMatch = footer.match(/ID: (\d+)/);
        const userId = userIdMatch ? userIdMatch[1] : null;

        // Anonymous logic
        const publicSubmitter = type.includes('Anonymous') ? 'Anonymous / نادیار' : submitter;

        // Create public embed
        const publicEmbed = new EmbedBuilder()
            .setTitle('Suggestion / پێشنیار')
            .setColor(0xEAB307)
            .addFields(
                { name: 'Submitter', value: publicSubmitter, inline: false },
                { name: 'In-Game Name', value: ign, inline: false },
                { name: 'Suggestion Type', value: type, inline: false },
                { name: 'Suggestion', value: idea, inline: false }
            )
            .setFooter({
                text: `${userId || 'N/A'} • ${sId} • ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`
            });

        const msg = await publicChannel.send({ embeds: [publicEmbed] });
        await msg.react('👍');
        await msg.react('👎');

        // Create thread
        try {
            await msg.startThread({ name: `Suggestion #${sId} Discussion` });
        } catch (error) {
            // Ignore
        }

        // DM user
        if (userId) {
            try {
                const user = await client.users.fetch(userId);
                await user.send(`Your suggestion **#${sId}** has been approved and posted!`);
            } catch (error) {
                // DMs closed
            }
        }

        // Update staff embed
        const newEmbed = EmbedBuilder.from(staffEmbed)
            .setColor(0x57F287)
            .setTitle(`Approved Suggestion #${sId}`)
            .setFooter({ text: `Approved by ${interaction.user.username}` });

        // Disable buttons
        const row = interaction.message.components[0];
        row.components.forEach(btn => btn.data.disabled = true);

        await interaction.message.edit({ embeds: [newEmbed], components: [row] });
        await interaction.reply({ content: 'Suggestion Approved & Posted!', ephemeral: true });
    },
};
