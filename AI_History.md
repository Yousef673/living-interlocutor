# AI Work History

**Tool used:** Antigravity IDE (Gemini model integration)
**Project:** Living Interlocutor (Jack Miller, Chicago Hardware Store Owner)

Below is the chronological log of the prompts used to direct the AI and build the project. The AI's full code outputs are omitted for readability, but the prompts demonstrate the architecture, logic, and iteration process.

---

### Step 1: Initial Scaffolding and UI
**My Prompt:**
> Build a React project called "Living Interlocutor" (Живой собеседник).
> 
> TECH STACK: React + Vite, state persisted to localStorage, no backend, plain CSS or Tailwind.
> 
> CHARACTER: Create an American hardware store owner named Jack Miller, 45 years old, living in Chicago, USA. Habits: complains about Chicago weather, watches baseball, fixes things in his shop. Friends: Maria (neighbor, runs a taco stand), Dave (retired police officer, plays cards with Jack every Friday). Speech style: straightforward, slightly sarcastic, warm underneath.
> 
> THREE-LAYER STATE MODEL: persona.json (fixed traits), mood.json (dynamic state), memory.json (conversation log + user facts + story progress).
> 
> UI REQUIREMENTS: Chat area with distinct message types (user, Jack, news). Sidebar with mood, trust, energy, story step, adaptation sliders, "Why did he react this way?" panel, and reset button. Waiting and error states. Responsive.
> 
> WHAT TO BUILD FIRST: Scaffold, state files, UI layout, mock a hardcoded reply. Do NOT integrate LLM or news yet.

**AI Result:** The AI successfully scaffolded the Vite + React project, created the three JSON state files, and built the full UI layout with a hardcoded mock reply generator.

---

### Step 2: LLM Integration (The Brain)
**My Prompt:**
> Now, let's replace the hardcoded mock replies with real LLM generation using the Google Gemini API.
> 
> 1. Install `@google/generative-ai` and set up `.env` with `VITE_GEMINI_API_KEY`.
> 2. Create `geminiService.js` to generate Jack's reply.
> 3. Construct a robust System Prompt that includes Persona, Mood, Trust, Energy, Memory, and Adaptation parameters.
> 4. CRITICAL: Jack must have empathy but NOT claim to know the user's feelings. He can disagree and must admit if he doesn't know something.
> 5. Keep the existing `reactionMeta` logic so the "Why" panel still populates.

**AI Result:** The AI integrated the Gemini SDK. It encountered a `[404]` error because the default model (`gemini-2.5-flash`) was deprecated. We quickly fixed this by instructing the AI to switch to the new `gemini-3.5-flash-lite` model.

---

### Step 3: Real News Integration (RSS)
**My Prompt:**
> Now let's implement the real News integration using the Axios Chicago Local RSS feed.
> 
> 1. Install Axios and create a `newsService.js`.
> 2. Fetch `https://api.axios.com/feed/audience/chicago` via the AllOrigins CORS proxy (`https://api.allorigins.win/raw?url=...`).
> 3. Parse the XML using `DOMParser` and extract the top 3 items.
> 4. Display them as distinct "News Cards" with clickable source links.
> 5. Add a "News" button to trigger the fetch, and inject the headlines into Jack's memory.
> 6. Error Handling: If the fetch fails, show a red error banner ("News service unavailable. Chat is still online.") and DO NOT lose the chat history.

**AI Result:** The AI built the RSS parser, the news cards, and the error boundary. I tested the error state by disconnecting my Wi-Fi and clicking "Simulate News Error" — the chat remained fully functional and the error banner appeared correctly.

---

### Step 4: Polish and Animations
**My Prompt:**
> The app looks great, but I want to make the UI feel more alive and premium to impress reviewers. Let's add visual and animation upgrades using `framer-motion`:
> 
> 1. DYNAMIC MOOD AVATAR: Replace the initials with a custom SVG portrait of Jack whose brows, eyes, and mouth change based on his mood (engaged, warm, amused, irritable). Add smooth fade/scale transitions.
> 2. TYPING INDICATOR: Replace the basic text with a staggered bouncing three-dots animation.
> 3. SLIDER FEEDBACK: Add animated text under the sliders that explains what the current value means (e.g., "Currently: Extra dry and terse").
> 4. MESSAGE ENTRY: Make new messages slide up slightly and fade in.
> 5. MOOD CHANGE PULSE: Briefly flash a colored glow around the "Current Mood State" box when the mood changes.

**AI Result:** The AI successfully layered `framer-motion` over the existing logic. It created the SVG avatar, added the CSS keyframes for the typing indicator, and implemented the UI micro-interactions without breaking the core state management.

---

### Step 5: Final Bug Fixes & Resiliency Testing
**My Prompt:**
> There is a small UI bug. When I send a message, sometimes it doesn't appear immediately, or duplicate user messages get skipped. Please review the `sendMessage` function to ensure the user message is appended to the UI state and saved to memory BEFORE calling the Gemini API.
> Also, ensure the news cards don't duplicate in the UI when fetching new news.

**AI Result:** The AI fixed the async state closure bug in the `sendMessage` function and ensured the news array is properly cleared before appending new items. The app is now fully stable, handles external API failures gracefully, and retains chat history via localStorage.