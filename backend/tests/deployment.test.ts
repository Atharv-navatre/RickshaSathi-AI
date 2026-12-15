import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { parseEnv } from '../src/config/env.js';

describe('Single-service hosting and demo access gate', () => {
  const tempDirs: string[] = [];

  afterEach(() => {
    for (const dir of tempDirs.splice(0)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('serves built SPA assets and fallback without intercepting API 404s or /health', async () => {
    const tempDist = fs.mkdtempSync(path.join(os.tmpdir(), 'rs-dist-'));
    tempDirs.push(tempDist);
    fs.writeFileSync(
      path.join(tempDist, 'index.html'),
      '<!doctype html><html><body>RickshaSathi SPA</body></html>',
    );

    const env = parseEnv({ NODE_ENV: 'production' });
    const app = createApp({
      env,
      frontendDistDir: tempDist,
      disableRateLimit: true,
    });

    const homeRes = await request(app).get('/');
    expect(homeRes.status).toBe(200);
    expect(homeRes.text).toContain('RickshaSathi SPA');
    expect(homeRes.headers['content-security-policy']).toContain('blob:');

    const spaRouteRes = await request(app).get('/review');
    expect(spaRouteRes.status).toBe(200);
    expect(spaRouteRes.text).toContain('RickshaSathi SPA');

    const healthRes = await request(app).get('/health');
    expect(healthRes.status).toBe(200);
    expect(healthRes.body).toEqual({
      status: 'ok',
      service: 'rickshasathi-api',
    });

    const api404 = await request(app).get('/api/v1/does-not-exist');
    expect(api404.status).toBe(404);
    expect(api404.body).toEqual({ error: 'Not found' });
  });

  it('enforces optional DEMO_ACCESS_CODE on protected API routes', async () => {
    const env = parseEnv({
      NODE_ENV: 'production',
      DEMO_ACCESS_CODE: 'test-demo-123',
    });
    const app = createApp({ env, disableRateLimit: true });

    const statusRes = await request(app).get('/api/v1/demo-access/status');
    expect(statusRes.status).toBe(200);
    expect(statusRes.body).toEqual({ required: true });

    const blocked = await request(app)
      .post('/api/v1/conversations')
      .send({ language: 'mr-IN' });
    expect(blocked.status).toBe(401);
    expect(blocked.body.code).toBe('demo_access_required');

    const badVerify = await request(app)
      .post('/api/v1/demo-access/verify')
      .send({ code: 'wrong' });
    expect(badVerify.status).toBe(401);

    const goodVerify = await request(app)
      .post('/api/v1/demo-access/verify')
      .send({ code: 'test-demo-123' });
    expect(goodVerify.status).toBe(200);

    const allowed = await request(app)
      .post('/api/v1/conversations')
      .set('x-demo-code', 'test-demo-123')
      .send({ language: 'mr-IN' });
    expect(allowed.status).toBe(201);
    expect(allowed.body.sessionId).toBeTruthy();
  });
});
