import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import crypto from 'crypto';
import mongoose from 'mongoose';

const app = express();
const PORT = process.env.PORT || 3001;
const MONGO_USER = process.env.MONGO_USER;
const MONGO_PASSWORD = process.env.MONGO_PASSWORD;
const MONGO_URI = `mongodb://${MONGO_USER}:${MONGO_PASSWORD}@mongo:27017/urlshortener?authSource=admin`;

// --- Mongoose Schema & Model ---
const urlSchema = new mongoose.Schema({
    shortCode: { type: String, required: true, unique: true, index: true },
    originalUrl: { type: String, required: true },
    clicks: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now },
});

const Url = mongoose.model('Url', urlSchema);

// --- Middleware ---
const corsOptions = {
    origin: process.env.ALLOWED_ORIGIN || 'http://localhost:3000',
};
app.use(cors(corsOptions));
app.use(express.json());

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

// --- CRUD Operations ---

// CREATE: Shorten a new URL
app.post('/api/urls', async (req, res) => {
    const { originalUrl } = req.body;

    if (!originalUrl) {
        return res.status(400).json({ error: 'originalUrl is required' });
    }

    const shortCode = crypto.randomBytes(3).toString('hex');

    try {
        const newUrl = await Url.create({ shortCode, originalUrl });
        res.status(201).json(newUrl);
    } catch (err) {
        console.error('Error creating short URL:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// READ ALL: List all shortened URLs
app.get('/api/urls', async (req, res) => {
    try {
        const urls = await Url.find().sort({ createdAt: -1 });
        res.status(200).json(urls);
    } catch (err) {
        console.error('Error fetching URLs:', err);
        res.status(500).json({ error: 'Internal server error' });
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

// --- Connect to MongoDB & Start Server ---
mongoose
    .connect(MONGO_URI)
    .then(() => {
        console.log('✅ Connected to MongoDB');
        app.listen(PORT, '0.0.0.0', () => {
            console.log(`🚀 Redirect service listening on port ${PORT}`);
        });
    })
    .catch((err) => {
        console.error('❌ MongoDB connection failed:', err);
        process.exit(1);
    });
