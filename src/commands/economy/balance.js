const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { db } = require('../../database/db');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('balance')
        .setDescription('Check your NishGold (NG) balance')
        .addUserOption(opt => opt.setName('user').setDescription('User to check').setRequired(false)),

    async execute(interaction) {
        const user = interaction.options.getUser('user') || interaction.user;
        const data = await db.getBalance(user.id, interaction.guild.id);

        // Convert BIGINT strings to numbers for proper formatting
        const balance = Number(data.balance) || 0;
        const totalEarned = Number(data.total_earned) || 0;

        const embed = new EmbedBuilder()
            .setTitle('NishGold Balance')
            .setColor(0xFFD700)
            .setThumbnail(user.displayAvatarURL())
            .addFields(
                { name: 'User', value: user.toString(), inline: true },
                { name: 'Balance', value: `**${balance.toLocaleString()}** NG`, inline: true },
                { name: 'Total Earned', value: `**${totalEarned.toLocaleString()}** NG`, inline: true }
            )
            .setFooter({ text: 'Nishtiman Gold • Earn by being active in VC' });

        await interaction.reply({ embeds: [embed] });
    },
};
