# Cost Analysis — IFB Voice AI Bot (Per-Minute Breakdown)

## Assumptions

| Parameter | Value |
|-----------|-------|
| Average call duration | **4 minutes** |
| Avg. turns per call | 10 user + 10 bot turns |
| Avg. user speech per turn | 5 seconds (STT billable) |
| Avg. bot response length | 80 characters → ~5 seconds TTS |
| LLM calls per turn | 2 (intent/entity extraction + response) |
| Avg. tokens per LLM call | 300 input + 100 output |
| Scale | 10,000 calls / month |

---

## Component Cost Breakdown

### 1. Telephony — Twilio Voice API

| Item | Rate | Usage per call | Cost per call |
|------|------|----------------|---------------|
| Inbound call minute | $0.0085 / min | 4 min | $0.034 |
| Outbound media (TTS playback) | included | — | — |

**Per minute:** $0.0085  
**Per call (4 min):** $0.034  
**Monthly @ 10k calls:** **$340**

---

### 2. Speech-to-Text (STT) — Google Cloud Speech-to-Text

Google charges per **15-second increment**, billed at $0.006 per 15 seconds for standard model.

Hindi (`hi-IN`) uses the **Video model** for better quality: **$0.012 per 15 seconds**

| Item | Rate | Usage per call | Cost per call |
|------|------|----------------|---------------|
| 10 turns × 5s each = 50s STT | $0.012 / 15 sec | 4 × 15-sec chunks | $0.048 |

**Per minute:** ~$0.012  
**Per call (4 min):** $0.048  
**Monthly @ 10k calls:** **$480**

> **Alternative — OpenAI Whisper API:** $0.006 / min → $0.024 / call → **$240 / month** (cheaper but slightly lower Hindi accuracy on numbers vs. Google)

---

### 3. LLM — OpenAI GPT-4o

GPT-4o pricing (as of 2024): **$5 per 1M input tokens**, **$15 per 1M output tokens**

| Item | Tokens/call | Cost |
|------|-------------|------|
| 20 LLM calls × 300 input tokens | 6,000 input | $0.030 |
| 20 LLM calls × 100 output tokens | 2,000 output | $0.030 |
| **Total per call** | | **$0.060** |

**Per minute:** $0.015  
**Per call (4 min):** $0.060  
**Monthly @ 10k calls:** **$600**

> **GPT-4o-mini alternative:** $0.15 / 1M input, $0.60 / 1M output → **$0.002 / call → $20 / month** (recommended for production at scale after quality validation)

---

### 4. Text-to-Speech (TTS) — ElevenLabs

ElevenLabs Turbo v2.5 (multilingual Hindi):

| Item | Rate | Usage per call | Cost per call |
|------|------|----------------|---------------|
| 10 bot turns × 80 chars = 800 chars | $0.18 per 1,000 chars | 800 chars | $0.144 |

**Per minute:** $0.036  
**Per call (4 min):** $0.144  
**Monthly @ 10k calls:** **$1,440**

> **Google TTS alternative:** WaveNet Hindi — $16 per 1M characters → **$0.013 / call → $130 / month** (much cheaper, slightly less natural)

---

## Total Cost Summary

### Option A — Premium Stack (Twilio + Google STT + GPT-4o + ElevenLabs)

| Component | Per Call | Per Min | Monthly (10k calls) |
|-----------|----------|---------|---------------------|
| Twilio Voice | $0.034 | $0.0085 | $340 |
| Google STT (hi-IN) | $0.048 | $0.012 | $480 |
| OpenAI GPT-4o | $0.060 | $0.015 | $600 |
| ElevenLabs TTS | $0.144 | $0.036 | $1,440 |
| **Total** | **$0.286** | **$0.0715** | **$2,860** |

**Cost per minute: $0.07**

---

### Option B — Cost-Optimised Stack (Twilio + Whisper + GPT-4o-mini + Google TTS)

| Component | Per Call | Per Min | Monthly (10k calls) |
|-----------|----------|---------|---------------------|
| Twilio Voice | $0.034 | $0.0085 | $340 |
| Whisper STT | $0.024 | $0.006 | $240 |
| GPT-4o-mini | $0.002 | $0.0005 | $20 |
| Google WaveNet TTS | $0.013 | $0.0033 | $130 |
| **Total** | **$0.073** | **$0.018** | **$730** |

**Cost per minute: $0.018**

---

## Cost vs. Human Agent Comparison

| Channel | Cost per call | Notes |
|---------|--------------|-------|
| Human agent (India) | ~₹30–60 (~$0.36–$0.72) | Including salary, infra, training |
| AI Bot — Option A | $0.286 | Premium quality |
| AI Bot — Option B | $0.073 | Cost-optimised |

The AI bot is **5–10× cheaper** per call than a human agent.

---

## Scaling Economics

At 100,000 calls/month:
- Volume discounts apply for Twilio, OpenAI, Google
- Estimated savings: 20–30% on API costs
- Fixed server costs (Node.js on AWS): ~$100/month regardless of volume

---

## Recommendation

For **production at IFB scale:**
- Use **Twilio** (reliable, India PoP, good SLA)
- Use **Google STT** (best Hindi+numbers accuracy)
- Use **GPT-4o-mini** (sufficient for structured IVR, 30× cheaper than GPT-4o)
- Use **Google WaveNet / Neural2** Hindi TTS (~₹1.1 per 1,000 chars, very natural)

**Recommended blended cost: ~$0.08–$0.12 per call / ~$0.02–$0.03 per minute**
