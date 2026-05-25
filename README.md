# IP Address Finder

Production-grade IP intelligence and cybersecurity analysis platform.

## Architecture

| Layer | Stack |
|--------|--------|
| Frontend | React, Vite, Tailwind, Leaflet, Recharts, Sonner |
| Backend | Node.js, Express, MongoDB, Redis, WebSocket |
| AI | Google Gemini + OpenAI (user-selectable) |
| Deploy | Docker, nginx reverse proxy, GitHub Actions CI |

## Features

- IP/domain intelligence with Redis caching
- JWT auth (HTTP-only cookies + Bearer fallback)
- AI threat summaries with provider/model switching
- PDF report export
- MongoDB saved reports & search history
- API analytics dashboard
- Admin panel & audit logging
- WebSocket live lookup feed
- Rate limiting, Helmet, request validation

## Quick Start (Development)

```powershell
# 1. Infrastructure
docker compose up -d

# 2. Environment
copy backend\.env.example backend\.env
# Edit backend\.env — set JWT secrets, GEMINI_API_KEY, ADMIN_EMAIL

# 3. Install & run
npm install
npm --prefix frontend install
npm --prefix backend install
npm run dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:5000
- WebSocket: ws://localhost:5000/ws

## Production (Docker)

```powershell
docker compose -f docker-compose.prod.yml up -d --build
```

Access via http://localhost (nginx → frontend + API proxy).

## API Endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /api/health` | Health + DB/cache status |
| `GET /api/ip/:ip` | IP intelligence (cached) |
| `POST /api/ai/summary` | AI threat summary |
| `GET /api/ai/models` | Available AI providers/models |
| `POST /api/auth/register` | Register |
| `POST /api/auth/login` | Login |
| `GET /api/analytics/dashboard` | User/admin analytics |
| `GET /api/admin/overview` | Admin panel data |
| `POST /api/reports/export/pdf` | PDF export |
| `WS /ws` | Live lookup activity stream |

## Admin Setup

Set `ADMIN_EMAIL` in `backend/.env`. The first user to register with that email receives the `admin` role and can open **Admin Panel** from the hamburger menu.

## Testing

```powershell
npm test
npm --prefix backend test
```

## Security Notes

- Never commit `backend/.env`
- Use strong `JWT_SECRET` / `JWT_REFRESH_SECRET` in production
- Rotate API keys if exposed

## License

MIT — see `LICENSE`.
