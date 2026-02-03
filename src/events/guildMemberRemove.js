const { EmbedBuilder } = require('discord.js');
const { db } = require('../database/db');

module.exports = {
    name: 'guildMemberRemove',
    async execute(member, client) {
        // Log member leave
        const channelId = await db.getConfig('log_members');
        if (channelId) {
            const logChannel = member.guild.channels.cache.get(channelId);
            if (logChannel) {
                const roles = member.roles.cache
                    .filter(r => r.name !== '@everyone')
                    .map(r => r.name)
                    .slice(0, 10)
                    .join(', ') || 'None';

                const embed = new EmbedBuilder()
                    .setTitle('Member Left')
                    .setColor(0xED4245)
                    .setThumbnail(member.displayAvatarURL())
                    .addFields(
                        { name: 'User', value: `${member} (\`${member.id}\`)`, inline: true },
                        { name: 'Roles', value: roles.slice(0, 100), inline: false },
                    )
                    .setTimestamp();

                await logChannel.send({ embeds: [embed] });
            }
        }

        // Close any open tickets for this user
        const tickets = await db.getTicketsByUser(member.id);
        for (const ticket of tickets) {
            const channel = member.guild.channels.cache.get(ticket.channel_id.toString());
            if (channel) {
                await channel.send('User left the server. Closing ticket...');
                await new Promise(r => setTimeout(r, 2000));
                try {
                    await channel.delete();
                } catch (error) {
                    // Channel may already be deleted
                }
            }
            await db.deleteTicket(ticket.channel_id);
        }
    },
};
