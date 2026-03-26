# Technology Stack — IFB Voice AI Bot

## Why Each Technology Was Chosen

---

### 1. Backend Runtime: **Node.js (Express)**

**Why Node.js?**
- **Event-driven I/O** is ideal for voice bots — every call involves many async operations (STT API, LLM API, TTS API). Node's non-blocking model handles these concurrently without thread overhead.
- **Twilio's official SDK** is Node-first with full TypeScript types.
- **Rapid iteration** — voice bot logic changes frequently during tuning; Node's hot-reload (nodemon) and JSON-everywhere make this fast.
- **Low latency** — Node adds minimal overhead between Twilio webhook and LLM call compared to heavier runtimes like Java/Spring.

**Alternatives considered:**
| Option | Reason not chosen |
|--------|------------------|
| Python (FastAPI) | Slightly better ML ecosystem but adds ~50ms latency per request; Twilio SDK is secondary |
| Go | Excellent performance but verbose; smaller IVR ecosystem |
| Java (Spring Boot) | Production-grade but over-engineered for a bot demo |

---

### 2. Telephony: **Twilio Voice API**

**Why Twilio?**
- **Best-in-class IVR webhooks** — TwiML is battle-tested for exactly this type of conversational IVR.
- **India DID numbers** available — essential for IFB India helpline.
- **Built-in `<Gather input="speech">`** — handles STT initiation with Hindi lang code (`hi-IN`) natively without extra code.
- **Programmable Voice** gives full control: we can inject TTS, handle DTMF, redirect, hang up — all via HTTP responses.
- **SLA of 99.95%** — production-grade reliability.

**Alternatives considered:**
| Option | Reason not chosen |
|--------|------------------|
| Exotel | India-only, good local support, but less developer-friendly SDK |
| Plivo | Similar to Twilio; fewer features for IVR; less community support |
| Asterisk (self-hosted) | Full control but high ops overhead; not suitable for demo |
| AWS Connect | Powerful but requires AWS ecosystem lock-in; complex setup |

---

### 3. Speech-to-Text: **Google Cloud Speech-to-Text**

**Why Google STT?**
- **Best Hindi recognition accuracy** of any commercially available STT — particularly for:
  - Number words: "नौ आठ सात छह…" → "987654…"
  - Hindi proper nouns and city names
  - Code-switching (Hinglish)
- **`hi-IN` language code** with multiple model tiers (Standard, Video/Enhanced)
- **Streaming support** — can start processing before the user finishes speaking for lower latency
- **Word confidence scores** — allows retry logic when recognition confidence is low

**Why not Whisper?**
- OpenAI Whisper (`large-v3`) is excellent for Hindi transcription in general but:
  - No streaming — must wait for full audio
  - Whisper sometimes translates Hindi to English rather than transcribing
  - Number word-to-digit conversion is less reliable than Google's specialized models

**Alternatives considered:**
| Option | Reason not chosen |
|--------|------------------|
| OpenAI Whisper | No real-time streaming; occasional translation artifacts |
| Azure Speech | Good Hindi support but costlier; Google has edge in Indic languages |
| Amazon Transcribe | Limited Hindi quality vs. Google; lacks streaming for hi-IN |
| AssemblyAI | English-first; Hindi support lags |

---

### 4. LLM: **OpenAI GPT-4 / GPT-4o**

**Why GPT-4?**
- **Multilingual by design** — understands Hindi, Hinglish, and mixed input without fine-tuning.
- **Following strict extraction rules** — reliably returns only a 10-digit number when prompted correctly; no hallucinations on structured extraction tasks when temperature=0.2.
- **Function calling / structured output** — can be upgraded to use JSON output mode for entity extraction, eliminating parsing errors.
- **Large context window** — holds full conversation history for coherent multi-turn dialogue.

**Production recommendation — GPT-4o-mini:**
- For structured IVR tasks (intent classification, phone/pincode extraction), GPT-4o-mini performs at parity with GPT-4 at 1/30th the cost.
- System prompts with strict output rules + low temperature (0.1–0.3) make mini sufficient.

