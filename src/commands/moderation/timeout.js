const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const { db } = require('../../database/db');
const { isModOrAdmin } = require('../../utils/permissions');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('timeout')
        .setDescription('Timeout (mute) a user')
        .addUserOption(opt => opt.setName('user').setDescription('User to timeout').setRequired(true))
        .addIntegerOption(opt => opt.setName('minutes').setDescription('Duration in minutes').setRequired(true))
        .addStringOption(opt => opt.setName('reason').setDescription('Reason for timeout').setRequired(false))
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        if (!await isModOrAdmin(interaction)) {
            return interaction.reply({ content: 'You do not have permission to run this command.', ephemeral: true });
        }

        const user = interaction.options.getMember('user');
        const minutes = interaction.options.getInteger('minutes');
        const reason = interaction.options.getString('reason') || 'No reason provided';

        if (!user) {
            return interaction.reply({ content: 'User not found in this server.', ephemeral: true });
        }

        if (user.roles.highest.position >= interaction.member.roles.highest.position) {
            return interaction.reply({ content: 'Cannot timeout this user (Hierarchy check failed).', ephemeral: true });
        }

        await interaction.deferReply();

        try {
            const duration = minutes * 60 * 1000;
            await user.timeout(duration, reason);

            const caseData = await db.addCase(
                interaction.guild.id,
                user.id,
                interaction.user.id,
                'Timeout',
                `${minutes}m - ${reason}`
            );

            // Log to moderation channel
            const logChannelId = await db.getConfig('log_moderation');
            if (logChannelId) {
                const logChannel = interaction.guild.channels.cache.get(logChannelId);
                if (logChannel) {
                    const logEmbed = new EmbedBuilder()
                        .setTitle('Member Timeout')
                        .setColor(0x95A5A6)
                        .addFields(
                            { name: 'Target', value: `${user} (${user.id})`, inline: true },
                            { name: 'Moderator', value: `${interaction.user}`, inline: true },
                            { name: 'Duration', value: `${minutes} minutes`, inline: true },
                            { name: 'Reason', value: reason, inline: false },
                        )
                        .setFooter({ text: `Case #${caseData?.case_id || 'N/A'}` })
                        .setTimestamp();

                    await logChannel.send({ embeds: [logEmbed] });
                }
            }

            const embed = new EmbedBuilder()
                .setTitle('User Muted')
                .setColor(0x95A5A6)
                .setDescription(`**Target:** ${user}\n**Duration:** ${minutes}m\n**Reason:** ${reason}`)
                .setFooter({ text: `Case #${caseData?.case_id || 'N/A'}` });

            await interaction.followUp({ embeds: [embed] });

        } catch (error) {
            await interaction.followUp({ content: `Failed to timeout: ${error.message}` });
        }
    },
};
