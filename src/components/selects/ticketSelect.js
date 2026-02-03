const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits } = require('discord.js');
const { db } = require('../../database/db');
const { getConfigIds } = require('../../utils/permissions');

// Cooldown tracking
const cooldowns = new Map();
const COOLDOWN_TIME = 300000; // 5 minutes

module.exports = {
    customId: 'ticket_selection',

    async execute(interaction) {
        const userId = interaction.user.id;

        // Cooldown check
        if (cooldowns.has(userId)) {
            const remaining = COOLDOWN_TIME - (Date.now() - cooldowns.get(userId));
            if (remaining > 0) {
                const seconds = Math.ceil(remaining / 1000);
                return interaction.reply({
                    content: `Please wait \`${seconds}s\` before opening another ticket.`,
                    ephemeral: true
                });
            }
        }

        const conf = await getConfigIds();
        const catId = conf.ticket_category;

        if (!catId) {
            return interaction.reply({
                content: '**Error:** Ticket Category ID not set. Run `/config set`.',
                ephemeral: true
            });
        }

        const categoryName = interaction.values[0];
        const roleKeyMap = {
            'Support': 'role_support',
            'Ban Appeal': 'role_appeal',
            'Application': 'role_application',
            'Report': 'role_report',
        };

        const roleId = conf[roleKeyMap[categoryName]];

        // Create channel
        const guild = interaction.guild;
        const category = guild.channels.cache.get(catId);

        if (!category) {
            return interaction.reply({
                content: '**Error:** Ticket Category invalid.',
                ephemeral: true
            });
        }

        const permissionOverwrites = [
            { id: guild.id, deny: [PermissionFlagsBits.ViewChannel] },
            { id: interaction.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] },
            { id: guild.members.me.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] },
        ];

        const staffRole = roleId ? guild.roles.cache.get(roleId) : null;
        if (staffRole) {
            permissionOverwrites.push({
                id: staffRole.id,
                allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages]
            });
        }

        const channelName = `ticket-${interaction.user.username}-${categoryName.toLowerCase().replace(' ', '-')}`;

        const channel = await guild.channels.create({
            name: channelName,
            parent: catId,
            permissionOverwrites,
        });

        // Save to database
        await db.createTicket(channel.id, interaction.user.id, categoryName);

        // Apply cooldown
        cooldowns.set(userId, Date.now());

        // Create welcome embed
        const embed = new EmbedBuilder()
            .setTitle(`${categoryName} Ticket`)
            .setDescription(`Welcome ${interaction.user}!\n\nA staff member will assist you shortly.\nPlease describe your issue in detail.`)
            .setColor(0xEAB307)
            .addFields(
                { name: 'Category', value: categoryName, inline: true },
                { name: 'Staff Team', value: staffRole ? staffRole.toString() : 'Admin', inline: true },
                { name: 'Claimed By', value: 'Not claimed yet', inline: true }
            )
            .setFooter({ text: 'Use the buttons below to manage this ticket' });

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('claim_ticket')
                .setLabel('Claim')
                .setEmoji('✋')
                .setStyle(ButtonStyle.Primary),
            new ButtonBuilder()
                .setCustomId('close_ticket')
                .setLabel('Close')
                .setEmoji('🔒')
                .setStyle(ButtonStyle.Danger),
            new ButtonBuilder()
                .setCustomId('priority_ticket')
                .setLabel('High Priority')
                .setEmoji('🔥')
                .setStyle(ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId('swap_ticket')
                .setLabel('Swap Category')
                .setEmoji('🔄')
                .setStyle(ButtonStyle.Secondary)
        );

        // MENTION STAFF IN THE MESSAGE CONTENT (not just embed)
        const mentionContent = staffRole
            ? `${interaction.user} | ${staffRole}`
            : `${interaction.user}`;

        await channel.send({ content: mentionContent, embeds: [embed], components: [row] });
        await interaction.reply({ content: `Ticket created: ${channel}`, ephemeral: true });
    },
};
