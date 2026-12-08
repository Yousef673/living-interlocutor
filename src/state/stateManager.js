import personaData from './persona.json';
import initialMoodData from './mood.json';
import initialMemoryData from './memory.json';

const STORAGE_KEYS = {
  mood: 'living_interlocutor.mood.v1',
  memory: 'living_interlocutor.memory.v1',
  adaptation: 'living_interlocutor.adaptation.v1',
};

export const DEFAULT_ADAPTATION = {
  topicWeights: {
    chicagoWeather: 60,
    baseball: 55,
    shopAndNeighborhood: 70,
    localNews: 50,
  },
  initiativeLevel: 50,
  styleWarmth: 55,
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function safeReadStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return clone(fallback);
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : clone(fallback);
  } catch {
    return clone(fallback);
  }
}

function safeWriteStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private browsing errors cleanly
  }
}

// Layer 1: Persona (strictly immutable, never persisted or modified)
export function loadPersona() {
  return Object.freeze(clone(personaData));
}

// Layer 2: Mood (dynamic emotional & energy state)
export function loadMood() {
  const stored = safeReadStorage(STORAGE_KEYS.mood, initialMoodData);
  return {
    mood: typeof stored.mood === 'string' ? stored.mood : initialMoodData.mood,
    trust: typeof stored.trust === 'number' ? stored.trust : initialMoodData.trust,
    energy: typeof stored.energy === 'number' ? stored.energy : initialMoodData.energy,
  };
}

export function saveMood(moodState) {
  safeWriteStorage(STORAGE_KEYS.mood, moodState);
  return moodState;
}

export function resetMood() {
  const fresh = clone(initialMoodData);
  saveMood(fresh);
  return fresh;
}

function deduplicateNewsInLog(log) {
  const seenNews = new Set();
  const dedupedReverse = [];

  for (let i = log.length - 1; i >= 0; i -= 1) {
    const entry = log[i];
    if (entry?.role === 'news') {
      const key = `${(entry.title || '').toLowerCase()}::${(entry.sourceUrl || '').toLowerCase()}`;
      if (seenNews.has(key)) continue;
      seenNews.add(key);
    }
    dedupedReverse.push(entry);
  }

  return dedupedReverse.reverse();
}

// Layer 3: Memory (conversation log, user facts, story progress)
export function loadMemory() {
  const stored = safeReadStorage(STORAGE_KEYS.memory, initialMemoryData);
  const rawLog = Array.isArray(stored.conversationLog)
    ? stored.conversationLog
    : clone(initialMemoryData.conversationLog);

  return {
    conversationLog: deduplicateNewsInLog(rawLog),
    userFacts: Array.isArray(stored.userFacts)
      ? stored.userFacts
      : clone(initialMemoryData.userFacts),
    recentNews: Array.isArray(stored.recentNews)
      ? stored.recentNews
      : clone(initialMemoryData.recentNews),
    storyProgress:
      stored.storyProgress && typeof stored.storyProgress === 'object'
        ? {
            storyStep:
              typeof stored.storyProgress.storyStep === 'number'
                ? stored.storyProgress.storyStep
                : initialMemoryData.storyProgress.storyStep,
            pastEvents: Array.isArray(stored.storyProgress.pastEvents)
              ? stored.storyProgress.pastEvents
              : clone(initialMemoryData.storyProgress.pastEvents),
          }
        : clone(initialMemoryData.storyProgress),
  };
}

export function saveMemory(memoryState) {
  safeWriteStorage(STORAGE_KEYS.memory, memoryState);
  return memoryState;
}

export function resetMemory() {
  const fresh = clone(initialMemoryData);
  saveMemory(fresh);
  return fresh;
}

// Adaptation parameters (slider controls for conversational tuning)
export function loadAdaptation() {
  const stored = safeReadStorage(STORAGE_KEYS.adaptation, DEFAULT_ADAPTATION);
  return {
    topicWeights: {
      chicagoWeather:
        typeof stored.topicWeights?.chicagoWeather === 'number'
          ? stored.topicWeights.chicagoWeather
          : DEFAULT_ADAPTATION.topicWeights.chicagoWeather,
      baseball:
        typeof stored.topicWeights?.baseball === 'number'
          ? stored.topicWeights.baseball
          : DEFAULT_ADAPTATION.topicWeights.baseball,
      shopAndNeighborhood:
        typeof stored.topicWeights?.shopAndNeighborhood === 'number'
          ? stored.topicWeights.shopAndNeighborhood
          : DEFAULT_ADAPTATION.topicWeights.shopAndNeighborhood,
      localNews:
        typeof stored.topicWeights?.localNews === 'number'
          ? stored.topicWeights.localNews
          : DEFAULT_ADAPTATION.topicWeights.localNews,
    },
    initiativeLevel:
      typeof stored.initiativeLevel === 'number'
        ? stored.initiativeLevel
        : DEFAULT_ADAPTATION.initiativeLevel,
    styleWarmth:
      typeof stored.styleWarmth === 'number'
        ? stored.styleWarmth
        : DEFAULT_ADAPTATION.styleWarmth,
  };
}

export function saveAdaptation(adaptationState) {
  safeWriteStorage(STORAGE_KEYS.adaptation, adaptationState);
  return adaptationState;
}

export function resetAdaptation() {
  const fresh = clone(DEFAULT_ADAPTATION);
  saveAdaptation(fresh);
  return fresh;
}

export function resetAllDynamicState() {
  return {
    mood: resetMood(),
    memory: resetMemory(),
    adaptation: resetAdaptation(),
  };
}
