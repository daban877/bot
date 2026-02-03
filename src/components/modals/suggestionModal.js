const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { db } = require('../../database/db');

// Cooldown tracking
const cooldowns = new Map();
const COOLDOWN_TIME = 300000; // 5 minutes

module.exports = {
    customId: 'suggestion_modal_',
    startsWith: true,

    async execute(interaction, client) {
        const category = interaction.customId.replace('suggestion_modal_', '');
        const userId = interaction.user.id;

        // Cooldown check
        if (cooldowns.has(userId)) {
            const remaining = COOLDOWN_TIME - (Date.now() - cooldowns.get(userId));
            if (remaining > 0) {
                const minutes = Math.floor(remaining / 60000);
                const seconds = Math.ceil((remaining % 60000) / 1000);
                return interaction.reply({
                    content: `**Slow down!** Please wait \`${minutes}m ${seconds}s\` before suggesting again.`,
                    ephemeral: true
                });
            }
        }

        cooldowns.set(userId, Date.now());

        const reviewId = await db.getConfig('suggestion_review_channel_id');
        if (!reviewId) {
            return interaction.reply({ content: 'Review Channel missing.', ephemeral: true });
        }

        const reviewChannel = interaction.guild.channels.cache.get(reviewId);
        if (!reviewChannel) {
            return interaction.reply({ content: 'Review Channel not found.', ephemeral: true });
        }

        const sugId = await db.getSuggestionCount();

        // Get form values
        let ign;
        if (category === 'Anonymous') {
            ign = 'Anonymous';
        } else {
            ign = interaction.fields.getTextInputValue('ign');
        }
        const idea = interaction.fields.getTextInputValue('idea');

        // Build staff embed
        const embed = new EmbedBuilder()
            .setTitle(`Suggestion Request #${sugId}`)
            .setColor(0xFEE75C)
            .addFields(
                { name: 'Submitter', value: `${interaction.user.username} \`${interaction.user.id}\``, inline: false },
                { name: 'In-Game Name', value: ign, inline: false },
                { name: 'Suggestion Type', value: category, inline: false },
                { name: 'Suggestion', value: idea, inline: false }
            )
            .setFooter({
                text: `ID: ${interaction.user.id} • sID: ${sugId} • ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`
            });

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('sug_approve')
                .setLabel('Approve')
                .setStyle(ButtonStyle.Success),
            new ButtonBuilder()
                .setCustomId('sug_deny')
                .setLabel('Deny')
                .setStyle(ButtonStyle.Danger)
        );

        const msg = await reviewChannel.send({ embeds: [embed], components: [row] });

        await db.saveSuggestion(msg.id, interaction.user.id, idea, reviewChannel.id, ign, category);

        await interaction.reply({
            content: 'Your suggestion has been sent for review!',
            ephemeral: true
        });
    },
};
