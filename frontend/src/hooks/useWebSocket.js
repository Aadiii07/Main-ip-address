import { useEffect, useState, useRef, useCallback } from 'react';

const getWsUrl = () => {
  const base = import.meta.env.VITE_WS_URL;
  if (base) return base;
  const api = import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000/api';
  const origin = api.replace(/\/api\/?$/, '');
  return origin.replace(/^http/, 'ws') + '/ws';
};

export const useWebSocket = (enabled = true) => {
  const [activities, setActivities] = useState([]);
  const [connected, setConnected] = useState(false);
  const wsRef = useRef(null);
  const retryRef = useRef(0);

  const connect = useCallback(() => {
    if (!enabled) return;

    try {
      const ws = new WebSocket(getWsUrl());
      wsRef.current = ws;

      ws.onopen = () => {
        setConnected(true);
        retryRef.current = 0;
      };

      ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload.type === 'lookup' && payload.data) {
            setActivities((prev) => [payload.data, ...prev].slice(0, 15));
          }
        } catch {
          /* ignore */
        }
      };

      ws.onclose = () => {
        setConnected(false);
        if (retryRef.current < 5) {
          retryRef.current += 1;
          setTimeout(connect, 3000 * retryRef.current);
        }
      };

      ws.onerror = () => ws.close();
    } catch {
      setConnected(false);
    }
  }, [enabled]);

  useEffect(() => {
    connect();
    return () => {
      wsRef.current?.close();
    };
  }, [connect]);

  return { activities, connected };
};

export default useWebSocket;
