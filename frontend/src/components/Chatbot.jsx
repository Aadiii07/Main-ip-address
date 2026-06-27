import { useState, useCallback, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  MessageSquare, X, Send, Trash2, Bot, Star, StarOff,
  Copy, Download, Search, SearchX, ChevronDown,
  Minimize2, Maximize2, Zap, Shield, Globe, Network,
  AlertTriangle, Info, Cpu, Wifi
} from 'lucide-react';
import clsx from 'clsx';
import { useChatbot } from '../hooks/useChatbot';

/* ─────────────────────────────────────────
   Inline Markdown Renderer
   Handles: bold, italic, inline code, links,
   headings, bullets, numbered lists, hr,
   and fenced code blocks with copy button
   ───────────────────────────────────────── */
const copyToClipboard = (text) => {
  navigator.clipboard.writeText(text).catch(() => {});
};

const CodeBlock = ({ code, lang }) => {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    copyToClipboard(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="chat-code-block">
      {lang && <span className="lang-badge">{lang}</span>}
      <button className="copy-btn" onClick={handleCopy}>
        {copied ? '✓ Copied' : 'Copy'}
      </button>
      <pre style={{ paddingTop: lang ? '1.6em' : '0.75em' }}>{code}</pre>
    </div>
  );
};

const renderInline = (text) => {
  // Split on bold (**...**), italic (*...*), inline code (`...`), links [text](url)
  const parts = [];
  const regex = /(\*\*(.+?)\*\*|\*(.+?)\*|`([^`]+)`|\[([^\]]+)\]\(([^)]+)\))/g;
  let lastIdx = 0;
  let match;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      parts.push(<span key={key++}>{text.slice(lastIdx, match.index)}</span>);
    }
    if (match[2] !== undefined) {
      parts.push(<strong key={key++}>{match[2]}</strong>);
    } else if (match[3] !== undefined) {
      parts.push(<em key={key++}>{match[3]}</em>);
    } else if (match[4] !== undefined) {
      parts.push(<code key={key++}>{match[4]}</code>);
    } else if (match[5] !== undefined) {
      parts.push(<a key={key++} href={match[6]} target="_blank" rel="noopener noreferrer">{match[5]}</a>);
    }
    lastIdx = match.index + match[0].length;
  }
  if (lastIdx < text.length) {
    parts.push(<span key={key++}>{text.slice(lastIdx)}</span>);
  }
  return parts;
};

const MarkdownMessage = ({ text, isStreaming }) => {
  if (!text) return null;

  const lines = text.split('\n');
  const elements = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    if (line.startsWith('```')) {
      const lang = line.slice(3).trim();
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      elements.push(<CodeBlock key={key++} code={codeLines.join('\n')} lang={lang} />);
      i++; // skip closing ```
      continue;
    }

    // H2
    if (line.startsWith('## ')) {
      elements.push(<h2 key={key++}>{renderInline(line.slice(3))}</h2>);
      i++; continue;
    }
    // H3
    if (line.startsWith('### ')) {
      elements.push(<h3 key={key++}>{renderInline(line.slice(4))}</h3>);
      i++; continue;
    }

    // Horizontal rule
    if (/^[-*_]{3,}$/.test(line.trim())) {
      elements.push(<hr key={key++} />);
      i++; continue;
    }

    // Bullet list
    if (/^[-*+] /.test(line)) {
      const items = [];
      while (i < lines.length && /^[-*+] /.test(lines[i])) {
        items.push(<li key={i}>{renderInline(lines[i].replace(/^[-*+] /, ''))}</li>);
        i++;
      }
      elements.push(<ul key={key++}>{items}</ul>);
      continue;
    }

    // Numbered list
    if (/^\d+\. /.test(line)) {
      const items = [];
      while (i < lines.length && /^\d+\. /.test(lines[i])) {
        items.push(<li key={i}>{renderInline(lines[i].replace(/^\d+\. /, ''))}</li>);
        i++;
      }
      elements.push(<ol key={key++}>{items}</ol>);
      continue;
    }

    // Empty line = paragraph break
    if (line.trim() === '') {
      elements.push(<br key={key++} />);
      i++; continue;
    }

    // Normal paragraph
    elements.push(<p key={key++}>{renderInline(line)}</p>);
    i++;
  }

  return (
    <div className={clsx('chat-prose', isStreaming && 'stream-cursor')}>
      {elements}
    </div>
  );
};

