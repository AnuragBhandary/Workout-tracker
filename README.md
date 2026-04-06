# Workout Tracker

This repo includes:

- A **GitHub Pages demo (100% free)**: the React app runs fully in the browser using **localStorage** (no backend needed) while still showing analytics charts.
- An optional **full-stack version** (Flask + MySQL + JWT) for local/Docker learning.

## Tech Stack

- Demo (Pages): React (Vite), Chart.js, react-chartjs-2, localStorage
- Full-stack (optional): Flask, SQLAlchemy, JWT, MySQL, Docker Compose

## Features

- Browser demo:
  - Register/login (stored locally)
  - Log workouts (stored locally)
  - Analytics charts:
    - Weekly volume trend
    - Exercise distribution

- Full-stack (optional):
  - JWT auth
  - Workout CRUD APIs
  - Analytics endpoints

## Project Structure

```
workout-tracker/
  backend/
  frontend/
  docker-compose.yml
```

## GitHub Pages Deployment (Free)

1. Push this repo to GitHub.
2. In GitHub: **Settings → Pages**
   - **Source**: GitHub Actions
3. Push to `main` and the workflow will deploy automatically.

Your site will be:

- `https://anuragbhandary.github.io/Workout-tracker/`

## Quick Start (Docker) (Optional Full-Stack)

1. Copy environment file:

   - `backend/.env.example` -> `backend/.env`

2. Start containers:

   - `docker compose up --build`

3. Open app:

   - Frontend: [http://localhost:5173](http://localhost:5173)
   - Backend API: [http://localhost:5000/api/health](http://localhost:5000/api/health)

## Local Development (without Docker)

### Backend

1. Create virtual environment and activate it.
2. Install deps:
   - `pip install -r backend/requirements.txt`
3. Configure `backend/.env`
4. Run:
   - `python backend/run.py`

### Frontend

1. Install deps:
   - `cd frontend && npm install`
2. Run:
   - `cd frontend && npm run dev`

## API Endpoints

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/workouts`
- `POST /api/workouts`
- `PUT /api/workouts/<id>`
- `DELETE /api/workouts/<id>`
- `GET /api/analytics/weekly-volume`
- `GET /api/analytics/exercise-distribution`
