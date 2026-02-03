const { ActivityType } = require('discord.js');
const { startInactivityChecker } = require('../utils/ticketChecker');
const { startVCTracker } = require('../utils/vcTracker');
const { db } = require('../database/db');

module.exports = {
    name: 'ready',
    once: true,
    async execute(client) {
        console.log('---------------------------------');
        console.log(`Logged in as ${client.user.tag}`);
        console.log(`Serving ${client.guilds.cache.size} guild(s)`);
        console.log('---------------------------------');

        // Set activity
        client.user.setActivity('Nishtiman Practice', { type: ActivityType.Watching });

        // Cache invites for invite tracking
        for (const guild of client.guilds.cache.values()) {
            try {
                const invites = await guild.invites.fetch();
                client.invites.set(guild.id, invites);
            } catch (error) {
                // Bot may not have permission
            }

            // Restore VC sessions - check who's currently in VC
            for (const [channelId, channel] of guild.channels.cache) {
                if (channel.isVoiceBased() && channel.members.size > 0) {
                    for (const [memberId, member] of channel.members) {
                        if (!member.user.bot) {
                            await db.startVCSession(memberId, guild.id, channelId);
                        }
                    }
                }
            }
        }

        // Start background tasks
        startInactivityChecker(client);
        startVCTracker(client);
    },
};