/* ─────────────────────────────────────────
   Suggestion Chips
   ───────────────────────────────────────── */
const GENERAL_CHIPS = [
  { icon: '🔍', label: 'What is my IP?' },
  { icon: '🛡️', label: 'Explain VPN detection' },
  { icon: '🌐', label: 'What is an ASN?' },
  { icon: '⚡', label: 'How does IP geolocation work?' },
];

const getContextChips = (contextData) => {
  if (!contextData?.ip) return GENERAL_CHIPS;
  const chips = [
    { icon: '🔍', label: `Analyze ${contextData.ip}` },
    { icon: '🛡️', label: `Threat assessment for ${contextData.ip}` },
  ];
  if (contextData.network?.isp) chips.push({ icon: '📡', label: `Tell me about ${contextData.network.isp}` });
  if (contextData.location?.country) chips.push({ icon: '🌍', label: `IP in ${contextData.location.country}` });
  chips.push({ icon: '⚡', label: 'How do I block this IP?' });
  return chips.slice(0, 4);
};

/* ─────────────────────────────────────────
   Message Toolbar — copy, star, reactions
   ───────────────────────────────────────── */
const EMOJI_SET = ['👍', '🔥', '⚠️', '✅', '❓'];

const MessageToolbar = ({ msg, onCopy, onStar, isStarred, onReact, reactions }) => {
  const [showEmoji, setShowEmoji] = useState(false);

  return (
    <div className="flex items-center gap-1 mt-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
      <button
        onClick={() => onCopy(msg.text)}
        className="reaction-btn text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
        title="Copy"
      >
        <Copy size={11} />
      </button>
      <button
        onClick={() => onStar(msg.id)}
        className={clsx('reaction-btn', isStarred ? 'text-amber-400 active' : 'text-slate-400 hover:text-amber-400')}
        title={isStarred ? 'Unstar' : 'Star'}
      >
        {isStarred ? <Star size={11} fill="currentColor" /> : <Star size={11} />}
      </button>
      <div className="relative">
        <button
          onClick={() => setShowEmoji(v => !v)}
          className="reaction-btn text-slate-400 hover:text-blue-400"
          title="React"
        >
          😊
        </button>
        {showEmoji && (
          <div className="absolute bottom-full left-0 mb-1 flex gap-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-1.5 shadow-lg z-10">
            {EMOJI_SET.map(e => (
              <button
                key={e}
                onClick={() => { onReact(msg.id, e); setShowEmoji(false); }}
                className={clsx('text-sm px-1 py-0.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors', reactions?.[e] && 'bg-blue-50 dark:bg-blue-900/30')}
              >
                {e}
              </button>
            ))}
          </div>
        )}
      </div>
      {/* Show active reactions */}
      {reactions && Object.entries(reactions).map(([emoji]) => (
        <button
          key={emoji}
          onClick={() => onReact(msg.id, emoji)}
          className="reaction-btn active text-[11px]"
        >
          {emoji}
        </button>
      ))}
    </div>
  );
};

/* ─────────────────────────────────────────
   Typing Indicator
   ───────────────────────────────────────── */
