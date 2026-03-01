<img width="2528" height="1696" alt="Generated_image" src="https://github.com/user-attachments/assets/943fb6d8-0316-4f7b-8a9c-588c00e0e132" />

# PRISM — Investigative Intelligence Platform

> Real-time AI-powered investigation analysis built with **Gemini Live API** and **Google ADK**

PRISM is your AI detective partner. Point your camera at physical evidence — documents, photos, notes — and have a live voice conversation with an elite investigative analyst powered by Gemini. PRISM extracts entities, discovers relationships, reconstructs timelines, and builds a living knowledge graph of your case in real-time.

## Features

- **Live Voice Interaction** — Natural conversation with PRISM via Gemini Live API with interruption support
- **Real-time Vision** — Point your camera at evidence; PRISM sees and analyses it instantly
- **Knowledge Graph** — Auto-built entity relationship graph that updates as evidence is analysed
- **Investigation Timeline** — Chronological reconstruction of events with significance ratings
- **Evidence Locker** — Upload and manage case evidence with AI-powered analysis
- **Case Management** — Multiple investigation workspaces with persistent state

## Architecture

```
┌──────────────┐        WebSocket         ┌──────────────────┐
│              │ ◄─── audio/video/text ──► │                  │
│   Next.js    │                           │  FastAPI + ADK   │
│   Frontend   │ ◄─── case updates ──────► │    Backend       │
│              │        REST API           │                  │
└──────────────┘                           └────────┬─────────┘
                                                    │
                                           ┌────────▼─────────┐
                                           │  Gemini Live API  │
                                           │  (Bidi-streaming) │
                                           └──────────────────┘
```

**Tech Stack:**
- **Frontend:** Next.js 16, React, Tailwind CSS, React Flow, Zustand
- **Backend:** Python, FastAPI, Google ADK, Google GenAI SDK
- **AI:** Gemini 2.5 Flash (Native Audio), Live API (bidirectional streaming)
- **Cloud:** Google Cloud Run, Firestore (production)

## Quick Start

### Prerequisites

- Python 3.10+
- Node.js 20+
- A [Gemini API key](https://aistudio.google.com/apikey)

### 1. Clone & Configure

```bash
git clone https://github.com/YOUR_USER/MysteryPrime.git
cd MysteryPrime
cp .env.example .env
# Edit .env and add your GOOGLE_API_KEY
```

### 2. Start the Backend

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\Activate.ps1
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python -m app.main
```

Backend runs at `http://localhost:8000`

### 3. Start the Frontend

```bash
cd frontend
cp .env.local.example .env.local
npm install
npm run dev
```

Frontend runs at `http://localhost:3000`

### 4. Investigate

1. Open `http://localhost:3000`
2. Create a new case
3. Click **Connect to PRISM**
4. Enable your microphone and camera
5. Point your camera at evidence and start talking

## Docker

```bash
cp .env.example .env
# Edit .env with your API key
docker compose up --build
```

## Google Cloud Deployment

```bash
# Authenticate
gcloud auth login
gcloud config set project YOUR_PROJECT_ID

# Deploy backend
cd backend
gcloud run deploy prism-backend \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars "GOOGLE_GENAI_USE_VERTEXAI=TRUE,GOOGLE_CLOUD_PROJECT=YOUR_PROJECT_ID"

# Deploy frontend
cd ../frontend
# Update .env.local with deployed backend URL
npm run build
gcloud run deploy prism-frontend \
  --source . \
  --region us-central1 \
  --allow-unauthenticated
```

## Project Structure

```
MysteryPrime/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI server + WebSocket streaming
│   │   ├── config.py            # Environment configuration
│   │   ├── prism_agent/         # ADK agent definition
│   │   │   ├── agent.py         # PRISM agent with instructions
│   │   │   └── tools.py         # Investigation tools (entity/relationship/timeline)
│   │   ├── models/case.py       # Pydantic data models
│   │   ├── services/            # Business logic & case storage
│   │   └── api/cases.py         # REST endpoints
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── app/                 # Next.js pages
│   │   ├── components/case/     # Investigation workspace UI
│   │   ├── hooks/               # WebSocket, audio, camera hooks
│   │   ├── stores/              # Zustand state management
│   │   ├── lib/                 # API client, utilities
│   │   └── types/               # TypeScript types
│   └── Dockerfile
├── docker-compose.yml
├── .env.example
└── README.md
```

## Hackathon

Built for the **Gemini Live Agent Challenge** on Devpost.

**Category:** Live Agents — Real-time Audio/Vision Interaction

**Google Cloud Services Used:**
- Gemini Live API (bidirectional audio/video streaming)
- Google ADK (Agent Development Kit)
- Google Cloud Run (deployment)

---

*Built with intensity by the MysteryPrime team.*
