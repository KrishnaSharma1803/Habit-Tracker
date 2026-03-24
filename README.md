# DE Habit System

A production-grade performance tracking and habit-forming platform built with **FastAPI** (Python) and **React + TypeScript**.

Track daily habits, monitor KPIs, set OKRs, and visualize your progress with interactive dashboards and monthly reports.

---

## Features

| Feature | Description |
|---------|-------------|
| **Authentication** | JWT-based auth with access + refresh tokens |
| **Habit Management** | Create, edit, archive habits with categories, targets, and colors |
| **Daily Check-in** | Log progress on each habit for any date |
| **Dashboard** | Real-time stats: completion rates, streaks, trend charts |
| **Monthly Reports** | Detailed analysis with area charts, tables, month-over-month comparison |
| **OKRs** | Set Objectives with measurable Key Results, track progress |
| **Streaks & Scoring** | Current/best streak tracking per habit and overall |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Python 3.11+ · FastAPI · SQLAlchemy · Alembic |
| Frontend | React 18 · TypeScript · Vite · Tailwind CSS · Recharts |
| Database | SQLite (dev) → PostgreSQL (prod) |
| Auth | JWT (python-jose · passlib/bcrypt) |

---

## Architecture

```
┌─────────────────────────────┐
│   Frontend (React + Vite)   │  localhost:5173
│   Tailwind CSS · Recharts   │
└──────────┬──────────────────┘
           │ REST API (JSON)
┌──────────▼──────────────────┐
│   Backend (FastAPI)         │  localhost:8000
│   JWT Auth · Business Logic │
│   SQLAlchemy ORM            │
└──────────┬──────────────────┘
           │
┌──────────▼──────────────────┐
│   SQLite / PostgreSQL       │
└─────────────────────────────┘
```

---

## Project Structure

```
Habit tracker/
├── backend/
│   ├── app/
│   │   ├── main.py           # FastAPI entry point
│   │   ├── config.py         # Settings & environment variables
│   │   ├── database.py       # SQLAlchemy engine & session
│   │   ├── models/           # Database models (User, Habit, OKR)
│   │   ├── schemas/          # Pydantic request/response schemas
│   │   ├── routers/          # API route handlers
│   │   ├── services/         # Business logic layer
│   │   └── middleware/       # Auth middleware
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/       # Reusable UI (Sidebar, Layout, StatCard)
│   │   ├── pages/            # Route pages (Dashboard, Habits, etc.)
│   │   ├── hooks/            # useAuth context + hook
│   │   ├── services/         # API client with token refresh
│   │   └── types/            # TypeScript interfaces
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.ts
├── .gitignore
└── README.md
```

---

## Quick Start

### Prerequisites

- **Python 3.11+**
- **Node.js 18+** and npm

### 1. Clone & Setup Backend

```bash
cd "Habit tracker"

# Create virtual environment
python -m venv venv

# Activate
# Windows:
.\venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Copy environment config
cp backend/.env.example backend/.env
# Edit backend/.env and set a strong SECRET_KEY

# Start the backend
cd backend
uvicorn app.main:app --reload --port 8000
```

The API is now running at **http://localhost:8000**
- Swagger docs: http://localhost:8000/docs
- Health check: http://localhost:8000/api/health

### 2. Setup Frontend

```bash
# In a new terminal
cd frontend

# Install dependencies
npm install

# Start dev server
npm run dev
```

The app is now running at **http://localhost:5173**

### 3. Use the App

1. Open http://localhost:5173
2. Create an account (Register)
3. Create habits on the Habits page
4. Log daily progress on the Check-in page
5. View stats on the Dashboard
6. Set OKRs on the OKRs page
7. Review monthly analysis on the Reports page

---

## API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Login (get tokens) |
| POST | `/api/auth/refresh` | Refresh access token |
| GET | `/api/auth/me` | Get current user profile |

### Habits
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/habits` | List user's habits |
| POST | `/api/habits` | Create a habit |
| GET | `/api/habits/:id` | Get habit details |
| PATCH | `/api/habits/:id` | Update a habit |
| DELETE | `/api/habits/:id` | Delete a habit |
| POST | `/api/habits/:id/logs` | Log habit completion (upsert) |
| GET | `/api/habits/:id/logs` | Get habit logs (with date range) |
| DELETE | `/api/habits/:id/logs/:logId` | Delete a log entry |

### Dashboard & Reports
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard/stats` | Today's dashboard statistics |
| GET | `/api/dashboard/streaks` | Per-habit streak data |
| GET | `/api/dashboard/report?year=&month=` | Monthly report with daily snapshots |

### OKRs
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/okrs` | List objectives |
| POST | `/api/okrs` | Create objective with key results |
| GET | `/api/okrs/:id` | Get objective details |
| PATCH | `/api/okrs/:id` | Update objective |
| DELETE | `/api/okrs/:id` | Delete objective |
| POST | `/api/okrs/:id/key-results` | Add key result |
| PATCH | `/api/okrs/:id/key-results/:krId` | Update key result progress |
| DELETE | `/api/okrs/:id/key-results/:krId` | Delete key result |

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `sqlite:///./de_habit.db` | Database connection string |
| `SECRET_KEY` | (change me) | JWT signing secret |
| `FRONTEND_URL` | `http://localhost:5173` | CORS allowed origin |

---

## Production Deployment

1. **Database**: Switch `DATABASE_URL` to PostgreSQL
2. **Secret Key**: Generate with `openssl rand -hex 32`
3. **Frontend**: Run `npm run build` and serve the `dist/` folder
4. **Backend**: Run with `gunicorn -w 4 -k uvicorn.workers.UvicornWorker app.main:app`
5. **HTTPS**: Use a reverse proxy (nginx/caddy) with SSL

---

## License

MIT
