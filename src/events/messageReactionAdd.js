const { db } = require('../database/db');

module.exports = {
    name: 'messageReactionAdd',
    async execute(reaction, user, client) {
        if (user.bot) return;

        // Handle partial reactions
        if (reaction.partial) {
            try {
                await reaction.fetch();
            } catch (error) {
                return;
            }
        }

        // Auto-pin popular suggestions
        if (reaction.emoji.name === '👍') {
            const publicChannelId = await db.getConfig('suggestion_public_channel_id');
            if (!publicChannelId) return;

            if (reaction.message.channelId !== publicChannelId) return;

            if (reaction.count >= 20 && !reaction.message.pinned) {
                try {
                    await reaction.message.pin('Popular Suggestion (>20 Upvotes)');
                    await reaction.message.channel.send(
                        `**Hot Suggestion!** ${reaction.message.url} has reached 20+ upvotes!`
                    );
                } catch (error) {
                    // May not have permission to pin
                }
            }
        }
    },
};
