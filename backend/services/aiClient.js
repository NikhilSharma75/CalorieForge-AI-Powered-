/**
 * Shared AI client.
 *
 * Tries each configured provider in order (Gemini -> Groq -> OpenRouter) and
 * returns the first non-empty response. All model names are configurable via
 * environment variables so a model retirement never requires a code change.
 *
 *   GEMINI_API_KEY / GEMINI_MODEL / GEMINI_FALLBACK_MODEL
 *   GROQ_API_KEY   / GROQ_MODEL
 *   OPENROUTER_API_KEY / OPENROUTER_MODEL
 */
const axios = require('axios');

const DEFAULTS = {
  geminiModel: 'gemini-3.6-flash',
  geminiFallbackModel: 'gemini-3.5-flash-lite',
  groqModel: 'llama-3.3-70b-versatile',
  openRouterModel: 'openrouter/auto',
};

const errorDetail = (err) =>
  err.response?.data?.error?.message ||
  err.response?.data?.message ||
  err.message;

const geminiModels = () =>
  [...new Set([
    process.env.GEMINI_MODEL || DEFAULTS.geminiModel,
    process.env.GEMINI_FALLBACK_MODEL || DEFAULTS.geminiFallbackModel,
  ].filter(Boolean))];

const providers = [
  {
    name: 'Gemini',
    enabled: () => Boolean(process.env.GEMINI_API_KEY),
    // Returns { text, model }. Tries each configured Gemini model in turn.
    call: async (system, user, { maxTokens, timeout, json }) => {
      const errors = [];
      for (const model of geminiModels()) {
        try {
          const res = await axios.post(
            `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
            {
              systemInstruction: { parts: [{ text: system }] },
              contents: [{ role: 'user', parts: [{ text: user }] }],
              // Newer Gemini models reject legacy sampling params, so only
              // output controls are sent here.
              generationConfig: {
                maxOutputTokens: maxTokens,
                ...(json ? { responseMimeType: 'application/json' } : {}),
              },
            },
            {
              // API key travels in a header so it never appears in URLs/logs.
              headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': process.env.GEMINI_API_KEY,
              },
              timeout,
            }
          );
          const parts = res.data?.candidates?.[0]?.content?.parts || [];
          const text = parts.map((p) => p.text || '').join('');
          if (text.trim()) return { text, model };
          errors.push(`${model}: empty response`);
        } catch (err) {
          errors.push(`${model}: ${errorDetail(err)}`);
        }
      }
      throw new Error(errors.join(' | '));
    },
  },
  {
    name: 'Groq',
    enabled: () => Boolean(process.env.GROQ_API_KEY),
    call: async (system, user, { maxTokens, timeout }) => {
      const model = process.env.GROQ_MODEL || DEFAULTS.groqModel;
      const res = await axios.post(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          model,
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: user },
          ],
          temperature: 0.3,
          max_tokens: Math.min(maxTokens, 32768),
        },
        {
          headers: {
            Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
            'Content-Type': 'application/json',
          },
          timeout,
        }
      );
      return { text: res.data?.choices?.[0]?.message?.content ?? null, model };
    },
  },
  {
    name: 'OpenRouter',
    enabled: () => Boolean(process.env.OPENROUTER_API_KEY),
    call: async (system, user, { maxTokens, timeout }) => {
      const model = process.env.OPENROUTER_MODEL || DEFAULTS.openRouterModel;
      const res = await axios.post(
        'https://openrouter.ai/api/v1/chat/completions',
        {
          model,
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: user },
          ],
          temperature: 0.3,
          max_tokens: maxTokens,
        },
        {
          headers: {
            Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
            'Content-Type': 'application/json',
          },
          timeout,
        }
      );
      return { text: res.data?.choices?.[0]?.message?.content ?? null, model };
    },
  },
];

/**
 * @param {string} systemPrompt
 * @param {string} userPrompt
 * @param {{maxTokens?:number, timeout?:number, json?:boolean, label?:string}} [opts]
 * @returns {Promise<{text:string, provider:string, model:string}>}
 */
const callAI = async (systemPrompt, userPrompt, opts = {}) => {
  const { maxTokens = 4096, timeout = 60000, json = false, label = 'AI' } = opts;
  const enabled = providers.filter((p) => p.enabled());

  if (enabled.length === 0) {
    const err = new Error(
      'No AI provider configured. Set GEMINI_API_KEY, GROQ_API_KEY or OPENROUTER_API_KEY.'
    );
    err.code = 'AI_NOT_CONFIGURED';
    throw err;
  }

  const errors = [];
  for (const provider of enabled) {
    try {
      const { text, model } = await provider.call(systemPrompt, userPrompt, { maxTokens, timeout, json });
      if (text && text.trim()) {
        console.log(`[${label}] ${provider.name} (${model}) ok`);
        return { text, provider: provider.name, model };
      }
      errors.push(`${provider.name}: empty response`);
    } catch (err) {
      const detail = errorDetail(err);
      console.warn(`[${label}] ${provider.name} failed: ${detail}`);
      errors.push(`${provider.name}: ${detail}`);
    }
  }

  const err = new Error(`All AI providers failed. ${errors.join(' | ')}`);
  err.code = 'AI_UNAVAILABLE';
  throw err;
};

module.exports = { callAI, geminiModels };
