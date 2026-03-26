# ChatBot Assignment

This repository contains two related applications:

- `chatbot`: React web app (customer UI and case tracker)
- `ifb-voice-bot`: Node.js voice bot backend (Twilio + LLM workflow)

Together, they provide a full IFB support-assistant experience across web chat and voice-driven conversation flows.

## Repository Layout

```text
ChatBotAssignment/
├── chatbot/            # Frontend (Create React App)
└── ifb-voice-bot/      # Backend voice bot service
```

## Tech Stack

### Frontend (`chatbot`)
- React 19
- React Router
- Twilio Voice SDK
- Testing Library + Jest (via react-scripts)

### Backend (`ifb-voice-bot`)
- Node.js + Express
- OpenAI SDK
- Twilio API
- Redis (session/cache support)
- Joi validation
- Winston logging
- Jest + Supertest

## Prerequisites

- Node.js 18+
- npm 9+
- (Backend) API credentials for services you plan to use:
  - Twilio
  - OpenAI
  - Google Cloud Speech-to-Text (if enabled)
  - ElevenLabs TTS (if enabled)
  - Redis (optional, based on runtime configuration)

## Quick Start (Run Both Apps Locally)

1. Install frontend dependencies:

```bash
cd chatbot
npm install
```

2. Install backend dependencies:

```bash
cd ../ifb-voice-bot
npm install
```

3. Configure backend environment variables:

- Create `ifb-voice-bot/.env`
- Add the variables required by your backend integration (Twilio, OpenAI, etc.)

4. Start backend (port 5000 recommended for local full-stack run):

```bash
cd ifb-voice-bot
npm run dev
```

5. In a new terminal, start frontend:

```bash
cd chatbot
npm start
```

6. Open the app:

- Frontend: http://localhost:3000
- Backend health check: http://localhost:5000/health

## Why Backend Port 5000?

The frontend in `chatbot/package.json` uses this proxy:

```json
"proxy": "http://localhost:5000"
```

Running backend on 5000 allows frontend API calls to work without CORS/proxy changes.

## Scripts

### Frontend (`chatbot`)

- `npm start`: Run development server
- `npm test`: Run tests
- `npm run build`: Build production bundle

### Backend (`ifb-voice-bot`)

- `npm run dev`: Run with nodemon
- `npm start`: Run with node
- `npm test`: Run test suite
- `npm run logs`: Tail runtime logs

## Important Documents

See backend docs for architecture and operational details:

- `ifb-voice-bot/ARCHITECTURE.md`
- `ifb-voice-bot/CONVERSATION_FLOWS.md`
- `ifb-voice-bot/CONTINUOUS_VOICE_CHAT.md`
- `ifb-voice-bot/TWILIO_PHONE_BOT_SETUP.md`
- `ifb-voice-bot/DEPLOYMENT.md`

## Testing

Frontend:

```bash
cd chatbot
npm test
```

Backend:

```bash
cd ifb-voice-bot
npm test
```

## Troubleshooting

- If frontend cannot reach backend, verify backend is running on port 5000.
- If voice flows fail, verify Twilio webhook URLs and credentials.
- If LLM responses fail, verify OpenAI API key and model configuration.
- If sessions fail, verify Redis settings (if Redis is required by current setup).

## Notes

- The two subprojects can be developed independently, but full end-to-end behavior requires running both.
- Backend has additional operational docs in `ifb-voice-bot` for telephony and deployment scenarios.
