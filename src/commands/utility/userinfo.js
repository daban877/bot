const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('userinfo')
        .setDescription('View information about a member')
        .addUserOption(opt => opt.setName('member').setDescription('Member to view').setRequired(false))
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        const member = interaction.options.getMember('member') || interaction.member;

        const roles = member.roles.cache
            .filter(r => r.name !== '@everyone')
            .sort((a, b) => b.position - a.position)
            .map(r => r.toString())
            .slice(0, 10);

        const rolesStr = roles.length > 0 ? roles.join(', ') : 'None';

        const embed = new EmbedBuilder()
            .setColor(0xEAB307)
            .setAuthor({
                name: `User Info: ${member.user.username}`,
                iconURL: member.user.displayAvatarURL(),
            })
            .setThumbnail(member.user.displayAvatarURL())
            .addFields(
                { name: 'User ID', value: member.id, inline: true },
                { name: 'Nickname', value: member.nickname || 'None', inline: true },
                { name: 'Created On', value: member.user.createdAt.toISOString().split('T')[0], inline: true },
                { name: 'Joined On', value: member.joinedAt.toISOString().split('T')[0], inline: true },
                { name: `Roles (${roles.length})`, value: rolesStr.slice(0, 1024), inline: false },
            );

        await interaction.reply({ embeds: [embed] });
    },
};
