const { WebSocketServer } = require('ws');
const { setBroadcast } = require('../services/activity.service');

const initWebSocket = (server) => {
  const wss = new WebSocketServer({ server, path: '/ws' });
  const clients = new Set();

  wss.on('connection', (ws) => {
    clients.add(ws);
    ws.send(JSON.stringify({ type: 'connected', message: 'Live activity stream ready' }));

    ws.on('close', () => clients.delete(ws));
    ws.on('error', () => clients.delete(ws));
  });

  setBroadcast((payload) => {
    const message = JSON.stringify(payload);
    clients.forEach((client) => {
      if (client.readyState === 1) {
        client.send(message);
      }
    });
  });

  console.log('WebSocket server ready at /ws');
  return wss;
};

module.exports = { initWebSocket };
