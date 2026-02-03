const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ticket_add_user')
        .setDescription('Add a user to the current ticket')
        .addUserOption(opt => opt.setName('user').setDescription('User to add').setRequired(true))
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        const user = interaction.options.getUser('user');

        await interaction.channel.permissionOverwrites.edit(user, {
            ViewChannel: true,
            SendMessages: true,
        });

        await interaction.reply({ content: `Added ${user}.`, ephemeral: true });
    },
};
