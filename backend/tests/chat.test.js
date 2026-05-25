const request = require('supertest');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-minimum-16chars';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-minimum-16';
process.env.GEMINI_API_KEY = process.env.GEMINI_API_KEY || 'test-key-not-real';

const app = require('../app');

describe('Chat API', () => {
  it('POST /api/chat returns a text response (live or fallback)', async () => {
    const res = await request(app)
      .post('/api/chat')
      .send({ message: 'What is an IP address?', history: [], contextData: null });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('text');
    expect(typeof res.body.data.text).toBe('string');
    expect(res.body.data.text.length).toBeGreaterThan(0);

    expect(res.body.data).toHaveProperty('fallback');
    expect(res.body.data).toHaveProperty('reason');
    expect(res.body.data).not.toHaveProperty('provider');
    expect(res.body.data).not.toHaveProperty('model');
  });
});
