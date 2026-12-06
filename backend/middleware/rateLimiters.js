const rateLimit = require('express-rate-limit');

const make = (windowMs, limit, message) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message },
  });

// Brute-force protection on login/register.
const authLimiter = make(15 * 60 * 1000, 30, 'Too many attempts. Please try again in 15 minutes.');
// AI calls cost money - keep them bounded per client.
const aiLimiter = make(60 * 60 * 1000, 60, 'AI request limit reached. Please try again later.');
// General safety net.
const apiLimiter = make(15 * 60 * 1000, 1000, 'Too many requests. Please slow down.');

module.exports = { authLimiter, aiLimiter, apiLimiter };
