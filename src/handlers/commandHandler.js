const fs = require('fs');
const path = require('path');
const { REST, Routes } = require('discord.js');

async function loadCommands(client) {
    console.log('Loading Commands...');
    const commandsPath = path.join(__dirname, '../commands');

    if (!fs.existsSync(commandsPath)) {
        console.log('No commands folder found');
        return;
    }

    const commandFolders = fs.readdirSync(commandsPath);
    const commands = [];

    for (const folder of commandFolders) {
        const folderPath = path.join(commandsPath, folder);

        // Check if it's a directory
        if (!fs.statSync(folderPath).isDirectory()) continue;

        const commandFiles = fs.readdirSync(folderPath).filter(file => file.endsWith('.js'));

        for (const file of commandFiles) {
            try {
                const command = require(path.join(folderPath, file));

                if ('data' in command && 'execute' in command) {
                    client.commands.set(command.data.name, command);
                    commands.push(command.data.toJSON());
                    console.log(`   Loaded command: ${command.data.name}`);
                }
            } catch (error) {
                console.error(`   Failed to load command ${file}:`, error.message);
            }
        }
    }

    // Register commands when bot is ready
    client.once('ready', async () => {
        try {
            console.log('Registering slash commands...');
            const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

            await rest.put(
                Routes.applicationCommands(client.user.id),
                { body: commands }
            );

            console.log(`Registered ${commands.length} slash commands globally.`);
        } catch (error) {
            console.error('Failed to register commands:', error);
        }
    });
}

module.exports = { loadCommands };
