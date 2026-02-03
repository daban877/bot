const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const { db } = require('../../database/db');
const { isModOrAdmin } = require('../../utils/permissions');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('purge')
        .setDescription('Delete multiple messages')
        .addIntegerOption(opt =>
            opt.setName('amount')
                .setDescription('Number of messages to delete (max 100)')
                .setRequired(true)
                .setMinValue(1)
                .setMaxValue(100)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        if (!await isModOrAdmin(interaction)) {
            return interaction.reply({ content: 'You do not have permission to run this command.', ephemeral: true });
        }

        const amount = interaction.options.getInteger('amount');

        await interaction.deferReply({ ephemeral: true });

        try {
            const deleted = await interaction.channel.bulkDelete(amount, true);

            await interaction.followUp({ content: `Deleted ${deleted.size} messages.`, ephemeral: true });

            // Log to moderation channel
            const logChannelId = await db.getConfig('log_moderation');
            if (logChannelId) {
                const logChannel = interaction.guild.channels.cache.get(logChannelId);
                if (logChannel) {
                    const logEmbed = new EmbedBuilder()
                        .setTitle('Bulk Delete')
                        .setColor(0x1ABC9C)
                        .addFields(
                            { name: 'Channel', value: `${interaction.channel}`, inline: true },
                            { name: 'Moderator', value: `${interaction.user}`, inline: true },
                            { name: 'Amount', value: `${deleted.size}`, inline: true },
                        )
                        .setTimestamp();

                    await logChannel.send({ embeds: [logEmbed] });
                }
            }

        } catch (error) {
            await interaction.followUp({ content: `Failed to purge: ${error.message}`, ephemeral: true });
        }
    },
};
