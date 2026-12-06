/**
 * Loads .env, pins the process timezone, and validates required settings.
 * Must be required before anything that uses Date.
 */
require('dotenv').config();

// All "today / this week" calculations use this timezone (see utils/dateUtils.js).
process.env.TZ = process.env.APP_TIMEZONE || 'Asia/Kolkata';

const REQUIRED = ['MONGO_URI', 'JWT_SECRET'];

const validateEnv = () => {
  const missing = REQUIRED.filter((k) => !process.env[k]);
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')} (see .env.example)`);
  }
  if (process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters long.');
  }
  if (!process.env.GEMINI_API_KEY && !process.env.GROQ_API_KEY && !process.env.OPENROUTER_API_KEY) {
    console.warn('⚠️  No AI provider key set (GEMINI_API_KEY / GROQ_API_KEY / OPENROUTER_API_KEY). AI features will be unavailable.');
  }
};

module.exports = { validateEnv };
