const { db } = require('../database/db');

// Cache for auto responses
let autoResponses = {};
let lastLoad = 0;

// XP settings
const XP_PER_MESSAGE_MIN = 20;
const XP_PER_MESSAGE_MAX = 30;
const XP_COOLDOWN_MS = 60000; // 1 minute

async function loadAutoResponses() {
    const now = Date.now();
    // Reload every 5 minutes
    if (now - lastLoad > 300000) {
        const rows = await db.getAutoResponses();
        autoResponses = {};
        for (const row of rows) {
            autoResponses[row.trigger.toLowerCase()] = row.response;
        }
        lastLoad = now;
    }
}

module.exports = {
    name: 'messageCreate',
    async execute(message, client) {
        if (message.author.bot || !message.guild) return;

        const content = message.content.toLowerCase();

        // --- XP for Messages ---
        try {
            const userData = await db.getUserLevel(message.author.id, message.guild.id);
            const lastXP = userData.last_message_xp ? new Date(userData.last_message_xp).getTime() : 0;
            const now = Date.now();

            // Only give XP if cooldown passed
            if (now - lastXP >= XP_COOLDOWN_MS) {
                const xpAmount = Math.floor(Math.random() * (XP_PER_MESSAGE_MAX - XP_PER_MESSAGE_MIN + 1)) + XP_PER_MESSAGE_MIN;
                const result = await db.addXP(message.author.id, message.guild.id, xpAmount, 'message');

                // Announce level up
                if (result.leveledUp) {
                    message.channel.send(`🎉 **${message.author.displayName || message.author.username}** reached **Level ${result.newLevel}**!`).catch(() => {});
                }
            }
        } catch (error) {
            // Silently fail XP - don't disrupt chat
        }

        // --- Auto Responses ---
        await loadAutoResponses();

        // Check exact match triggers
        if (autoResponses[content]) {
            await message.channel.send(autoResponses[content]);
            return;
        }

        // Hardcoded IP logic
        if (/\bip\b/.test(content) || content.includes('server ip')) {
            await message.channel.send('**Server IP Address:**\n```\nnishtiman.club\n```');
        }
    },
};

// Export for manual cache refresh
module.exports.refreshCache = () => {
    lastLoad = 0;
};
