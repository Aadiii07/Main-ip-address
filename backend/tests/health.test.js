const request = require('supertest');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-minimum-16chars';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-minimum-16';

const app = require('../app');

describe('Health API', () => {
  it('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body).toHaveProperty('database');
    expect(res.body).toHaveProperty('redis');
    expect(res.body).toHaveProperty('cacheMode');
  });
});

describe('AI Models API', () => {
  it('GET /api/ai/models returns providers', async () => {
    const res = await request(app).get('/api/ai/models');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('providers');
  });
});
