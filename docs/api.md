# REST API Reference

Base URL: `http://localhost:4000/api`

## Auth

### POST /auth/login
```json
// Request
{ "email": "admin@example.com", "password": "..." }

// Response 200
{ "token": "eyJ..." }

// Response 401
{ "error": "Invalid credentials" }
```

All `/admin/*` routes require `Authorization: Bearer <token>`.

---

## Admin

### GET /admin/sessions
Query params: `page` (default 1), `limit` (default 20)

```json
{
  "sessions": [ Session ],
  "total": 42,
  "page": 1,
  "limit": 20
}
```

### GET /admin/sessions/:sessionId
```json
{ "messages": [ Message ] }
```

### GET /admin/config
Returns the active `AgentConfig` object.

### PUT /admin/config
```json
// Request (all fields optional)
{
  "name": "Support Agent v2",
  "systemPrompt": "You are a helpful...",
  "voiceId": "21m00Tcm4TlvDq8ikWAM",
  "maxTokens": 150,
  "temperature": 0.7
}
// Response: updated AgentConfig
```

---

## Health

### GET /health
```json
{ "status": "ok" }
```
