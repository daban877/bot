const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const { db } = require('../../database/db');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('orderlookup')
        .setDescription('Search order history')
        .addStringOption(opt =>
            opt.setName('search_by')
                .setDescription('Search type')
                .setRequired(true)
                .addChoices(
                    { name: 'Order ID (#)', value: 'id' },
                    { name: 'Transaction ID', value: 'transaction_id' },
                    { name: 'Username', value: 'username' },
                    { name: 'Email', value: 'email' }
                )
        )
        .addStringOption(opt =>
            opt.setName('value')
                .setDescription('Search value')
                .setRequired(true)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        const searchType = interaction.options.getString('search_by');
        const searchValue = interaction.options.getString('value');

        await interaction.deferReply({ ephemeral: true });

        const orders = await db.searchOrders(searchType, searchValue, 10);

        if (!orders || orders.length === 0) {
            return interaction.followUp({
                content: `No orders found for ${searchType}: \`${searchValue}\``,
                ephemeral: true
            });
        }

        const embeds = [];

        for (const order of orders) {
            const statusColor = order.status === 'Approved' ? 0x57F287 : order.status === 'Denied' ? 0xED4245 : 0xFEE75C;

            const embed = new EmbedBuilder()
                .setTitle(`Order #${order.id}`)
                .setColor(statusColor)
                .addFields(
                    { name: 'Transaction ID', value: order.transaction_id || 'N/A', inline: true },
                    { name: 'Status', value: order.status || 'Unknown', inline: true },
                    { name: 'Handled By', value: order.handled_by ? `<@${order.handled_by}>` : 'N/A', inline: true },
                    { name: 'Customer', value: order.username || 'N/A', inline: true },
                    { name: 'Email', value: order.email || 'N/A', inline: true },
                    { name: 'Phone', value: order.phone_number || 'N/A', inline: true },
                    { name: 'Product', value: order.rank_name || 'N/A', inline: true },
                    { name: 'Price', value: order.rank_price ? `${order.rank_price} IQD` : 'N/A', inline: true },
                    { name: 'Payment Method', value: order.payment_method || 'N/A', inline: true }
                )
                .setFooter({ text: `Created: ${new Date(order.created_at).toISOString().slice(0, 16).replace('T', ' ')}` });

            if (order.handled_at) {
                embed.setTimestamp(new Date(order.handled_at));
            }

            embeds.push(embed);
        }

        // Discord limits to 10 embeds per message
        await interaction.followUp({ embeds: embeds.slice(0, 10), ephemeral: true });

        if (orders.length > 10) {
            await interaction.followUp({
                content: `Showing first 10 of ${orders.length} results.`,
                ephemeral: true
            });
        }
    },
};
