import 'dotenv/config';
import mongoose from 'mongoose';
import app from './index.js';

const PORT = process.env.PORT || 3001;
const MONGO_USER = encodeURIComponent(process.env.MONGO_USER);
const MONGO_PASSWORD = encodeURIComponent(process.env.MONGO_PASSWORD);
const MONGO_URI = `mongodb://${MONGO_USER}:${MONGO_PASSWORD}@mongo:27017/urlshortener?authSource=admin`;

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