const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const { db } = require('../../database/db');

const CONFIG_CHOICES = [
    // Logging Channels
    { name: 'CHANNEL: Message Logs (Delete/Edit)', value: 'log_messages' },
    { name: 'CHANNEL: Server Logs (Channels/Roles/Updates)', value: 'log_server' },
    { name: 'CHANNEL: Member Logs (Join/Leave)', value: 'log_members' },
    { name: 'CHANNEL: Voice Logs (Join/Move)', value: 'log_voice' },
    { name: 'CHANNEL: Moderation Logs (Ban/Warn)', value: 'log_moderation' },

    // Ticket Logs
    { name: 'TRANSCRIPT: Support Tickets', value: 'log_support' },
    { name: 'TRANSCRIPT: Ban Appeals', value: 'log_appeal' },
    { name: 'TRANSCRIPT: Applications', value: 'log_application' },
    { name: 'TRANSCRIPT: Reports', value: 'log_report' },

    // Roles
    { name: 'ROLE: Bot Admin (Can use /config)', value: 'role_admin' },
    { name: 'ROLE: Server Moderator', value: 'mod_role_id' },

    // Ticket Staff
    { name: 'ROLE: Support Staff', value: 'role_support' },
    { name: 'ROLE: Appeal Staff', value: 'role_appeal' },
    { name: 'ROLE: Application Staff (HR)', value: 'role_application' },
    { name: 'ROLE: Report Staff', value: 'role_report' },

    // Misc
    { name: 'ID: Ticket Category', value: 'ticket_category' },
];

module.exports = {
    data: new SlashCommandBuilder()
        .setName('config')
        .setDescription('Manage bot settings')
        .addSubcommand(sub =>
            sub.setName('set')
                .setDescription('Set a configuration value')
                .addStringOption(opt =>
                    opt.setName('key')
                        .setDescription('Setting to configure')
                        .setRequired(true)
                        .addChoices(...CONFIG_CHOICES.slice(0, 25))
                )
                .addStringOption(opt =>
                    opt.setName('value')
                        .setDescription('Channel/Role/Category ID')
                        .setRequired(true)
                )
        )
        .addSubcommand(sub =>
            sub.setName('view')
                .setDescription('View all current settings')
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();

        if (subcommand === 'set') {
            const key = interaction.options.getString('key');
            const value = interaction.options.getString('value');

            // Clean value (remove <#...> or <@&...>)
            const cleanValue = value.replace(/\D/g, '');

            if (!cleanValue) {
                return interaction.reply({ content: 'Invalid ID. Please enter numbers only.', ephemeral: true });
            }

            try {
                await db.setConfig(key, cleanValue);
                const choice = CONFIG_CHOICES.find(c => c.value === key);
                await interaction.reply({ content: `**Saved:** ${choice?.name || key} = \`${cleanValue}\`` });
            } catch (error) {
                await interaction.reply({ content: `Error saving config: ${error.message}`, ephemeral: true });
            }

        } else if (subcommand === 'view') {
            const rows = await db.fetchAll('SELECT * FROM configs');

            if (!rows || rows.length === 0) {
                return interaction.reply({ content: 'No configs set yet. Use `/config set` to start.' });
            }

            let desc = '';
            for (const row of rows) {
                const key = row.key;
                const val = row.value;

                let display;
                if (key.includes('log_') || key.includes('channel')) {
                    display = `<#${val}>`;
                } else if (key.includes('role') || key.includes('mod_')) {
                    display = `<@&${val}>`;
                } else {
                    display = `\`${val}\``;
                }

                desc += `**${key}**: ${display}\n`;
            }

            const embed = new EmbedBuilder()
                .setTitle('Bot Memory')
                .setDescription(desc)
                .setColor(0xFFD700);

            await interaction.reply({ embeds: [embed] });
        }
    },
};
