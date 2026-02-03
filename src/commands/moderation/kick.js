const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const { db } = require('../../database/db');
const { isModOrAdmin } = require('../../utils/permissions');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('kick')
        .setDescription('Kick a user and create a case')
        .addUserOption(opt => opt.setName('user').setDescription('User to kick').setRequired(true))
        .addStringOption(opt => opt.setName('reason').setDescription('Reason for kick').setRequired(false))
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        if (!await isModOrAdmin(interaction)) {
            return interaction.reply({ content: 'You do not have permission to run this command.', ephemeral: true });
        }

        const user = interaction.options.getMember('user');
        const reason = interaction.options.getString('reason') || 'No reason provided';

        if (!user) {
            return interaction.reply({ content: 'User not found in this server.', ephemeral: true });
        }

        if (user.roles.highest.position >= interaction.member.roles.highest.position) {
            return interaction.reply({ content: 'You cannot kick someone with a higher or equal role.', ephemeral: true });
        }

        await interaction.deferReply();

        try {
            await user.kick(reason);

            const caseData = await db.addCase(
                interaction.guild.id,
                user.id,
                interaction.user.id,
                'Kick',
                reason
            );

            const embed = new EmbedBuilder()
                .setTitle('User Kicked')
                .setColor(0xFFA500)
                .setDescription(`**Target:** ${user}\n**Reason:** ${reason}`)
                .setFooter({ text: `Case #${caseData?.case_id || 'N/A'}` });

            await interaction.followUp({ embeds: [embed] });

        } catch (error) {
            await interaction.followUp({ content: `Failed to kick: ${error.message}` });
        }
    },
};
