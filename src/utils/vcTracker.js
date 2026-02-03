const { db } = require('../database/db');

let client = null;

// Rewards per 5 minutes
const NG_PER_INTERVAL = 2;
const XP_PER_INTERVAL = 15;
const INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

function startVCTracker(botClient) {
    client = botClient;

    setInterval(async () => {
        try {
            await processVCRewards();
        } catch (error) {
            console.error('VC Tracker error:', error);
        }
    }, INTERVAL_MS);

    console.log('VC Tracker started (5 min intervals)');
}

async function processVCRewards() {
    const sessions = await db.getAllVCSessions();

    for (const session of sessions) {
        try {
            const guildId = String(session.guild_id);
            const userId = String(session.user_id);

            const guild = client.guilds.cache.get(guildId);
            if (!guild) {
                // Guild no longer accessible, clean up session
                await db.endVCSession(userId, guildId);
                continue;
            }

            // Try cache first, then fetch if not found
            let member = guild.members.cache.get(userId);
            if (!member) {
                try {
                    member = await guild.members.fetch(userId);
                } catch {
                    // Member left the server, clean up session
                    await db.endVCSession(userId, guildId);
                    continue;
                }
            }

            const voiceState = member.voice;

            // Skip if not in VC anymore
            if (!voiceState.channel) {
                await db.endVCSession(userId, guildId);
                continue;
            }

            // Skip if in AFK channel
            if (voiceState.channel.id === guild.afkChannelId) {
                continue;
            }

            // Skip if server deafened/muted (forced by admin)
            if (voiceState.serverDeaf || voiceState.serverMute) {
                continue;
            }

            // Skip if self-deafened (likely AFK)
            if (voiceState.selfDeaf) {
                continue;
            }

            // Award NishGold and XP
            await db.addBalance(userId, guildId, NG_PER_INTERVAL);
            const result = await db.addXP(userId, guildId, XP_PER_INTERVAL, 'vc');

            // Announce level up in the VC text channel or system channel
            if (result.leveledUp) {
                const announceChannel = guild.systemChannel || guild.channels.cache.find(c => c.name === 'general');
                if (announceChannel) {
                    announceChannel.send(`🎉 **${member.displayName}** reached **Level ${result.newLevel}**!`).catch(() => {});
                }
            }

        } catch (error) {
            console.error(`VC reward error for user ${session.user_id}:`, error.message);
        }
    }
}

module.exports = { startVCTracker };
