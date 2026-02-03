const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const { db } = require('../../database/db');
const messageCreate = require('../../events/messageCreate');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('autoresponse')
        .setDescription('Manage auto-reply triggers')
        .addStringOption(opt =>
            opt.setName('action')
                .setDescription('Choose an action')
                .setRequired(true)
                .addChoices(
                    { name: 'Add', value: 'add' },
                    { name: 'Remove', value: 'remove' },
                    { name: 'List', value: 'list' }
                )
        )
        .addStringOption(opt =>
            opt.setName('trigger')
                .setDescription('The word to trigger response')
                .setRequired(false)
        )
        .addStringOption(opt =>
            opt.setName('response')
                .setDescription('The bot response')
                .setRequired(false)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        const action = interaction.options.getString('action');
        const trigger = interaction.options.getString('trigger');
        const response = interaction.options.getString('response');

        if (action === 'add') {
            if (!trigger || !response) {
                return interaction.reply({
                    content: 'You must provide both a `trigger` and a `response`.',
                    ephemeral: true
                });
            }

            const t = trigger.toLowerCase();
            await db.setAutoResponse(t, response);

            // Refresh cache
            messageCreate.refreshCache();

            await interaction.reply({
                content: `Auto-Response Set:\n**Trigger:** \`${t}\`\n**Response:** ${response}`
            });

        } else if (action === 'remove') {
            if (!trigger) {
                return interaction.reply({
                    content: 'Please specify the `trigger` to remove.',
                    ephemeral: true
                });
            }

            const t = trigger.toLowerCase();
            await db.deleteAutoResponse(t);

            // Refresh cache
            messageCreate.refreshCache();

            await interaction.reply({ content: `Removed auto-response for: \`${t}\`` });

        } else if (action === 'list') {
            const rows = await db.getAutoResponses();

            if (!rows || rows.length === 0) {
                return interaction.reply({ content: 'No auto-responses configured.', ephemeral: true });
            }

            let text = rows.map(r => `• \`${r.trigger}\` → ${r.response}`).join('\n');
            if (text.length > 4000) text = text.slice(0, 4000) + '...';

            const embed = new EmbedBuilder()
                .setTitle('Auto Responders')
                .setDescription(text)
                .setColor(0x5865F2);

            await interaction.reply({ embeds: [embed], ephemeral: true });
        }
    },
};
