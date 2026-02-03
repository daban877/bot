const { Client, GatewayIntentBits, Partials, Collection } = require('discord.js');
const { loadEvents } = require('./handlers/eventHandler');
const { loadCommands } = require('./handlers/commandHandler');
const { loadComponents } = require('./handlers/componentHandler');
const { db } = require('./database/db');
const { startServer } = require('./server');

// --- Create Client ---
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.GuildMessageReactions,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.GuildInvites,
        GatewayIntentBits.GuildModeration,
    ],
    partials: [
        Partials.Message,
        Partials.Channel,
        Partials.Reaction,
        Partials.GuildMember,
    ],
});

// --- Collections ---
client.commands = new Collection();
client.cooldowns = new Collection();
client.invites = new Collection();

// --- Main ---
async function main() {
    const token = process.env.DISCORD_TOKEN;
    if (!token) {
        console.error('FATAL: No DISCORD_TOKEN found!');
        process.exit(1);
    }

    // Connect to database
    await db.connect();

    // Load handlers
    await loadEvents(client);
    await loadCommands(client);
    await loadComponents(client);

    // Start web server
    startServer(client);

    // Login with retry logic
    let retryCount = 0;
    while (retryCount < 5) {
        try {
            await client.login(token);
            break;
        } catch (error) {
            if (error.status === 429) {
                retryCount++;
                const waitTime = retryCount * 60000;
                console.log(`Rate limited. Waiting ${waitTime / 1000}s before retrying...`);
                await new Promise(r => setTimeout(r, waitTime));
            } else {
                throw error;
            }
        }
    }
}

main().catch(console.error);

// --- Graceful Shutdown ---
process.on('SIGINT', async () => {
    console.log('Shutting down...');
    await db.close();
    client.destroy();
    process.exit(0);
});
