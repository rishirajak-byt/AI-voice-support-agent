# Architecture

## Pipeline Flow

```
User speaks
    │
    ▼ (MediaRecorder, 250ms chunks)
Browser captures audio (WebM/Opus)
    │
    ▼ (WebSocket binary frames)
Node.js server receives chunks
    │ accumulates until client sends { type: "audio_end" }
    ▼
[Stage 1] OpenAI Whisper → plain text transcript
    │
    ▼
[Stage 2] Groq / GPT-4o
    Input: full conversation history (system + user + assistant messages)
    Output: text response
    │
    ▼
[Stage 3] ElevenLabs TTS (streaming)
    Streams audio chunks back over WebSocket as binary frames
    │
    ▼
Browser AudioContext decodes and plays each chunk as it arrives
```

## Latency Budget (target < 800ms)

| Stage | Typical |
|---|---|
| STT (Whisper API) | ~300ms |
| LLM (Groq Llama) | ~200ms |
| TTS first chunk (ElevenLabs streaming) | ~200ms |
| Network round-trips | ~50ms |
| **Total** | **~750ms** |

## WebSocket Message Protocol

All non-binary frames are JSON.

### Client → Server
| Type | Payload | When |
|---|---|---|
| *(binary)* | audio chunk ArrayBuffer | while recording |
| `audio_end` | — | recording stopped |
| `ping` | — | keepalive |

### Server → Client
| Type | Payload | When |
|---|---|---|
| `session_ready` | `{ sessionId }` | on connect |
| `state` | `{ state: PipelineState }` | pipeline state changes |
| `transcript` | `{ text }` | Whisper result |
| `response` | `{ text }` | LLM result |
| `audio_start` | — | TTS stream begins |
| *(binary)* | audio chunk Buffer | TTS audio frames |
| `audio_end` | — | TTS stream ends |
| `error` | `{ message }` | any pipeline error |

## Database Schema

### sessions
```
sessionId       String (UUID, unique)
agentConfigId   ObjectId → AgentConfig
startTime       Date
endTime         Date?
durationSeconds Number?
status          "active" | "ended"
messageCount    Number
```

### messages
```
sessionId   String (indexed)
role        "user" | "assistant" | "system"
content     String
timestamp   Date (indexed)
latencyMs   Number?  (LLM latency for assistant messages)
```

### agent_configs
```
name          String
systemPrompt  String
voiceId       String (ElevenLabs voice ID)
maxTokens     Number (default 150)
temperature   Number (default 0.7)
isActive      Boolean
```