**Alternatives considered:**
| Option | Reason not chosen |
|--------|------------------|
| Claude 3.5 Sonnet | Excellent Hindi; comparable quality but no India data residency |
| Gemini 1.5 Flash | Good Hindi support; worth evaluating for cost reduction |
| Llama 3 (self-hosted) | Full control, no cost per token — but requires GPU infra; Hindi quality lags |
| Sarvam AI | India-focused LLM with strong Hindi — excellent alternative for production IFB deployment |

---

### 5. Text-to-Speech: **ElevenLabs (demo) / Google Neural2 (production)**

**Why ElevenLabs for demo?**
- **Most natural Hindi voice quality** available commercially — sounds like a real agent, not a robot.
- Supports multilingual voices that handle Hindi text natively.
- Lowest latency for streaming TTS (~300ms to first audio byte).

**Why Google Neural2 for production?**
- **10× cheaper** than ElevenLabs at scale.
- `hi-IN-Neural2-A` / `hi-IN-Neural2-B` voices are very natural for IVR use (not robotic).
- Direct integration with Google Cloud where STT also runs — simpler billing.

**Alternatives considered:**
| Option | Reason not chosen |
|--------|------------------|
| Amazon Polly | Hindi voice (Aditi) sounds robotic; not suitable for natural conversation |
| Azure TTS | Good Hindi voices (Swara) but higher cost than Google |
| Sarvam AI (Bulbul) | India-specific, excellent Hindi — strong production candidate |
| Microsoft Azure Neural TTS | Good quality but Google has cost/quality edge for Hindi |

---

### 6. Session State: **In-Memory Map (demo) / Redis (production)**

**Why in-memory for demo?**
- Zero infrastructure to set up; instant reset between test runs.
- Sufficient for single-server demo.

**Why Redis for production?**
- Sessions survive server restarts / deploys.
- Enables **horizontal scaling** — multiple Node instances share session state.
- Built-in TTL for automatic session cleanup (1 hour expiry).
- **Redis Pub/Sub** can trigger alerts when sessions escalate.

---

### 7. Frontend: **React (Create React App)**

**Why React?**
- Fast to build a polished demo UI with reusable components.
- Browser-native `SpeechRecognition` API (`hi-IN`) used directly — no additional STT cost for the web demo.
- Browser `SpeechSynthesis` for TTS output — zero cost.
- Easy to extend to a proper admin dashboard.

---

## Architecture Decision Records (ADRs)

### ADR-001: State as In-Memory Map, not Database
**Decision:** Use JavaScript `Map()` for session state.  
**Reason:** Simplest possible implementation for demo. Adding Redis is a one-file change.  
**Trade-off:** Loses state on server restart; acceptable for demo.

### ADR-002: Flat State Machine, not RASA/Botpress
**Decision:** Implement conversation flow as `switch(state)` in the route handler.  
**Reason:** The IFB flow is a linear 7-step IVR. Full dialogue frameworks (RASA, Voiceflow) add complexity without benefit for this structured flow.  
**Trade-off:** Harder to handle deeply nested conversations; acceptable given IVR scope.

### ADR-003: LLM for Entity Extraction, not Regex
**Decision:** Use GPT to extract phone/pincode/name rather than regex.  
**Reason:** Users say numbers in unpredictable ways ("मेरा नंबर नौ आठ…", "+91 9876…", "98-765-43210"). LLM handles all variants. Regex would require dozens of patterns.  
**Trade-off:** Adds ~200–400ms latency per extraction; mitigated by parallel extraction calls.

### ADR-004: Custom Hindi Word-to-Digit Converter as Fallback
**Decision:** Add `hindiToDigits()` utility that runs *before* LLM phone/pincode parsing.  
**Reason:** If STT returns "नौ आठ सात छह पाँच चार तीन दो एक शून्य", this converts it to "9876543210" without an LLM call — faster and cheaper.

### ADR-005: React Proxy + Separate Backend Port
**Decision:** React runs on port 3000, backend on port 5000; `"proxy"` in `package.json` bridges them.  
**Reason:** Standard CRA development pattern. In production: React is served as static files from the same Express server (or CDN), and this config goes away.
