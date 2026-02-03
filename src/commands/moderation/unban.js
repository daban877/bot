const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const { db } = require('../../database/db');
const { isModOrAdmin } = require('../../utils/permissions');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('unban')
        .setDescription('Unban a user by ID')
        .addStringOption(opt => opt.setName('user_id').setDescription('User ID to unban').setRequired(true))
        .addStringOption(opt => opt.setName('reason').setDescription('Reason for unban').setRequired(false))
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        if (!await isModOrAdmin(interaction)) {
            return interaction.reply({ content: 'You do not have permission to run this command.', ephemeral: true });
        }

        const userId = interaction.options.getString('user_id');
        const reason = interaction.options.getString('reason') || 'Appeal accepted';

        await interaction.deferReply();

        try {
            const user = await interaction.client.users.fetch(userId);
            await interaction.guild.members.unban(user, reason);

            const caseData = await db.addCase(
                interaction.guild.id,
                user.id,
                interaction.user.id,
                'Unban',
                reason
            );

            const embed = new EmbedBuilder()
                .setTitle('User Unbanned')
                .setColor(0x57F287)
                .setDescription(`**User:** ${user}\n**Reason:** ${reason}`)
                .setFooter({ text: `Case #${caseData?.case_id || 'N/A'}` });

            await interaction.followUp({ embeds: [embed] });

        } catch (error) {
            await interaction.followUp({ content: `Error: ${error.message}` });
        }
    },
};
