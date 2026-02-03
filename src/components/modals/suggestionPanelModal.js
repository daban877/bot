const { EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder } = require('discord.js');

module.exports = {
    customId: 'suggestion_panel_modal',

    async execute(interaction) {
        const title = interaction.fields.getTextInputValue('title');
        const description = interaction.fields.getTextInputValue('description');
        const colorStr = interaction.fields.getTextInputValue('color');
        const image = interaction.fields.getTextInputValue('image');

        let color;
        try {
            color = parseInt(colorStr.replace('#', ''), 16);
        } catch {
            color = 0x2B2D31;
        }

        const embed = new EmbedBuilder()
            .setTitle(title)
            .setDescription(description)
            .setColor(color);

        if (image) {
            embed.setImage(image);
        }

        const row = new ActionRowBuilder().addComponents(
            new StringSelectMenuBuilder()
                .setCustomId('suggest_select_menu')
                .setPlaceholder('Select a category...')
                .addOptions([
                    { label: 'Features / زیادکردن', emoji: '🚀', value: 'Feature' },
                    { label: 'Bugs / کێشە', emoji: '🐛', value: 'Bug' },
                    { label: 'QoL / باشترکردن', emoji: '✨', value: 'Quality of Life' },
                    { label: 'Anonymous / پێشنیاری نادیار', emoji: '🕵️', value: 'Anonymous' },
                ])
        );

        await interaction.channel.send({ embeds: [embed], components: [row] });
        await interaction.reply({ content: 'Panel Deployed!', ephemeral: true });
    },
};
