# AI Voice Support Agent

A real-time voice AI pipeline: speak in the browser → Whisper (STT) → GPT-4o / Llama (LLM) → ElevenLabs (TTS) → hear the response. Includes an admin dashboard with session history and agent configuration.

## Architecture

```
Browser (React)
  │
  │  WebSocket (binary audio chunks + JSON messages)
  ▼
Node.js Server (Orchestrator)
  ├── Stage 1 → OpenAI Whisper  (Speech-to-Text)
  ├── Stage 2 → GPT-4o / Groq   (Language Model)
  └── Stage 3 → ElevenLabs      (Text-to-Speech, streamed)
  │
  └── MongoDB Atlas (session logs, transcripts, agent config)
```

**Average latency target:** < 800 ms end-to-end (achieved via ElevenLabs streaming).

## Free-Tier Services

| Service | Purpose | Free Limit |
|---|---|---|
| [OpenAI](https://platform.openai.com) | Whisper STT | $5 credit (≈ 800 min audio) |
| [Groq](https://console.groq.com) | LLM (Llama 3) | Unlimited free tier |
| [ElevenLabs](https://elevenlabs.io) | TTS | 10,000 chars/month |
| [MongoDB Atlas](https://mongodb.com/atlas) | Database | 512 MB free cluster |
| [Render](https://render.com) | Server hosting | Free tier |
| [Vercel](https://vercel.com) | Client hosting | Free tier |

**Total cost: $0** for development and demos.

## Folder Structure

```
ai-voice-support-agent/
├── packages/
│   ├── client/          # React + Vite + TypeScript frontend
│   │   └── src/
│   │       ├── components/
│   │       │   ├── common/      # Button, Badge, LoadingSpinner
│   │       │   ├── voice/       # VoiceAgent, AudioVisualizer, StatusIndicator
│   │       │   └── admin/       # SessionList, SessionDetail, AgentConfigForm
│   │       ├── hooks/           # useWebSocket, useAudioCapture, useAudioPlayer
│   │       ├── pages/           # HomePage, AdminPage, LoginPage
│   │       ├── services/        # REST API calls
│   │       ├── store/           # Zustand state management
│   │       └── types/           # Shared TypeScript types
│   └── server/          # Node.js + Express + TypeScript backend
│       └── src/
│           ├── config/          # env validation, database connection
│           ├── controllers/     # HTTP route handlers
│           ├── middleware/       # auth, error handling
│           ├── models/          # Mongoose schemas
│           ├── routes/          # Express routers
│           ├── services/
│           │   ├── stt/         # Whisper wrapper
│           │   ├── llm/         # GPT-4o / Groq wrapper
│           │   ├── tts/         # ElevenLabs streaming wrapper
│           │   └── session/     # Session CRUD
│           └── websocket/       # WS handler + pipeline orchestration
└── docs/
    ├── architecture.md
    └── api.md
```

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example packages/server/.env
# Edit packages/server/.env with your API keys

# 3. Start development (both client + server)
npm run dev
```

- Client: http://localhost:5173
- Server: http://localhost:4000
- Admin: http://localhost:5173/admin

## Phases

- **Phase 1** — Core pipeline: speak → hear response
- **Phase 2** — Conversation memory within a session
- **Phase 3** — Session persistence to MongoDB
- **Phase 4** — Admin dashboard (session list, transcripts, config)
- **Phase 5** — ElevenLabs streaming for sub-800ms latency
