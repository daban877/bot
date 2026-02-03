const { EmbedBuilder } = require('discord.js');

module.exports = {
    customId: 'sug_deny_modal',

    async execute(interaction, client) {
        const reason = interaction.fields.getTextInputValue('reason');

        const staffEmbed = interaction.message.embeds[0];

        // Get suggestion ID and user ID from footer
        const footer = staffEmbed.footer?.text || '';
        const userIdMatch = footer.match(/ID: (\d+)/);
        const userId = userIdMatch ? userIdMatch[1] : null;
        const sId = staffEmbed.title?.split('#').pop() || 'N/A';

        // DM user
        if (userId) {
            try {
                const user = await client.users.fetch(userId);
                await user.send(`Your suggestion **#${sId}** was denied.\n**Reason:** ${reason}`);
            } catch (error) {
                // DMs closed
            }
        }

        // Update staff embed
        const newEmbed = EmbedBuilder.from(staffEmbed)
            .setColor(0xED4245)
            .setTitle(`Denied Suggestion #${sId}`)
            .setFooter({ text: `Denied by ${interaction.user.username} • Reason: ${reason}` });

        // Disable buttons
        const row = interaction.message.components[0];
        row.components.forEach(btn => btn.data.disabled = true);

        await interaction.update({ embeds: [newEmbed], components: [row] });
    },
};
