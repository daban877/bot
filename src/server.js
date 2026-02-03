const express = require('express');
const cors = require('cors');
const multer = require('multer');
const { db } = require('./database/db');
const { createOrderEmbed } = require('./utils/embeds');
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, AttachmentBuilder } = require('discord.js');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- RATE LIMITING ---
const rateLimitMap = new Map();
const RATE_LIMIT_WINDOW = 60000; // 1 minute
const RATE_LIMIT_MAX = 10; // 10 requests per minute per IP

function rateLimiter(req, res, next) {
    const ip = req.ip || req.connection.remoteAddress || 'unknown';
    const now = Date.now();

    if (!rateLimitMap.has(ip)) {
        rateLimitMap.set(ip, { count: 1, resetTime: now + RATE_LIMIT_WINDOW });
        return next();
    }

    const data = rateLimitMap.get(ip);

    if (now > data.resetTime) {
        // Reset window
        data.count = 1;
        data.resetTime = now + RATE_LIMIT_WINDOW;
        return next();
    }

    if (data.count >= RATE_LIMIT_MAX) {
        console.warn(`Rate limit exceeded for IP: ${ip}`);
        return res.status(429).json({ error: 'Too many requests. Try again later.' });
    }

    data.count++;
    next();
}

// Clean up old entries every 5 minutes
setInterval(() => {
    const now = Date.now();
    for (const [ip, data] of rateLimitMap) {
        if (now > data.resetTime) {
            rateLimitMap.delete(ip);
        }
    }
}, 300000);

// Multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({
    storage,
    limits: {
        fileSize: 10 * 1024 * 1024, // 10MB max
        files: 1
    }
});

let botRef = null;

// Settings (hardcoded like Python version)
const SETTINGS = {
    RANK_ORDERS_CHANNEL_ID: '1466124530408886496',
    ORDER_LOGS_CHANNEL_ID: '1466124423420444964',
    SUPPORT_ROLE_ID: '1465368216925638870',
};

function startServer(client) {
    botRef = client;

    // Health check
    app.get('/', (req, res) => {
        res.status(200).send('Bot System Online');
    });

    // Health check with DB status
    app.get('/health', async (req, res) => {
        const dbStatus = db.pool ? 'connected' : 'disconnected';
        const botStatus = botRef?.isReady() ? 'ready' : 'not ready';
        res.status(200).json({
            status: 'online',
            database: dbStatus,
            bot: botStatus,
            uptime: process.uptime()
        });
    });

    // Order webhook endpoint with rate limiting
    app.post('/webhook/order', rateLimiter, upload.single('receiptImage'), async (req, res) => {
        // Security check
        const secretKey = process.env.WEBHOOK_SECRET;
        const incomingKey = req.headers['x-auth-token'];

        if (!secretKey || incomingKey !== secretKey) {
            // Log unauthorized attempt
            const ip = req.ip || req.connection.remoteAddress;
            console.warn(`Unauthorized webhook attempt from IP: ${ip}`);
            return res.status(401).json({ error: 'Unauthorized' });
        }

        try {
            const data = { ...req.body };

            // Safe integer conversion for price
            if (data.rankPrice) {
                const cleanPrice = String(data.rankPrice).replace(/,/g, '');
                if (/^\d+$/.test(cleanPrice)) {
                    data.rankPrice = parseInt(cleanPrice);
                }
            }

            // Handle file
            let fileBuffer = null;
            let filename = null;

            if (req.file) {
                fileBuffer = req.file.buffer;
                const ext = req.file.originalname.split('.').pop() || 'png';
                filename = `receipt.${ext}`;
            }

            const txId = data.transactionId;
            if (!txId) {
                return res.status(400).json({ error: 'Missing Transaction ID' });
            }

            // Validate required fields
            if (!data.username || !data.rankName) {
                return res.status(400).json({ error: 'Missing required fields' });
            }

            // Check bot ready
            if (!botRef || !botRef.isReady()) {
                return res.status(503).json({ error: 'Bot not ready' });
            }

            // Save and dispatch
            await saveAndDispatch(txId, data, fileBuffer, filename);
            return res.status(200).json({ success: true });

        } catch (error) {
            console.error('Webhook Error:', error);
            return res.status(500).json({ error: error.message });
        }
    });

    // Start server
    const port = parseInt(process.env.PORT) || 8080;
    app.listen(port, '0.0.0.0', () => {
        console.log(`Web Server running on port ${port}`);
    });
}

async function saveAndDispatch(txId, data, imageBuffer, filename) {
    try {
        // Save to database
        await db.saveOrder(txId, data);

        // Send alert
        await dispatchAlert(data, imageBuffer, filename);
    } catch (error) {
        console.error('Save/Dispatch Error:', error);
    }
}

async function dispatchAlert(data, imageBuffer, filename) {
    try {
        const channelId = SETTINGS.RANK_ORDERS_CHANNEL_ID;
        if (!channelId) {
            console.error('Error: RANK_ORDERS_CHANNEL_ID is missing');
            return;
        }

        const channel = botRef.channels.cache.get(channelId);
        if (!channel) {
            console.error(`Error: Bot cannot find channel ID ${channelId}`);
            return;
        }

        const embed = createOrderEmbed(data, filename);

        // Create buttons
        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(`order_approve_${data.transactionId}`)
                .setLabel('Approve')
                .setStyle(ButtonStyle.Success),
            new ButtonBuilder()
                .setCustomId(`order_deny_${data.transactionId}`)
                .setLabel('Deny')
                .setStyle(ButtonStyle.Danger)
        );

        const roleMention = `<@&${SETTINGS.SUPPORT_ROLE_ID}>`;

        const messageOptions = {
            content: roleMention,
            embeds: [embed],
            components: [row],
        };

        // Attach file if exists
        if (imageBuffer && filename) {
            const attachment = new AttachmentBuilder(imageBuffer, { name: filename });
            messageOptions.files = [attachment];
        }

        await channel.send(messageOptions);
        console.log(`Alert sent for Order ${data.transactionId}`);

    } catch (error) {
        console.error('Async Dispatch Error:', error);
    }
}

module.exports = { startServer, SETTINGS };
