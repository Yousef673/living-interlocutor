// Hardcoded mock response generator for Milestone 1.
// No LLM API calls are made here — replies reflect Jack's fixed persona and current state layers.

const HARDCODED_REPLIES = [
  {
    text: "Yeah, I hear you. Between the wind rattling the storefront glass and folks asking me if duct tape fixes cast-iron pipes, it's been one of those Chicago mornings. Anyway — pull up a stool. What are you actually working on today?",
    moodAfter: 'amused',
    trustDelta: 2,
    energyDelta: -2,
    storyEvent: 'Chatted over the counter while sorting a fresh box of brass washers.',
  },
  {
    text: "Look, I'm no philosopher, I just sell half-inch copper elbows and keep the Cubs game on low in the back. Dave says I overthink things, Maria just laughs and hands me a taco. Sounds like you've got your hands full too — want the blunt version or the polite version?",
    moodAfter: 'warm',
    trustDelta: 3,
    energyDelta: -1,
    storyEvent: 'Shared a quiet laugh about Dave and Maria between customers.',
  },
  {
    text: "Don't let the weather out there fool you — lake breeze cuts right through a canvas jacket. Tell you what, if half the neighborhood kept up with basic maintenance like they keep up with Cubs standings, I'd be out of business. Keep talking, I'm listening while I oil this vise.",
    moodAfter: 'engaged',
    trustDelta: 2,
    energyDelta: -2,
    storyEvent: 'Oiled the heavy bench vise while keeping an ear on the conversation.',
  },
  {
    text: "Fair enough. Look, I've lived in Chicago forty-five years and owned this counter long enough to know when somebody just needs a straight answer instead of a sales pitch. Take your time — I'm right here behind the register.",
    moodAfter: 'warm',
    trustDelta: 3,
    energyDelta: 1,
    storyEvent: 'Refilled the shop coffee pot and settled in at the counter.',
  },
];

function clamp(num, min, max) {
  return Math.max(min, Math.min(max, num));
}

function getDominantTopic(topicWeights) {
  const labels = {
    chicagoWeather: 'Chicago Weather',
    baseball: 'Baseball',
    shopAndNeighborhood: 'Shop & Neighborhood',
    localNews: 'Local News',
  };
  let bestKey = 'shopAndNeighborhood';
  let bestVal = -1;
  for (const [key, val] of Object.entries(topicWeights)) {
    if (val > bestVal) {
      bestVal = val;
      bestKey = key;
    }
  }
  return { label: labels[bestKey] || bestKey, weight: bestVal };
}

export function generateMockJackReply({ userMessage, persona, mood, memory, adaptation }) {
  const jackReplyCount = memory.conversationLog.filter((m) => m.role === 'jack').length;
  const template = HARDCODED_REPLIES[jackReplyCount % HARDCODED_REPLIES.length];

  const nextTrust = clamp(mood.trust + template.trustDelta, 0, 100);
  const nextEnergy = clamp(mood.energy + template.energyDelta, 0, 100);
  const nextMood = {
    mood: template.moodAfter,
    trust: nextTrust,
    energy: nextEnergy,
  };

  const dominantTopic = getDominantTopic(adaptation.topicWeights);

  let warmthNote = 'Balanced gruff-but-caring tone';
  if (adaptation.styleWarmth >= 70) {
    warmthNote = 'Softened sarcasm, leaned into neighborly warmth';
  } else if (adaptation.styleWarmth <= 35) {
    warmthNote = 'Extra dry, terse, and straightforward';
  }

  let initiativeNote = 'Responds naturally and leaves room for user';
  if (adaptation.initiativeLevel >= 70) {
    initiativeNote = 'Actively steers the conversation with a follow-up prompt';
  } else if (adaptation.initiativeLevel <= 35) {
    initiativeNote = 'Stays laid-back and reactive rather than probing';
  }

  const nextStoryStep = memory.storyProgress.storyStep + 1;
  const userFactSnippet =
    userMessage.trim().length > 0 && memory.userFacts.length < 6
      ? `Mentioned: "${userMessage.trim().slice(0, 64)}${userMessage.trim().length > 64 ? '…' : ''}"`
      : null;

  const reactionMeta = {
    mood: nextMood.mood,
    trust: nextMood.trust,
    energy: nextMood.energy,
    storyStep: nextStoryStep,
    influences: [
      {
        factor: `Mood: ${mood.mood} -> ${nextMood.mood} (Trust ${nextTrust}, Energy ${nextEnergy})`,
        impact: 'Shaped pacing and openness at the counter',
      },
      {
        factor: `Persona: ${persona.speechStyle.summary}`,
        impact: 'Kept response grounded in Chicago shopkeeper voice',
      },
      {
        factor: `Topic Focus: ${dominantTopic.label} (${dominantTopic.weight}%)`,
        impact: 'Weighted shop, weather, and neighborhood references',
      },
      {
        factor: `Style Warmth (${adaptation.styleWarmth}%) & Initiative (${adaptation.initiativeLevel}%)`,
        impact: `${warmthNote}; ${initiativeNote}`,
      },
    ],
  };

  return {
    replyMessage: {
      id: `msg-jack-${Date.now()}`,
      role: 'jack',
      text: template.text,
      timestamp: new Date().toISOString(),
      reactionMeta,
    },
    nextMood,
    nextStoryProgress: {
      storyStep: nextStoryStep,
      pastEvents: [...memory.storyProgress.pastEvents, template.storyEvent].slice(-8),
    },
    newUserFact: userFactSnippet,
  };
}
