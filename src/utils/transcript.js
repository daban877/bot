const discordTranscripts = require('discord-html-transcripts');

async function createTranscript(channel) {
    try {
        const transcript = await discordTranscripts.createTranscript(channel, {
            limit: -1,
            returnType: 'buffer',
            filename: `transcript-${channel.name}.html`,
            saveImages: true,
            poweredBy: false,
        });
        return transcript;
    } catch (error) {
        console.error('Transcript error:', error);
        return null;
    }
}

module.exports = { createTranscript };
