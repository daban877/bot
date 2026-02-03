const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { db } = require('../../database/db');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('leaderboard')
        .setDescription('View the server leaderboard')
        .addStringOption(opt =>
            opt.setName('type')
                .setDescription('Leaderboard type')
                .setRequired(true)
                .addChoices(
                    { name: 'Levels (XP)', value: 'levels' },
                    { name: 'NishGold (NG)', value: 'balance' }
                )
        ),

    async execute(interaction) {
        const type = interaction.options.getString('type');

        await interaction.deferReply();

        let rows;
        let embed;

        if (type === 'levels') {
            rows = await db.getTopLevels(interaction.guild.id, 10);

            embed = new EmbedBuilder()
                .setTitle('Level Leaderboard')
                .setColor(0x5865F2)
                .setThumbnail(interaction.guild.iconURL());

            if (!rows || rows.length === 0) {
                embed.setDescription('No data yet. Start chatting and joining VC!');
            } else {
                const lines = [];
                for (let i = 0; i < rows.length; i++) {
                    const row = rows[i];
                    const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `**${i + 1}.**`;
                    const xp = Number(row.xp) || 0;
                    const level = Number(row.level) || 0;
                    lines.push(`${medal} <@${row.user_id}> • Level **${level}** (${xp.toLocaleString()} XP)`);
                }
                embed.setDescription(lines.join('\n'));
            }

        } else {
            rows = await db.getTopBalances(interaction.guild.id, 10);

            embed = new EmbedBuilder()
                .setTitle('NishGold Leaderboard')
                .setColor(0xFFD700)
                .setThumbnail(interaction.guild.iconURL());

            if (!rows || rows.length === 0) {
                embed.setDescription('No data yet. Join VC to earn NishGold!');
            } else {
                const lines = [];
                for (let i = 0; i < rows.length; i++) {
                    const row = rows[i];
                    const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `**${i + 1}.**`;
                    const balance = Number(row.balance) || 0;
                    lines.push(`${medal} <@${row.user_id}> • **${balance.toLocaleString()}** NG`);
                }
                embed.setDescription(lines.join('\n'));
            }
        }

        embed.setFooter({ text: 'Nishtiman Practice' });
        await interaction.followUp({ embeds: [embed] });
    },
};
