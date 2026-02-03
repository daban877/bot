const { EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder } = require('discord.js');

module.exports = {
    customId: 'ticket_panel_modal',

    async execute(interaction) {
        const title = interaction.fields.getTextInputValue('panel_title');
        const description = interaction.fields.getTextInputValue('panel_desc');
        const image = interaction.fields.getTextInputValue('panel_image');

        const embed = new EmbedBuilder()
            .setTitle(title)
            .setDescription(description)
            .setColor(0xEAB307)
            .setFooter({ text: 'Nishtiman Practice • Secure Ticket System' });

        if (image) {
            embed.setImage(image);
        }

        const row = new ActionRowBuilder().addComponents(
            new StringSelectMenuBuilder()
                .setCustomId('ticket_selection')
                .setPlaceholder('Select a Support Category...')
                .addOptions([
                    { label: 'Support / پشتگیری', value: 'Support', emoji: '🔧' },
                    { label: 'Ban Appeal / گازندەکردنی بان', value: 'Ban Appeal', emoji: '🔨' },
                    { label: 'Application / بوون بە کارمەند', value: 'Application', emoji: '📝' },
                    { label: 'Report / سکاڵا', value: 'Report', emoji: '🚨' },
                ])
        );

        await interaction.channel.send({ embeds: [embed], components: [row] });
        await interaction.reply({ content: 'Ticket panel created!', ephemeral: true });
    },
};
