const { Pool } = require('pg');

class Database {
    constructor() {
        this.pool = null;
    }

    async connect() {
        const url = process.env.DATABASE_URL;
        if (!url) {
            console.error('FATAL: No DATABASE_URL found!');
            return;
        }

        try {
            this.pool = new Pool({
                connectionString: url,
                ssl: { rejectUnauthorized: false },
                max: 5,
                idleTimeoutMillis: 30000,
            });

            // Test connection
            await this.pool.query('SELECT NOW()');
            console.log('Connected to Database!');
            await this.createTables();
        } catch (error) {
            console.error('Database Connection Error:', error.message);
        }
    }

    async close() {
        if (this.pool) {
            await this.pool.end();
        }
    }

    async createTables() {
        const queries = [
            // 1. CONFIGS
            `CREATE TABLE IF NOT EXISTS configs (
                key TEXT PRIMARY KEY,
                value TEXT
            )`,

            // 2. TICKETS
            `CREATE TABLE IF NOT EXISTS tickets (
                channel_id BIGINT PRIMARY KEY,
                user_id BIGINT,
                category TEXT,
                opened_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                swapped BOOLEAN DEFAULT FALSE,
                priority TEXT DEFAULT 'Normal',
                claimed_by BIGINT
            )`,

            // 3. MODERATION CASES
            `CREATE TABLE IF NOT EXISTS mod_cases (
                case_id SERIAL PRIMARY KEY,
                guild_id BIGINT,
                user_id BIGINT,
                moderator_id BIGINT,
                action TEXT,
                reason TEXT,
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )`,

            // Indexes for Mod Cases
            `CREATE INDEX IF NOT EXISTS idx_mod_cases_user ON mod_cases(user_id)`,
            `CREATE INDEX IF NOT EXISTS idx_mod_cases_guild ON mod_cases(guild_id)`,

            // 4. GIVEAWAYS
            `CREATE TABLE IF NOT EXISTS giveaways (
                message_id BIGINT PRIMARY KEY,
                channel_id BIGINT,
                prize TEXT,
                end_time TIMESTAMP,
                winners_count INT,
                host_id BIGINT,
                ended BOOLEAN DEFAULT FALSE
            )`,

            // 5. AUTO RESPONDER
            `CREATE TABLE IF NOT EXISTS auto_responses (
                trigger TEXT PRIMARY KEY,
                response TEXT
            )`,

            // 6. SUGGESTIONS
            `CREATE TABLE IF NOT EXISTS suggestions (
                message_id BIGINT PRIMARY KEY,
                user_id BIGINT,
                content TEXT,
                ign TEXT,
                type TEXT,
                status TEXT DEFAULT 'Pending',
                channel_id BIGINT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )`,

            // 7. ORDERS
            `CREATE TABLE IF NOT EXISTS orders (
                transaction_id TEXT PRIMARY KEY,
                username TEXT,
                phone_number TEXT,
                email TEXT,
                rank_name TEXT,
                rank_price INTEGER,
                payment_method TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )`,

            // 8. WARNINGS
            `CREATE TABLE IF NOT EXISTS warnings (
                id SERIAL PRIMARY KEY,
                user_id BIGINT NOT NULL,
                guild_id BIGINT NOT NULL,
                moderator_id BIGINT,
                reason TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )`,
            `CREATE INDEX IF NOT EXISTS idx_warnings_user ON warnings(user_id, guild_id)`,

            // 9. GIVEAWAY PARTICIPANTS
            `CREATE TABLE IF NOT EXISTS giveaway_participants (
                message_id BIGINT,
                user_id BIGINT,
                joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (message_id, user_id)
            )`,

            // 10. SUGGESTION BLACKLIST
            `CREATE TABLE IF NOT EXISTS suggestion_blacklist (
                user_id BIGINT PRIMARY KEY,
                reason TEXT,
                moderator_id BIGINT,
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )`,

            // 11. USER ECONOMY (NishGold)
            `CREATE TABLE IF NOT EXISTS user_economy (
                user_id BIGINT,
                guild_id BIGINT,
                balance BIGINT DEFAULT 0,
                total_earned BIGINT DEFAULT 0,
                PRIMARY KEY (user_id, guild_id)
            )`,

            // 12. USER LEVELS
            `CREATE TABLE IF NOT EXISTS user_levels (
                user_id BIGINT,
                guild_id BIGINT,
                xp BIGINT DEFAULT 0,
                level INT DEFAULT 0,
                messages INT DEFAULT 0,
                vc_minutes INT DEFAULT 0,
                last_message_xp TIMESTAMP,
                PRIMARY KEY (user_id, guild_id)
            )`,

            // 13. VC SESSIONS (track who's in VC)
            `CREATE TABLE IF NOT EXISTS vc_sessions (
                user_id BIGINT,
                guild_id BIGINT,
                channel_id BIGINT,
                joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (user_id, guild_id)
            )`,

            // 14. ORDER HISTORY (archived orders - never deleted)
            `CREATE TABLE IF NOT EXISTS order_history (
                id SERIAL PRIMARY KEY,
                transaction_id TEXT,
                username TEXT,
                phone_number TEXT,
                email TEXT,
                rank_name TEXT,
                rank_price INTEGER,
                payment_method TEXT,
                status TEXT,
                handled_by BIGINT,
                handled_at TIMESTAMP,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )`,
            `CREATE INDEX IF NOT EXISTS idx_order_history_txid ON order_history(transaction_id)`,
            `CREATE INDEX IF NOT EXISTS idx_order_history_email ON order_history(email)`,
            `CREATE INDEX IF NOT EXISTS idx_order_history_username ON order_history(username)`,

            // 15. SECURITY LOGS
            `CREATE TABLE IF NOT EXISTS security_logs (
                id SERIAL PRIMARY KEY,
                guild_id BIGINT,
                event_type TEXT,
                user_id BIGINT,
                details TEXT,
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )`,
        ];

        for (const query of queries) {
            try {
                await this.pool.query(query);
            } catch (error) {
                // Ignore "already exists" errors
                if (!error.message.includes('already exists')) {
                    console.error('Table creation error:', error.message);
                }
            }
        }
    }

