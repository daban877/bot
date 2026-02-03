const fs = require('fs');
const path = require('path');
const { Collection } = require('discord.js');

async function loadComponents(client) {
    console.log('Loading Components...');

    client.buttons = new Collection();
    client.selectMenus = new Collection();
    client.modals = new Collection();

    const componentsPath = path.join(__dirname, '../components');

    if (!fs.existsSync(componentsPath)) {
        console.log('No components folder found');
        return;
    }

    // Load buttons
    const buttonsPath = path.join(componentsPath, 'buttons');
    if (fs.existsSync(buttonsPath)) {
        const buttonFiles = fs.readdirSync(buttonsPath).filter(f => f.endsWith('.js'));
        for (const file of buttonFiles) {
            try {
                const button = require(path.join(buttonsPath, file));
                client.buttons.set(button.customId, button);
                console.log(`   Loaded button: ${button.customId}`);
            } catch (error) {
                console.error(`   Failed to load button ${file}:`, error.message);
            }
        }
    }

    // Load select menus
    const selectsPath = path.join(componentsPath, 'selects');
    if (fs.existsSync(selectsPath)) {
        const selectFiles = fs.readdirSync(selectsPath).filter(f => f.endsWith('.js'));
        for (const file of selectFiles) {
            try {
                const select = require(path.join(selectsPath, file));
                client.selectMenus.set(select.customId, select);
                console.log(`   Loaded select menu: ${select.customId}`);
            } catch (error) {
                console.error(`   Failed to load select ${file}:`, error.message);
            }
        }
    }

    // Load modals
    const modalsPath = path.join(componentsPath, 'modals');
    if (fs.existsSync(modalsPath)) {
        const modalFiles = fs.readdirSync(modalsPath).filter(f => f.endsWith('.js'));
        for (const file of modalFiles) {
            try {
                const modal = require(path.join(modalsPath, file));
                client.modals.set(modal.customId, modal);
                console.log(`   Loaded modal: ${modal.customId}`);
            } catch (error) {
                console.error(`   Failed to load modal ${file}:`, error.message);
            }
        }
    }
}

module.exports = { loadComponents };
