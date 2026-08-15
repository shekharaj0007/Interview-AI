# InterviewAI — Mock Interview Practice Platform
Live Deployment at https://interview-ai-7xfp.onrender.com/

**For students:** Practice real mock interviews with AI. The AI asks questions, you reply by **voice or text**, and get instant feedback plus a scorecard.

# 📸 Application Screenshots

## 📊 Dashboard

![Dashboard](assets/DASHBOARD.png)

---

## ⚙️ Mock Interview Setup

![Mock Interview Setup](assets/MOCK%20INTERVIEW%20SETUP.png)

---

## 🎤 Live Mock Interview

![Mock Interview](assets/mock%20interview.png)

---

## 📈 Performance Report

![Performance Report](assets/Performance%20Report.png)

---




## Features

- **AI Interviewer** — asks 5 questions one-by-one (Technical, HR, or Behavioral)
- **Voice answers** — speak using your mic (Web Speech API)
- **Text answers** — type if you prefer
- **AI reads questions aloud** — text-to-speech for realistic feel
- **Instant feedback** — after each answer
- **Scorecard** — technical, communication, overall scores
- **Improvement plan** — personalized tips to get better

## Tech Stack

- **Frontend:** React, TypeScript, Tailwind CSS, Vite
- **Backend:** FastAPI, SQLAlchemy, SQLite/PostgreSQL
- **AI:** OpenAI / Gemini (mock mode works without API keys)

## Quick Start

### Backend
```powershell
cd backend
.\venv\Scripts\uvicorn app.main:app --reload --port 9010
```

### Frontend
```powershell
cd frontend
npm run dev
```

Open **http://localhost:3002** (or the port Vite shows)

## How to Use

1. Click **Start Mock Interview**
2. Enter your name, target role, interview type
3. AI asks a question → **speak or type** your answer → Submit
4. Repeat for 5 questions
5. View your **scorecard** and improvement plan

## API

- `POST /api/mock-interview/start` — begin session
- `POST /api/mock-interview/{id}/answer` — submit answer, get feedback + next question
- `GET /api/mock-interview/{id}` — get session & results

## Interview Pitch

> "Built an AI mock interview platform where students practice Technical, HR, and Behavioral interviews. AI asks questions via voice, students reply by speech or text, and get real-time feedback with a final scorecard and improvement plan."
