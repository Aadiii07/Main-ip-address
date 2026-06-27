const { loadEnv } = require('./config/loadEnv');
loadEnv();

const { ensureEnv } = require('./config/env');
ensureEnv();

const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');

const { requestLogger } = require('./utils/logger');
const { notFound, errorHandler } = require('./middleware/error.middleware');
const { trackAnalytics } = require('./middleware/analytics.middleware');
const {
  apiLimiter,
  authLimiter,
  ipLookupLimiter,
  aiLimiter,
} = require('./middleware/rateLimit.middleware');

const app = express();

const allowedOrigins = [
  process.env.CLIENT_URL,
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
  'http://127.0.0.1:5175',
].filter(Boolean);

app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  })
);
app.use(requestLogger);

// Auto-connect DB & Redis in serverless environment
app.use(async (req, res, next) => {
  try {
    const { isDbReady, connectDB } = require('./config/db');
    const { isCacheReady, connectRedis } = require('./utils/redisClient');
    if (!isDbReady()) {
      await connectDB();
    }
    if (!isCacheReady()) {
      await connectRedis();
    }
  } catch (err) {
    console.warn('[Serverless DB connect failed]:', err.message);
  }
  next();
});
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow same-origin requests (no origin header)
      if (!origin) return callback(null, true);
      // Allow configured origins
      if (allowedOrigins.includes(origin)) return callback(null, true);
      // Allow localhost dev
      if (/^https?:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) {
        return callback(null, true);
      }
      // Allow Vercel preview/production URLs
      if (/\.vercel\.app$/.test(origin)) {
        return callback(null, true);
      }
      callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(trackAnalytics);

app.use('/api', apiLimiter);

app.use('/api/auth', authLimiter, require('./routes/auth.routes'));
app.use('/api/ip', ipLookupLimiter, require('./routes/ip.routes'));
app.use('/api/domain', require('./routes/domain.routes'));
app.use('/api/chat', aiLimiter, require('./routes/chat.routes'));
app.use('/api/ai', aiLimiter, require('./routes/ai.routes'));
app.use('/api/whois', require('./routes/whois.routes'));
app.use('/api/dns', require('./routes/dns.routes'));
app.use('/api/user', require('./routes/user.routes'));
app.use('/api/reports', require('./routes/reports.routes'));
app.use('/api/analytics', require('./routes/analytics.routes'));
app.use('/api/admin', require('./routes/admin.routes'));

const { getHealth } = require('./controllers/health.controller');
app.get('/api/health', getHealth);

app.use(notFound);
app.use(errorHandler);

module.exports = app;

