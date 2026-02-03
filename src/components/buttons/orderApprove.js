const { EmbedBuilder } = require('discord.js');
const { db } = require('../../database/db');
const { SETTINGS } = require('../../server');

module.exports = {
    customId: 'order_approve_',
    startsWith: true,

    async execute(interaction, client) {
        const txId = interaction.customId.replace('order_approve_', '');

        await interaction.deferReply({ ephemeral: true });

        const order = await db.getOrder(txId);
        if (!order) {
            return interaction.followUp({ content: 'Order expired or not found.', ephemeral: true });
        }

        // Get original embed and image
        const originalEmbed = interaction.message.embeds[0];
        const imageUrl = originalEmbed?.image?.url;

        // Update public message - green color, hide image
        const updatedEmbed = EmbedBuilder.from(originalEmbed)
            .setColor(0x57F287)
            .setImage(null);

        // Disable buttons
        const row = interaction.message.components[0];
        row.components.forEach(btn => btn.data.disabled = true);

        await interaction.message.edit({ embeds: [updatedEmbed], components: [row] });

        // Send webhook to website
        const websiteUrl = process.env.WEBSITE_API_URL;
        if (websiteUrl) {
            try {
                await fetch(`${websiteUrl}/api/send-receipt`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(order),
                });
            } catch (error) {
                console.error('Website callback failed:', error.message);
            }
        }

        // Log to order logs channel
        const logChannelId = SETTINGS.ORDER_LOGS_CHANNEL_ID;
        if (logChannelId) {
            const logChannel = interaction.guild.channels.cache.get(logChannelId);
            if (logChannel) {
                const logEmbed = new EmbedBuilder()
                    .setTitle('Order Approved')
                    .setColor(0x57F287)
                    .setAuthor({
                        name: `Admin: ${interaction.user.username}`,
                        iconURL: interaction.user.displayAvatarURL()
                    })
                    .setDescription([
                        `**Transaction ID:** ${txId}`,
                        `**Customer:** ${order.username}`,
                        `**Item:** ${order.rank_name}`,
                        `**Price:** ${order.rank_price}`,
                        `**Payment:** ${order.payment_method}`,
                    ].join('\n'))
                    .setTimestamp();

                if (imageUrl) {
                    logEmbed.setImage(imageUrl);
                    logEmbed.setFooter({ text: 'Receipt Copy' });
                }

                await logChannel.send({ embeds: [logEmbed] });
            }
        }

        // Archive order (NEVER delete)
        await db.archiveOrder(order, 'Approved', interaction.user.id);

        // Remove from pending orders
        await db.deleteOrder(txId);

        await interaction.followUp({ content: 'Order approved and archived!', ephemeral: true });
    },
};
