# IFB Voice Bot - README

Production-ready Voice AI Bot for IFB Appliances Customer Care with real-time speech processing in Hindi and Hinglish support.

## Quick Start

### Prerequisites
- Node.js 18+
- Twilio account with Voice API enabled
- OpenAI API key (GPT-4)
- Google Cloud credentials (for STT)
- ElevenLabs API key (for TTS)

### Installation

```bash
# Clone repository
git clone <repo-url>
cd ifb-voice-bot

# Install dependencies
npm install

# Setup environment
cp .env.example .env
# Edit .env with your API keys
```

### Running the Server

```bash
# Development mode
npm run dev

# Production mode
npm start

# View logs
npm run logs
```

Server will start at `http://localhost:3000`

## Features

✅ **Natural Hindi Conversation**
- Real conversational Hindi (देवनागरी लिपि)
- Hinglish support
- Natural language understanding

✅ **Intelligent Intent Detection**
- Service requests
- Installation requests
- General inquiries
- Warranty queries
- Billing inquiries

✅ **Structured Information Collection**
- Mobile number (10 digits, STRICT validation)
- Customer name
- Pincode (6 digits, STRICT validation)
- Product selection
- Issue description

✅ **Complete Call Flow**
- Greeting & welcome
- Intent detection
- Customer identification
- Product selection
- Issue capture
- Confirmation
- Case creation with ID
- Automatic acknowledgement

✅ **Robust Error Handling**
- Graceful fallback for unclear inputs
- Retry logic (up to 3 times)
- Timeout management
- Network error handling

✅ **Production Ready**
- Winston logging (rotating logs)
- Session management
- Case tracking
- Priority determination
- Comprehensive error handling

## API Documentation

### POST /voice/webhook
Handle incoming Twilio calls
```json
{
  "From": "+919876543210",
  "To": "+1234567890",
  "CallSid": "CAxxxxxxxxxxxxxxx"
}
```

### POST /voice/process-speech
Process user speech input
```json
{
  "CallSid": "CAxxxxxxxxxxxxxxx",
  "SpeechResult": "मेरी वॉशिंग मशीन काम नहीं कर रही",
  "sessionId": "uuid-here"
}
```

### GET /conversations/:sessionId
Get conversation history
```json
{
  "sessionId": "uuid-here",
  "conversationHistory": [
    {
      "timestamp": "2024-01-01T10:30:00Z",
      "role": "user",
      "message": "नमस्ते"
    }
  ]
}
```

### GET /cases/:caseId
Get case details
```json
{
  "caseData": {
    "caseId": "IFB-1704067234-A3F8K2P1",
    "customerData": { ... },
    "productInfo": { ... },
    "metadata": { ... }
  },
  "summary": "..."
}
```

### GET /health
Health check
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T10:30:00Z"
}
```

## Configuration

### Environment Variables

```env
# Server
PORT=3000
NODE_ENV=development

# Twilio
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=xxxxxxxxxxxxxx
TWILIO_PHONE_NUMBER=+1234567890
TWILIO_API_KEY=SKxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_API_SECRET=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_TWIML_APP_SID=APxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# OpenAI
OPENAI_API_KEY=sk-xxxxxxxx
OPENAI_MODEL=gpt-4

# Google Cloud (Speech-to-Text)
GOOGLE_APPLICATION_CREDENTIALS=./config/google-credentials.json

# ElevenLabs (Text-to-Speech)
ELEVEN_LABS_API_KEY=xxxxx

# Redis (Session/Cache)
REDIS_HOST=localhost
REDIS_PORT=6379

# Logging
LOG_LEVEL=info

