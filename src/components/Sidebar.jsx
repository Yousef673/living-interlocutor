import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { NEWS_SOURCE } from '../config/newsSource';

const MOOD_VISUALS = {
  neutral: {
    emoji: '😐',
    color: '#64748b',
    glow: 'rgba(100, 116, 139, 0.42)',
    label: 'Neutral',
  },
  amused: {
    emoji: '😏',
    color: '#d97706',
    glow: 'rgba(217, 119, 6, 0.45)',
    label: 'Amused',
  },
  warm: {
    emoji: '🙂',
    color: '#2d7a4f',
    glow: 'rgba(45, 122, 79, 0.45)',
    label: 'Warm',
  },
  engaged: {
    emoji: '🛠️',
    color: '#2563eb',
    glow: 'rgba(37, 99, 235, 0.45)',
    label: 'Engaged',
  },
  tired: {
    emoji: '😮‍💨',
    color: '#7c3aed',
    glow: 'rgba(124, 58, 237, 0.42)',
    label: 'Tired',
  },
  irritable: {
    emoji: '😒',
    color: '#b91c1c',
    glow: 'rgba(185, 28, 28, 0.45)',
    label: 'Irritable',
  },
  grumpy: {
    emoji: '😒',
    color: '#b91c1c',
    glow: 'rgba(185, 28, 28, 0.45)',
    label: 'Grumpy',
  },
};

function getWarmthFeedback(value) {
  if (value <= 35) return 'Currently: Extra dry and terse';
  if (value >= 70) return 'Currently: Very warm and chatty';
  return 'Currently: Balanced grit with quiet warmth';
}

function getInitiativeFeedback(value) {
  if (value <= 35) return 'Currently: Laid-back & reactive — lets you lead';
  if (value >= 70) return 'Currently: Proactive — steers chat & asks follow-ups';
  return 'Currently: Conversational — chimes in naturally';
}

const TOPIC_LABELS = [
  { key: 'chicagoWeather', label: 'Chicago Weather' },
  { key: 'baseball', label: 'Baseball (Cubs / Sox)' },
  { key: 'shopAndNeighborhood', label: 'Shop & Neighborhood' },
  { key: 'localNews', label: 'Local Chicago News' },
];

