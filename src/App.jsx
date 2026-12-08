import { useEffect, useMemo, useRef, useState } from 'react';
import ChatArea from './components/ChatArea';
import Sidebar from './components/Sidebar';
import { generateJackReply } from './services/geminiService';
import { fetchChicagoNews } from './services/newsService';
import {
  loadAdaptation,
  loadMemory,
  loadMood,
  loadPersona,
  resetAdaptation,
  resetAllDynamicState,
  saveAdaptation,
  saveMemory,
  saveMood,
} from './state/stateManager';

export default function App() {
  const persona = useMemo(() => loadPersona(), []);

  const [mood, setMood] = useState(() => loadMood());
  const [memory, setMemory] = useState(() => loadMemory());
  const [adaptation, setAdaptation] = useState(() => loadAdaptation());
  const [isTyping, setIsTyping] = useState(false);
  const [isFetchingNews, setIsFetchingNews] = useState(false);
  const [newsError, setNewsError] = useState(null);
  const [chatError, setChatError] = useState(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const activeRequestIdRef = useRef(0);

  useEffect(() => {
    saveMood(mood);
  }, [mood]);

  useEffect(() => {
    saveMemory(memory);
  }, [memory]);

  useEffect(() => {
    saveAdaptation(adaptation);
  }, [adaptation]);

  const lastReactionMeta = useMemo(() => {
    for (let i = memory.conversationLog.length - 1; i >= 0; i -= 1) {
      const msg = memory.conversationLog[i];
      if (msg.role === 'jack' && msg.reactionMeta) {
        return msg.reactionMeta;
      }
    }
    return null;
  }, [memory.conversationLog]);

  async function handleSendMessage(text) {
    const requestId = activeRequestIdRef.current + 1;
    activeRequestIdRef.current = requestId;

    setChatError(null);

    const userMessage = {
      id: `msg-user-${Date.now()}`,
      role: 'user',
      text,
      timestamp: new Date().toISOString(),
    };

    const updatedMemoryWithUser = {
      ...memory,
      conversationLog: [...memory.conversationLog, userMessage],
    };

    setMemory(updatedMemoryWithUser);
    setIsTyping(true);

    try {
      const { replyMessage, nextMood, nextStoryProgress, newUserFact } =
        await generateJackReply({
          userMessage: text,
          persona,
          mood,
          memory: updatedMemoryWithUser,
          adaptation,
        });

      if (activeRequestIdRef.current !== requestId) {
        return;
      }

      setMood(nextMood);
      setMemory((prev) => ({
        ...prev,
        conversationLog: [...prev.conversationLog, replyMessage],
        userFacts: newUserFact ? [...prev.userFacts, newUserFact] : prev.userFacts,
        storyProgress: nextStoryProgress,
      }));
    } catch (err) {
      if (activeRequestIdRef.current !== requestId) {
        return;
      }
      setChatError(
        err instanceof Error
          ? err.message
          : 'Failed to generate a reply from Gemini.'
      );
    } finally {
      if (activeRequestIdRef.current === requestId) {
        setIsTyping(false);
      }
    }
  }

  async function handleFetchNews() {
    if (isFetchingNews) return;
    setNewsError(null);
    setIsFetchingNews(true);

    try {
      const items = await fetchChicagoNews(3);
      const fetchedAt = new Date().toISOString();

      const newsMessages = items.map((item) => ({
        id: item.id,
        role: 'news',
        title: item.title,
        summary: item.description,
        pubDate: item.pubDate,
        sourceName: item.sourceName,
        sourceUrl: item.link,
        timestamp: fetchedAt,
      }));

      const headlineSummary = items.map((item) => item.title).join('; ');
      const newsEventText = `Glanced at Axios Chicago headlines: ${headlineSummary.slice(0, 120)}${
        headlineSummary.length > 120 ? '…' : ''
      }`;

      setMemory((prev) => {
        const withoutOldNews = prev.conversationLog.filter((msg) => msg.role !== 'news');
        const lastEvent = prev.storyProgress.pastEvents[prev.storyProgress.pastEvents.length - 1];
        const nextPastEvents =
          lastEvent === newsEventText
            ? prev.storyProgress.pastEvents
            : [...prev.storyProgress.pastEvents, newsEventText].slice(-8);

        return {
          ...prev,
          conversationLog: [...withoutOldNews, ...newsMessages],
          recentNews: items,
          storyProgress: {
            ...prev.storyProgress,
            pastEvents: nextPastEvents,
          },
        };
      });
    } catch {
      setNewsError('Failed to fetch news. You can still chat with Jack.');
    } finally {
      setIsFetchingNews(false);
    }
  }

  function handleUpdateTopicWeight(key, value) {
    setAdaptation((prev) => ({
      ...prev,
      topicWeights: {
        ...prev.topicWeights,
        [key]: value,
      },
    }));
  }

  function handleUpdateAdaptationField(field, value) {
    setAdaptation((prev) => ({
      ...prev,
      [field]: value,
    }));
  }

  function handleResetAdaptation() {
    const fresh = resetAdaptation();
    setAdaptation(fresh);
  }

  function handleToggleDemoNewsError() {
    setNewsError((prev) =>
      prev ? null : 'Failed to fetch news. You can still chat with Jack.'
    );
  }

  function handleResetAll() {
    activeRequestIdRef.current += 1;
    setIsTyping(false);
    setChatError(null);
    const fresh = resetAllDynamicState();
    setMood(fresh.mood);
    setMemory(fresh.memory);
    setAdaptation(fresh.adaptation);
    setNewsError(null);
  }

  return (
    <div className="app-layout">
      <ChatArea
        persona={persona}
        mood={mood}
        messages={memory.conversationLog}
        isTyping={isTyping}
        isFetchingNews={isFetchingNews}
        newsError={newsError}
        chatError={chatError}
        onDismissNewsError={() => setNewsError(null)}
        onDismissChatError={() => setChatError(null)}
        onFetchNews={handleFetchNews}
        onSendMessage={handleSendMessage}
        onOpenSidebar={() => setIsSidebarOpen(true)}
      />

      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        persona={persona}
        mood={mood}
        memory={memory}
        adaptation={adaptation}
        lastReactionMeta={lastReactionMeta}
        newsError={newsError}
        isFetchingNews={isFetchingNews}
        onUpdateTopicWeight={handleUpdateTopicWeight}
        onUpdateAdaptationField={handleUpdateAdaptationField}
        onResetAdaptation={handleResetAdaptation}
        onToggleDemoNewsError={handleToggleDemoNewsError}
        onFetchNews={handleFetchNews}
        onResetAll={handleResetAll}
      />
    </div>
  );
}
