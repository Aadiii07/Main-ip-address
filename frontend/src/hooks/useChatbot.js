import { useState, useCallback, useRef, useEffect } from 'react';
import { sendChatMessage } from '../services/api';

const INITIAL_MESSAGE = {
  id: 'init-1',
  text: "Hello! I'm your Network Assistant. How can I help you today?",
  isBot: true,
  timestamp: new Date().toISOString()
};

export const useChatbot = (contextData) => {
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef(null);
  
  // Use a ref for messages to avoid stale closures without constantly recreating processQuery
  const messagesRef = useRef(messages);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const scrollToBottom = useCallback(() => {
    if (scrollRef.current) {
      setTimeout(() => {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }, 50);
    }
  }, []);

  const addMessage = useCallback((text, isBot = false, id = Date.now().toString()) => {
    const newMessage = {
      id,
      text,
      isBot,
      timestamp: new Date().toISOString()
    };
    
    setMessages(prev => {
      const existingIdx = prev.findIndex(m => m.id === id);
      if (existingIdx !== -1) {
        const newArr = [...prev];
        newArr[existingIdx] = newMessage;
        return newArr;
      }
      return [...prev, newMessage];
    });
    scrollToBottom();
  }, [scrollToBottom]);

  const clearChat = useCallback(() => {
    setMessages([INITIAL_MESSAGE]);
  }, []);

  const processQuery = useCallback(async (query) => {
    if (!query.trim()) return;

    // Add user message
    addMessage(query, false);
    setIsTyping(true);
    scrollToBottom();

    try {
      // Map messages to history format required by backend
      const history = messagesRef.current.map(msg => ({
        role: msg.isBot ? 'model' : 'user',
        text: msg.text
      }));

      // Fetch from backend Gemini API
      const response = await sendChatMessage(query, history, contextData);
      
      const botResponseText = response.text || "I couldn't process that request.";
      const botMessageId = 'bot-' + Date.now().toString();

      setIsTyping(false);

      // Typewriter effect
      let currentText = '';
      const chars = botResponseText.split('');
      
      const typeChar = (index) => {
        if (index < chars.length) {
          currentText += chars[index];
          
          // Determine realistic delay
          let delay = 15;
          if (['.', '!', '?'].includes(chars[index])) delay = 300;
          else if ([',', ';'].includes(chars[index])) delay = 100;
          
          addMessage(currentText, true, botMessageId);
          setTimeout(() => typeChar(index + 1), delay);
        }
      };
      
      typeChar(0);

    } catch (error) {
      console.error('useChatbot processQuery error:', error);
      setIsTyping(false);
      addMessage("Sorry, I'm having trouble connecting to my AI brain right now. Please ensure your backend is running and the GEMINI_API_KEY is configured.", true);
    }
  }, [addMessage, scrollToBottom, contextData]);

  return {
    messages,
    isTyping,
    processQuery,
    clearChat,
    scrollRef
  };
};
