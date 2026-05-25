const request = require('supertest');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-minimum-16chars';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-minimum-16';

const app = require('../app');

describe('Auth validation', () => {
  it('POST /api/auth/register rejects invalid email', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Test User',
      email: 'not-an-email',
      password: 'password123',
    });
    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(res.status).toBeLessThan(500);
  });

  it('POST /api/auth/login rejects missing password', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'test@example.com',
    });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
