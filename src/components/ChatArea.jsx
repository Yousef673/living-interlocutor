import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import JackAvatar from './JackAvatar';

function formatTime(isoString) {
  if (!isoString) return '';
  try {
    return new Date(isoString).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function formatPubDate(pubDate) {
  if (!pubDate) return '';
  try {
    const parsed = new Date(pubDate);
    if (Number.isNaN(parsed.getTime())) return pubDate;
    return parsed.toLocaleDateString([], {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return pubDate;
  }
}

export default function ChatArea({
  persona,
  mood,
  messages,
  isTyping,
  isFetchingNews,
  newsError,
  chatError,
  onDismissNewsError,
  onDismissChatError,
  onFetchNews,
  onSendMessage,
  onOpenSidebar,
}) {
  const [draft, setDraft] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  function handleSubmit(e) {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || isTyping) return;
    onSendMessage(trimmed);
    setDraft('');
  }

  return (
    <main className="chat-shell">
      <header className="chat-header">
        <div className="chat-header__identity">
          <JackAvatar mood={mood.mood} size="md" />
          <div>
            <div className="chat-header__title-row">
              <h1>{persona.name}</h1>
              <span className="shop-tag">{persona.storeName}</span>
            </div>
            <p className="chat-header__subtitle">
              {persona.age} · {persona.city} · Mood: <strong>{mood.mood}</strong>
            </p>
          </div>
        </div>

        <div className="chat-header__actions">
          <button
            type="button"
            className="news-trigger-btn"
            onClick={onFetchNews}
            disabled={isFetchingNews}
          >
            {isFetchingNews ? 'Fetching News…' : 'Chicago News'}
          </button>

          <button
            type="button"
            className="sidebar-toggle-btn"
            onClick={onOpenSidebar}
            aria-label="Open character state and controls"
          >
            <span className="sidebar-toggle-btn__dot" />
            State &amp; Controls
          </button>
        </div>
      </header>

      {newsError && (
        <div className="error-banner" role="alert">
          <div className="error-banner__content">
            <span className="error-banner__icon" aria-hidden="true">
              !
            </span>
            <div>{newsError}</div>
          </div>
          <button
            type="button"
            className="error-banner__dismiss"
            onClick={onDismissNewsError}
            aria-label="Dismiss news error"
          >
            Dismiss
          </button>
        </div>
      )}

      {chatError && (
        <div className="error-banner" role="alert">
          <div className="error-banner__content">
            <span className="error-banner__icon" aria-hidden="true">
              !
            </span>
            <div>
              <strong>Gemini reply error:</strong> {chatError}
            </div>
          </div>
          <button
            type="button"
            className="error-banner__dismiss"
            onClick={onDismissChatError}
            aria-label="Dismiss chat error"
          >
            Dismiss
          </button>
        </div>
      )}

      <section className="chat-feed" aria-label="Conversation">
        <AnimatePresence initial={false}>
          {messages.map((msg) => {
            if (msg.role === 'user') {
              return (
                <motion.div
                  key={msg.id}
                  className="message-row message-row--user"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.24, ease: 'easeOut' }}
                >
                  <div className="bubble bubble--user">
                    <div className="bubble__meta">
                      <span>You</span>
                      <span>{formatTime(msg.timestamp)}</span>
                    </div>
                    <p className="bubble__text">{msg.text}</p>
                  </div>
                </motion.div>
              );
            }

            if (msg.role === 'news') {
              return (
                <motion.div
                  key={msg.id}
                  className="message-row message-row--news"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.26, ease: 'easeOut' }}
                >
                  <article className="news-card">
                    <div className="news-card__header">
                      <span className="news-badge">Local News</span>
                      <a
                        className="source-link-badge"
                        href={msg.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {msg.sourceName} ↗
                      </a>
                    </div>
                    <h2 className="news-card__title">{msg.title}</h2>
                    {msg.summary && <p className="news-card__summary">{msg.summary}</p>}
                    <div className="news-card__footer">
                      <span>
                        {msg.pubDate
                          ? `Published ${formatPubDate(msg.pubDate)}`
                          : formatTime(msg.timestamp)}
                      </span>
                    </div>
                  </article>
                </motion.div>
              );
            }

            return (
              <motion.div
                key={msg.id}
                className="message-row message-row--jack"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, ease: 'easeOut' }}
              >
                <JackAvatar mood={mood.mood} size="sm" />
                <div className="bubble bubble--jack">
                  <div className="bubble__meta">
                    <span>{persona.name}</span>
                    <span>{formatTime(msg.timestamp)}</span>
                  </div>
                  <p className="bubble__text">{msg.text}</p>
                </div>
              </motion.div>
            );
          })}

          {isTyping && (
            <motion.div
              key="jack-typing-indicator"
              className="message-row message-row--jack"
              aria-live="polite"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
            >
              <JackAvatar mood={mood.mood} size="sm" />
              <div
                className="bubble bubble--jack bubble--typing"
                role="status"
                aria-label="Jack is typing"
              >
                <div className="typing-dots">
                  {[0, 1, 2].map((dot) => (
                    <motion.span
                      key={dot}
                      animate={{
                        y: [0, -6, 0],
                        opacity: [0.45, 1, 0.45],
                        scale: [0.92, 1.12, 0.92],
                      }}
                      transition={{
                        duration: 0.75,
                        repeat: Infinity,
                        ease: 'easeInOut',
                        delay: dot * 0.16,
                      }}
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div ref={bottomRef} />
      </section>

      <form className="chat-composer" onSubmit={handleSubmit}>
        <input
          type="text"
          className="chat-composer__input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Say something to Jack at the counter…"
          disabled={isTyping}
        />
        <button
          type="submit"
          className="chat-composer__submit"
          disabled={isTyping || !draft.trim()}
        >
          {isTyping ? 'Waiting…' : 'Send'}
        </button>
      </form>
    </main>
  );
}