    // --- HELPER FUNCTIONS ---
    async execute(query, params = []) {
        if (!this.pool) return null;
        try {
            const result = await this.pool.query(query, params);
            return result;
        } catch (error) {
            console.error('DB Execute Error:', error.message);
            return null;
        }
    }

    async fetch(query, params = []) {
        if (!this.pool) return null;
        try {
            const result = await this.pool.query(query, params);
            return result.rows[0] || null;
        } catch (error) {
            console.error('DB Fetch Error:', error.message);
            return null;
        }
    }

    async fetchAll(query, params = []) {
        if (!this.pool) return [];
        try {
            const result = await this.pool.query(query, params);
            return result.rows;
        } catch (error) {
            console.error('DB FetchAll Error:', error.message);
            return [];
        }
    }

    // --- CONFIG SYSTEM ---
    async getConfig(key) {
        const row = await this.fetch('SELECT value FROM configs WHERE key = $1', [key]);
        return row ? row.value : null;
    }

    async setConfig(key, value) {
        await this.execute(
            'INSERT INTO configs (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = $2',
            [key, value]
        );
    }

    // --- MODERATION SYSTEM ---
    async addCase(guildId, userId, modId, action, reason) {
        const result = await this.fetch(
            `INSERT INTO mod_cases (guild_id, user_id, moderator_id, action, reason)
             VALUES ($1, $2, $3, $4, $5) RETURNING case_id`,
            [guildId, userId, modId, action, reason]
        );
        return result;
    }

    async addWarning(guildId, userId, moderatorId, reason) {
        await this.execute(
            'INSERT INTO warnings (guild_id, user_id, moderator_id, reason) VALUES ($1, $2, $3, $4)',
            [guildId, userId, moderatorId, reason]
        );
    }