const TypingIndicator = () => (
  <div className="flex items-end gap-2 chat-msg-in">
    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center flex-shrink-0 shadow-sm">
      <Bot size={13} className="text-white" />
    </div>
    <div className="px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm rounded-2xl rounded-bl-sm">
      <div className="flex items-center gap-1">
        <span className="w-2 h-2 bg-brand/70 rounded-full typing-dot" />
        <span className="w-2 h-2 bg-brand/70 rounded-full typing-dot" />
        <span className="w-2 h-2 bg-brand/70 rounded-full typing-dot" />
      </div>
    </div>
  </div>
);

/* ─────────────────────────────────────────
   Clear Confirm Dialog
   ───────────────────────────────────────── */
const ClearConfirmDialog = ({ onConfirm, onCancel }) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.95 }}
    animate={{ opacity: 1, scale: 1 }}
    exit={{ opacity: 0, scale: 0.95 }}
    className="absolute inset-0 z-20 flex items-center justify-center bg-black/40 backdrop-blur-sm rounded-2xl"
  >
    <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 mx-4 shadow-2xl border border-slate-200 dark:border-slate-700 text-center">
      <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-3">
        <Trash2 size={22} className="text-red-500" />
      </div>
      <h4 className="font-semibold text-slate-800 dark:text-slate-100 mb-1">Clear Chat?</h4>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">This will permanently erase all messages.</p>
      <div className="flex gap-2 justify-center">
        <button
          onClick={onCancel}
          className="px-4 py-2 rounded-xl text-sm font-medium bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={onConfirm}
          className="px-4 py-2 rounded-xl text-sm font-medium bg-red-500 hover:bg-red-600 text-white transition-colors"
        >
          Clear All
        </button>
      </div>
    </div>
  </motion.div>
);

/* ─────────────────────────────────────────
   Main Chatbot Component
   ───────────────────────────────────────── */
