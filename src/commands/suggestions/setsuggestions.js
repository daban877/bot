const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { db } = require('../../database/db');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('setsuggestions')
        .setDescription('Set suggestion channels')
        .addStringOption(opt =>
            opt.setName('type')
                .setDescription('Channel type')
                .setRequired(true)
                .addChoices(
                    { name: 'Staff Review', value: 'review' },
                    { name: 'Public Voting', value: 'public' }
                )
        )
        .addChannelOption(opt =>
            opt.setName('channel')
                .setDescription('Channel to set')
                .setRequired(true)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        const type = interaction.options.getString('type');
        const channel = interaction.options.getChannel('channel');

        const key = type === 'review' ? 'suggestion_review_channel_id' : 'suggestion_public_channel_id';

        await db.setConfig(key, channel.id);

        const typeName = type === 'review' ? 'Staff Review' : 'Public Voting';
        await interaction.reply({ content: `Set **${typeName}** to ${channel}`, ephemeral: true });
    },
};