    async getWarnings(guildId, userId) {
        return await this.fetchAll(
            'SELECT * FROM warnings WHERE guild_id = $1 AND user_id = $2 ORDER BY created_at DESC',
            [guildId, userId]
        );
    }

    async clearWarnings(guildId, userId) {
        await this.execute('DELETE FROM warnings WHERE guild_id = $1 AND user_id = $2', [guildId, userId]);
    }

    // --- ORDER SYSTEM ---
    async saveOrder(transactionId, data) {
        await this.execute(
            `INSERT INTO orders
             (transaction_id, username, phone_number, email, rank_name, rank_price, payment_method)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             ON CONFLICT (transaction_id) DO UPDATE SET
             username = $2, phone_number = $3, email = $4, rank_name = $5,
             rank_price = $6, payment_method = $7`,
            [
                transactionId,
                data.username,
                data.phoneNumber,
                data.email,
                data.rankName,
                data.rankPrice,
                data.paymentMethod
            ]
        );
    }

    async getOrder(transactionId) {
        return await this.fetch('SELECT * FROM orders WHERE transaction_id = $1', [transactionId]);
    }

    async deleteOrder(transactionId) {
        await this.execute('DELETE FROM orders WHERE transaction_id = $1', [transactionId]);
    }

    // --- GIVEAWAY SYSTEM ---
    async createGiveaway(messageId, channelId, prize, endTime, winnersCount, hostId) {
        await this.execute(
            `INSERT INTO giveaways (message_id, channel_id, prize, end_time, winners_count, host_id)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [messageId, channelId, prize, new Date(endTime * 1000), winnersCount, hostId]
        );
    }

    async addGiveawayParticipant(messageId, userId) {
        try {
            await this.execute(
                'INSERT INTO giveaway_participants (message_id, user_id) VALUES ($1, $2)',
                [messageId, userId]
            );
            return true;
        } catch (error) {
            // Unique violation = already joined
            return false;
        }
    }

    async getGiveawayParticipants(messageId) {
        const rows = await this.fetchAll(
            'SELECT user_id FROM giveaway_participants WHERE message_id = $1',
            [messageId]
        );
        return rows.map(r => r.user_id);
    }

    async getGiveaway(messageId) {
        const giveaway = await this.fetch('SELECT * FROM giveaways WHERE message_id = $1', [messageId]);
        if (!giveaway) return null;

        const participants = await this.getGiveawayParticipants(messageId);

        return {
            messageId: giveaway.message_id,
            channelId: giveaway.channel_id,
            prize: giveaway.prize,
            endTime: new Date(giveaway.end_time).getTime() / 1000,
            winnersCount: giveaway.winners_count,
            hostId: giveaway.host_id,
            participants,
            ended: giveaway.ended,
        };
    }

    async endGiveaway(messageId) {
        await this.execute('UPDATE giveaways SET ended = TRUE WHERE message_id = $1', [messageId]);
    }

    async getActiveGiveaways() {
        const rows = await this.fetchAll('SELECT message_id FROM giveaways WHERE ended = FALSE');
        const giveaways = {};
        for (const row of rows) {
            const data = await this.getGiveaway(row.message_id);
            if (data) {
                giveaways[row.message_id] = data;
            }
        }
        return giveaways;
    }

    // --- SUGGESTION SYSTEM ---
    async saveSuggestion(msgId, userId, content, channelId, ign = null, sugType = null) {
        await this.execute(
            `INSERT INTO suggestions (message_id, user_id, content, status, channel_id, ign, type)
             VALUES ($1, $2, $3, 'Pending', $4, $5, $6)`,
            [msgId, userId, content, channelId, ign, sugType]
        );
    }

    async getSuggestionCount() {
        const row = await this.fetch('SELECT COUNT(*) as count FROM suggestions');
        return row ? parseInt(row.count) + 1 : 1;
    }

    async isBlacklisted(userId) {
        const row = await this.fetch('SELECT user_id FROM suggestion_blacklist WHERE user_id = $1', [userId]);
        return row !== null;
    }

    // --- TICKET SYSTEM ---
    async createTicket(channelId, userId, category) {
        await this.execute(
            'INSERT INTO tickets (channel_id, user_id, category, opened_at, priority) VALUES ($1, $2, $3, $4, $5)',
            [channelId, userId, category, new Date(), 'Normal']
        );
    }

    async getTicket(channelId) {
        return await this.fetch('SELECT * FROM tickets WHERE channel_id = $1', [channelId]);
    }

    async getAllTickets() {
        return await this.fetchAll('SELECT * FROM tickets');
    }

    async updateTicket(channelId, updates) {
        const sets = [];
        const values = [];
        let i = 1;

        for (const [key, value] of Object.entries(updates)) {
            sets.push(`${key} = $${i}`);
            values.push(value);
            i++;
        }
        values.push(channelId);

        await this.execute(
            `UPDATE tickets SET ${sets.join(', ')} WHERE channel_id = $${i}`,
            values
        );
    }

    async deleteTicket(channelId) {
        await this.execute('DELETE FROM tickets WHERE channel_id = $1', [channelId]);
    }

    async getTicketsByUser(userId) {
        return await this.fetchAll('SELECT * FROM tickets WHERE user_id = $1', [userId]);
    }

    // --- AUTO RESPONDER ---
    async getAutoResponses() {
        return await this.fetchAll('SELECT trigger, response FROM auto_responses');
    }

    async setAutoResponse(trigger, response) {
        await this.execute(
            'INSERT INTO auto_responses (trigger, response) VALUES ($1, $2) ON CONFLICT (trigger) DO UPDATE SET response = $2',
            [trigger, response]
        );
    }

    async deleteAutoResponse(trigger) {
        await this.execute('DELETE FROM auto_responses WHERE trigger = $1', [trigger]);
    }

    // --- ECONOMY SYSTEM (NishGold) ---
    async getBalance(userId, guildId) {
        const row = await this.fetch(
            'SELECT balance, total_earned FROM user_economy WHERE user_id = $1 AND guild_id = $2',
            [userId, guildId]
        );
        return row || { balance: 0, total_earned: 0 };
    }

    async addBalance(userId, guildId, amount) {
        await this.execute(
            `INSERT INTO user_economy (user_id, guild_id, balance, total_earned)
             VALUES ($1, $2, $3, $3)
             ON CONFLICT (user_id, guild_id) DO UPDATE SET
             balance = user_economy.balance + $3,
             total_earned = user_economy.total_earned + $3`,
            [userId, guildId, amount]
        );
    }

    async getTopBalances(guildId, limit = 10) {
        return await this.fetchAll(
            'SELECT user_id, balance, total_earned FROM user_economy WHERE guild_id = $1 ORDER BY balance DESC LIMIT $2',
            [guildId, limit]
        );
    }

    // --- LEVELING SYSTEM ---
    async getUserLevel(userId, guildId) {
        const row = await this.fetch(
            'SELECT xp, level, messages, vc_minutes, last_message_xp FROM user_levels WHERE user_id = $1 AND guild_id = $2',
            [userId, guildId]
        );
        return row || { xp: 0, level: 0, messages: 0, vc_minutes: 0, last_message_xp: null };
    }

    async addXP(userId, guildId, amount, source = 'vc') {
        const current = await this.getUserLevel(userId, guildId);
        const newXP = (current.xp || 0) + amount;
        const newLevel = Math.floor(Math.sqrt(newXP / 100));

        const updates = {
            xp: newXP,
            level: newLevel,
        };

        if (source === 'message') {
            updates.messages = (current.messages || 0) + 1;
            updates.last_message_xp = new Date();
        } else if (source === 'vc') {
            updates.vc_minutes = (current.vc_minutes || 0) + 5;
        }

        await this.execute(
            `INSERT INTO user_levels (user_id, guild_id, xp, level, messages, vc_minutes, last_message_xp)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             ON CONFLICT (user_id, guild_id) DO UPDATE SET
             xp = $3, level = $4, messages = $5, vc_minutes = $6, last_message_xp = $7`,
            [userId, guildId, updates.xp, updates.level, updates.messages || current.messages || 0, updates.vc_minutes || current.vc_minutes || 0, updates.last_message_xp || current.last_message_xp]
        );

        // Return if leveled up
        return { newLevel, leveledUp: newLevel > (current.level || 0) };
    }

    async getTopLevels(guildId, limit = 10) {
        return await this.fetchAll(
            'SELECT user_id, xp, level, messages, vc_minutes FROM user_levels WHERE guild_id = $1 ORDER BY xp DESC LIMIT $2',
            [guildId, limit]
        );
    }

    // --- VC SESSIONS ---
    async startVCSession(userId, guildId, channelId) {
        await this.execute(
            `INSERT INTO vc_sessions (user_id, guild_id, channel_id, joined_at)
             VALUES ($1, $2, $3, $4)
             ON CONFLICT (user_id, guild_id) DO UPDATE SET
             channel_id = $3, joined_at = $4`,
            [userId, guildId, channelId, new Date()]
        );
    }

    async endVCSession(userId, guildId) {
        await this.execute(
            'DELETE FROM vc_sessions WHERE user_id = $1 AND guild_id = $2',
            [userId, guildId]
        );
    }

    async getActiveVCSessions(guildId) {
        return await this.fetchAll(
            'SELECT user_id, channel_id, joined_at FROM vc_sessions WHERE guild_id = $1',
            [guildId]
        );
    }

    async getAllVCSessions() {
        return await this.fetchAll('SELECT * FROM vc_sessions');
    }

    // --- ORDER HISTORY (Never deleted) ---
    async archiveOrder(order, status, handledBy) {
        await this.execute(
            `INSERT INTO order_history
             (transaction_id, username, phone_number, email, rank_name, rank_price, payment_method, status, handled_by, handled_at, created_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
            [
                order.transaction_id,
                order.username,
                order.phone_number,
                order.email,
                order.rank_name,
                order.rank_price,
                order.payment_method,
                status,
                handledBy,
                new Date(),
                order.created_at || new Date()
            ]
        );
    }

    async searchOrders(searchType, searchValue, limit = 10) {
        let query;
        switch (searchType) {
            case 'transaction_id':
                query = 'SELECT * FROM order_history WHERE transaction_id ILIKE $1 ORDER BY created_at DESC LIMIT $2';
                break;
            case 'email':
                query = 'SELECT * FROM order_history WHERE email ILIKE $1 ORDER BY created_at DESC LIMIT $2';
                break;
            case 'username':
                query = 'SELECT * FROM order_history WHERE username ILIKE $1 ORDER BY created_at DESC LIMIT $2';
                break;
            case 'id':
                query = 'SELECT * FROM order_history WHERE id = $1::int ORDER BY created_at DESC LIMIT $2';
                break;
            default:
                return [];
        }
        return await this.fetchAll(query, [`%${searchValue}%`, limit]);
    }

    // --- SECURITY LOGS ---
    async logSecurity(guildId, eventType, userId, details) {
        await this.execute(
            'INSERT INTO security_logs (guild_id, event_type, user_id, details) VALUES ($1, $2, $3, $4)',
            [guildId, eventType, userId, details]
        );
    }

    async getSecurityLogs(guildId, limit = 50) {
        return await this.fetchAll(
            'SELECT * FROM security_logs WHERE guild_id = $1 ORDER BY timestamp DESC LIMIT $2',
            [guildId, limit]
        );
    }
}

const db = new Database();
module.exports = { db };
