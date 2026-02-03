const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { db } = require('../../database/db');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('setchangelog')
        .setDescription('Set the channel for changelog updates')
        .addChannelOption(opt =>
            opt.setName('channel')
                .setDescription('Channel for changelogs')
                .setRequired(true)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        const channel = interaction.options.getChannel('channel');

        await db.setConfig('changelog_channel_id', channel.id);
        await interaction.reply({ content: `Changelog channel set to ${channel}`, ephemeral: true });
    },
};
