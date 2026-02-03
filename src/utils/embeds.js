const { EmbedBuilder } = require('discord.js');

const THEME_COLOR = 0x000000;

function createOrderEmbed(data, filename = null) {
    const embed = new EmbedBuilder()
        .setColor(THEME_COLOR)
        .setAuthor({ name: 'New Purchase', iconURL: 'https://i.imgur.com/3v1qQ8r.png' })
        .setTimestamp();

    const txId = data.transactionId || 'N/A';
    const product = data.rankName || 'Unknown Item';
    const price = data.rankPrice || '0';
    const method = data.paymentMethod || 'Unknown';
    const user = data.username || 'Unknown User';
    const phone = data.phoneNumber || 'N/A';
    const email = data.email || 'N/A';

    const receiptData = [
        `Transaction ID : ${txId}`,
        `Product        : ${product}`,
        `Price          : ${price} IQD`,
        `Method         : ${method}`,
        `----------------------------------------`,
        `Customer       : ${user}`,
        `Contact        : ${phone}`,
        `Email          : ${email}`,
    ].join('\n');

    embed.setDescription(`\`\`\`yaml\n${receiptData}\n\`\`\``);

    if (filename) {
        embed.setImage(`attachment://${filename}`);
        embed.setFooter({ text: 'Receipt Verified • Secure Transaction' });
    } else {
        embed.setFooter({ text: 'No Receipt Uploaded' });
    }

    return embed;
}

function createLogEmbed(action, user, details, color = THEME_COLOR) {
    const embed = new EmbedBuilder()
        .setTitle(action)
        .setColor(color)
        .setTimestamp();

    if (user) {
        embed.setAuthor({
            name: `${user.username} (${user.id})`,
            iconURL: user.displayAvatarURL(),
        });
    }

    embed.setDescription(`\`\`\`\n${details}\n\`\`\``);
    return embed;
}

module.exports = {
    THEME_COLOR,
    createOrderEmbed,
    createLogEmbed,
};
