# Amany's Schatkist

Dutch learning game for Amany (9), played on a tablet with her tutor Cynthia beside her. Static Vite + React app in `frontend/`, published to GitHub Pages (DaanArt) at https://daanart.github.io/amany-game/. Progress lives in Supabase (project `amany-game`, ref `btcnymwvdshtfnenxcmr`). See README.md.

## Rules
- All game text is Dutch.
- Never print, copy or commit the Supabase `service_role`/secret key. Only the URL, the publishable key and the player email (in `frontend/.env`) belong in the app.
- `.env.claude` holds the database password; `frontend/.env.test` holds local-only keys. Both are gitignored. Never commit them.
- Never print or store the PIN (it is the player account's password).
- Git identity is local to this repo (DaanArt noreply). Never change global git config. Push with:
  `git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push`

## Tests
- `cd frontend && npm test`: unit and screen tests (also run in CI before deploy).
- `npm run test:integration`: the real api against a **local** Supabase only (`npx supabase start` from the repo root, then `.env.test` as in the README).
- `npm run check-access`: on the live project, strangers see nothing and sign-ups are off.

## Database changes
Add a migration in `supabase/migrations/`, test it locally (`npx supabase db reset --local` + integration tests), then run `npx supabase db push --remote`. In agent mode, the CLI asks Daan for consent.

## Deploy
Push to `main`; GitHub Actions tests, builds and publishes.
