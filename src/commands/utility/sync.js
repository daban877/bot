const { SlashCommandBuilder, PermissionFlagsBits, REST, Routes } = require('discord.js');
const fs = require('fs');
const path = require('path');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('sync')
        .setDescription('Sync slash commands with Discord')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction, client) {
        await interaction.deferReply({ ephemeral: true });

        try {
            const commandsPath = path.join(__dirname, '..');
            const commandFolders = fs.readdirSync(commandsPath);
            const commands = [];

            for (const folder of commandFolders) {
                const folderPath = path.join(commandsPath, folder);
                if (!fs.statSync(folderPath).isDirectory()) continue;

                const commandFiles = fs.readdirSync(folderPath).filter(file => file.endsWith('.js'));

                for (const file of commandFiles) {
                    try {
                        // Clear cache to get fresh command data
                        delete require.cache[require.resolve(path.join(folderPath, file))];
                        const command = require(path.join(folderPath, file));

                        if ('data' in command && 'execute' in command) {
                            commands.push(command.data.toJSON());
                        }
                    } catch (error) {
                        console.error(`Failed to load ${file}:`, error.message);
                    }
                }
            }

            const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

            await rest.put(
                Routes.applicationCommands(client.user.id),
                { body: commands }
            );

            await interaction.followUp({
                content: `Successfully synced **${commands.length}** commands globally.`,
                ephemeral: true
            });

        } catch (error) {
            console.error('Sync failed:', error);
            await interaction.followUp({
                content: `Failed to sync commands: ${error.message}`,
                ephemeral: true
            });
        }
    },
};
