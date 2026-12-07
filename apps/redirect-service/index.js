import express from 'express';
import cors from 'cors';
import crypto from 'crypto';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';

export const app = express();

app.set('trust proxy', 1);
const createUrlLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 20, // limit each IP to 20 requests per windowMs
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
    skip: () => process.env.NODE_ENV === 'test', // Skip rate limiting in test environment
    message: { success: false, error: 'Too many requests, please try again later.' },
});

const generalLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 120, // limit each IP to 120 requests per windowMs
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => process.env.NODE_ENV === 'test',
    message: { success: false, error: 'Too many requests, please try again later.' },
});

// Apply rate limiting middleware
app.use(generalLimiter);

// --- Mongoose Schema & Model ---
const urlSchema = new mongoose.Schema({
    shortCode: { type: String, required: true, unique: true, index: true },
    originalUrl: { type: String, required: true },
    clicks: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now },
});

export const Url = mongoose.model('Url', urlSchema);

// --- Middleware ---
const corsOptions = {
    origin: process.env.ALLOWED_ORIGIN || 'http://localhost:3000',
};
app.use(cors(corsOptions));
app.use(express.json());

function validateUrl(rawUrl) {
    if (typeof rawUrl !== 'string' || rawUrl.length > 2048) {
        return { valid: false, reason: 'URL must be a string under 2048 characters' };
    }

    let parsed;
    try {
        parsed = new URL(rawUrl.trim());
    } catch {
        return { valid: false, reason: 'Invalid URL format' };
    }

    // 1. Only allow standard web protocols (blocks javascript:, data:, file:, ftp:, etc.)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return { valid: false, reason: 'Only http:// and https:// URLs are allowed' };
    }

    // 2. Block localhost, loopback, and private/internal IP ranges (SSRF & open-redirect protection)
    const hostname = parsed.hostname.toLowerCase();
    const blockedHosts = ['localhost', '127.0.0.1', '0.0.0.0', '::1', '[::1]'];
    const isPrivateIp =
        /^10\./.test(hostname) ||
        /^192\.168\./.test(hostname) ||
        /^172\.(1[6-9]|2\d|3[0-1])\./.test(hostname) ||
        /^169\.254\./.test(hostname);

    if (blockedHosts.includes(hostname) || isPrivateIp || !hostname.includes('.')) {
        return { valid: false, reason: 'Local or private network URLs are not allowed' };
    }

    // 3. Prevent self-referential redirect loops
    if (
        hostname === 'https://deepakpun.com' || hostname.endsWith('.https://deepakpun.com') ||
        hostname === 'https://labs.deepakpun.com' || hostname.endsWith('.https://labs.deepakpun.com')
    ) {
        return { valid: false, reason: 'Cannot shorten URLs pointing to these domains' };
    }

    return { valid: true, normalizedUrl: parsed.toString() };
}

// Basic request logger
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
    next();
});

// --- Health Check ---
app.get('/health', (req, res) => {
    const isConnected = mongoose.connection.readyState === 1;
    if (isConnected) {
        return res.status(200).json({ status: 'healthy', db: 'connected', uptime: process.uptime() });
    }
    res.status(503).json({ status: 'unhealthy', db: 'disconnected' });
});

// --- CRD Operations ---

const MAX_SANDBOX_URLS = 25;

// CREATE: Shorten a new URL
app.post('/api/urls', createUrlLimiter, async (req, res) => {
    const { originalUrl } = req.body;

    if (!originalUrl) {
        return res.status(400).json({ error: 'originalUrl is required' });
    }

    const validation = validateUrl(originalUrl);
    if (!validation.valid) {
        return res.status(400).json({ error: validation.reason });
    }

    const shortCode = crypto.randomBytes(3).toString('hex');

    try {
        const newUrl = await Url.create({
            shortCode,
            originalUrl: validation.normalizedUrl,
        });

        // Keep only the newest MAX_SANDBOX_URLS entries
        const totalUrls = await Url.countDocuments();
        if (totalUrls > MAX_SANDBOX_URLS) {
            const oldestUrls = await Url.find()
                .sort({ createdAt: 1 })
                .limit(totalUrls - MAX_SANDBOX_URLS)
                .select('_id');

            await Url.deleteMany({ _id: { $in: oldestUrls.map((u) => u._id) } });
        }

        res.status(201).json(newUrl);
    } catch (err) {
        console.error('Error creating short URL:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// READ ALL: List all shortened URLs with summary metadata
app.get('/api/urls', async (req, res) => {
    try {
        const urls = await Url.find().sort({ createdAt: -1 }).lean();
        const totalClicks = urls.reduce((sum, item) => sum + (item.clicks || 0), 0);

        res.status(200).json({
            success: true,
            count: urls.length,
            totalClicks,
            data: urls,
        });
    } catch (err) {
        console.error('Error fetching URLs:', err);
        res.status(500).json({
            success: false,
            error: 'Internal server error',
        });
    }
});

// UPDATE: Edit the destination URL of an existing short code
app.put('/api/urls/:code', async (req, res) => {
    const { code } = req.params;
    const { originalUrl } = req.body;

    if (!originalUrl) {
        return res.status(400).json({ error: 'originalUrl is required' });
    }

    try {
        const updatedUrl = await Url.findOneAndUpdate(
            { shortCode: code },
            { originalUrl },
            { returnDocument: 'after' }
        );

        if (!updatedUrl) {
            return res.status(404).json({ error: 'Short URL not found' });
        }

        res.status(200).json(updatedUrl);
    } catch (err) {
        console.error('Error updating URL:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// DELETE: Remove a short URL
app.delete('/api/urls/:code', async (req, res) => {
    const { code } = req.params;

    try {
        const deletedUrl = await Url.findOneAndDelete({ shortCode: code });

        if (!deletedUrl) {
            return res.status(404).json({ error: 'Short URL not found' });
        }

        res.status(200).json({ message: 'Deleted successfully', deleted: deletedUrl });
    } catch (err) {
        console.error('Error deleting URL:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// REDIRECT: Lookup short code, increment click count, and redirect
app.get('/:code', async (req, res) => {
    const { code } = req.params;

    try {
        const urlDoc = await Url.findOneAndUpdate(
            { shortCode: code },
            { $inc: { clicks: 1 } },
            { returnDocument: 'after' }
        );

        if (!urlDoc) {
            return res.status(404).json({ error: 'Short URL not found' });
        }

        res.redirect(302, urlDoc.originalUrl);
    } catch (err) {
        console.error('Error during redirect:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// --- Catch-All 404 Route ---
app.use((req, res) => {
    res.status(404).json({ error: 'Route not found' });
});

// --- Global Error Handler ---
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err.stack);
    res.status(500).json({ error: 'Something went wrong!' });
});

export default app;