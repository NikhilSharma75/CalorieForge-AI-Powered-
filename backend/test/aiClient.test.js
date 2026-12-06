require('./helpers');
const { test, beforeEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const axios = require('axios');
const { callAI } = require('../services/aiClient');
const { estimateNutrition, NutritionError } = require('../services/nutritionAI');

beforeEach(() => {
  mock.restoreAll();
  delete process.env.GEMINI_API_KEY; delete process.env.GROQ_API_KEY; delete process.env.OPENROUTER_API_KEY;
  delete process.env.GEMINI_MODEL; delete process.env.GEMINI_FALLBACK_MODEL;
});

const geminiOk = (text) => ({ data: { candidates: [{ content: { parts: [{ text }] } }] } });
const chatOk = (text) => ({ data: { choices: [{ message: { content: text } }] } });

test('throws AI_NOT_CONFIGURED when no key is set', async () => {
  await assert.rejects(callAI('s', 'u'), (e) => e.code === 'AI_NOT_CONFIGURED');
});

test('Gemini key is sent as a header, never in the URL', async () => {
  process.env.GEMINI_API_KEY = 'secret-key';
  const post = mock.method(axios, 'post', async () => geminiOk('{"ok":true}'));
  const out = await callAI('sys', 'user');
  assert.equal(out.provider, 'Gemini');
  const [url, body, cfg] = post.mock.calls[0].arguments;
  assert.ok(!url.includes('secret-key'));
  assert.equal(cfg.headers['x-goog-api-key'], 'secret-key');
  assert.deepEqual(body.systemInstruction.parts[0], { text: 'sys' });
  assert.equal(body.generationConfig.temperature, undefined); // newer models reject sampling params
});

test('falls back to the second Gemini model, then to Groq', async () => {
  process.env.GEMINI_API_KEY = 'k'; process.env.GROQ_API_KEY = 'g';
  process.env.GEMINI_MODEL = 'model-a'; process.env.GEMINI_FALLBACK_MODEL = 'model-b';
  const seen = [];
  mock.method(axios, 'post', async (url) => {
    seen.push(url);
    if (url.includes('groq')) return chatOk('from groq');
    throw Object.assign(new Error('boom'), { response: { data: { error: { message: 'model retired' } } } });
  });
  const out = await callAI('s', 'u');
  assert.equal(out.provider, 'Groq');
  assert.ok(seen[0].includes('model-a') && seen[1].includes('model-b') && seen[2].includes('groq'));
});

test('throws AI_UNAVAILABLE when every provider fails', async () => {
  process.env.GROQ_API_KEY = 'g';
  mock.method(axios, 'post', async () => { throw new Error('down'); });
  await assert.rejects(callAI('s', 'u'), (e) => e.code === 'AI_UNAVAILABLE');
});

test('estimateNutrition normalises output and never invents data on failure', async () => {
  process.env.GROQ_API_KEY = 'g';
  mock.method(axios, 'post', async () => chatOk('```json\n{"foodName":"Dal","calories":"250.6","protein":-9,"mealType":"brunch"}\n```'));
  const n = await estimateNutrition('bowl of dal');
  assert.equal(n.calories, 251);
  assert.equal(n.protein, 0);        // negatives clamped
  assert.equal(n.mealType, 'snack'); // invalid enum replaced

  mock.restoreAll();
  mock.method(axios, 'post', async () => { throw new Error('down'); });
  await assert.rejects(estimateNutrition('bowl of dal'), (e) => e instanceof NutritionError && e.status === 502);
  await assert.rejects(estimateNutrition('a'), (e) => e.status === 400);
});