const Chatbot = ({ contextData }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState('chat'); // 'chat' | 'starred' | 'context'

  const {
    messages,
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
  } = useChatbot(contextData);

  const inputRef = useRef(null);
  const chips = getContextChips(contextData);

  // Status derived from state
  const statusClass = isTyping || isStreaming
    ? 'status-dot-typing'
    : 'status-dot-online';
  const statusLabel = isTyping ? 'Thinking...' : isStreaming ? 'Streaming...' : 'Online';

  const handleSend = useCallback((e) => {
    e?.preventDefault();
    if (inputValue.trim() && inputValue.trim().length <= MAX_CHARS) {
      processQuery(inputValue.trim());
      setInputValue('');
    }
  }, [inputValue, processQuery, setInputValue, MAX_CHARS]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleChip = (label) => {
    processQuery(label);
  };

  const handleOpen = () => {
    setIsOpen(true);
    setTimeout(() => inputRef.current?.focus(), 300);
  };

  // Show chips only when there are ≤2 messages (greeting + optional 1 exchange)
  const showChips = messages.filter(m => m.id !== 'init-1').length < 2 && !isTyping && !isStreaming && activeTab === 'chat';

  // Tab display messages
  const displayMessages = activeTab === 'starred'
    ? starredMessages
    : messages;

  const panelWidth = isExpanded
    ? 'w-[calc(100vw-2rem)] md:w-[680px]'
    : 'w-[calc(100vw-2rem)] md:w-[360px]';

  return (
    <div className="fixed bottom-4 right-4 md:bottom-6 md:right-6 z-[100] flex flex-col items-end">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="chat-panel"
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className={clsx(
              'glass mb-4 rounded-2xl flex flex-col overflow-hidden shadow-2xl border border-white/20 relative',
              panelWidth,
              isExpanded ? 'h-[85vh] max-h-[720px]' : 'h-[540px] max-h-[80vh]'
            )}
          >
            {/* ── HEADER ── */}
            <div className="relative flex-shrink-0 bg-gradient-to-r from-brand to-indigo-600 text-white px-4 py-3">
              {/* Subtle grid overlay */}
              <div className="absolute inset-0 opacity-10"
                style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '16px 16px' }}
              />
              <div className="relative flex items-center justify-between gap-2">
                {/* Avatar + info */}
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative flex-shrink-0">
                    <div className="w-9 h-9 rounded-full bg-white/20 backdrop-blur-sm border-2 border-white/40 flex items-center justify-center chat-avatar-glow">
                      <Bot size={18} className="text-white" />
                    </div>
                    <span className={clsx(
                      'absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white',
                      statusClass
                    )} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-sm leading-tight">AI Assistant</h3>
                    <p className="text-[10px] text-white/70 leading-tight">{statusLabel}</p>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex items-center gap-0.5 flex-shrink-0">
                  {/* Search toggle */}
                  <button
                    onClick={() => { setIsSearching(v => !v); if (!isSearching) setSearchQuery(''); }}
                    className="p-1.5 hover:bg-white/20 rounded-lg transition-colors"
                    title={isSearching ? 'Close search' : 'Search messages'}
                  >
                    {isSearching ? <SearchX size={15} /> : <Search size={15} />}
                  </button>
                  {/* Export */}
                  <button
                    onClick={exportChat}
                    className="p-1.5 hover:bg-white/20 rounded-lg transition-colors"
                    title="Export chat"
                  >
                    <Download size={15} />
                  </button>
                  {/* Clear */}
                  <button
                    onClick={clearChat}
                    className="p-1.5 hover:bg-white/20 rounded-lg transition-colors"
                    title="Clear chat"
                  >
                    <Trash2 size={15} />
                  </button>
                  {/* Expand / Collapse */}
                  <button
                    onClick={() => setIsExpanded(v => !v)}
                    className="p-1.5 hover:bg-white/20 rounded-lg transition-colors"
                    title={isExpanded ? 'Compact view' : 'Expand'}
                  >
                    {isExpanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
                  </button>
                  {/* Close */}
                  <button
                    onClick={() => setIsOpen(false)}
                    className="p-1.5 hover:bg-white/20 rounded-lg transition-colors"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              {/* Search bar */}
              <AnimatePresence>
                {isSearching && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className="relative overflow-hidden mt-2.5"
                  >
                    <input
                      autoFocus
                      type="text"
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      placeholder="Search messages…"
                      className="w-full bg-white/20 text-white placeholder-white/60 text-sm rounded-lg px-3 py-2 outline-none border border-white/30 focus:border-white/60 transition-colors"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-white/60 hover:text-white"
                      >
                        <X size={13} />
                      </button>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Tabs */}
              <div className="flex gap-1 mt-2.5">
                {[
                  { id: 'chat', icon: <MessageSquare size={12} />, label: 'Chat' },
                  { id: 'starred', icon: <Star size={12} />, label: `Saved (${starredMessages.length})` },
                  { id: 'context', icon: <Info size={12} />, label: 'Context' },
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={clsx(
                      'flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg transition-all font-medium',
                      activeTab === tab.id
                        ? 'bg-white/25 text-white'
                        : 'text-white/60 hover:bg-white/10 hover:text-white'
                    )}
                  >
                    {tab.icon} {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* ── MESSAGES AREA ── */}
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto chat-scroll p-4 space-y-3 bg-slate-50/50 dark:bg-slate-900/60"
            >
              {/* Context Tab */}
              {activeTab === 'context' && (
                <div className="space-y-3 chat-msg-in">
                  {contextData ? (
                    <>
                      <div className="bg-white dark:bg-slate-800 rounded-xl p-3 border border-slate-200 dark:border-slate-700 space-y-2 text-sm">
                        <p className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                          <Network size={14} className="text-brand" /> Current IP Context
                        </p>
                        {[
                          { icon: <Wifi size={12} />, label: 'IP', val: contextData.ip },
                          { icon: <Globe size={12} />, label: 'Location', val: [contextData.location?.city, contextData.location?.country].filter(Boolean).join(', ') },
                          { icon: <Cpu size={12} />, label: 'ISP', val: contextData.network?.isp },
                          { icon: <Shield size={12} />, label: 'Risk', val: contextData.riskLevel },
                          { icon: <AlertTriangle size={12} />, label: 'Tor/VPN', val: contextData.threats?.isTor ? '⚠️ Yes' : '✅ No' },
                        ].map(row => row.val && (
                          <div key={row.label} className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                            <span className="text-brand flex-shrink-0">{row.icon}</span>
                            <span className="text-xs text-slate-400 w-16 flex-shrink-0">{row.label}</span>
                            <span className="font-mono text-xs truncate">{row.val}</span>
                          </div>
                        ))}
                      </div>
                      <p className="text-xs text-slate-400 dark:text-slate-500 text-center">
                        This data is automatically included in every AI query
                      </p>
                    </>
                  ) : (
                    <div className="text-center py-8 text-slate-400 dark:text-slate-500">
                      <Globe size={32} className="mx-auto mb-2 opacity-40" />
                      <p className="text-sm">No IP data loaded yet.</p>
                      <p className="text-xs mt-1">Search an IP address to enable context-aware AI responses.</p>
                    </div>
                  )}
                </div>
              )}

              {/* Starred Tab */}
              {activeTab === 'starred' && (
                <div className="space-y-3">
                  {starredMessages.length === 0 ? (
                    <div className="text-center py-8 text-slate-400 dark:text-slate-500">
                      <Star size={32} className="mx-auto mb-2 opacity-40" />
                      <p className="text-sm">No starred messages yet.</p>
                      <p className="text-xs mt-1">Hover a message and click ⭐ to save it.</p>
                    </div>
                  ) : starredMessages.map(msg => (
                    <div key={msg.id} className="group relative chat-msg-in">
                      <div className="flex items-start gap-2">
                        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center flex-shrink-0">
                          <Star size={12} className="text-white" fill="white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-amber-200 dark:border-amber-800/50 shadow-sm text-sm text-slate-800 dark:text-slate-200">
                            <MarkdownMessage text={msg.text} />
                          </div>
                          <p className="text-[10px] text-slate-400 mt-1 px-1">
                            {new Date(msg.timestamp).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Chat Tab */}
              {activeTab === 'chat' && (
                <>
                  {displayMessages.length === 0 && searchQuery && (
                    <div className="text-center py-8 text-slate-400 dark:text-slate-500">
                      <Search size={28} className="mx-auto mb-2 opacity-40" />
                      <p className="text-sm">No messages match "{searchQuery}"</p>
                    </div>
                  )}

                  {displayMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={clsx(
                        'flex flex-col chat-msg-in',
                        msg.isBot ? 'items-start' : 'items-end'
                      )}
                    >
                      <div className={clsx('flex items-end gap-2 group max-w-[88%]', !msg.isBot && 'flex-row-reverse')}>
                        {/* Bot avatar */}
                        {msg.isBot && (
                          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center flex-shrink-0 self-end mb-5 shadow-sm">
                            <Bot size={13} className="text-white" />
                          </div>
                        )}

                        <div className="flex flex-col">
                          <div
                            className={clsx(
                              'px-3.5 py-2.5 text-sm leading-relaxed',
                              msg.isBot
                                ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 shadow-sm rounded-2xl rounded-bl-sm'
                                : 'bg-gradient-to-br from-brand to-indigo-600 text-white rounded-2xl rounded-br-sm shadow-md'
                            )}
                          >
                            {msg.isBot ? (
                              <MarkdownMessage
                                text={msg.text}
                                isStreaming={isStreaming && msg.id === streamingMessageId}
                              />
                            ) : (
                              <p className="whitespace-pre-wrap">{msg.text}</p>
                            )}
                          </div>

                          {/* Time + message toolbar */}
                          <div className={clsx('flex items-center mt-1 px-1 gap-2', msg.isBot ? 'flex-row' : 'flex-row-reverse')}>
                            <span className="text-[10px] text-slate-400 flex-shrink-0">
                              {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            {msg.isBot && (
                              <MessageToolbar
                                msg={msg}
                                onCopy={copyMessage}
                                onStar={toggleStar}
                                isStarred={!!starred[msg.id]}
                                onReact={toggleReaction}
                                reactions={reactions[msg.id]}
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  {isTyping && <TypingIndicator />}
                </>
              )}
            </div>

            {/* ── CHIPS (shown only when appropriate) ── */}
            <AnimatePresence>
              {showChips && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="flex-shrink-0 border-t border-slate-100 dark:border-slate-700/60 bg-slate-50/80 dark:bg-slate-900/50 px-3 py-2"
                >
                  <div className="flex gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
                    {chips.map((chip) => (
                      <button
                        key={chip.label}
                        onClick={() => handleChip(chip.label)}
                        className="chat-chip flex-shrink-0"
                      >
                        <span>{chip.icon}</span>
                        <span>{chip.label}</span>
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* ── INPUT AREA ── */}
            <div className="flex-shrink-0 p-3 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700">
              <form onSubmit={handleSend} className="flex items-end gap-2">
                <div className="flex-1 relative">
                  <textarea
                    ref={inputRef}
                    rows={1}
                    value={inputValue}
                    onChange={e => {
                      if (e.target.value.length <= MAX_CHARS) setInputValue(e.target.value);
                    }}
                    onKeyDown={handleKeyDown}
                    placeholder="Ask anything about networking…"
                    className="w-full bg-slate-100 dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-sm rounded-xl pl-3.5 pr-3 py-2.5 outline-none focus:ring-2 focus:ring-brand/25 border border-transparent focus:border-brand/40 transition-all resize-none leading-snug"
                    style={{ minHeight: '40px', maxHeight: '120px' }}
                    onInput={e => {
                      e.target.style.height = 'auto';
                      e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
                    }}
                  />
                  {/* Char counter */}
                  {inputValue.length > MAX_CHARS * 0.8 && (
                    <span className={clsx(
                      'absolute bottom-1 right-2 text-[9px]',
                      inputValue.length >= MAX_CHARS ? 'text-red-400' : 'text-slate-400'
                    )}>
                      {MAX_CHARS - inputValue.length}
                    </span>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={!inputValue.trim() || isTyping || isStreaming || inputValue.length > MAX_CHARS}
                  className="w-9 h-9 bg-gradient-to-br from-brand to-indigo-600 text-white rounded-xl disabled:opacity-40 disabled:scale-95 hover:shadow-md hover:shadow-brand/30 active:scale-95 transition-all flex items-center justify-center flex-shrink-0"
                  title="Send (Enter)"
                >
                  <Send size={15} />
                </button>
              </form>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1.5 text-center">
                Enter to send · Shift+Enter for new line
              </p>
            </div>

            {/* ── CLEAR CONFIRM OVERLAY ── */}
            <AnimatePresence>
              {showClearConfirm && (
                <ClearConfirmDialog onConfirm={confirmClear} onCancel={cancelClear} />
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── FAB BUTTON ── */}
      <motion.button
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.93 }}
        onClick={() => isOpen ? setIsOpen(false) : handleOpen()}
        className={clsx(
          'w-14 h-14 bg-gradient-to-br from-brand to-indigo-600 text-white rounded-full',
          'flex items-center justify-center shadow-lg shadow-brand/30 transition-all z-50',
          !isOpen && 'chat-fab-ring'
        )}
        aria-label="Toggle Chat"
      >
        <AnimatePresence mode="wait">
          {isOpen ? (
            <motion.span key="close" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.15 }}>
              <X size={22} />
            </motion.span>
          ) : (
            <motion.span key="open" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }} transition={{ duration: 0.15 }}>
              <MessageSquare size={22} />
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    </div>
  );
};

export default Chatbot;
