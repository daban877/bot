const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { db } = require('../../database/db');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('level')
        .setDescription('Check your level and XP')
        .addUserOption(opt => opt.setName('user').setDescription('User to check').setRequired(false)),

    async execute(interaction) {
        const user = interaction.options.getUser('user') || interaction.user;
        const data = await db.getUserLevel(user.id, interaction.guild.id);

        // Convert BIGINT strings to numbers
        const currentLevel = Number(data.level) || 0;
        const currentXP = Number(data.xp) || 0;
        const messages = Number(data.messages) || 0;
        const vcMinutes = Number(data.vc_minutes) || 0;

        const nextLevelXP = Math.pow(currentLevel + 1, 2) * 100;
        const currentLevelXP = Math.pow(currentLevel, 2) * 100;
        const progress = currentXP - currentLevelXP;
        const needed = nextLevelXP - currentLevelXP;
        const percentage = Math.floor((progress / needed) * 100);

        // Progress bar
        const filled = Math.floor(percentage / 10);
        const empty = 10 - filled;
        const progressBar = '█'.repeat(filled) + '░'.repeat(empty);

        const embed = new EmbedBuilder()
            .setTitle('Level Stats')
            .setColor(0x5865F2)
            .setThumbnail(user.displayAvatarURL())
            .addFields(
                { name: 'User', value: user.toString(), inline: true },
                { name: 'Level', value: `**${currentLevel}**`, inline: true },
                { name: 'Total XP', value: `**${currentXP.toLocaleString()}**`, inline: true },
                { name: 'Progress to Next Level', value: `${progressBar} ${percentage}%\n${progress.toLocaleString()} / ${needed.toLocaleString()} XP`, inline: false },
                { name: 'Activity', value: `💬 ${messages.toLocaleString()} messages\n🎤 ${vcMinutes.toLocaleString()} minutes in VC`, inline: false }
            )
            .setFooter({ text: 'Earn XP by chatting and being in voice channels' });

        await interaction.reply({ embeds: [embed] });
    },
};
