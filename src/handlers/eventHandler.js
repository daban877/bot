const fs = require('fs');
const path = require('path');

async function loadEvents(client) {
    console.log('Loading Events...');
    const eventsPath = path.join(__dirname, '../events');

    if (!fs.existsSync(eventsPath)) {
        console.log('No events folder found');
        return;
    }

    const eventFiles = fs.readdirSync(eventsPath).filter(file => file.endsWith('.js'));

    for (const file of eventFiles) {
        try {
            const event = require(path.join(eventsPath, file));

            if (event.once) {
                client.once(event.name, (...args) => event.execute(...args, client));
            } else {
                client.on(event.name, (...args) => event.execute(...args, client));
            }

            console.log(`   Loaded event: ${event.name}`);
        } catch (error) {
            console.error(`   Failed to load event ${file}:`, error.message);
        }
    }
}

module.exports = { loadEvents };
