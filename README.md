# Amany's Schatkist

A Dutch learning game for Amany. Each mini-game practises one school skill. Clearing a level earns a treasure chest with a collectible figure. The first game is **Klokkijken** (telling time), which covers analog clocks, the 24-hour digital clock, and Dutch spoken time.

- Design: [docs/superpowers/specs/2026-10-24-amany-klokspel-design.md](docs/superpowers/specs/2026-10-24-amany-klokspel-design.md)
- Plan: [docs/superpowers/plans/2026-10-24-amany-klokspel.md](docs/superpowers/plans/2026-10-24-amany-klokspel.md)

## Layout

| Folder | What |
|---|---|
| `backend/` | FastAPI + SQLite (managed with uv): levels, stars, chests, coins, PIN login |
| `frontend/` | Vite + React + TypeScript: questions, Dutch time phrasing, clocks, all screens |

## Requirements

- [uv](https://docs.astral.sh/uv/). This repo pins it in `mise.toml`.
- Node 20+
- [cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/) (or ngrok) to share the game over the internet

## Configuration

The backend reads these environment variables (see `backend/.env.example`):

| Variable | Required | Meaning |
|---|---|---|
| `AMANY_PIN` | yes | The code typed on the PIN screen: **6 to 8 digits** (the server refuses to start otherwise). |
| `AMANY_SECRET` | yes | Signs the login cookie. Generate it with `openssl rand -hex 32` (at least 32 characters). Keep it, and the PIN, the same between restarts. Changing either one logs the tablet out. |
| `AMANY_DB_PATH` | no | SQLite file. Defaults to `backend/data/amany.db`. |
| `AMANY_COOKIE_SECURE` | no | Set to `true` when playing over the https tunnel. |
| `AMANY_FRONTEND_DIST` | no | Built frontend to serve. Defaults to `frontend/dist`. |

## Development

Run in two terminals:

```bash
# backend on :8020
cd backend
AMANY_PIN=246810 AMANY_SECRET=$(openssl rand -hex 32) uv run uvicorn --factory amany_game.main:app_from_env --reload --port 8020

# frontend on :5173 (proxies /api to :8020)
cd frontend
npm install
npm run dev
```

## Play (one server, ready to tunnel)

```bash
cd frontend && npm install && npm run build && cd ..
cd backend
set -a; source .env; set +a      # your real PIN and secret
uv run uvicorn --factory amany_game.main:app_from_env --port 8020
```

Open <http://localhost:8020>. FastAPI serves both the game and the API.

### Share it with the tablet

The tablet stays logged in only while the address stays the same. The login cookie belongs to the hostname. So use a tunnel with a **fixed hostname**:

- **Cloudflare named tunnel** (free, needs a domain on Cloudflare):
  ```bash
  cloudflared tunnel login
  cloudflared tunnel create amany
  cloudflared tunnel route dns amany schatkist.<your-domain>
  cloudflared tunnel run --url http://localhost:8020 amany
  ```
- **ngrok static domain** (free tier includes one):
  ```bash
  ngrok http --url=<your-static-domain>.ngrok-free.app 8020
  ```

Open that `https://` address on the tablet, and add it to the home screen. Set `AMANY_COOKIE_SECURE=true` before starting the backend, so the login cookie is only sent over https.

For a one-off try, `cloudflared tunnel --url http://localhost:8020` works too. But it gets a new random address every time it starts, which means a new link and a new PIN login on the tablet.

After 10 wrong PINs in 10 minutes, login pauses for 10 minutes.

Progress lives in the SQLite file. Back it up by copying `backend/data/amany.db`.

## Tests

```bash
cd backend && uv run pytest
cd frontend && npm test
```

## Adding figure art

For now, figures show an emoji placeholder. To use a drawing:

1. Put the image in `frontend/public/figures/`, e.g. `frontend/public/figures/pip.png`.
2. Set `image="/figures/pip.png"` on that figure in `backend/src/amany_game/figures.py`.
3. Rebuild the frontend and restart the backend.
