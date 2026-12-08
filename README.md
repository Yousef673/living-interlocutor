# Living Interlocutor - Jack Miller, Chicago Hardware Store Owner

**Living Interlocutor** (*Живой собеседник*) is a client-side React + Vite conversational character prototype featuring **Jack Miller**, a 45-year-old third-generation hardware store owner in Chicago, USA.

Instead of a stateless chatbot, Jack operates on a strict **three-layer state model** (fixed persona, dynamic emotional/energy state, and persistent memory/story progression) paired with live **Google Gemini** generation, tunable **adaptation sliders**, a **"Why did he react this way?"** transparency panel, and live **Axios Chicago** local news integration.

---

## Tech Stack

- **Frontend:** React 19 + Vite 6
- **Styling:** Plain CSS (`src/styles/app.css`) with responsive desktop sidebar / mobile drawer layout
- **LLM Integration:** `@google/generative-ai` (`Gemini`)
- **News Fetching:** `axios` + browser `DOMParser`
- **Persistence:** Browser `localStorage` (JSON state layers)

---

## Running Locally

### Prerequisites
- **Node.js** (v18+ recommended; verified with Node v22.20.0)
- A **Google Gemini API key**

### Setup & Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Create a `.env` file in the project root** and add your Gemini API key:
   ```env
   VITE_GEMINI_API_KEY=your_gemini_api_key_here
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open the local URL printed by Vite (typically `http://localhost:5173/`).

4. **Build for production (optional):**
   ```bash
   npm run build
   ```

---

## Architecture: Three-Layer State Model

All character state is kept strictly separated across three layers in `src/state/` and managed by `src/state/stateManager.js`:

1. **`src/state/persona.json` — Fixed Traits (Immutable)**
   - Loaded as a frozen object (`Object.freeze`) and never modified or saved to `localStorage`.
   - Defines Jack Miller's age (`45`), store (`Miller's Hardware & Supply`), city (`Chicago, USA`), bio, habits (complaining about Chicago weather, watching Cubs/White Sox baseball, fixing things in his shop), friends (**Maria**, neighbor running a taco stand; **Dave**, retired police officer and Friday card partner), and speech style (*straightforward, slightly sarcastic, warm underneath*).

2. **`src/state/mood.json` — Dynamic Emotional & Energy State**
   - Initialized as `{ "mood": "neutral", "trust": 50, "energy": 70 }`.
   - Updated after each Gemini reply via lightweight heuristics in `src/services/geminiService.js`:
     - **Energy** decreases slightly based on reply length (`-1` to `-3`).
     - **Trust** increases on warm/appreciative user messages (`+3`), decreases on hostile phrasing (`-4`), or ticks up slightly (`+1`) during normal conversation.
     - **Mood label** transitions across `neutral`, `engaged`, `warm`, `tired`, and `grumpy` based on updated trust, energy, and conversational cues.

3. **`src/state/memory.json` — Conversation History, User Facts & Story Progress**
   - **`conversationLog`**: Ordered messages from the user (`role: "user"`), Jack (`role: "jack"` with `reactionMeta`), and local news cards (`role: "news"`).
   - **`userFacts`**: Simple facts captured from user statements (e.g., `"I live..."`, `"I work..."`, `"I like..."`).
   - **`recentNews`**: Latest fetched Axios Chicago articles so Jack can reference them in conversation.
   - **`storyProgress`**: Current `storyStep` counter (incremented each turn) and `pastEvents` log (up to the 8 most recent shop/conversation events).

### Project Structure

```text
src/
├── config/
│   └── newsSource.js         # Axios Chicago RSS URL & AllOrigins proxy config
├── components/
│   ├── ChatArea.jsx          # Chat feed (user, Jack, news cards), error banners, composer
│   └── Sidebar.jsx           # Mood meters, story step, adaptation sliders, "Why" panel
├── services/
│   ├── geminiService.js      # System prompt builder, Gemini chat call, heuristics
│   ├── newsService.js        # Axios RSS fetch, DOMParser XML parsing, deduplication
│   └── mockJackReply.js      # Legacy Milestone 1 mock responder (unused in live mode)
├── state/
│   ├── persona.json          # Layer 1: fixed character traits
│   ├── mood.json             # Layer 2: initial mood, trust, energy
│   ├── memory.json           # Layer 3: initial log, userFacts, recentNews, storyProgress
│   └── stateManager.js       # localStorage load / save / reset & news deduplication
├── styles/
│   └── app.css               # Responsive layout & component styling
├── App.jsx                   # Top-level state orchestration
└── main.jsx                  # React entry point
```

---

## Adaptation Signals

The sidebar exposes real-time **Adaptation Controls** (stored separately from the three core character layers) that directly shape the system prompt and generation config sent to Gemini in `buildSystemPrompt`:

- **Topic Weights (`0–100%`):**
  - *Chicago Weather*, *Baseball (Cubs / Sox)*, *Shop & Neighborhood*, and *Local Chicago News*.
  - Instructs the model which topics Jack tends to weave in when naturally relevant, without forcing them unnaturally.
- **Initiative Level (`0–100%`):**
  - **Low (`<= 35%`):** Laid-back and reactive; avoids steering or asking probing questions.
  - **Moderate (`36–69%`):** Natural counter banter with occasional follow-ups.
  - **High (`>= 70%`):** Actively drives conversation with shop/neighborhood angles or grounded follow-up questions.
- **Style Warmth (`0–100%`):**
  - **Low (`<= 35%`):** Noticeably terser, drier, and capped to shorter output (`maxOutputTokens: 180`).
  - **Moderate (`36–69%`):** Balanced sarcasm and quiet warmth (`maxOutputTokens: 320`).
  - **High (`>= 70%`):** Warmer, friendlier, and slightly higher sampling temperature (`0.85` vs `0.75`) while keeping Jack's core personality intact.

Every reply records a `reactionMeta` snapshot rendered in the **"Why did he react this way?"** panel, showing the exact mood/trust/energy changes, slider values, memory counts, and active behavioral rules (observational empathy without mind-reading, honest uncertainty, and willingness to disagree) used to generate that turn.

---

## State Persistence & Reset

- **Automatic Persistence:** Changes to `mood`, `memory`, and `adaptation` are automatically saved to browser `localStorage` under separate keys:
  - `living_interlocutor.mood.v1`
  - `living_interlocutor.memory.v1`
  - `living_interlocutor.adaptation.v1`
- **`Reset` (Adaptation Controls):** Resets only the Topic Weights, Initiative Level, and Style Warmth sliders back to `DEFAULT_ADAPTATION` without touching chat history or mood.
- **`Reset Saved State` (Sidebar Footer):** Calls `resetAllDynamicState()` to restore `mood`, `memory` (including `conversationLog`, `userFacts`, `recentNews`, and `storyStep`), and `adaptation` to their initial defaults. `persona.json` remains fixed at all times.

---

## News Integration

- **Source:** Axios Chicago Local RSS feed (`https://api.axios.com/feed/audience/chicago`, no API key required).
- **CORS Handling:** Because browsers block direct cross-origin requests to `api.axios.com`, `src/services/newsService.js` fetches the RSS XML via the AllOrigins proxy (`https://api.allorigins.win/raw?url=https://api.axios.com/feed/audience/chicago`). In local Vite development, if `allorigins.win` times out or returns a `5xx` error, `newsService.js` falls back to Vite's `/api/chicago-rss` proxy configured in `vite.config.js`.
- **Parsing & Deduplication:** Parses the XML with `DOMParser`, extracts the top 3 unique `<item>` entries (`title`, `link`, `pubDate`, and HTML-stripped `description`), and replaces any existing news cards in `conversationLog` so headlines never duplicate in the UI.
- **Memory Injection:** Fetched stories are saved to `memory.recentNews` and `storyProgress.pastEvents` and injected into Jack's system prompt so you can ask him about them.
- **Error Handling & Simulation:** If fetching fails (offline, proxy down, or invalid XML) — or when you click **`Simulate News Error`** in the sidebar — the app displays a dismissible red banner (`"Failed to fetch news. You can still chat with Jack."`) while keeping all saved chat history intact and the chat fully functional.

