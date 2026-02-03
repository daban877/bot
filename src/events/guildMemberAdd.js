const { EmbedBuilder } = require('discord.js');
const { db } = require('../database/db');

// Alt account threshold (days)
const NEW_ACCOUNT_THRESHOLD = 7;

module.exports = {
    name: 'guildMemberAdd',
    async execute(member, client) {
        const channelId = await db.getConfig('log_members');
        if (!channelId) return;

        const logChannel = member.guild.channels.cache.get(channelId);
        if (!logChannel) return;

        // Invite tracking
        let inviteInfo = 'Unknown';
        let inviter = 'N/A';

        try {
            const cachedInvites = client.invites.get(member.guild.id);
            const newInvites = await member.guild.invites.fetch();

            if (cachedInvites) {
                for (const [code, invite] of newInvites) {
                    const cached = cachedInvites.get(code);
                    if (cached && invite.uses > cached.uses) {
                        inviteInfo = `\`${invite.code}\``;
                        inviter = invite.inviter ? `${invite.inviter}` : 'N/A';
                        break;
                    }
                }
            }

            // Update cache
            client.invites.set(member.guild.id, newInvites);
        } catch (error) {
            // No permission to fetch invites
        }

        const accountAgeDays = Math.floor((Date.now() - member.user.createdTimestamp) / (1000 * 60 * 60 * 24));
        const isNewAccount = accountAgeDays < NEW_ACCOUNT_THRESHOLD;

        const embed = new EmbedBuilder()
            .setTitle('Member Joined')
            .setDescription(`${member}`)
            .setColor(isNewAccount ? 0xED4245 : 0x57F287) // Red if new account
            .setThumbnail(member.displayAvatarURL())
            .addFields(
                { name: 'User Info', value: `**ID:** \`${member.id}\`\n**Age:** ${accountAgeDays} days`, inline: true },
                { name: 'Invite', value: `**Code:** ${inviteInfo}\n**By:** ${inviter}`, inline: true },
            )
            .setTimestamp();

        // Alt account warning
        if (isNewAccount) {
            embed.addFields({
                name: '⚠️ SECURITY ALERT',
                value: `Account is less than ${NEW_ACCOUNT_THRESHOLD} days old!\nThis could be an alt account.`,
                inline: false
            });
            embed.setFooter({ text: '⚠️ POTENTIAL ALT ACCOUNT' });

            // Log security event
            await db.logSecurity(
                member.guild.id,
                'NEW_ACCOUNT_JOIN',
                member.id,
                `Account age: ${accountAgeDays} days. Invited by: ${inviter}`
            );
        }

        await logChannel.send({ embeds: [embed] });
    },
};
