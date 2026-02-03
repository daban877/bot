const { EmbedBuilder } = require('discord.js');

const GOLD = 0xEAB307;

const helpPages = {
    home: {
        title: 'Nishtiman Bot Help',
        description: 'Select a module from the dropdown menu below to view its commands.',
        fields: [{ name: 'Quick Links', value: '[Website](https://nishtiman.club) • [Support](https://discord.gg/nishtiman)', inline: false }]
    },
    tickets: {
        title: 'Ticket Commands',
        description: 'Commands for the Ticket System.',
        fields: [
            { name: '`/setup_tickets`', value: 'Deploy the main ticket panel (Staff).', inline: false },
            { name: '`/ticket_swap [category]`', value: 'Move a ticket to a different department.', inline: false },
            { name: '`/ticket_add_user [user]`', value: 'Add a user to the current ticket.', inline: false },
            { name: '`/ticket_remove_user [user]`', value: 'Remove a user from the ticket.', inline: false },
        ]
    },
    suggestions: {
        title: 'Suggestion Commands',
        description: 'Commands for Suggestions.',
        fields: [
            { name: '`/suggestionsetup`', value: 'Deploy the suggestion submission panel (Staff).', inline: false },
            { name: '`/setsuggestions`', value: 'Configure Review/Public channels (Staff).', inline: false },
        ]
    },
    utility: {
        title: 'Utility Commands',
        description: 'General purpose tools.',
        fields: [
            { name: '`/ping`', value: 'Check bot latency.', inline: false },
            { name: '`/userinfo [user]`', value: 'View info about a member.', inline: false },
            { name: '`/serverinfo`', value: 'View server stats.', inline: false },
        ]
    },
    moderation: {
        title: 'Moderation Commands',
        description: 'Staff commands for server management.',
        fields: [
            { name: '`/warn [user] [reason]`', value: 'Warn a user.', inline: false },
            { name: '`/timeout [user] [duration]`', value: 'Timeout a user.', inline: false },
            { name: '`/kick [user]`', value: 'Kick a user.', inline: false },
            { name: '`/ban [user]`', value: 'Ban a user.', inline: false },
            { name: '`/history [user]`', value: 'View moderation history.', inline: false },
            { name: '`/case [id]`', value: 'Look up a case.', inline: false },
        ]
    },
    changelogs: {
        title: 'Changelog Commands',
        description: 'Manage server updates.',
        fields: [
            { name: '`/setchangelog [channel]`', value: 'Set where updates are posted.', inline: false },
            { name: '`/changelog`', value: 'Publish a new update with sections.', inline: false },
        ]
    },
    economy: {
        title: 'Economy & Leveling',
        description: 'NishGold (NG) currency and leveling system.',
        fields: [
            { name: '`/balance [user]`', value: 'Check NishGold balance.', inline: false },
            { name: '`/level [user]`', value: 'Check level and XP stats.', inline: false },
            { name: '`/leaderboard [type]`', value: 'View top users by level or balance.', inline: false },
            { name: 'How to Earn', value: '• **2 NG** per 5 minutes in VC\n• **15 XP** per 5 minutes in VC\n• **20-30 XP** per message (1 min cooldown)', inline: false },
        ]
    },
    orders: {
        title: 'Order Commands',
        description: 'Manage store orders.',
        fields: [
            { name: '`/orderlookup`', value: 'Search order history by ID, transaction, username, or email.', inline: false },
        ]
    },
    auto: {
        title: 'Auto Responder',
        description: 'Make the bot reply automatically.',
        fields: [
            { name: '`/autoresponse add`', value: 'Add a new trigger.', inline: false },
            { name: '`/autoresponse list`', value: 'View all active triggers.', inline: false },
        ]
    },
};

module.exports = {
    customId: 'help_menu',

    async execute(interaction, client) {
        const selected = interaction.values[0];
        const page = helpPages[selected] || helpPages.home;

        const embed = new EmbedBuilder()
            .setTitle(page.title)
            .setDescription(page.description)
            .setColor(GOLD)
            .addFields(page.fields)
            .setFooter({
                text: 'Nishtiman • Help System',
                iconURL: interaction.guild.iconURL()
            });

        if (selected === 'home') {
            embed.setThumbnail(client.user.displayAvatarURL());
        }

        await interaction.update({ embeds: [embed] });
    },
};
