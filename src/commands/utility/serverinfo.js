const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('serverinfo')
        .setDescription('View information about the server')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        const guild = interaction.guild;

        const embed = new EmbedBuilder()
            .setTitle(`Server Info: ${guild.name}`)
            .setColor(0xEAB307);

        if (guild.iconURL()) {
            embed.setThumbnail(guild.iconURL());
        }

        embed.addFields(
            { name: 'Owner', value: `<@${guild.ownerId}>`, inline: true },
            { name: 'Server ID', value: guild.id, inline: true },
            { name: 'Created On', value: guild.createdAt.toISOString().split('T')[0], inline: true },
            { name: 'Members', value: `${guild.memberCount}`, inline: true },
            { name: 'Channels', value: `${guild.channels.cache.size}`, inline: true },
            { name: 'Roles', value: `${guild.roles.cache.size}`, inline: true },
            { name: 'Boosts', value: `Level ${guild.premiumTier} (${guild.premiumSubscriptionCount} Boosts)`, inline: false },
        );

        await interaction.reply({ embeds: [embed] });
    },
};
