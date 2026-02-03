const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const { db } = require('../../database/db');
const { isModOrAdmin } = require('../../utils/permissions');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('history')
        .setDescription('View moderation history for a user')
        .addUserOption(opt => opt.setName('user').setDescription('User to check').setRequired(true))
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        if (!await isModOrAdmin(interaction)) {
            return interaction.reply({ content: 'You do not have permission to run this command.', ephemeral: true });
        }

        const user = interaction.options.getUser('user');

        await interaction.deferReply();

        const rows = await db.fetchAll(
            'SELECT * FROM mod_cases WHERE user_id = $1 ORDER BY timestamp DESC LIMIT 10',
            [user.id]
        );

        if (!rows || rows.length === 0) {
            return interaction.followUp({ content: `No record found for ${user}.` });
        }

        const embed = new EmbedBuilder()
            .setTitle(`History: ${user.username}`)
            .setColor(0x5865F2)
            .setThumbnail(user.displayAvatarURL());

        for (const row of rows) {
            const mod = interaction.guild.members.cache.get(row.moderator_id?.toString());
            const modName = mod ? mod.user.username : 'Unknown';
            const timestamp = Math.floor(new Date(row.timestamp).getTime() / 1000);

            embed.addFields({
                name: `Case #${row.case_id} | ${row.action}`,
                value: `**Reason:** ${row.reason}\n**Mod:** ${modName} | <t:${timestamp}:d>`,
                inline: false,
            });
        }

        await interaction.followUp({ embeds: [embed] });
    },
};
