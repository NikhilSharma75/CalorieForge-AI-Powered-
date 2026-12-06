require('./config/env');

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const mongoose = require('mongoose');

const { sanitizeBody } = require('./middleware/sanitize');
const { authLimiter, aiLimiter, apiLimiter } = require('./middleware/rateLimiters');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);

app.use(helmet());

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:3000')
  .split(',').map((s) => s.trim()).filter(Boolean);
app.use(cors({
  origin: (origin, cb) => {
    // Allow same-origin / curl (no Origin header) and the configured frontends.
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
    return cb(new Error(`Origin ${origin} not allowed by CORS`));
  },
}));

app.use(express.json({ limit: '2mb' }));
app.use(sanitizeBody());
app.use('/api', apiLimiter);

// Health check (no auth)
app.get('/api/health', (req, res) => {
  const dbUp = mongoose.connection.readyState === 1;
  res.status(dbUp ? 200 : 503).json({
    status: dbUp ? 'ok' : 'degraded',
    db: dbUp ? 'connected' : 'disconnected',
    uptime: Math.round(process.uptime()),
  });
});

app.get('/', (req, res) => res.send('🔥 CalorieForge API is running'));

// Rate limits
app.use(['/api/auth/login', '/api/auth/register'], authLimiter);
app.use('/api/ai', aiLimiter);

// Routes (more specific /api/ai/* paths first)
app.use('/api/ai/diet', require('./routes/aiDietRoutes'));
app.use('/api/ai/workout', require('./routes/aiWorkoutRoutes'));
app.use('/api/ai', require('./routes/aiFoodRoutes'));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/food', require('./routes/foodRoutes'));
app.use('/api/weight', require('./routes/weightRoutes'));
app.use('/api/workout', require('./routes/workoutRoutes'));
app.use('/api/dashboard', require('./routes/dashboardRoutes'));
app.use('/api/progress', require('./routes/progressRoutes'));
app.use('/api/saved-plans', require('./routes/savedPlansRoutes'));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
