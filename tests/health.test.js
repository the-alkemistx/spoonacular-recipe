const request = require('supertest');
const { createApp } = require('../src/app');

describe('Health Check', () => {
  it('should return status ok', async () => {
    const app = createApp();
    const response = await request(app).get('/health');
    expect(response.status).toBe(200);
    expect(response.body.status).toBe('ok');
  });
});