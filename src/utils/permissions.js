const { db } = require('../database/db');

/**
 * Check if a user is a moderator or admin
 */
async function isModOrAdmin(interaction) {
    // Always allow actual admins
    if (interaction.member.permissions.has('Administrator')) {
        return true;
    }

    // Check database for 'mod_role_id'
    const modRoleId = await db.getConfig('mod_role_id');
    if (modRoleId) {
        const role = interaction.guild.roles.cache.get(modRoleId);
        if (role && interaction.member.roles.cache.has(modRoleId)) {
            return true;
        }
    }

    // Check database for 'role_report' (Ticket Mod)
    const reportRoleId = await db.getConfig('role_report');
    if (reportRoleId) {
        if (interaction.member.roles.cache.has(reportRoleId)) {
            return true;
        }
    }

    return false;
}

/**
 * Get all config IDs from database
 */
async function getConfigIds() {
    const rows = await db.fetchAll('SELECT * FROM configs');
    const data = {};
    for (const row of rows) {
        if (/^\d+$/.test(row.value)) {
            data[row.key] = row.value;
        }
    }
    return data;
}

module.exports = {
    isModOrAdmin,
    getConfigIds,
};
