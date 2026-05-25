const http = require('http');
const { loadEnv } = require('./config/loadEnv');

loadEnv();

const { ensureEnv } = require('./config/env');
ensureEnv();

const app = require('./app');
const { connectDB } = require('./config/db');
const { connectRedis } = require('./utils/redisClient');
const { validateGeminiOnStartup } = require('./config/gemini');
const { validateGroqOnStartup } = require('./config/groq');
const { initWebSocket } = require('./websocket/ws.server');

const PORT = process.env.PORT || 5000;

const start = async () => {
  await connectDB();
  await connectRedis();
  await validateGroqOnStartup();
  await validateGeminiOnStartup();

  const server = http.createServer(app);
  initWebSocket(server);

  server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`WebSocket: ws://localhost:${PORT}/ws`);
  });
};

if (require.main === module) {
  start();
}

module.exports = { start };
