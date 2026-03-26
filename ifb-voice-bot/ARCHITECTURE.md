# System Architecture

## Overview
A production-ready Voice AI Bot for IFB Appliances built with Node.js, Twilio, OpenAI GPT-4, and real-time speech processing.

## Architecture Diagram

```
                    ┌─────────────────────────────────────────┐
                    │         PSTN/Incoming Call              │
                    └──────────────────┬──────────────────────┘
                                       │
                    ┌──────────────────▼──────────────────┐
                    │   Twilio Voice Gateway              │
                    │ (Call Routing & Webhook Handler)    │
                    └──────────────────┬──────────────────┘
                                       │
                    ┌──────────────────▼──────────────────┐
                    │   Express.js Server                  │
                    │  (Main Application)                 │
                    └──────────────────┬──────────────────┘
                         ┌─────────────┴────────────────┬─────────────────┐
                         │                              │                 │
        ┌────────────────▼────────────────┐  ┌─────────▼──────────┐  ┌──▼─────────────┐
        │  Call Controller                │  │  LLM Service       │  │ Conversation    │
        │ • handleIncomingCall()          │  │ (OpenAI GPT-4)     │  │ Manager         │
        │ • processSpeechInput()          │  │ • Intent Detection │  │ (Session State) │
        │ • State Management              │  │ • Entity Extract   │  │                 │
        │                                 │  │ • Response Gen     │  │                 │
        └────────────────┬────────────────┘  └────────────────────┘  └────────────────┘
                         │
        ┌────────────────┴────────────────┬─────────────────┬──────────────────┐
        │                                 │                 │                  │
   ┌────▼─────────────┐  ┌──────────────▼───────────┐  ┌───▼──────────────┐ ┌▼───────────────┐
   │ Case Management  │  │ Twilio Voice Service     │  │  Validators      │ │  Logger/Logs   │
   │ • Create Cases   │  │ • TwiML Generation       │  │ • Mobile/Pincode │ │  • bot.log     │
   │ • Track Status   │  │ • SMS Notifications      │  │ • Email          │ │  • error.log   │
   │ • Priority Mgmt  │  │ • Call Management        │  │ • Data Cleaning  │ │                │
   └──────────────────┘  └──────────────────────────┘  └──────────────────┘ └────────────────┘
        │
   ┌────▼─────────────────────────────────────────────────────────┐
   │        External Services                                      │
   │  • Google Speech-to-Text (STT)                               │
   │  • ElevenLabs / Google TTS                                   │
   │  • OpenAI API (GPT-4)                                        │
   │  • Database / Redis (Session Storage)                        │
   │  • SMS Gateway (Notifications)                               │
   └───────────────────────────────────────────────────────────────┘
```

## Data Flow

### Incoming Call Flow
```
1. PSTN Call → Twilio → /voice/webhook (POST)
2. Create Session → Generate Greeting → Return TwiML
3. Collect Speech Input → /voice/process-speech
4. LLM Processing → Extract Intents/Entities
5. Generate Response → Return TwiML with Next Action
6. Repeat steps 3-5 until Case Created
7. Generate Case ID → Send SMS → End Call
```

### Key Services

#### 1. **conversationManager.js**
- Manages session state
- Stores conversation history
- Tracks extracted data
- Handles session lifecycle

#### 2. **llmService.js**
- OpenAI GPT-4 integration
- Intent detection
- Entity extraction
- Response generation
- Multi-turn conversation

#### 3. **twilioVoiceService.js**
- Twilio integration
- TwiML generation
- Call management
- SMS notifications

#### 4. **caseManagementService.js**
- Case creation
- Status tracking
- Priority determination
- Case notes management

#### 5. **callController.js**
- Main orchestration logic
- State machine implementation
- Call flow management

## Conversation States

```
GREETING
    ↓
INTENT_DETECTION
    ↓
CUSTOMER_IDENTIFICATION
    ↓
PRODUCT_SELECTION
    ↓
ISSUE_CAPTURE
    ↓
CONFIRMATION
    ↓
CASE_CREATION
    ↓
CLOSING
```

## Technology Stack

| Component | Technology |
|-----------|-----------|
| **Runtime** | Node.js 18+ |
| **Framework** | Express.js 4.18 |
| **Voice** | Twilio Voice API |
| **AI/LLM** | OpenAI GPT-4 |
| **STT** | Google Cloud Speech-to-Text / Whisper |
| **TTS** | ElevenLabs / Google TTS |
| **Session** | In-memory / Redis |
| **Logging** | Winston |
| **Validation** | Joi |

## API Endpoints

```
POST   /voice/webhook              → Handle incoming call
POST   /voice/process-speech       → Process user input
GET    /conversations/:sessionId   → Get conversation history
GET    /cases/:caseId              → Get case details
GET    /health                     → Health check
```

## Configuration

All configuration is environment-based via `.env` file:

```
PORT=3000
TWILIO_ACCOUNT_SID=...
TWILIO_AUTH_TOKEN=...
OPENAI_API_KEY=...
LOG_LEVEL=info
```

## Error Handling

- Comprehensive try-catch blocks
- Winston logging for all errors
- Graceful fallbacks with user-friendly messages
- Retry logic for transient failures
- Proper HTTP status codes

## Security Considerations

1. **API Keys**: Stored in environment variables
2. **PII Protection**: Phone numbers and pincodes are logged minimally
3. **Input Validation**: All user inputs are sanitized
4. **Timeout Protection**: Built-in timeouts for all external API calls
5. **Rate Limiting**: Can be added at Twilio/Express level

## Scaling Considerations

- Use Redis for distributed session management
- Use MongoDB/PostgreSQL for persistent case storage
- Implement message queues for async processing
- Use load balancers for multiple server instances
- Implement caching for LLM responses
