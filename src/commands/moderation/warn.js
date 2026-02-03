const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const { db } = require('../../database/db');
const { isModOrAdmin } = require('../../utils/permissions');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('warn')
        .setDescription('Warn a user (no punishment, just record)')
        .addUserOption(opt => opt.setName('user').setDescription('User to warn').setRequired(true))
        .addStringOption(opt => opt.setName('reason').setDescription('Reason for warning').setRequired(true))
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        if (!await isModOrAdmin(interaction)) {
            return interaction.reply({ content: 'You do not have permission to run this command.', ephemeral: true });
        }

        const user = interaction.options.getMember('user');
        const reason = interaction.options.getString('reason');

        if (!user) {
            return interaction.reply({ content: 'User not found in this server.', ephemeral: true });
        }

        await interaction.deferReply();

        // Create case
        const caseData = await db.addCase(
            interaction.guild.id,
            user.id,
            interaction.user.id,
            'Warn',
            reason
        );

        // Try to DM user
        try {
            const dmEmbed = new EmbedBuilder()
                .setTitle(`Warned in ${interaction.guild.name}`)
                .setColor(0xFFD700)
                .addFields({ name: 'Reason', value: reason });

            await user.send({ embeds: [dmEmbed] });
        } catch (error) {
            // DMs may be closed
        }

        // Log to moderation channel
        const logChannelId = await db.getConfig('log_moderation');
        if (logChannelId) {
            const logChannel = interaction.guild.channels.cache.get(logChannelId);
            if (logChannel) {
                const logEmbed = new EmbedBuilder()
                    .setTitle('Member Warned')
                    .setColor(0xFFD700)
                    .addFields(
                        { name: 'Target', value: `${user} (${user.id})`, inline: true },
                        { name: 'Moderator', value: `${interaction.user}`, inline: true },
                        { name: 'Reason', value: reason, inline: false },
                    )
                    .setFooter({ text: `Case #${caseData?.case_id || 'N/A'}` })
                    .setTimestamp();

                await logChannel.send({ embeds: [logEmbed] });
            }
        }

        const embed = new EmbedBuilder()
            .setTitle('User Warned')
            .setColor(0xFFD700)
            .setDescription(`**Target:** ${user}\n**Reason:** ${reason}`)
            .setFooter({ text: `Case #${caseData?.case_id || 'N/A'}` });

        await interaction.followUp({ embeds: [embed] });
    },
};
