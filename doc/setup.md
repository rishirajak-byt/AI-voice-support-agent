# Setup Guide

## 1. Install dependencies

Run from the project root:

```bash
npm install
```

---

## 2. Create environment file

```bash
cp .env.example packages/server/.env
```

On Windows PowerShell:
```powershell
Copy-Item .env.example packages\server\.env
```

Open `packages/server/.env` and fill in your API keys:

```env
OPENAI_API_KEY=sk-...
GROQ_API_KEY=gsk_...
ELEVENLABS_API_KEY=...
MONGODB_URI=mongodb+srv://user:password@cluster.mongodb.net/voice-agent
JWT_SECRET=any-random-32-char-string
REFRESH_JWT_SECRET=another-random-32-char-string
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=yourpassword
```

---

## 3. Run the project

From the project root (starts both at once):

```bash
npm run dev
```

| | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend | http://localhost:4000 |
| Admin panel | http://localhost:5173/admin |

---

## Run separately (optional)

**Backend only:**
```bash
cd packages/server
npm run dev
```

**Frontend only:**
```bash
cd packages/client
npm run dev
```