# Bot
BOT_LANGUAGE=hi
BOT_NAME=आईएफबी सहायक
```

## Project Structure

```
ifb-voice-bot/
├── config/
│   ├── constants.js          # App constants
│   └── google-credentials.json
├── controllers/
│   └── callController.js      # Main call handling logic
├── services/
│   ├── conversationManager.js # Session state management
│   ├── llmService.js          # OpenAI integration
│   ├── caseManagementService.js
│   └── twilioVoiceService.js  # Twilio integration
├── middleware/
│   ├── logger.js              # Winston logging
│   └── errorHandler.js        # Error handling
├── prompts/
│   └── systemPrompts.js       # LLM prompts
├── utils/
│   └── validators.js          # Input validation
├── logs/                      # Application logs
├── server.js                  # Main server file
├── package.json
├── .env.example
├── ARCHITECTURE.md            # System design
└── CONVERSATION_FLOWS.md      # Example flows
```

## Key Services

### ConversationManager
- Creates and manages sessions
- Stores conversation history
- Tracks extracted data
- Manages state transitions

### LLMService
- OpenAI GPT-4 integration
- Intent detection & extraction
- Entity extraction (name, phone, pincode, product, issue)
- Context-aware response generation

### CaseManagementService
- Case creation with unique ID generation
- Status tracking
- Priority determination
- Case notes management

### TwilioVoiceService
- TwiML generation for IVR flows
- Speech capture setup
- Call management
- SMS notifications

## Validation Rules

| Field | Rule |
|-------|------|
| Mobile Number | Exactly 10 digits |
| Pincode | Exactly 6 digits |
| Customer Name | Non-empty, no special chars |
| Product | Must match predefined list |
| Issue | Max 1000 characters |

## Conversation Flow Diagram

```
START
  ↓
GREETING (Bot introduces itself)
  ↓
INTENT_DETECTION (Understand what user wants)
  ↓
CUSTOMER_IDENTIFICATION (Collect name, phone, pincode)
  ↓
PRODUCT_SELECTION (Which appliance?)
  ↓
ISSUE_CAPTURE (What's the problem?)
  ↓
CONFIRMATION (Verify all details)
  ↓
CASE_CREATION (Generate case ID & send SMS)
  ↓
CLOSING (Thank you & goodbye)
  ↓
END
```

## Logging

### Log Files
- `/logs/bot.log` - All application logs
- `/logs/error.log` - Error logs only

### Log Levels
- `error` - Critical errors
- `warn` - Warnings
- `info` - General information
- `debug` - Detailed debugging

### Sample Log Entry
```json
{
  "timestamp": "2024-01-01T10:30:00Z",
  "level": "info",
  "service": "ifb-voice-bot",
  "message": "Session created",
  "sessionId": "uuid-here",
  "phoneNumber": "+919876543210"
}
```

## Error Handling

The bot handles:
- ✓ Unclear/invalid inputs → Ask for clarification
- ✓ Timeouts → Retry up to 3 times
- ✓ API failures → Graceful fallback
- ✓ Invalid numbers → Re-prompt with validation
- ✓ Network issues → Reconnect logic

## GDPR & Privacy

- Minimal logging of PII
- Session data purged after 1 hour
- No permanent storage of conversation history
- Encrypted transmission of sensitive data
- Compliance with data protection regulations

## Performance Optimization

- Session pooling
- LLM response caching
- Connection pooling for APIs
- Efficient message routing
- Timeout management

## Testing

```bash
# Run unit tests
npm test

# Run integration tests
npm test -- --integration

# Test specific functionality
npm test -- callController
```

## Deployment

### Environment Setup
1. Set up Twilio webhook to point to `/voice/webhook`
2. Configure environment variables
3. Set up database/Redis
4. Enable logging and monitoring

### Docker
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY . .
RUN npm install
EXPOSE 3000
CMD ["npm", "start"]
```

## Monitoring & Analytics

- Request/response times tracked
- Error rates monitored
- Session duration analysis
- Case priority distribution
- Conversation quality metrics

## Support & Troubleshooting

### Check Logs
```bash
npm run logs  # Real-time logs
tail -f logs/error.log  # Error logs only
```

### Common Issues

**Issue**: Twilio webhook not receiving calls
- **Solution**: Check webhook URL configuration in Twilio console

**Issue**: LLM API timeout
- **Solution**: Increase timeout in `.env`, check API quota

**Issue**: Speech not recognized
- **Solution**: Check audio quality, mic setup, language setting

## Future Enhancements

- [ ] Multi-language support (English, Tamil, Telugu, etc.)
- [ ] Live agent handoff capability
- [ ] Callback scheduling
- [ ] Integration with CRM systems
- [ ] Advanced analytics dashboard
- [ ] Session recording & audit trail
- [ ] A/B testing for conversation flows
- [ ] SMS-based IVR fallback

## License

© 2024 IFB Appliances. All rights reserved.

## Contact

For issues and support:
- Email: dev-support@ifb.com
- Documentation: See ARCHITECTURE.md & CONVERSATION_FLOWS.md
