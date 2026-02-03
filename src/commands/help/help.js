const {
    SlashCommandBuilder,
    EmbedBuilder,
    ActionRowBuilder,
    StringSelectMenuBuilder,
    PermissionFlagsBits
} = require('discord.js');

const GOLD = 0xEAB307;

module.exports = {
    data: new SlashCommandBuilder()
        .setName('help')
        .setDescription('Show bot commands (Staff Only)')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction, client) {
        // Permission check
        const isStaff = interaction.member.roles.cache.some(role => role.name === 'Bot Moderator');

        if (!isStaff && !interaction.member.permissions.has('Administrator')) {
            return interaction.reply({
                content: 'You do not have permission to use this command.',
                ephemeral: true
            });
        }

        const embed = new EmbedBuilder()
            .setTitle('Nishtiman Bot Help')
            .setDescription('Select a module from the dropdown menu below to view its commands.')
            .setColor(GOLD)
            .setThumbnail(client.user.displayAvatarURL())
            .addFields({
                name: 'Quick Links',
                value: '[Website](https://nishtiman.club) • [Support](https://discord.gg/nishtiman)',
                inline: false
            });

        const row = new ActionRowBuilder().addComponents(
            new StringSelectMenuBuilder()
                .setCustomId('help_menu')
                .setPlaceholder('Select a category...')
                .addOptions([
                    { label: 'Home', emoji: '🏠', value: 'home', description: 'Main Menu' },
                    { label: 'Tickets', emoji: '🎫', value: 'tickets', description: 'Open support tickets' },
                    { label: 'Suggestions', emoji: '💡', value: 'suggestions', description: 'Submit ideas' },
                    { label: 'Utility', emoji: '🔧', value: 'utility', description: 'Ping, Userinfo, Serverinfo' },
                    { label: 'Moderation', emoji: '🛡️', value: 'moderation', description: 'Ban, Kick, Warn' },
                    { label: 'Changelogs', emoji: '📜', value: 'changelogs', description: 'Post Updates' },
                    { label: 'Economy & Leveling', emoji: '💰', value: 'economy', description: 'NishGold & XP' },
                    { label: 'Orders', emoji: '🛒', value: 'orders', description: 'Order management' },
                    { label: 'Auto Responder', emoji: '🤖', value: 'auto', description: 'Manage Triggers' },
                ])
        );

        await interaction.reply({ embeds: [embed], components: [row], ephemeral: true });
    },
};
