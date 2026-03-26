# Quick Start: Phone Bot in 5 Minutes

## What You're Getting
✅ **Web Chat Bot** - Already working at `http://localhost:3000/chat`  
✅ **Phone Calling Bot** - Setup with Twilio (new!)  
✅ **Both share same backend** - 7-state conversation machine

---

## Quick Setup (TL;DR)

### 1. Get Twilio Account (2 min)
```bash
# Visit: https://www.twilio.com/try-twilio
# Create account → Verify phone → Get free $15 credits
```

### 2. Get Phone Number (1 min)
```bash
# In Twilio Console:
# Phone Numbers → Buy a Number → Select India → Buy
# Copy the number: +91XXXXXXXXXX
```

### 3. Update .env
```bash
cp .env.example .env
# Edit .env:
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_token
TWILIO_PHONE_NUMBER=+919876543210
```

### 4. Public URL (1 min)
```bash
# Install: choco install ngrok
ngrok http 5000
# Copy URL: https://abc123.ngrok.io
```

### 5. Configure Webhook (1 min)
```bash
# Twilio Console → Phone Numbers → Your Number
# Set Incoming Call Webhook:
# https://abc123.ngrok.io/voice/webhook  (POST)
```

### 6. Test
```bash
# Start server: npm start
# Call your Twilio number from any phone
# You should hear: "नमस्ते, आईएफबी एप्लायंसेस कस्टमर केयर..."
```

---

## Two Interfaces (Same Bot)

### 🌐 Web Chat (Browser)
- **URL**: `http://localhost:3000/chat`
- **Input**: Typing + Voice (microphone icon)
- **Output**: Text + TTS (speaker icon in sidebar)
- **Demo Mode**: Works offline without API keys

### 📞 Phone Calling
- **Number**: Your Twilio phone number
- **Input**: Caller speaks into phone
- **Output**: Bot speaks back (IVR)
- **Requires**: Twilio + OpenAI + ngrok

---

## Behind the Scenes

Both interfaces use the **same 7-state machine**:

```
GREETING → INTENT_DETECTION → CUSTOMER_ID → PRODUCT → ISSUE+DATE → CONFIRMATION → CASE_CREATION
```

### State Details
| State | Bot Asks | User Provides |
|-------|----------|---------------|
| GREETING | Welcome | - (implicit) |
| INTENT | Help type? | Service/Install/Question |
| CUSTOMER_ID | Name/Mobile/Pincode | Full details |
| PRODUCT | Which appliance? | Washing machine, etc |
| ISSUE+DATE | Problem description? | Issue + purchase date |
| CONFIRMATION | All details correct? | Yes/No |
| CASE_CREATION | - | Case ID generated |

### Conversation Flow
```javascript
User speaks: "मेरी वॉशिंग मशीन काम नहीं कर रही है"
     ↓
STT converts to: "meri washing machine kaam nahi kar rahi hai"
     ↓
Bot sends to OpenAI GPT-4
     ↓
LLM extracts: intent=service_request, issue=washing_machine_not_working
     ↓
Bot advances state and responds: "धन्यवाद। आप किस उत्पाद की सहायता चाहते हैं?"
```

---

## API Endpoints

### Web Chat (Express JSON)
```
POST /api/chat/start
  Body: { phoneNumber: "9876543210" }
  Response: { sessionId, reply, state }

POST /api/chat/message  
  Body: { sessionId, message: "नमस्ते" }
  Response: { reply, state, caseId, extractedData }

GET /cases/:caseId
  Response: { caseData, summary }
```

### Phone Calling (Twilio TwiML XML)
```
POST /voice/webhook
  Twilio sends: { From, To, CallSid }
  Response: TwiML greeting + Gather

POST /voice/process-speech
  Twilio sends: { SpeechResult, CallSid }
  Response: TwiML with bot reply + next Gather
```

---

## Common Issues & Fixes

| Issue | Solution |
|-------|----------|
| ❌ Call drops immediately | Check ngrok is running: `ngrok http 5000` |
| ❌ Server crashes on call | Check `.env` has valid Twilio credentials |
| ❌ "Can't find session" | Session expires after 30 min (by design) |
| ❌ Bot says "same thing twice" | ✅ FIXED! Updated `awaitingDate` logic |
| ❌ Doesn't understand Hindi | Use slow/clear speech, or use web demo mode |

---

## Demo Script (for Loom video)

### 30-second demo
```
1. Show Twilio Console (phone # configured)
2. Start server: npm start
3. Call the number
4. Say: "मुझे वॉशिंग मशीन की सर्विस चाहिए"
5. Say: "राज शर्मा"
6. Say: "नौ आठ सात छह पाँच चार तीन दो एक शून्य" (9876543210)
7. Say: "पिन कोड - एक दो तीन चार पाँच छह" (123456)
8. Say: "यह काम नहीं कर रहा है"
9. Say: "2022"
10. Say: "हाँ सब ठीक है"
11. Receive: "आपका केस नंबर: IFB-..." (show in dashboard)
```

### 5-minute demo (detailed)
1. **Setup overview** (30 sec) - Show .env, Twilio dashboard
2. **Incoming call** (2 min) - Call from phone, natural conversation
3. **Case lookup** (1 min) - Show case created in Case Tracker (`/track`)
4. **Backend logs** (1 min) - Show conversation history in server logs
5. **Comparison** (30 sec) - Show same conversation via web chat

---

## What's Changed (This Update)

✅ **Fixed repeating text bug**
- Issue: Bot asked "When was it purchased?" twice
- Cause: `awaitingDate` flag wasn't being checked
- Fix: Now properly tracks when waiting for date vs. full issue

✅ **Full Twilio Phone Integration**
- Added `TWILIO_PHONE_BOT_SETUP.md` with step-by-step guide
- Enhanced callController with proper date handling
- Updated server.js issue capture to check `awaitingDate` flag

✅ **Both web + phone share same logic**
- Web chat uses `/api/chat/message` endpoint
- Phone calls use `/voice/process-speech` endpoint
- Both run same 7-state machine

---

## Next Steps

1. **Create Twilio account** (free $15 credits)
2. **Get phone number** (~$1, included in credits)
3. **Deploy to public URL** (ngrok or Heroku)
4. **Configure webhook** (5 minutes)
5. **Test call** (should work immediately)
6. **Record Loom video** (5-10 minutes)

---

## Files to Review

- 📄 [TWILIO_PHONE_BOT_SETUP.md](./TWILIO_PHONE_BOT_SETUP.md) - Detailed setup guide
- 🔧 [server.js](./server.js) - Web chat API routes  
- 📞 [callController.js](./controllers/callController.js) - Phone call handlers
- 🤖 [conversationManager.js](./services/conversationManager.js) - Session state
- 📚 [ARCHITECTURE.md](./ARCHITECTURE.md) - Full system design

---

## Costs

- **Twilio**: $0-1 (trial credits cover both)
- **OpenAI**: $0.01-0.05 per call
- **Hosting**: Free (ngrok) or $5-10/month (Railway)
- **Total**: ~$5-15/month at scale

---

## Support

See [TWILIO_PHONE_BOT_SETUP.md](./TWILIO_PHONE_BOT_SETUP.md) for detailed troubleshooting.
