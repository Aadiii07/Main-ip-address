import { useState, useCallback, useRef, useEffect } from 'react';
import { toast } from 'sonner';
import { sendChatMessage, streamChatMessage, getApiError } from '../services/api';

const STORAGE_KEY = 'netsense_chat_history';
const STARRED_KEY = 'netsense_chat_starred';
const MAX_CHARS = 1000;

const makeInitialMessage = () => ({
  id: 'init-1',
  text: "👋 Hello! I'm **AI Assistant** — your expert network intelligence assistant.\n\nI can help you with:\n- 🔍 **IP analysis** — geolocation, ASN, routing\n- 🛡️ **Threat intelligence** — risk scores, blacklists, VPN/Tor detection\n- 🌐 **Domain intel** — DNS, WHOIS, SSL details\n- 🔧 **Network troubleshooting** — any networking question\n\nTry asking me something or tap a suggestion below!",
  isBot: true,
  timestamp: new Date().toISOString(),
  reactions: {},
  starred: false,
});

const loadPersistedMessages = () => {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch { /* ignore */ }
  return [makeInitialMessage()];
};

const loadStarred = () => {
  try {
    const raw = localStorage.getItem(STARRED_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch { return {}; }
};

export const useChatbot = (contextData) => {
  const [messages, setMessages] = useState(loadPersistedMessages);
  const [isTyping, setIsTyping] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [starred, setStarred] = useState(loadStarred);
  const [reactions, setReactions] = useState({});
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [streamingMessageId, setStreamingMessageId] = useState(null);

  const scrollRef = useRef(null);
  const messagesRef = useRef(messages);
  const streamAbortRef = useRef(null);

  // Keep ref in sync
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  // Persist messages to sessionStorage
  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-60)));
    } catch { /* ignore */ }
  }, [messages]);

  // Persist starred to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STARRED_KEY, JSON.stringify(starred));
    } catch { /* ignore */ }
  }, [starred]);

  const scrollToBottom = useCallback((force = false) => {
    if (!scrollRef.current) return;
    const el = scrollRef.current;
    const isNearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
    if (force || isNearBottom) {
      setTimeout(() => {
        el.scrollTop = el.scrollHeight;
      }, 40);
    }
  }, []);

  const addMessage = useCallback((text, isBot = false, id = Date.now().toString(), meta = {}) => {
    const msg = {
      id,
      text,
      isBot,
      timestamp: new Date().toISOString(),
      reactions: {},
      starred: false,
      ...meta,
    };
    setMessages(prev => {
      const idx = prev.findIndex(m => m.id === id);
      if (idx !== -1) {
        const arr = [...prev];
        arr[idx] = { ...arr[idx], text, timestamp: arr[idx].timestamp };
        return arr;
      }
      return [...prev, msg];
    });
    scrollToBottom();
  }, [scrollToBottom]);

  const clearChat = useCallback(() => {
    setShowClearConfirm(true);
  }, []);

  const confirmClear = useCallback(() => {
    // Cancel any active stream
    streamAbortRef.current?.abort();
    setMessages([makeInitialMessage()]);
    setIsTyping(false);
    setIsStreaming(false);
    setShowClearConfirm(false);
    sessionStorage.removeItem(STORAGE_KEY);
  }, []);

  const cancelClear = useCallback(() => {
    setShowClearConfirm(false);
  }, []);

  // Toggle star on a message
  const toggleStar = useCallback((msgId) => {
    setStarred(prev => {
      const next = { ...prev };
      if (next[msgId]) delete next[msgId];
      else next[msgId] = true;
      return next;
    });
    setMessages(prev =>
      prev.map(m => m.id === msgId ? { ...m, starred: !m.starred } : m)
    );
  }, []);

  // Add/toggle emoji reaction
  const toggleReaction = useCallback((msgId, emoji) => {
    setReactions(prev => {
      const msgReactions = { ...(prev[msgId] || {}) };
      if (msgReactions[emoji]) delete msgReactions[emoji];
      else msgReactions[emoji] = true;
      return { ...prev, [msgId]: msgReactions };
    });
  }, []);

  // Copy message text
  const copyMessage = useCallback((text) => {
    navigator.clipboard.writeText(text).then(() => {
      toast.success('Copied to clipboard', { duration: 2000 });
    }).catch(() => {
      toast.error('Copy failed');
    });
  }, []);

  // Export chat as plain text file
  const exportChat = useCallback(() => {
    const lines = messagesRef.current.map(m => {
      const time = new Date(m.timestamp).toLocaleTimeString();
      const role = m.isBot ? 'AI Assistant' : 'You';
      return `[${time}] ${role}:\n${m.text}\n`;
    });
    const content = `AI Assistant — Chat Export\n${'='.repeat(40)}\nExported: ${new Date().toLocaleString()}\n${'='.repeat(40)}\n\n${lines.join('\n')}`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `netsense-chat-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Chat exported!');
  }, []);

  // Filtered messages for search
  const filteredMessages = searchQuery
    ? messages.filter(m => m.text.toLowerCase().includes(searchQuery.toLowerCase()))
    : messages;

  // Starred messages
  const starredMessages = messages.filter(m => starred[m.id]);

  const processQuery = useCallback(async (query) => {
    if (!query.trim()) return;

    // Add user message
    const userMsgId = `user-${Date.now()}`;
    addMessage(query, false, userMsgId);
    setIsTyping(true);
    scrollToBottom(true);

    const history = messagesRef.current
      .filter(msg => msg.id !== 'init-1')
      .filter(msg => msg.id !== userMsgId)
      .map(msg => ({ role: msg.isBot ? 'model' : 'user', text: msg.text }));

    const botMessageId = `bot-${Date.now()}`;

    // Try SSE streaming first
    const groqAvailable = true; // optimistic — will fall back on error
    if (groqAvailable) {
      let accumulatedText = '';
      let streamStarted = false;
      let streamAborted = false;

      // Timeout fallback: if no token arrives within 15s, fall back to non-streaming
      const streamTimeout = setTimeout(() => {
        if (!streamStarted && !streamAborted) {
          streamAborted = true;
          streamAbortRef.current?.abort();
          console.warn('[Chat] Stream timed out — falling back to non-streaming');
          // Fall back
          sendChatMessage(query.trim(), history, contextData)
            .then((response) => {
              setIsTyping(false);
              addMessage(response.text || "I couldn't process that request.", true, botMessageId);
            })
            .catch((err) => {
              setIsTyping(false);
              addMessage('❌ Unable to reach the chat API.', true, botMessageId);
            });
        }
      }, 15000);

      const abort = streamChatMessage(query.trim(), history, contextData, {
        onToken: (token) => {
          if (streamAborted) return;
          clearTimeout(streamTimeout);
          if (!streamStarted) {
            streamStarted = true;
            setIsTyping(false);
            setIsStreaming(true);
            setStreamingMessageId(botMessageId);
          }
          accumulatedText += token;
          addMessage(accumulatedText, true, botMessageId);
        },
        onDone: ({ fallback } = {}) => {
          clearTimeout(streamTimeout);
          streamAborted = true;
          setIsStreaming(false);
          setStreamingMessageId(null);
          // If stream ended but never sent a single token, show an error
          if (!streamStarted) {
            setIsTyping(false);
            addMessage('⚠️ The AI returned an empty response. Please try again.', true, botMessageId);
            return;
          }
          if (fallback) {
            toast.info('Using fallback AI response', { duration: 3000 });
          }
          scrollToBottom(true);
        },
        onError: async (errMsg) => {
          clearTimeout(streamTimeout);
          if (streamAborted) return;
          streamAborted = true;
          // Stream failed — fall back to non-streaming
          console.warn('[Chat] Stream failed, falling back:', errMsg);
          setIsTyping(true);
          setIsStreaming(false);
          setStreamingMessageId(null);

          try {
            const response = await sendChatMessage(query.trim(), history, contextData);

            if (response.fallback) {
              const toastMsg =
                response.reason === 'quota_exceeded'
                  ? 'AI quota limit reached — showing a simplified response'
                  : response.reason === 'connection_error'
                    ? 'AI assistant connection issue — showing a simplified response'
                    : 'AI assistant is using a simplified response mode';
              toast.warning(toastMsg, { duration: 5000 });
            }

            setIsTyping(false);
            const text = response.text || "I couldn't process that request.";
            addMessage(text, true, botMessageId);
          } catch (fallbackErr) {
            setIsTyping(false);
            const msg = getApiError(fallbackErr, 'Unable to reach the chat API.');
            toast.error(msg);
            addMessage(`❌ Connection error: ${msg}`, true, botMessageId);
          }
        },
      });

      streamAbortRef.current = abort;
    }
  }, [addMessage, scrollToBottom, contextData]);

  return {
    messages: filteredMessages,
    allMessages: messages,
    starredMessages,
    isTyping,
    isStreaming,
    streamingMessageId,
    inputValue,
    setInputValue,
    searchQuery,
    setSearchQuery,
    isSearching,
    setIsSearching,
    showClearConfirm,
    processQuery,
    clearChat,
    confirmClear,
    cancelClear,
    toggleStar,
    toggleReaction,
    reactions,
    starred,
    copyMessage,
    exportChat,
    scrollRef,
    MAX_CHARS,
  };
};
