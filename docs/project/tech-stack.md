# TECH STACK — AUTHORITATIVE SOURCE — Market Researcher
> `AGENTS.md` and `CLAUDE.md` defer to this file. Edit HERE only.

## Stack
- Frontend / framework: Angular
- Backend: Node / Express / MongoDB
- Deploy: Render, one Starter web service that delivers the app and its data (`render.yaml`); database: MongoDB Atlas. Nothing is deployed yet.

## Hosting

- In production (`NODE_ENV=production`) Express serves the built app from `dist/market_resercher/browser`; an unknown address returns the page, an unknown `/api/` address a JSON 404.
- The app files are kept on the tablet by the Angular service worker (`ngsw-config.json`; production builds only). `/api/` answers are never kept there. A new version is applied when the visits list opens, never during a visit.

## Setting up the hosting

1. In MongoDB Atlas create a cluster and a database user. Under network access allow the Render service (its outbound addresses are shown on the service's page). Copy the connection string, with the database name in it.
2. In Render choose New, then Blueprint, and pick this repository: it reads `render.yaml`.
3. On your computer run `pnpm --dir server hash-passcode` and type the passcode you will use on the tablet. It prints `PASSCODE_HASH=` followed by the value.
4. Enter the values Render asks for:
   - `MONGODB_URI`: the Atlas connection string
   - `SESSION_SECRET`: a long random text, for example the output of `openssl rand -hex 32`
   - `PASSCODE_HASH`: the value from step 3, without the `PASSCODE_HASH=` part
   - `CLAUDE_KEY_MAIN`: the Claude API key
5. When the service is live, open its address on the tablet, sign in, and add it to the home screen.

## Hard conventions
- State: signals only (`signal()`, `computed()`), no `BehaviorSubject`
- Build gate: `npm run build` must pass before any commit.
- Lint gate: `npm run lint` must pass before milestone sign-off.
- Test gate: `npm run test`.
- Add the rules that are specific to this project below; stack-wide rules live in `docs/agent/standards-*.md`.

## Approved dependencies
Anything already in `package.json` is approved. New dependencies need explicit Plan Contract approval before they are installed.
