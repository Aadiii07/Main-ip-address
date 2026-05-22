# IP Address Finder

A professional, full-stack IP lookup application with a modern React + Vite frontend and an Express backend.

## Overview

`IP Address Finder` enables users to search for IP addresses and domain names, view location info on a map, and access related lookup data via a clean UI.

## Key Features

- IP address lookup
- Domain lookup
- Interactive map display
- Chat-style insights and history
- Clean, modern React + Vite frontend
- Lightweight Express backend API

## Technology Stack

- Frontend: React, Vite, Tailwind CSS, Leaflet, Axios
- Backend: Node.js, Express, Axios, CORS, dotenv
- CI: GitHub Actions

## Repository Structure

- `backend/` — Express API server and routes
- `frontend/` — React application with Vite
- `.github/workflows/ci.yml` — CI workflow for build and lint checks
- `.gitignore` — ignore local dependencies, build output, and secrets
- `backend/.env.example` — environment variable template

## Prerequisites

- Node.js 20+ (recommended)
- npm 10+ or compatible package manager

## Local Setup

1. Clone the repository:

```powershell
git clone https://github.com/<your-user>/<your-repo>.git
cd "IPAddress Finder"
```

2. Install root dependencies:

```powershell
npm install
npm --prefix frontend install
npm --prefix backend install
```

3. Configure environment variables:

```powershell
copy backend\.env.example backend\.env
```

Then update `backend/.env` with your actual API keys.

> Important: Do not commit `backend/.env` or any secret credentials.

## Development

Start the frontend and backend together:

```powershell
npm run dev
```

- Backend default URL: `http://localhost:5000`
- Frontend URL: `http://localhost:5173` (or next available Vite port)

## Production Build

Build the frontend assets for deployment:

```powershell
npm run build
```

Start only the backend server:

```powershell
npm run start
```

## Available Scripts

- `npm run dev` — run backend and frontend concurrently
- `npm run build` — build the frontend application
- `npm run start` — start the backend server only
- `npm run lint` — run frontend lint checks

## CI / GitHub Actions

A GitHub Actions workflow is included at `.github/workflows/ci.yml`.
It runs on `push` and `pull_request` for `main` and `master`, installs dependencies, lints the frontend, and builds the frontend.

## Environment Variables

Use `backend/.env.example` to configure required secrets. Example:

```env
GEMINI_API_KEY=your_gemini_api_key_here
```

## Notes

- Keep all API keys and secrets out of source control.
- Use `.env` only for local development.
- Commit `backend/.env.example`, not `backend/.env`.

## Contribution Guidelines

1. Create a new branch for your feature or fix.
2. Open a pull request with a clear description.
3. Ensure all lint and build checks pass before merging.

For contribution details, see `CONTRIBUTING.md`.

## License

This project is licensed under the MIT License. See `LICENSE` for details.
