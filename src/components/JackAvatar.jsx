import { AnimatePresence, motion } from 'framer-motion';

const MOOD_ACCENTS = {
  neutral: '#c2562d',
  engaged: '#2563eb',
  warm: '#2d7a4f',
  amused: '#d97706',
  tired: '#7c3aed',
  irritable: '#b91c1c',
  grumpy: '#b91c1c',
};

function normalizeMood(mood) {
  const value = (mood || 'neutral').toLowerCase().trim();
  if (value === 'grumpy' || value === 'irritable' || value === 'annoyed') {
    return 'irritable';
  }
  if (value === 'engaged' || value === 'warm' || value === 'amused' || value === 'tired') {
    return value;
  }
  return 'neutral';
}

function FaceExpression({ moodKey }) {
  switch (moodKey) {
    case 'engaged':
      return (
        <g>
          {/* Slightly raised eyebrows */}
          <path d="M18 22 Q22 19 26 21" stroke="#3b2f2f" strokeWidth="2.1" strokeLinecap="round" fill="none" />
          <path d="M38 21 Q42 19 46 22" stroke="#3b2f2f" strokeWidth="2.1" strokeLinecap="round" fill="none" />
          {/* Alert eyes looking forward */}
          <circle cx="22.5" cy="27.5" r="2.7" fill="#1e242b" />
          <circle cx="41.5" cy="27.5" r="2.7" fill="#1e242b" />
          <circle cx="23.3" cy="26.7" r="0.8" fill="#ffffff" />
          <circle cx="42.3" cy="26.7" r="0.8" fill="#ffffff" />
          {/* Attentive slight smile */}
          <path d="M26 40 Q32 42 38 40" stroke="#4a2c24" strokeWidth="2.1" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'warm':
      return (
        <g>
          {/* Relaxed gentle brows */}
          <path d="M18 23 Q22.5 21 26.5 22.5" stroke="#3b2f2f" strokeWidth="2" strokeLinecap="round" fill="none" />
          <path d="M37.5 22.5 Q41.5 21 46 23" stroke="#3b2f2f" strokeWidth="2" strokeLinecap="round" fill="none" />
          {/* Soft warm eyes */}
          <circle cx="22.5" cy="28" r="2.4" fill="#1e242b" />
          <circle cx="41.5" cy="28" r="2.4" fill="#1e242b" />
          <circle cx="23.2" cy="27.2" r="0.7" fill="#ffffff" />
          <circle cx="42.2" cy="27.2" r="0.7" fill="#ffffff" />
          {/* Subtle small smile */}
          <path d="M24.5 39 Q32 45 39.5 39" stroke="#4a2c24" strokeWidth="2.3" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'amused':
      return (
        <g>
          {/* Left brow relaxed, right brow cocked */}
          <path d="M18 23.5 Q22 22.5 26 23.5" stroke="#3b2f2f" strokeWidth="2" strokeLinecap="round" fill="none" />
          <path d="M37.5 21.5 Q42 18.5 46.5 21.5" stroke="#3b2f2f" strokeWidth="2.1" strokeLinecap="round" fill="none" />
          {/* Happy crinkled eyes */}
          <path d="M19.5 28 Q22.5 25.5 25.5 28" stroke="#1e242b" strokeWidth="2.3" strokeLinecap="round" fill="none" />
          <circle cx="41.5" cy="28" r="2.4" fill="#1e242b" />
          <circle cx="42.2" cy="27.2" r="0.7" fill="#ffffff" />
          {/* Smirk */}
          <path d="M25 40 Q33 43.5 40.5 37.5" stroke="#4a2c24" strokeWidth="2.3" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'irritable':
      return (
        <g>
          {/* Furrowed inward-angled brows */}
          <path d="M17.5 21.5 L26.5 24.5" stroke="#3b2f2f" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <path d="M46.5 21.5 L37.5 24.5" stroke="#3b2f2f" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          {/* Narrowed eyes */}
          <ellipse cx="22.5" cy="28.5" rx="2.6" ry="1.8" fill="#1e242b" />
          <ellipse cx="41.5" cy="28.5" rx="2.6" ry="1.8" fill="#1e242b" />
          {/* Slight frown */}
          <path d="M25.5 42 Q32 38.5 38.5 42" stroke="#4a2c24" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'tired':
      return (
        <g>
          {/* Low relaxed brows */}
          <path d="M18 24.5 L26 24" stroke="#3b2f2f" strokeWidth="1.9" strokeLinecap="round" fill="none" />
          <path d="M38 24 L46 24.5" stroke="#3b2f2f" strokeWidth="1.9" strokeLinecap="round" fill="none" />
          {/* Heavy-lidded eyes */}
          <path d="M19.5 28.5 Q22.5 30.2 25.5 28.5" stroke="#1e242b" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          <path d="M38.5 28.5 Q41.5 30.2 44.5 28.5" stroke="#1e242b" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          {/* Small flat mouth */}
          <path d="M27.5 40.5 L36.5 40.5" stroke="#4a2c24" strokeWidth="2" strokeLinecap="round" fill="none" />
        </g>
      );

    default:
      return (
        <g>
          {/* Straight steady brows */}
          <path d="M18 23 L26 23" stroke="#3b2f2f" strokeWidth="2" strokeLinecap="round" fill="none" />
          <path d="M38 23 L46 23" stroke="#3b2f2f" strokeWidth="2" strokeLinecap="round" fill="none" />
          {/* Steady eyes */}
          <circle cx="22.5" cy="28" r="2.3" fill="#1e242b" />
          <circle cx="41.5" cy="28" r="2.3" fill="#1e242b" />
          <circle cx="23.2" cy="27.2" r="0.7" fill="#ffffff" />
          <circle cx="42.2" cy="27.2" r="0.7" fill="#ffffff" />
          {/* Calm straight mouth */}
          <path d="M26 40.2 Q32 40.8 38 40.2" stroke="#4a2c24" strokeWidth="2.1" strokeLinecap="round" fill="none" />
        </g>
      );
  }
}

export default function JackAvatar({ mood = 'neutral', size = 'md' }) {
  const moodKey = normalizeMood(mood);
  const accent = MOOD_ACCENTS[moodKey] || MOOD_ACCENTS.neutral;

  return (
    <motion.div
      className={`jack-avatar jack-avatar--${size}`}
      style={{ borderColor: accent }}
      title={`Jack (${moodKey})`}
      aria-label={`Jack Miller avatar (${moodKey} mood)`}
      animate={{ borderColor: accent }}
      transition={{ duration: 0.35 }}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.svg
          key={moodKey}
          viewBox="0 0 64 64"
          className="jack-avatar__svg"
          initial={{ opacity: 0, scale: 0.86 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.86 }}
          transition={{ duration: 0.24, ease: 'easeOut' }}
        >
          {/* Workshop backdrop */}
          <rect width="64" height="64" rx="10" fill="#252d38" />
          {/* Collar / flannel shoulders */}
          <path d="M10 64 C12 52 21 49 32 49 C43 49 52 52 54 64 Z" fill="#8f3d21" />
          <path d="M24 49 L32 57 L40 49" fill="#e6dfd1" />
          {/* Face */}
          <rect x="15" y="13" width="34" height="36" rx="15" fill="#f1c7a5" />
          {/* Subtle salt-and-pepper hair & hardware cap brim */}
          <path d="M14 20 C15 10 23 7 32 7 C41 7 49 10 50 20 L48 17 C42 14 22 14 16 17 Z" fill="#4b5563" />
          <path d="M12 17 Q32 11 52 17 L49 20 Q32 15 15 20 Z" fill="#334155" />
          {/* Subtle stubble shadow */}
          <path
            d="M17 34 C17 44 23 48 32 48 C41 48 47 44 47 34 C44 37 39 36 32 36 C25 36 20 37 17 34 Z"
            fill="rgba(75, 62, 56, 0.14)"
          />
          {/* Nose */}
          <path d="M32 29 L30.5 34.5 L33.5 35" stroke="#c8926e" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          {/* Mood-driven expression */}
          <FaceExpression moodKey={moodKey} />
        </motion.svg>
      </AnimatePresence>
    </motion.div>
  );
}
