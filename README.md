# Amany's Schatkist

A Dutch learning game for Amany. Each mini-game practises one school skill. Clearing a level earns a treasure chest with a collectible figure. The first game is **Klokkijken** (telling time), which covers analog clocks, the 24-hour digital clock, and Dutch spoken time.

Play it at **<https://daanart.github.io/amany-game/>**.

- Design: [docs/superpowers/specs/2026-10-24-amany-klokspel-design.md](docs/superpowers/specs/2026-10-24-amany-klokspel-design.md)
- Plan: [docs/superpowers/plans/2026-10-24-amany-klokspel.md](docs/superpowers/plans/2026-10-24-amany-klokspel.md)

## How it runs

| Part | Where |
|---|---|
| Game (Vite + React + TypeScript, in `frontend/`) | GitHub Pages. Every push to `main` is built and published by `.github/workflows/deploy.yml`. |
| Progress (levels, figures, coins) | Supabase project `amany-game` (ref `btcnymwvdshtfnenxcmr`, eu-west-1). Schema in `supabase/migrations/`. |

The game rules (levels, figures, chest odds, stars) live in the app: `frontend/src/game/`. The database only stores results. Every chest goes through one Postgres function, `open_chest`. It is atomic and idempotent, so a double tap or a network retry never grants a second chest or charges the golden chest twice.

### Login

The PIN screen signs in to **one** Supabase account. Its email is `VITE_PLAYER_EMAIL` in `frontend/.env`, and its password is the PIN. The tablet then stays logged in.

- Sign-ups are off, so nobody else can make an account.
- Strangers can read nothing, and nobody can write the tables directly.
- Supabase rate-limits wrong PINs.

To create the account or change the PIN, use the Supabase dashboard: **Authentication → Users**. When adding the user, tick **Auto Confirm User**. Use 6 to 8 digits; the PIN pad allows up to 8.

`frontend/.env` holds only the project URL and the publishable key. Both are public by design. Never put the `service_role`/secret key in the app or in git.

## Development

```bash
cd frontend
npm install
npm run dev      # http://localhost:5173/amany-game/, uses the live Supabase project
```

## Tests

```bash
cd frontend
npm test                  # unit and screen tests
npm run test:integration  # the real api against a LOCAL Supabase (see below)
npm run check-access      # live project: strangers see nothing, sign-ups are off
```

The integration tests need Docker and a local Supabase. They refuse to run against any non-local URL.

```bash
npx supabase start        # from the repo root; ports 55321+ so it can run next to other projects
npx supabase status -o json
```

Write `frontend/.env.test` (gitignored) from that output:

```dotenv
VITE_SUPABASE_URL=<API_URL>
VITE_SUPABASE_ANON_KEY=<PUBLISHABLE_KEY>
SUPABASE_LOCAL_SERVICE_KEY=<SECRET_KEY>
```

## Database changes

Add a migration in `supabase/migrations/` (`npx supabase migration new <name>`). Then:

1. Run `npx supabase db reset --local` and the integration tests.
2. Run `npx supabase db push --remote` from the repo root.

To start the game over: in the Supabase SQL editor, empty `level_progress`, `figures_owned` and `processed_requests`, and set `wallet.coins` to 0.

## Adding figure art

For now, figures show an emoji placeholder. To use a drawing:

1. Put the image in `frontend/public/figures/`, e.g. `frontend/public/figures/pip.png`.
2. Set `image: 'figures/pip.png'` on that figure in `frontend/src/game/catalog.ts`.

The path is relative because the site lives under `/amany-game/`.
