const { z } = require('zod');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(5000),
  MONGODB_URI: z.string().optional(),
  JWT_SECRET: z.string().min(16).optional(),
  JWT_REFRESH_SECRET: z.string().min(16).optional(),
  JWT_ACCESS_EXPIRES: z.string().default('15m'),
  JWT_REFRESH_EXPIRES: z.string().default('7d'),
  GROQ_API_KEY: z.string().optional(),
  GEMINI_API_KEY: z.string().optional(),
  IPINFO_API_KEY: z.string().optional(),
  IPGEOLOCATION_API_KEY: z.string().optional(),
  ABUSEIPDB_API_KEY: z.string().optional(),
  VIRUSTOTAL_API_KEY: z.string().optional(),
  OPENAI_API_KEY: z.string().optional(),
  REDIS_URL: z.string().default('redis://127.0.0.1:6379'),
  REDIS_CACHE_TTL: z.coerce.number().default(3600),
  REDIS_AI_CACHE_TTL: z.coerce.number().default(1800),
  CLIENT_URL: z.string().default('http://localhost:5173'),
  AI_DEFAULT_PROVIDER: z.enum(['groq', 'gemini', 'openai']).default('groq'),
  ADMIN_EMAIL: z.string().email().optional(),
  ELEVENLABS_API_KEY: z.string().optional(),
  ELEVENLABS_VOICE_ID: z.string().optional(),
});

let validated = null;

const ensureEnv = () => {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error('Environment validation failed:', parsed.error.flatten().fieldErrors);
    if (process.env.NODE_ENV === 'production') {
      process.exit(1);
    }
  }

  validated = parsed.success
    ? parsed.data
    : envSchema.parse({
        ...process.env,
        NODE_ENV: process.env.NODE_ENV || 'development',
      });

  if (!process.env.JWT_SECRET) {
    process.env.JWT_SECRET = 'dev-jwt-secret-change-in-production-32chars';
    console.warn('JWT_SECRET not set — using insecure development default');
  }
  if (!process.env.JWT_REFRESH_SECRET) {
    process.env.JWT_REFRESH_SECRET = 'dev-jwt-refresh-secret-change-in-production';
    console.warn('JWT_REFRESH_SECRET not set — using insecure development default');
  }

  if (!process.env.MONGODB_URI) {
    process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/ip-intelligence';
  }

  if (!process.env.REDIS_URL) {
    process.env.REDIS_URL = 'redis://127.0.0.1:6379';
  }
  if (!process.env.REDIS_CACHE_TTL) {
    process.env.REDIS_CACHE_TTL = String(validated.REDIS_CACHE_TTL);
  }
  if (!process.env.REDIS_AI_CACHE_TTL) {
    process.env.REDIS_AI_CACHE_TTL = String(validated.REDIS_AI_CACHE_TTL);
  }

  if (validated.GROQ_API_KEY) {
    process.env.GROQ_API_KEY = validated.GROQ_API_KEY.trim();
  }
  if (validated.GEMINI_API_KEY) {
    process.env.GEMINI_API_KEY = validated.GEMINI_API_KEY.trim();
  }

  return validated;
};

const getEnv = () => validated || ensureEnv();

module.exports = { ensureEnv, getEnv, envSchema };
