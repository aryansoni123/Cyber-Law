# Deployment Guide

This repo is set up for a free-tier demo deployment with:

- Frontend: Vercel
- Backend: Render

## 1. Backend on Render

Create a new Render Web Service from the `backend/` folder.

Use these values:

- Build command: `pip install -r requirements.txt`
- Start command: `uvicorn api.main:app --host 0.0.0.0 --port $PORT`
- Runtime: Python 3

Set these environment variables in Render:

- `GEMINI_API_KEY=...`
- `AUTH_ENABLED=false`
- `API_HOST=0.0.0.0`
- `API_PORT=8000`
- `CORS_ORIGINS=https://your-frontend.vercel.app`

If you want to keep local development working too, include localhost entries:

- `CORS_ORIGINS=http://localhost:3000,http://localhost:5173,https://your-frontend.vercel.app`

## 2. Frontend on Vercel

Create a new Vercel project from the `Frontend/` folder.

Use these values:

- Framework preset: Vite
- Build command: `npm run build`
- Output directory: `dist`

Set this environment variable in Vercel:

- `VITE_API_BASE_URL=https://your-backend.onrender.com`

## 3. Files to update

- Copy [backend/.env.example](backend/.env.example) to `backend/.env` for local work.
- Copy [Frontend/.env.example](Frontend/.env.example) to `Frontend/.env` for local work.

## 4. Demo checklist

1. Deploy backend first.
2. Copy the Render URL into `VITE_API_BASE_URL`.
3. Redeploy the frontend.
4. Open the Vercel URL and test `/health` and a sample query.
