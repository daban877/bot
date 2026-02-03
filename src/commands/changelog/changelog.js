const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const { db } = require('../../database/db');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('changelog')
        .setDescription('Publish a new changelog update')
        .addStringOption(opt =>
            opt.setName('additions')
                .setDescription('List of new features (use Shift+Enter for new lines)')
                .setRequired(false)
        )
        .addStringOption(opt =>
            opt.setName('optimizations')
                .setDescription('List of improvements')
                .setRequired(false)
        )
        .addStringOption(opt =>
            opt.setName('bug_fixes')
                .setDescription('List of fixes')
                .setRequired(false)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        const channelId = await db.getConfig('changelog_channel_id');
        if (!channelId) {
            return interaction.reply({ content: 'Please run `/setchangelog` first!', ephemeral: true });
        }

        const changelogChannel = interaction.guild.channels.cache.get(channelId);
        if (!changelogChannel) {
            return interaction.reply({ content: 'Changelog channel not found!', ephemeral: true });
        }

        const additions = interaction.options.getString('additions');
        const optimizations = interaction.options.getString('optimizations');
        const bugFixes = interaction.options.getString('bug_fixes');

        function formatSection(header, content) {
            if (!content) return null;
            const lines = content.split('\n').filter(l => l.trim());
            if (lines.length === 0) return null;
            const formatted = lines.map(l => `\\- ${l.trim()}`).join('\n');
            return `**${header}**\n${formatted}`;
        }

        const parts = [];
        const sectAdd = formatSection('Additions', additions);
        const sectOpt = formatSection('Optimizations', optimizations);
        const sectFix = formatSection('Bug Fixes', bugFixes);

        if (sectAdd) parts.push(sectAdd);
        if (sectOpt) parts.push(sectOpt);
        if (sectFix) parts.push(sectFix);

        if (parts.length === 0) {
            return interaction.reply({
                content: 'You must provide at least one section (Additions, Optimizations, or Bug Fixes).',
                ephemeral: true
            });
        }

        const description = parts.join('\n\n');

        const embed = new EmbedBuilder()
            .setTitle('Nishtiman Changelogs')
            .setDescription(description)
            .setColor(0xEAB307)
            .setImage('https://i.imgur.com/OQ3yXIE.png')
            .setFooter({ text: new Date().toISOString().slice(0, 16).replace('T', ' ') });

        await changelogChannel.send({ embeds: [embed] });
        await interaction.reply({ content: 'Changelog posted!', ephemeral: true });
    },
};
