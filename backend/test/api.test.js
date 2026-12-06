const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, token } = require('./helpers');

let ctx;
before(async () => { ctx = await start(); });
after(() => ctx.server.close());

const call = (path, opts = {}) =>
  fetch(ctx.base + path, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
  });

test('health reports degraded (503) when DB is not connected', async () => {
  const res = await call('/api/health');
  assert.equal(res.status, 503);
  assert.equal((await res.json()).db, 'disconnected');
});

test('unknown routes return JSON 404', async () => {
  const res = await call('/api/nope');
  assert.equal(res.status, 404);
  assert.equal((await res.json()).success, false);
});

test('protected routes require a token', async () => {
  const res = await call('/api/food/today');
  assert.equal(res.status, 401);
});

test('invalid JSON body returns 400, not 500', async () => {
  const res = await call('/api/auth/login', { method: 'POST', body: '{bad json' });
  assert.equal(res.status, 400);
});

test('register validates before touching the DB (missing fields)', async () => {
  const res = await call('/api/auth/register', { method: 'POST', body: JSON.stringify({}) });
  assert.equal(res.status, 400);
});

test('register rejects short passwords, bad height and bad goal', async () => {
  const base = { name: 'A', email: 'a@b.co', password: 'secret1', height: 170, weight: 70, goal: 'lose' };
  for (const [patch, label] of [
    [{ password: '123' }, 'short password'],
    [{ height: 5 }, 'height'],
    [{ weight: 9999 }, 'weight'],
    [{ goal: 'bulk' }, 'goal'],
    [{ email: 'not-an-email' }, 'email'],
  ]) {
    const res = await call('/api/auth/register', { method: 'POST', body: JSON.stringify({ ...base, ...patch }) });
    assert.equal(res.status, 400, `${label} should be rejected`);
  }
});

test('login rejects NoSQL operator injection', async () => {
  const res = await call('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: { $ne: '' }, password: { $ne: '' } }),
  });
  assert.equal(res.status, 400);
});

test('malformed ObjectIds return 400 instead of a CastError 500', async () => {
  const headers = { 'x-auth-token': token() };
  for (const [method, path] of [
    ['PUT', '/api/food/not-an-id'],
    ['DELETE', '/api/weight/123'],
    ['PUT', '/api/workout/xyz'],
    ['GET', '/api/saved-plans/nope'],
  ]) {
    const res = await call(path, { method, headers, body: method === 'PUT' ? '{}' : undefined });
    assert.equal(res.status, 400, `${method} ${path}`);
  }
});

test('expired / tampered tokens are rejected', async () => {
  const res = await call('/api/food/today', { headers: { 'x-auth-token': token() + 'x' } });
  assert.equal(res.status, 401);
});

test('AI endpoints fail cleanly (no fake data) when no provider is configured', async () => {
  const res = await call('/api/ai/analyze-food', {
    method: 'POST',
    headers: { 'x-auth-token': token() },
    body: JSON.stringify({ description: '2 rotis with dal' }),
  });
  assert.equal(res.status, 502);
  const body = await res.json();
  assert.equal(body.success, false);
  assert.equal(body.data, undefined);
});

test('AI analyze-food validates the description', async () => {
  const res = await call('/api/ai/analyze-food', {
    method: 'POST',
    headers: { 'x-auth-token': token() },
    body: JSON.stringify({ description: 'a' }),
  });
  assert.equal(res.status, 400);
});

test('security headers are set', async () => {
  const res = await call('/api/health');
  assert.ok(res.headers.get('x-content-type-options'));
  assert.equal(res.headers.get('x-powered-by'), null);
});
