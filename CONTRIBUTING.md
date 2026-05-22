# Contributing to IP Address Finder

Thank you for your interest in contributing! This repository is structured to support clean development, quality commits, and reliable pull requests.

## How to Contribute

1. Fork the repository.
2. Create a new branch with a descriptive name:

```bash
git checkout -b feature/your-feature-name
```

3. Make your changes.
4. Run the relevant checks:

```bash
npm install
npm --prefix frontend install
npm --prefix backend install
npm run lint
npm run build
```

5. Commit your changes with a clear message.
6. Push your branch and open a pull request.

## Branching

- `main` is the production-ready branch.
- Use feature branches for new work.
- Use fix/ branches for bug fixes.

## Code Style

- Keep JavaScript and React code readable and consistent.
- Use modern ES modules and clean component structure in `frontend/`.
- Keep backend routes and controllers separated and easy to maintain.

## Environment Variables

- Use `backend/.env.example` as the template.
- Never commit `.env` or actual keys.

## Review Process

- Ensure the frontend builds successfully.
- Verify the backend runs locally.
- Check that no secrets are included in the diff.
