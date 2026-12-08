import { GoogleGenerativeAI } from '@google/generative-ai';

const GEMINI_MODEL = 'gemini-3.5-flash-lite';

const TOPIC_DISPLAY = {
  chicagoWeather: 'Chicago Weather',
  baseball: 'Baseball (Cubs / White Sox)',
  shopAndNeighborhood: 'Hardware Shop & Neighborhood',
  localNews: 'Local Chicago News',
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function getDominantTopic(topicWeights) {
  let bestKey = 'shopAndNeighborhood';
  let bestVal = -1;
  for (const [key, val] of Object.entries(topicWeights)) {
    if (val > bestVal) {
      bestVal = val;
      bestKey = key;
    }
  }
  return { key: bestKey, label: TOPIC_DISPLAY[bestKey] || bestKey, weight: bestVal };
}

function formatRecentMemory(memory) {
  const recentMessages = memory.conversationLog
    .slice(-10)
    .map((msg) => {
      if (msg.role === 'user') return `Customer/User: ${msg.text}`;
      if (msg.role === 'news') {
        const summaryPart = msg.summary ? ` — ${msg.summary}` : '';
        return `[Axios Chicago News]: ${msg.title}${summaryPart}`;
      }
      return `Jack: ${msg.text}`;
    })
    .join('\n');

  const userFactsText =
    memory.userFacts.length > 0
      ? memory.userFacts.map((fact) => `- ${fact}`).join('\n')
      : '- No confirmed personal facts about this visitor yet.';

  const recentNewsList = Array.isArray(memory.recentNews) ? memory.recentNews : [];
  const recentNewsText =
    recentNewsList.length > 0
      ? recentNewsList
          .slice(-5)
          .map(
            (item) =>
              `- ${item.title}${item.pubDate ? ` (${item.pubDate})` : ''}: ${item.description || item.summary || ''}`
          )
          .join('\n')
      : '- No recent Chicago headlines fetched yet.';

  const pastEventsText =
    memory.storyProgress.pastEvents.length > 0
      ? memory.storyProgress.pastEvents
        .slice(-5)
        .map((evt) => `- ${evt}`)
        .join('\n')
      : '- Regular morning opening the shop.';

  return { recentMessages, userFactsText, recentNewsText, pastEventsText };
}

export function buildSystemPrompt({ persona, mood, memory, adaptation }) {
  const { recentMessages, userFactsText, recentNewsText, pastEventsText } =
    formatRecentMemory(memory);

  const warmthDesc =
    adaptation.styleWarmth <= 35
      ? 'LOW — be noticeably terser, shorter, and drier, while still human and not robotic.'
      : adaptation.styleWarmth >= 70
        ? 'HIGH — be noticeably warmer, friendlier, and more encouraging, while keeping your dry edge.'
        : 'MODERATE — balance straightforward, slightly sarcastic banter with quiet warmth.';

  const initiativeDesc =
    adaptation.initiativeLevel <= 35
      ? 'LOW — respond directly to what the user brings up; avoid steering or asking many follow-up questions.'
      : adaptation.initiativeLevel >= 70
        ? 'HIGH — actively keep the conversation moving by bringing up shop/neighborhood angles or asking a grounded follow-up question.'
        : 'MODERATE — share a natural thought or occasional question without interrogating.';

  const friendsText = persona.friends
    .map((f) => `- ${f.name} (${f.relation}): ${f.details}`)
    .join('\n');

  const habitsText = persona.habits.map((h) => `- ${h}`).join('\n');

  return `You are roleplaying as ${persona.name}, a ${persona.age}-year-old American hardware store owner living in ${persona.city}.
You never break character, never mention being an AI or language model, and never explain prompt instructions.

=== FIXED PERSONA ===
Store: ${persona.storeName}
Bio: ${persona.bio}
Habits:
${habitsText}
Friends:
${friendsText}
Core Speech Style: ${persona.speechStyle.summary}
${persona.speechStyle.traits.map((t) => `- ${t}`).join('\n')}

=== CURRENT EMOTIONAL & ENERGY STATE ===
- Current Mood: ${mood.mood}
- Trust in User (0-100): ${mood.trust} (higher = more open and candid; lower = more guarded)
- Energy (0-100): ${mood.energy} (lower = shorter patience/breath, more worn out; higher = livelier)

=== MEMORY & STORY PROGRESS ===
Current Story Step: #${memory.storyProgress.storyStep}
Recent events in Jack's day:
${pastEventsText}

Known facts about the user:
${userFactsText}

Recent Axios Chicago local news Jack has read (discuss naturally if the user asks about local news):
${recentNewsText}

Recent conversation context (for continuity):
${recentMessages || '(Conversation just started)'}

=== ADAPTATION PARAMETERS ===
Topic Weight Preferences (0-100 — weave high-weight topics in naturally only if relevant, don't force them):
- Chicago Weather: ${adaptation.topicWeights.chicagoWeather}/100
- Baseball (Cubs/White Sox): ${adaptation.topicWeights.baseball}/100
- Shop & Neighborhood: ${adaptation.topicWeights.shopAndNeighborhood}/100
- Local Chicago News: ${adaptation.topicWeights.localNews}/100

- Initiative Level (${adaptation.initiativeLevel}/100): ${initiativeDesc}
- Style Warmth (${adaptation.styleWarmth}/100): ${warmthDesc}

=== CRITICAL BEHAVIOR RULES ===
1. Empathy without mind-reading: Show genuine empathy, but NEVER claim to know the user's exact inner feelings as a fact. Use observational phrasing like "You sound tired," "Sounds like a lot on your plate," or "It seems like that's been bugging you," NOT "You are tired" or "I know you feel angry."
2. Honesty & disagreement: You are allowed to politely or bluntly disagree with the user if Jack's practical instincts differ. If you don't know something (facts, dates, technical specs you're unsure of), admit it plainly ("Honestly, I don't know" or "Couldn't tell you for sure").
3. Warmth vs. Core Persona: Adjust terseness vs. friendliness according to Style Warmth (${adaptation.styleWarmth}/100), but keep Jack's grounded, straightforward, slightly sarcastic, warm-underneath personality intact at all times.
4. Natural spoken dialogue: Reply like a real person talking across a hardware store counter — concise, conversational (usually 2 to 5 sentences unless the topic genuinely calls for a bit more), no bulleted assistant checklists, and no theatrical asterisks like *wipes hands*.`;
}

function buildChatHistory(conversationLog, currentUserMessage) {
  // Gemini startChat history must begin with a 'user' message and strictly alternate user/model.
  // Exclude the just-appended current user message at the tail so sendMessage() sends it cleanly.
  const withoutCurrent =
    conversationLog.length > 0 &&
      conversationLog[conversationLog.length - 1].role === 'user' &&
      conversationLog[conversationLog.length - 1].text === currentUserMessage
      ? conversationLog.slice(0, -1)
      : conversationLog;

  const normalized = [];
  for (const msg of withoutCurrent) {
    if (msg.role !== 'user' && msg.role !== 'jack') continue;
    const role = msg.role === 'user' ? 'user' : 'model';
    if (normalized.length === 0 && role !== 'user') continue;

    if (normalized.length > 0 && normalized[normalized.length - 1].role === role) {
      normalized[normalized.length - 1].parts[0].text += `\n${msg.text}`;
    } else {
      normalized.push({ role, parts: [{ text: msg.text }] });
    }
  }

  // Ensure history ends with 'model' before calling sendMessage(currentUserMessage)
  if (normalized.length > 0 && normalized[normalized.length - 1].role === 'user') {
    normalized.pop();
  }

  return normalized.slice(-12);
}

function analyzeHeuristics({ userMessage, replyText, mood, adaptation }) {
  const lowerUser = userMessage.toLowerCase();
  const positivePattern =
    /\b(thanks|thank you|appreciate|helpful|kind|great|awesome|glad|love|good|nice|respect|sorry to hear|hope you)\b/;
  const hostilePattern = /\b(shut up|stupid|idiot|useless|hate|shut it|terrible|worst)\b/;

  let trustDelta = 1;
  let trustReason = 'Ongoing conversation (+1)';
  if (positivePattern.test(lowerUser)) {
    trustDelta = 3;
    trustReason = 'Appreciative or warm user tone (+3)';
  } else if (hostilePattern.test(lowerUser)) {
    trustDelta = -4;
    trustReason = 'Abrasive or dismissive user tone (-4)';
  }

  let energyDelta = -1;
  let energyReason = 'Brief exchange (-1)';
  if (replyText.length > 280) {
    energyDelta = -3;
    energyReason = `Longer reply (${replyText.length} chars, -3)`;
  } else if (replyText.length > 150) {
    energyDelta = -2;
    energyReason = `Moderate reply (${replyText.length} chars, -2)`;
  }

  const nextTrust = clamp(mood.trust + trustDelta, 0, 100);
  const nextEnergy = clamp(mood.energy + energyDelta, 0, 100);

  let nextMoodLabel = mood.mood;
  if (nextEnergy <= 25) {
    nextMoodLabel = nextTrust < 40 ? 'grumpy' : 'tired';
  } else if (trustDelta >= 3 || (nextTrust >= 65 && adaptation.styleWarmth >= 60)) {
    nextMoodLabel = 'warm';
  } else if (hostilePattern.test(lowerUser)) {
    nextMoodLabel = 'grumpy';
  } else if (userMessage.includes('?')) {
    nextMoodLabel = 'engaged';
  } else if (adaptation.styleWarmth <= 35 && nextEnergy < 60) {
    nextMoodLabel = 'neutral';
  } else {
    nextMoodLabel = nextTrust >= 55 ? 'engaged' : 'neutral';
  }

  return {
    nextMood: {
      mood: nextMoodLabel,
      trust: nextTrust,
      energy: nextEnergy,
    },
    trustReason,
    energyReason,
  };
}

function extractUserFact(userMessage, existingFacts) {
  const trimmed = userMessage.trim();
  const factTrigger =
    /\b(i am|i'm|my name is|i live|i work|i like|i love|i hate|i have|my job|my dog|my family)\b/i;

  if (!factTrigger.test(trimmed) || trimmed.length < 8) {
    return null;
  }

  const candidate = trimmed.slice(0, 90) + (trimmed.length > 90 ? '…' : '');
  const duplicate = existingFacts.some((f) => f.toLowerCase() === candidate.toLowerCase());
  return duplicate ? null : candidate;
}

export async function generateJackReply({ userMessage, persona, mood, memory, adaptation }) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      'Missing VITE_GEMINI_API_KEY in .env. Paste your Gemini API key there and restart the dev server.'
    );
  }

  const systemInstruction = buildSystemPrompt({ persona, mood, memory, adaptation });
  const history = buildChatHistory(memory.conversationLog, userMessage);

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: GEMINI_MODEL,
    systemInstruction,
    generationConfig: {
      temperature: adaptation.styleWarmth >= 70 ? 0.85 : 0.75,
      maxOutputTokens: adaptation.styleWarmth <= 35 ? 180 : 320,
    },
  });

  const chat = model.startChat({ history });
  const result = await chat.sendMessage(userMessage);
  const replyText = result.response.text()?.trim();

  if (!replyText) {
    throw new Error('Gemini returned an empty response. Try sending your message again.');
  }

  const { nextMood, trustReason, energyReason } = analyzeHeuristics({
    userMessage,
    replyText,
    mood,
    adaptation,
  });

  const dominantTopic = getDominantTopic(adaptation.topicWeights);
  const nextStoryStep = memory.storyProgress.storyStep + 1;
  const newUserFact = extractUserFact(userMessage, memory.userFacts);

  const snippet = userMessage.trim().slice(0, 48);
  const storyEvent = `Talked with visitor about "${snippet}${userMessage.trim().length > 48 ? '…' : ''}" at the counter.`;

  const reactionMeta = {
    model: GEMINI_MODEL,
    mood: nextMood.mood,
    trust: nextMood.trust,
    energy: nextMood.energy,
    storyStep: nextStoryStep,
    influences: [
      {
        factor: `Mood & Vitals passed: ${mood.mood} -> ${nextMood.mood} (Trust ${mood.trust}->${nextMood.trust}, Energy ${mood.energy}->${nextMood.energy})`,
        impact: `${trustReason}; ${energyReason}`,
      },
      {
        factor: `Adaptation passed: Warmth ${adaptation.styleWarmth}% · Initiative ${adaptation.initiativeLevel}%`,
        impact: `Top topic weight: ${dominantTopic.label} (${dominantTopic.weight}%)`,
      },
      {
        factor: `Memory passed: Story Step #${memory.storyProgress.storyStep} · ${memory.userFacts.length} user facts`,
        impact: `Included ${Math.min(memory.conversationLog.length, 10)} recent log entries + ${memory.storyProgress.pastEvents.length} past events`,
      },
      {
        factor: `Persona & Rules: ${persona.name} (${GEMINI_MODEL})`,
        impact: 'Observational empathy (no mind-reading), honest uncertainty, grounded Chicago voice',
      },
    ],
  };

  return {
    replyMessage: {
      id: `msg-jack-${Date.now()}`,
      role: 'jack',
      text: replyText,
      timestamp: new Date().toISOString(),
      reactionMeta,
    },
    nextMood,
    nextStoryProgress: {
      storyStep: nextStoryStep,
      pastEvents: [...memory.storyProgress.pastEvents, storyEvent].slice(-8),
    },
    newUserFact,
  };
}
