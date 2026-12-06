import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from './index.js';

describe('POST /api/urls', () => {
    it('returns 400 when originalUrl is missing', async () => {
        const res = await request(app).post('/api/urls').send({});

        expect(res.status).toBe(400);
        expect(res.body).toEqual({ error: 'originalUrl is required' });
    });
});