const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const { db } = require('../../database/db');
const { isModOrAdmin } = require('../../utils/permissions');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('case')
        .setDescription('Look up a specific case by ID')
        .addIntegerOption(opt => opt.setName('case_id').setDescription('Case ID to look up').setRequired(true))
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        if (!await isModOrAdmin(interaction)) {
            return interaction.reply({ content: 'You do not have permission to run this command.', ephemeral: true });
        }

        const caseId = interaction.options.getInteger('case_id');

        const row = await db.fetch('SELECT * FROM mod_cases WHERE case_id = $1', [caseId]);

        if (!row) {
            return interaction.reply({ content: 'Case not found.', ephemeral: true });
        }

        let user, mod;
        try {
            user = await interaction.client.users.fetch(row.user_id.toString());
        } catch {
            user = { username: 'Unknown', id: row.user_id };
        }

        try {
            mod = await interaction.client.users.fetch(row.moderator_id.toString());
        } catch {
            mod = { username: 'Unknown', id: row.moderator_id };
        }

        const embed = new EmbedBuilder()
            .setTitle(`Case #${caseId}`)
            .setColor(0x5865F2)
            .addFields(
                { name: 'User', value: `${user.username} (${user.id})`, inline: true },
                { name: 'Moderator', value: `${mod.username} (${mod.id})`, inline: true },
                { name: 'Action', value: row.action, inline: false },
                { name: 'Reason', value: row.reason, inline: false },
            )
            .setTimestamp(new Date(row.timestamp));

        await interaction.reply({ embeds: [embed] });
    },
};
