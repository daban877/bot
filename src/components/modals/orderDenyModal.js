const { EmbedBuilder } = require('discord.js');
const { db } = require('../../database/db');
const { SETTINGS } = require('../../server');

module.exports = {
    customId: 'order_deny_modal_',
    startsWith: true,

    async execute(interaction) {
        const txId = interaction.customId.replace('order_deny_modal_', '');
        const reason = interaction.fields.getTextInputValue('reason');

        await interaction.deferReply({ ephemeral: true });

        const order = await db.getOrder(txId);

        // Get original embed and image
        const originalEmbed = interaction.message.embeds[0];
        const imageUrl = originalEmbed?.image?.url;

        // Update public message - red color, hide image
        const updatedEmbed = EmbedBuilder.from(originalEmbed)
            .setColor(0xED4245)
            .setImage(null);

        // Disable buttons
        const row = interaction.message.components[0];
        row.components.forEach(btn => btn.data.disabled = true);

        await interaction.message.edit({ embeds: [updatedEmbed], components: [row] });

        // Log to order logs channel
        const logChannelId = SETTINGS.ORDER_LOGS_CHANNEL_ID;
        if (logChannelId && order) {
            const logChannel = interaction.guild.channels.cache.get(logChannelId);
            if (logChannel) {
                const logEmbed = new EmbedBuilder()
                    .setTitle('Order Rejected')
                    .setColor(0xED4245)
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
                        `\n**Reason:** ${reason}`,
                    ].join('\n'))
                    .setTimestamp();

                if (imageUrl) {
                    logEmbed.setImage(imageUrl);
                    logEmbed.setFooter({ text: 'Receipt Copy' });
                }

                await logChannel.send({ embeds: [logEmbed] });
            }
        }

        // Archive order with denied status (NEVER delete)
        if (order) {
            await db.archiveOrder(order, 'Denied', interaction.user.id);
        }

        // Remove from pending orders
        await db.deleteOrder(txId);

        await interaction.followUp({ content: 'Order denied and archived!', ephemeral: true });
    },
};
