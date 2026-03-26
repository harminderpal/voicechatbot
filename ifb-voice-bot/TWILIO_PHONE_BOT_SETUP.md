# Twilio Phone Bot Setup Guide

## Overview
This guide explains how to enable the IFB Voice Bot to accept **actual phone calls** via Twilio. Users can call a real phone number and have voice conversations with the bot.

---

## Prerequisites

1. **Twilio Account** (Free trial available at https://www.twilio.com/try-twilio)
2. **Node.js Server** running on public internet (not localhost)
3. **Domain/Public URL** (for Twilio webhooks)
4. **Environment Variables** configured

---

## Step 1: Create Twilio Account & Get Credentials

### 1.1 Sign Up
- Go to [https://www.twilio.com/try-twilio](https://www.twilio.com/try-twilio)
- Complete signup and verify phone number
- You'll get free credits ($15 trial)

### 1.2 Get Account Credentials
After login, go to **Account → Keys & Credentials**:
- Copy **Account SID** (looks like `ACxxxxxxxxxxxxx`)
- Copy **Auth Token** (looks like a long string)

Store these securely in `.env`:
```
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token_here
```

---

## Step 2: Buy or Rent a Phone Number

### 2.1 Get a Twilio Phone Number
1. In Twilio Console, go to **Phone Numbers → Buy a Number**
2. Select country (India for IFB) and area code
3. Filter by "SMS & Voice capabilities"
4. Buy the number (costs ~$1-2/month, included in trial credits)
5. Copy the phone number (format: `+91XXXXXXXXXX`)

Example: `+919876543210`

### 2.2 Store in .env
```
TWILIO_PHONE_NUMBER=+919876543210
```

---

## Step 3: Deploy Server to Public Internet

### Option A: Use Ngrok (Quick Development)

**Install ngrok**:
```bash
# Download from https://ngrok.com/download
# Or use choco on Windows
choco install ngrok
```

**Start ngrok tunnel**:
```bash
ngrok http 5000
```

Output example:
```
Forwarding  http://abc123.ngrok.io -> http://localhost:5000
```

Save the public URL: `http://abc123.ngrok.io`

### Option B: Deploy to Production (AWS/Heroku/Railway)
See [DEPLOYMENT.md](./DEPLOYMENT.md) for AWS Lambda, Heroku, or Railway setup.

---

## Step 4: Configure Twilio Webhooks

### 4.1 Set Incoming Call Webhook
1. Go to **Phone Numbers → Active Numbers**
2. Click your Twilio number
3. Under "Voice & Fax → Incoming Calls", set:
   - **Webhook URL**: `http://YOUR_PUBLIC_URL/voice/webhook`
   - **HTTP Method**: POST
   - **Fallback URL**: `http://YOUR_PUBLIC_URL/voice/webhook`

Example:
```
https://abc123.ngrok.io/voice/webhook
```

### 4.2 Save Configuration

---

## Step 5: Test the Phone Bot

### Test Incoming Call
1. **Call your Twilio number** from any phone
2. You should hear: "नमस्ते, आईएफबी एप्लायंसेस कस्टमर केयर में आपका स्वागत है।"
3. Follow the IVR prompts:
   - Speak your intent (service/installation/question)
   - Provide name, phone, pincode
   - Describe the issue
   - Confirm details
   - Receive case ID

### If It Doesn't Work
Check:
- ✅ Server running: `npm start` (port 5000)
- ✅ `.env` has correct Twilio credentials
- ✅ Ngrok tunnel active (URL hasn't expired)
- ✅ Webhook URL in Twilio matches your public URL
- ✅ Network allows outbound calls (firewall)

**Debug logs**:
```bash
# Check server logs
tail -f logs/server.log

# Test webhook directly
curl -X POST http://localhost:5000/voice/webhook \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "From=%2B919876543210&To=%2B911234567890&CallSid=CA123"
```

---

## Step 6: Architecture Overview

### Call Flow Diagram
```
┌─────────────┐
│  User Calls │
│ +91XXXXXXXX │
└──────┬──────┘
       │
       ▼
   ┌────────────────────────────────┐
   │   Twilio Receives Call         │
   │   (Incoming VoiceAPI webhook)  │
   └────────────┬───────────────────┘
                │
                ▼
   ┌────────────────────────────────┐
   │   /voice/webhook               │
   │   (callController.js)          │
   │   • Create session             │
   │   • Generate greeting TwiML    │
   └────────────┬───────────────────┘
                │
                ▼
   ┌────────────────────────────────┐
   │   Twilio Gathers Speech        │
   │   (User speaks response)       │
   │   STT: hi-IN language          │
   └────────────┬───────────────────┘
                │
                ▼
   ┌────────────────────────────────┐
   │   /voice/process-speech        │
   │   • Parse user input           │
   │   • Run LLM entity extraction  │
   │   • State machine (7 states)   │
   │   • Generate TwiML response    │
   └────────────┬───────────────────┘
                │
                ▼
   ┌────────────────────────────────┐
   │   Loop: Gather → Process       │
   │   Until case created or error  │
   └────────────┬───────────────────┘
                │
                ▼
   ┌────────────────────────────────┐
   │   Case Created                 │
   │   Send case ID to user         │
   │   Hang up call                 │
   └────────────────────────────────┘
```

### API Endpoints Used
| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/voice/webhook` | POST | **Incoming call handler** — Responds with greeting TwiML |
| `/voice/process-speech` | POST | **Speech processor** — Handles user input, runs LLM, returns response TwiML |
| `/conversations/:sessionId` | GET | Fetch full conversation history (for dashboard) |
| `/cases/:caseId` | GET | Fetch created case details |

---

## Step 7: Production Considerations

### High-Availability Deployment
For production (>100 calls/day):
- **Cost**: ~$0.05-$0.10 per call (Twilio charges)
- **Concurrency**: Use Redis for session storage (not in-memory Map)
- **Monitoring**: Set up CloudWatch/DataDog alerts
- **Failover**: Use multiple Twilio numbers in different regions

### Scaling
```javascript
// Current: In-memory session storage
const sessions = new Map();  // Lost on server restart

// Production: Redis storage
const redis = require('redis');
const client = redis.createClient(process.env.REDIS_URL);
await client.set(`session:${id}`, JSON.stringify(data));
```

### Security
- ✅ Validate Twilio requests (verify authToken)
- ✅ Rate limit: Max 10 calls/min per phone number
- ✅ No PII logging (redact phone numbers in logs)
- ✅ HTTPS only for webhooks

---

## Step 8: Example .env File

```env
# Twilio Configuration
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_full_auth_token_here
TWILIO_PHONE_NUMBER=+919876543210

# OpenAI (for LLM)
OPENAI_API_KEY=sk-proj-xxxxxxxxxxxxx

# Server
PORT=5000
NODE_ENV=development

# Google Cloud (optional, for STT)
GOOGLE_APPLICATION_CREDENTIALS=/path/to/keyfile.json

# ElevenLabs (optional, for premium TTS)
ELEVENLABS_API_KEY=sk_xxxxx

# Redis (production)
REDIS_URL=redis://localhost:6379
```

---

## Step 9: Demo Recording

To create a Loom video demonstrating the phone bot:

1. **Show Setup**:
   - Open Twilio Console
   - Show phone number configured
   - Show webhook URL set

2. **Demo Call**:
   - Call the Twilio number
   - Speak naturally in Hindi/Hinglish
   - Show bot understanding intent, customer ID, product, issue
   - Show case creation & case tracking

3. **Backend Logs**:
   - Show conversation history being logged
   - Show case database entry

---

## Troubleshooting

### Call drops immediately
- Check server is running
- Check ngrok/public URL is active
- Verify `.env` has valid Twilio creds

### Bot doesn't understand speech
- Ensure language is set to `hi-IN` in TwiML
- Check OpenAI API key is valid
- Test with slower/clearer speech

### Webhook timeout
- Webhook must respond within 15 seconds
- Check LLM API response time
- Add logging to see bottlenecks

### "Invalid request" error
- Verify Twilio auth token in .env
- Check webhook payload format

---

## Costs & Estimates

### Twilio Charges
- **Incoming call**: $0.0085/min
- **Outbound call**: $0.013/min
- **Phone number**: $1/month
- **STT (included free)**: Up to 1000 min/month

### Example: 100 calls/month, 3 min avg
- Twilio: (100 × 3 × $0.0085) + $1 = **$3.55/month**
- OpenAI GPT-4: ~$0.50/month
- **Total: ~$4/month** (within free trial credits)

### Scaling to 1000 calls/month
- Twilio: (1000 × 3 × $0.0085) + $1 = **$26/month**
- Infrastructure: $10-50/month (AWS/Railway)
- **Total: $36-76/month**

---

## Next Steps

1. ✅ Create Twilio account
2. ✅ Get credentials and phone number
3. ✅ Deploy server to public internet
4. ✅ Configure webhooks
5. ✅ Test with phone call
6. ✅ Record demo video
7. ✅ Submit assignment

---

## Support

- **Twilio Docs**: [https://www.twilio.com/docs/voice](https://www.twilio.com/docs/voice)
- **TwiML Reference**: [https://www.twilio.com/docs/voice/twiml](https://www.twilio.com/docs/voice/twiml)
- **IFB Bot Issues**: Check `logs/server.log` for detailed errors
