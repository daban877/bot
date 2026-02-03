const { EmbedBuilder } = require('discord.js');
const { db } = require('../database/db');

module.exports = {
    name: 'emojiUpdate',
    async execute(oldEmoji, newEmoji, client) {
        // This event fires for emoji name changes
        // For add/delete, we use guildEmojisUpdate
    },
};

// We'll handle emoji changes in a separate event
