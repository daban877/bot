const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('info')
        .setDescription('Show Nishtiman server information')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        const embed = new EmbedBuilder()
            .setTitle('Nishtiman Practice')
            .setColor(0xEAB307)
            .setThumbnail('https://i.ibb.co/jZZbkZ70/IMG-0540.png');

        // Server Address
        embed.addFields({
            name: '**Server Address/IP:**',
            value: '`nishtiman.club`\n\u200b',
            inline: false,
        });

        // Resources
        embed.addFields({
            name: '**Resources:**',
            value: [
                '[**Website**](https://nishtiman.club)',
                '[**Store**](https://nishtiman.club/store)',
                '[**Leaderboards**](https://nishtiman.club/leaderboards)',
                '\u200b',
            ].join('\n'),
            inline: false,
        });

        // Support
        const ticketsUrl = `https://discord.com/channels/${interaction.guild.id}/1464066250706649171`;
        embed.addFields({
            name: '**Support:**',
            value: `[**Tickets**](${ticketsUrl})`,
            inline: false,
        });

        await interaction.reply({ embeds: [embed] });
    },
};
