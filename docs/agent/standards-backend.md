---
paths:
  - "server/**"
---

# Backend Persistence Standards (Node / Express / MongoDB pack)

## 0 — Tech Stack

Fill the versions your project actually runs; check them before debugging runtime or network issues.

| Layer | Technology | Version | Notes |
|---|---|---|---|
| **Runtime** | Node.js | | Note platform quirks here (e.g. DNS SRV resolution on Windows needs explicit DNS servers) |
| **Framework** | Express | | |
| **ODM / driver** | Mongoose or native driver | | |
| **Database** | MongoDB (managed or local) | | always include the database name in the connection string path |
| **Auth** | jsonwebtoken | | |
| **Security** | helmet | | |
| **Rate limiting** | express-rate-limit | | |
| **Config** | dotenv | | |

> Load this file when: adding a new entity type, adding fields to an existing entity, changing CRUD logic in a data service, creating a new data service, or building UI that reads/writes persisted data.

> **Security**: API security rules (token expiry, rate limiting, lockout, body caps) live in `standards-security.md`, Backend Security Rules. Do not duplicate them here.

---

## 1 — Collection Registry

Keep one registry of persisted entity types in code and mirror it as a table here. The code-level list is the source of truth; this table must stay in sync with it.

The code-level list is `server/utils/entity-types.js`; each key is also the collection name.

Optional fields of a `VISIT` that an older document does not have (plan 012): `stoppedAt` (the place where the visit was
stopped), `early` (its preliminary finding, never hours or money), `finding.partial`, and on a problem `told`,
`probes` (two questions with their answers), `owner` and `access`. Plan 013 adds `solution` on a step (the kind of
solution Dan chose). No stored visit is rewritten.

Plan 015 reads and writes one more optional field of a `VISIT`: `interview`, the conversation that grows from the answers
(the telling, what was asked and answered, the notes and the result). Its shape is `Interview` in
`src/app/core/models/interview.model.ts`, checked by `server/utils/validate-visit.js`.

| `entityType` key | Domain | Purpose |
|---|---|---|
| `VISIT` | Visits | One whole visit per document, with `revision` and `lastMutationId` for safe saving |
| `AUTH_SESSION` | Sign-in | Signed-in devices: the SHA-256 hash of the refresh token and its expiry |
| `SETTINGS` | AI | One document: the chosen key name and model, never a key |
| `AI_USAGE` | AI | One document per day (UTC): how many AI calls were made |
| `QUESTION` | Question bank | One saved question: its answers, topic, kind of business, purpose and times used; nothing about a customer |

---

## 2 — When This Applies

Load this standard when a plan or feature involves any of: a new entity type, new fields on an existing entity, changed CRUD logic in a data service, a new data service, or UI that reads or writes persisted data.

---

## 3 — New Collection Checklist

1. Add the model type under the project's models folder.
2. Create a data service on the project's base entity service.
3. Choose an `entityType` key: `SCREAMING_SNAKE_CASE`, domain-prefixed.
4. Add the key to the project's registry constant and to the server allowlist (see §5).
5. Wire the reload-from-storage method into the post-login/logout data-reload flow.
6. If the entity needs an endpoint beyond generic CRUD, add it under the server's routes folder and document it in §5.

---

## 4 — Existing Feature Persistence Check

When modifying an existing feature:

- Identify which `entityType` the feature reads/writes (use the registry above).
- Confirm the data service already handles the CRUD path.
- **Adding fields**: with schema-less storage no backend migration is needed; update the model type only.
- **Changing persisted data shape**: consider backward compatibility for existing documents in every store the app writes to.

---

## 5 — Backend API Contract

State for every route whether it requires auth, allows optional auth, or is public. Write routes (`POST`/`PUT`/`DELETE`) require `Authorization: Bearer <token>`.

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/v1/health` | public | Server is up |
| `POST` | `/api/v1/auth/login` | public, rate-limited, locks after 5 wrong passcodes | `{ passcode }` → access token and refresh cookie |
| `POST` | `/api/v1/auth/refresh` | refresh cookie | New access token, extends the session |
| `POST` | `/api/v1/auth/logout` | refresh cookie | Removes the session |
| `GET` | `/api/v1/visits` | required | Visit summaries, newest first |
| `GET` | `/api/v1/visits/:id` | required | One visit |
| `PUT` | `/api/v1/visits/:id` | required | `{ visit, baseRevision, mutationId }`: create (`baseRevision` 0) or replace; `409` with the current visit when out of date |
| `DELETE` | `/api/v1/visits/:id` | required | Remove one, also when already gone |
| `POST` | `/api/v1/ai/know` | required | `{ facts, people }` (the six subjects) → `{ summaries, gaps }` with up to two questions about what is missing, or `503 { reason }` |
| `POST` | `/api/v1/ai/questions` | required | `{ facts, people }` (the six subjects) → `{ prompts }`, ten questions for this business, or `503 { reason }` |
| `POST` | `/api/v1/ai/more` | required | `{ facts, prompts, hunt }` → `{ prompts }` with up to two more questions (never past 12), or `503 { reason }` |
| `POST` | `/api/v1/ai/steps` | required | `{ told }` → `{ steps }`, 1 to 8 steps of the told case, or `503 { reason }` |
| `POST` | `/api/v1/ai/probe` | required | `{ facts, problem }` → `{ probes }`, exactly two questions about the problem, or `503 { reason }` |
| `GET` | `/api/v1/questions` | required | The saved questions, newest first |
| `POST` | `/api/v1/questions` | required | `{ prompt, offer }` → the saved question; the same text is stored once, `offer` is never stored |
| `PUT` | `/api/v1/questions/:id` | required | `{ question, title, choices, topic, purpose, businessKind }`; `404` unknown, `409` when the text is already saved |
| `DELETE` | `/api/v1/questions/:id` | required | Remove one, also when already gone |
| `POST` | `/api/v1/ai/finding` | required | `{ problems, hunt, kind }` → the wording and proposed scores of the finding, or `503 { reason }`; `{ preliminary: true, kind, answer }` → `{ headline, told, solution, unknown }` for a stopped visit |
| `GET` | `/api/v1/settings` | required | Key names, active key, model, today's calls and the daily limit; never a key |
| `PUT` | `/api/v1/settings` | required | `{ activeKey, model }`; `activeKey: null` switches the AI off; `400` for an unknown name |
| `POST` | `/api/v1/settings/test` | required | One small counted call → `{ ok, reason }` |

There is no generic data router: each entity type is reachable only through its own routes.

---

## 6 — Plan Annotation Rule

Every implementation plan that touches persisted data **MUST** include a `## Backend Impact` section:

```markdown
## Backend Impact
- Collections affected: [list entityType keys]
- New collections: [yes/no — if yes, list with justification]
- Server changes needed: [yes/no — if yes, describe]
```

If there is no impact, write `## Backend Impact — None` explicitly so the decision is visible rather than assumed.

---

## 7 — Backup & Restore

Before any destructive data operation (re-import, bulk repair, schema migration), take a full snapshot with the project's backup script (`(not set)`) and prove it is usable by restoring it into a named scratch database. A snapshot that has never been restored is not a rollback path.

- Write snapshots OUTSIDE the repo (`../market_resercher-db-backups/<target>-<timestamp>/`); a snapshot contains real data and must never be committed.
- The restore script refuses to run over the source database, refuses a non-empty target, and exits non-zero on any per-collection count mismatch.
- Drop the scratch database manually when done; the app's DB user may lack drop privileges outside its primary database, so use an admin-scoped connection if needed.
- Filter out Mongo's internal `system.*` namespaces when snapshotting.