export default function Sidebar({
  isOpen,
  onClose,
  persona,
  mood,
  memory,
  adaptation,
  lastReactionMeta,
  newsError,
  isFetchingNews,
  onUpdateTopicWeight,
  onUpdateAdaptationField,
  onResetAdaptation,
  onToggleDemoNewsError,
  onFetchNews,
  onResetAll,
}) {
  const moodInfo = MOOD_VISUALS[mood.mood] || {
    emoji: '💬',
    color: '#64748b',
    glow: 'rgba(100, 116, 139, 0.35)',
    label: mood.mood,
  };

  const prevMoodRef = useRef(mood.mood);
  const [pulseCount, setPulseCount] = useState(0);

  useEffect(() => {
    if (prevMoodRef.current !== mood.mood) {
      prevMoodRef.current = mood.mood;
      setPulseCount((c) => c + 1);
    }
  }, [mood.mood]);

  const warmthFeedback = getWarmthFeedback(adaptation.styleWarmth);
  const initiativeFeedback = getInitiativeFeedback(adaptation.initiativeLevel);

  return (
    <>
      {isOpen && <div className="sidebar-backdrop" onClick={onClose} aria-hidden="true" />}
      <aside className={`sidebar ${isOpen ? 'sidebar--open' : ''}`} aria-label="Character state and adaptation">
        <div className="sidebar__top">
          <div>
            <span className="eyebrow">Living Interlocutor</span>
            <h2>State &amp; Adaptation</h2>
          </div>
          <button
            type="button"
            className="sidebar__close-btn"
            onClick={onClose}
            aria-label="Close panel"
          >
            ✕
          </button>
        </div>

        {/* Layer 2: Mood */}
        <motion.section
          className="panel-card"
          key={`mood-card-${pulseCount}`}
          initial={
            pulseCount > 0
              ? {
                  boxShadow: `0 0 0 3px ${moodInfo.glow}, 0 0 20px ${moodInfo.glow}`,
                  borderColor: moodInfo.color,
                }
              : false
          }
          animate={{
            boxShadow: '0 1px 2px rgba(30, 36, 43, 0.06)',
            borderColor: '#dcd4c4',
          }}
          transition={{ duration: 1.15, ease: 'easeOut' }}
        >
          <div className="panel-card__header">
            <h3>Current Mood State</h3>
            <span className="layer-pill">mood.json</span>
          </div>

          <div className="mood-badge-row">
            <span
              className="mood-dot"
              style={{ backgroundColor: moodInfo.color }}
              aria-hidden="true"
            />
            <span className="mood-emoji" aria-hidden="true">
              {moodInfo.emoji}
            </span>
            <strong className="mood-name">{moodInfo.label}</strong>
          </div>

          <div className="stat-grid">
            <div className="stat-item">
              <div className="stat-item__row">
                <span>Trust</span>
                <strong>{mood.trust}/100</strong>
              </div>
              <div className="meter">
                <div
                  className="meter__fill meter__fill--trust"
                  style={{ width: `${mood.trust}%` }}
                />
              </div>
            </div>

            <div className="stat-item">
              <div className="stat-item__row">
                <span>Energy</span>
                <strong>{mood.energy}/100</strong>
              </div>
              <div className="meter">
                <div
                  className="meter__fill meter__fill--energy"
                  style={{ width: `${mood.energy}%` }}
                />
              </div>
            </div>
          </div>
        </motion.section>

        {/* Layer 3: Memory & Story Step */}
        <section className="panel-card">
          <div className="panel-card__header">
            <h3>Story Progress</h3>
            <span className="layer-pill">memory.json</span>
          </div>

          <div className="story-step-box">
            <span>Current Story Step</span>
            <strong>#{memory.storyProgress.storyStep}</strong>
          </div>

          <div className="story-events">
            <p className="sub-label">Recent Events</p>
            <ul>
              {memory.storyProgress.pastEvents.slice(-3).map((evt, idx) => (
                <li key={idx}>{evt}</li>
              ))}
            </ul>
          </div>

          {memory.userFacts.length > 0 && (
            <div className="story-events" style={{ marginTop: '10px' }}>
              <p className="sub-label">Remembered About You ({memory.userFacts.length})</p>
              <ul>
                {memory.userFacts.slice(-3).map((fact, idx) => (
                  <li key={idx}>{fact}</li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* Why did he react this way? */}
        <section className="panel-card panel-card--accent">
          <div className="panel-card__header">
            <h3>Why did he react this way?</h3>
          </div>

          {lastReactionMeta ? (
            <ul className="why-list">
              {lastReactionMeta.influences.map((item, idx) => (
                <li key={idx} className="why-list__item">
                  <strong>{item.factor}</strong>
                  <span>{item.impact}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted-copy">
              Send a message to see which state values influenced Jack&apos;s reply.
            </p>
          )}
        </section>

        {/* Adaptation Sliders */}
        <section className="panel-card">
          <div className="panel-card__header">
            <h3>Adaptation Controls</h3>
            <button
              type="button"
              className="reset-btn"
              onClick={onResetAdaptation}
            >
              Reset
            </button>
          </div>

          <div className="slider-group">
            <p className="sub-label">Topic Weights</p>
            {TOPIC_LABELS.map(({ key, label }) => (
              <label key={key} className="slider-row">
                <div className="slider-row__labels">
                  <span>{label}</span>
                  <span>{adaptation.topicWeights[key]}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={adaptation.topicWeights[key]}
                  onChange={(e) => onUpdateTopicWeight(key, Number(e.target.value))}
                />
              </label>
            ))}
          </div>

          <div className="slider-group">
            <p className="sub-label">Conversation Style</p>
            <label className="slider-row">
              <div className="slider-row__labels">
                <span>Initiative Level</span>
                <span>{adaptation.initiativeLevel}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={adaptation.initiativeLevel}
                onChange={(e) =>
                  onUpdateAdaptationField('initiativeLevel', Number(e.target.value))
                }
              />
              <AnimatePresence mode="wait" initial={false}>
                <motion.p
                  key={initiativeFeedback}
                  className="slider-feedback"
                  initial={{ opacity: 0, y: -3 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 3 }}
                  transition={{ duration: 0.16 }}
                >
                  {initiativeFeedback}
                </motion.p>
              </AnimatePresence>
            </label>

            <label className="slider-row">
              <div className="slider-row__labels">
                <span>Style Warmth</span>
                <span>{adaptation.styleWarmth}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={adaptation.styleWarmth}
                onChange={(e) =>
                  onUpdateAdaptationField('styleWarmth', Number(e.target.value))
                }
              />
              <AnimatePresence mode="wait" initial={false}>
                <motion.p
                  key={warmthFeedback}
                  className="slider-feedback"
                  initial={{ opacity: 0, y: -3 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 3 }}
                  transition={{ duration: 0.16 }}
                >
                  {warmthFeedback}
                </motion.p>
              </AnimatePresence>
            </label>
          </div>
        </section>

        {/* Layer 1: Persona (Fixed) */}
        <section className="panel-card">
          <div className="panel-card__header">
            <h3>Fixed Persona</h3>
            <span className="layer-pill">persona.json</span>
          </div>
          <p className="persona-bio">{persona.bio}</p>
          <div className="persona-meta">
            <p>
              <strong>Speech:</strong> {persona.speechStyle.summary}
            </p>
            <p>
              <strong>Friends:</strong>{' '}
              {persona.friends.map((f) => `${f.name} (${f.relation})`).join(' · ')}
            </p>
          </div>
        </section>

        {/* Live News & Controls Footer */}
        <section className="panel-card panel-card--subtle">
          <div className="panel-card__header">
            <h3>Chicago News Feed</h3>
            <span className="layer-pill">Live RSS</span>
          </div>
          <p className="muted-copy">
            Source: <span className="mono-inline">{NEWS_SOURCE.name}</span>
          </p>
          <div className="preview-actions">
            <button
              type="button"
              className="secondary-btn"
              onClick={onFetchNews}
              disabled={isFetchingNews}
            >
              {isFetchingNews ? 'Fetching…' : 'Fetch Latest News'}
            </button>
            <button
              type="button"
              className="secondary-btn"
              onClick={onToggleDemoNewsError}
            >
              {newsError ? 'Hide Error Banner' : 'Simulate News Error'}
            </button>
            <button type="button" className="danger-ghost-btn" onClick={onResetAll}>
              Reset Saved State
            </button>
          </div>
        </section>
      </aside>
    </>
  );
}