---

## Known Limitations

- **Client-Side API Key:** Because this is a pure frontend Vite app with no backend, `VITE_GEMINI_API_KEY` is bundled/exposed in browser requests. Do not deploy publicly with a private key without moving LLM calls behind a backend proxy.
- **LLM Hallucinations:** Even with explicit prompt rules instructing Jack to admit when he doesn't know something, generative models can occasionally invent details or drift slightly in tone.
- **Free CORS Proxy Reliability:** `api.allorigins.win` is a free public proxy that can rate-limit requests or return intermittent `520`/`522` timeouts on large RSS payloads (~885 KB). The Vite dev proxy fallback (`/api/chicago-rss`) mitigates this locally during `npm run dev`, but a static production host without a backend relies on the public CORS proxy.
- **Heuristic State Updates:** Trust, energy, mood transitions, and user fact extraction currently use deterministic keyword/length heuristics rather than a dedicated classifier call, so subtle emotional nuance may not always shift state as expected.
- **Browser-Only Persistence:** State lives in local browser `localStorage`; clearing site data or switching browsers/devices starts a fresh session.

---

## AI Work History

For the full chronological log of prompts, architectural decisions, and AI iterations used to build this project, please see the [AI_HISTORY.md](./AI_HISTORY.md) file in the root of this repository.

**Milestone Summary:**

* **Milestone 1:** Project scaffold (React + Vite), 3-layer JSON state model (`persona.json`, `mood.json`, `memory.json`), `stateManager.js`, responsive UI layout, and mock replies.
* **Milestone 2:** Integrated `@google/generative-ai`, `.env` key configuration, full state-aware system prompt, heuristic state updates, and live `reactionMeta` explanations.
* **Milestone 3:** Integrated Axios Chicago RSS feed (`axios` + `DOMParser`), CORS proxy + dev fallback, news card deduplication, memory injection, and resilient news error banner / simulation.
* **Milestone 4:** UI Polish, Framer Motion animations (dynamic mood SVG avatar, bouncing typing indicator, message slide-in), and final documentation.
