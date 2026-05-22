# IP Address Finder

A full-stack IP address lookup application with a React + Vite frontend and an Express backend.

## What it does
- Lookup IP address and domain details
- Display results on an interactive map
- Provide chat-style domain/IP insights

## Tech stack
- Frontend: React, Vite, Tailwind CSS, Leaflet
- Backend: Express, Axios, CORS, dotenv

## Getting started

1. Install dependencies

```powershell
cd "C:\Users\Aadii\Desktop\IPAddress Finder"
npm install
npm --prefix frontend install
npm --prefix backend install
```

2. Configure backend environment

```powershell
copy backend\.env.example backend\.env
```

Then update `backend/.env` with your API keys.

3. Run the app locally

```powershell
npm run dev
```

This starts the backend on `http://localhost:5000` and the frontend on the Vite port (default `5173` or next available port).

## Scripts

- `npm run dev` — run backend and frontend concurrently
- `npm run build` — build the frontend
- `npm run start` — start only the backend
- `npm run lint` — lint frontend code

## GitHub / CI

This repository includes a GitHub Actions workflow at `.github/workflows/ci.yml` that:
- installs dependencies
- installs frontend and backend subdirectory dependencies
- runs frontend linting
- builds the frontend

## Notes

- Do not commit `backend/.env` or any secret keys.
- Use `backend/.env.example` as the template for required environment variables.
