# Market Researcher

Angular frontend at the repo root, Express API in `server/`. Workflow: `README_WORKFLOW.md`.

## Requirements

- Node 22.9 or newer (`.nvmrc` pins 24)
- pnpm (`corepack enable`)

## Run locally (PowerShell)

Install dependencies once, from the repo root:

```powershell
cd "C:\coding projects\ag\market_resercher"
pnpm install
pnpm --dir server install
```

Frontend (http://localhost:4200):

```powershell
pnpm start
```

Server (http://localhost:3000/api/v1/health), in a second terminal:

```powershell
Copy-Item server\.env.example server\.env
pnpm --dir server dev
```

## Checks

```powershell
pnpm run build
pnpm run lint
pnpm run test
pnpm --dir server test
```
