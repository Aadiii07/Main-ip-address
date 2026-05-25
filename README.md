docker compose up -d
# IP Address – Intelligence

AI-powered IP intelligence & cybersecurity SaaS platform.

## Description

IP Address – Intelligence provides deep, actionable insights about IP addresses and domains using multiple threat intelligence providers and AI summarization. Designed for security teams, SOCs, and developers, it bundles fast lookup, historical context, and automated reporting.

## Features

- AI threat analysis and human-readable summaries
- VPN / proxy / TOR detection and risk scoring
- AI chatbot for investigative queries
- ElevenLabs voice assistant for spoken responses
- Google Maps integration for geolocation visualization
- JWT authentication with RBAC (admin/user)
- Redis caching for high-performance lookups
- Exportable PDF reports
- WebSocket live activity feed
- Docker-based development and production deployments

## Tech Stack

- Frontend: React, Vite, Tailwind CSS
- Backend: Node.js, Express
- Databases: MongoDB, Redis
- AI / Search: Gemini, Groq, ElevenLabs
- Infrastructure: Docker, nginx

## Screenshots

Placeholder images (replace with real screenshots):

- Screenshot 1 – Dashboard
- Screenshot 2 – IP detail view
- Screenshot 3 – Admin panel

## Local Setup

Prerequisites: `node` (16+), `npm`, `docker` (optional for containers)

Frontend:

```bash
cd frontend
npm install
npm run dev
```

Backend:

```bash
cd backend
npm install
npm run dev
```

Docker (optional):

```bash
docker compose up -d
```

## Environment Variables

Copy `backend/.env.example` to `backend/.env` and populate required keys.

Key examples are in `backend/.env.example` (do not commit secrets).

## Deployment

Common platforms:

- Vercel (frontend)
- Railway / DigitalOcean / Heroku (backend)
- MongoDB Atlas
- Redis Cloud

For Docker-based deploys, use `docker compose -f docker-compose.prod.yml up -d --build`.

## Security

- All secrets are stored in env files excluded from the repo (`.env`, `env.*`).
- Role-Based Access Control and JWT protect admin and analytics routes.
- Rotate API keys and use least-privilege provider accounts for secrets.

## Contributing

Please open issues or PRs. Keep secrets out of commits and sign commits if required by your org.

## License

See `LICENSE` for licensing details.

