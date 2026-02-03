const { db } = require('../database/db');

const INACTIVITY_HOURS = 48;

let client = null;

function startInactivityChecker(botClient) {
    client = botClient;

    // Check every hour
    setInterval(async () => {
        try {
            const tickets = await db.getAllTickets();
            const now = Date.now();

            for (const ticket of tickets) {
                const channel = client.channels.cache.get(ticket.channel_id.toString());

                if (!channel) {
                    // Channel doesn't exist, clean up DB
                    await db.deleteTicket(ticket.channel_id);
                    continue;
                }

                const openedAt = new Date(ticket.opened_at).getTime();
                const hoursOpen = (now - openedAt) / (1000 * 60 * 60);

                if (hoursOpen >= INACTIVITY_HOURS) {
                    try {
                        await channel.send('**Auto-Closing** due to inactivity.');
                        await db.deleteTicket(ticket.channel_id);
                        await channel.delete();
                    } catch (error) {
                        // Channel may already be deleted
                    }
                }
            }
        } catch (error) {
            console.error('Ticket inactivity checker error:', error);
        }
    }, 3600000); // 1 hour

    console.log('Ticket inactivity checker started');
}

module.exports = { startInactivityChecker };
