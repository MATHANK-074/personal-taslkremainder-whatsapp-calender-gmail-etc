# Aevora — Complete Pre-Deployment Code Audit

Audit date: 19 December 2026  
Audit scope: read-only inspection of the existing repository  
Deployment target assessed: Vercel  
Changes made to application code: none  
Deployment performed: none

## 1. Executive summary

Aevora is a React/Vite single-page frontend paired with an Express/Mongoose backend. It integrates Google OAuth, Gmail, Google Calendar, WhatsApp through Baileys, Gemini/Groq AI, MongoDB, and Web Push.

The project is **not ready for public production deployment** and is not suitable for an all-in-one Vercel deployment in its current form.

The most important confirmed blockers are:

1. The frontend hardcodes `http://localhost:5000` in multiple files, so a deployed browser will call the user's own computer rather than the deployed API.
2. Several frontend API paths do not match the backend routes, so sync and WhatsApp status actions return 404 even when the backend is running.
3. The WhatsApp integration is a single process-global Baileys socket and a single process-global message queue, not a per-user integration.
4. WhatsApp credentials are stored in `server/.baileys_auth`, a local filesystem path that is not listed in `.gitignore` and is not durable serverless storage.
5. Background synchronization relies on `setInterval()` and is started at backend boot. A request-driven/serverless function is not a reliable home for this continuous worker.
6. Google access and refresh tokens are stored as plaintext fields in MongoDB. The access token is used directly and no refresh-token flow is implemented.
7. Task update endpoints accept arbitrary request-body fields, creating a mass-assignment and ownership-integrity risk.
8. AI chat logs the complete request body, which may include private task or user content.
9. The current Vercel routes do not clearly provide an SPA fallback for direct `/dashboard` navigation, while the client uses `BrowserRouter`.

Recommended verdict: **Requires hybrid deployment** for the current architecture, followed by security and correctness remediation before public release.

## 2. Verified technology stack

| Area | Verified implementation |
|---|---|
| Frontend | React 19, React Router, Vite 7, Framer Motion, Lucide React |
| Backend | Node.js, Express 4, ES modules |
| Database | MongoDB through Mongoose 7 |
| Authentication | Google OAuth 2.0 through Passport; application JWT in an httpOnly cookie |
| Google APIs | Gmail read-only and Google Calendar event reads through `googleapis` |
| WhatsApp | `@whiskeysockets/baileys`; WebSocket-based WhatsApp Web connection |
| AI primary provider | Google Generative AI package; model string `gemini-3.8-flash` |
| AI fallback provider | Groq through the OpenAI-compatible SDK; model `llama-3.3-70b-versatile` |
| Notifications | Browser Service Worker plus Web Push/VAPID |
| Background work | In-process `setTimeout()` and `setInterval()` scheduler |
| Browser automation | `whatsapp-web.js` is installed, and an old `.wwebjs_auth` directory exists, but active WhatsApp code uses Baileys and does not import Puppeteer |
| Build | Vite build in `client/package.json`; Vercel and Netlify deployment files exist |

The package manifests do not define an `engines` field, so the Node.js runtime is not pinned by the repository.

## 3. Project structure

```text
.
├── automation/
│   ├── formAutoFill.js
│   └── puppeteerService.js
├── client/
│   ├── package.json
│   ├── package-lock.json
│   ├── vite.config.js
│   ├── index.html
│   ├── public/sw.js
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── components/
│       │   ├── AIChat.jsx
│       │   ├── CalendarView.jsx
│       │   ├── Dashboard.jsx
│       │   ├── IntegrationsView.jsx
│       │   ├── Login.jsx
│       │   ├── Navbar.jsx
│       │   └── TaskCard.jsx
│       └── utils/pushNotifications.js
├── database/schema-design.md
├── docs/
│   ├── api-documentation.md
│   └── pitch-notes.md
├── server/
│   ├── server.js
│   ├── server_new.js
│   ├── package.json
│   ├── package-lock.json
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   └── .baileys_auth/       # local WhatsApp auth/session data exists
├── .env                     # ignored locally; values not reproduced in this report
├── .gitignore
├── netlify.toml
└── vercel.json
```

Important observations:

- `server/server.js` is the active-looking backend entry point. `server/server_new.js` is a second entry point with fewer routes and no background sync; this creates deployment ambiguity.
- `server/controllers/`, `server/middleware/authMiddleware.js`, `server/middleware/errorHandler.js`, `automation/puppeteerService.js`, and `automation/formAutoFill.js` are empty or effectively unused in the current source tree.
- `server/.baileys_auth` exists locally and contains WhatsApp session material. It was not read or reproduced.
- The repository contains large local dependency/session artifacts. Deployment should rely on lockfiles and clean installs rather than uploading local `node_modules` or session directories.

## 4. Existing architecture and data flow

```mermaid
flowchart LR
    Browser[React/Vite browser] -->|Google OAuth redirect| API[Express API]
    Browser -->|Task, AI, sync, push requests| API
    API --> Mongo[(MongoDB)]
    API --> Google[Google OAuth/Gmail/Calendar]
    API --> AI[Gemini or Groq]
    API --> WA[Baileys WhatsApp Web socket]
    API --> Push[Web Push service]
    WA -->|global in-memory message queue| API
    API -->|background interval every 2 minutes| Google
    API -->|background interval every 2 minutes| WA
    API -->|deadline reminders| Push
```

Observed flow:

1. Google OAuth creates or updates a `User` document and stores Google tokens.
2. The browser receives a JWT in the `token` cookie after the OAuth callback.
3. Authenticated task routes identify the user from that cookie.
4. Gmail and Calendar sync read data with the stored Google access token and create `Task` documents.
5. Baileys receives incoming WhatsApp messages into a process-global array. A sync operation converts queued messages into tasks.
6. AI chat loads the user's pending tasks, calls Gemini or Groq, and parses a command tag that can create a task.
7. Background sync loops over users with an access token, performs Gmail/Calendar/WhatsApp sync, escalates priorities, and sends deadline push notifications.

## 5. Feature compatibility matrix

| Feature | Current status | Vercel assessment | Evidence / impact |
|---|---|---|---|
| Static React frontend | Implemented | Fully compatible | Vite build script in `client/package.json` |
| Express request/response API | Implemented | Compatible with configuration changes | Vercel supports Express as a Node.js function, but this API also starts non-request services |
| MongoDB API access | Implemented | Compatible with configuration changes | Requires `MONGO_URI`, connection reuse, and production network access |
| Google OAuth | Implemented | Compatible with configuration changes and verification work | Production callback/origin URLs and cookie policy must be configured |
| Gmail sync | Implemented | Compatible with configuration changes; may require refactoring | Access-token expiry, long request duration, and restricted Gmail scope are concerns |
| Calendar sync | Implemented | Compatible with configuration changes | Requires Google OAuth production configuration and error handling |
| AI chat | Implemented | Compatible with configuration changes | External provider latency and missing `GROQ_API_KEY` environment mismatch |
| Task CRUD | Implemented | Compatible after security remediation | Arbitrary update fields are accepted |
| Web Push | Implemented | Compatible with configuration changes | VAPID environment variables and HTTPS browser origin are required |
| WhatsApp pairing and connection | Implemented locally | Requires external infrastructure | Persistent Baileys socket, local auth files, global state, and reconnect loop |
| Background sync | Implemented locally | Requires external worker, daemon, queue, or scheduled redesign | `setInterval()` runs inside one process and is not a durable scheduler |
| Browser automation | Not used by active Baileys path | External infrastructure if activated | `whatsapp-web.js` and Puppeteer are installed, but active service uses Baileys |
| Direct SPA route refresh | Intended | Requires configuration verification | `BrowserRouter` is used; Vercel config has no explicit `index.html` fallback |

## 6. Confirmed and potential deployment blockers

### A. Hardcoded local API origin — critical, confirmed

- File/lines: `client/src/App.jsx:14,31`; `client/src/components/Dashboard.jsx:16`; `client/src/components/AIChat.jsx:55,89`; `client/src/utils/pushNotifications.js:1`; `client/src/components/Login.jsx:35`.
- Existing implementation: browser requests use `http://localhost:5000`.
- Local behavior: the backend is expected to run on the same development computer at port 5000.
- Production behavior: the user's browser calls its own localhost, not the Vercel or backend domain.
- Expected failure: failed fetches, CORS/network errors, login not completing, empty dashboard, failed AI and push operations.
- Recommended solution: centralize the API origin and configure a production value or same-origin `/api` routing.
- Alternative: use a custom domain with frontend and API under one site and a reverse proxy.
- Functionality affected: authentication, tasks, AI, Gmail, Calendar, WhatsApp, and push notifications.

### B. Frontend/backend route mismatches — high, confirmed by static comparison

- Backend routes: `server/routes/taskRoutes.js:54` (`/sync-gmail`), `:74` (`/sync-calendar`), `:140` (`/whatsapp-status`), and `:146` (`/sync-whatsapp`).
- Frontend calls: `client/src/components/Dashboard.jsx:75` (`/whatsapp/status`), `:206` (`/api/tasks/sync`), `:208` (`/api/tasks/calendar/sync`), and `:209` (`/api/tasks/whatsapp/sync`).
- Existing implementation: the names differ in path shape and HTTP method. Frontend sync uses `POST`, while the backend Gmail, Calendar, and WhatsApp sync routes are `GET`.
- Expected failure: HTTP 404 or method-not-allowed responses and failed sync UI notifications.
- Recommended solution: define one API contract and align both sides, then add integration tests.
- Functionality affected: manual Gmail, Calendar, and WhatsApp sync; WhatsApp status polling.

### C. Vercel configuration and SPA fallback — medium/high, likely production issue

- File: `vercel.json:3-24`.
- Existing implementation: two Vercel builds and routes `/api/(.*)` to `server/server.js`, then all other paths to `client/$1`.
- Risk: the React app uses `BrowserRouter` in `client/src/App.jsx:46`, but the Vercel configuration does not explicitly rewrite unknown client routes to `/index.html`. The Netlify configuration does contain a SPA fallback, but it does not affect Vercel.
- Expected failure: direct navigation or browser refresh at `/dashboard` may return a static-file 404 instead of the SPA entry document.
- Recommended solution: verify the routing behavior with a preview deployment and configure an explicit SPA rewrite if required.
- Functionality affected: direct dashboard links, OAuth redirect landing, refreshes, and notification clicks.

### D. Continuous background worker inside the backend — critical for Vercel

- File/lines: `server/server.js:44-45`; `server/services/syncManager.js:110-113`.
- Existing implementation: the API process starts WhatsApp and schedules an initial sync plus a two-minute `setInterval()`.
- Local behavior: a persistent Node process remains alive and keeps timers, memory, and socket state.
- Production behavior: Vercel Functions are request-driven, can scale to zero, can be recreated, and have maximum invocation durations. Vercel documents function duration limits and recommends durable workflows or background-worker patterns for work that outlasts an invocation. [Vercel Functions limits](https://vercel.com/docs/functions/limitations) and [background workers](https://domains.vercel.com/docs/background-workers).
- Expected failure: missed sync cycles, duplicate cycles after multiple instances, worker termination, stale in-memory state, or function timeout.
- Recommended solution: place the scheduler and WhatsApp worker on an always-on service, or redesign sync as idempotent queue/cron jobs.
- Alternative: use Vercel Cron/Queues/Workflows for bounded jobs, but keep the persistent WhatsApp connection outside a normal request function.
- Functionality affected: automatic Gmail/Calendar/WhatsApp sync, priority escalation, and deadline reminders.

### E. WhatsApp session persistence — critical, confirmed design mismatch

- File/lines: `server/services/whatsappService.js:11,15,25,28,35,69-79`.
- Existing implementation: one module-level `sock`, one module-level `incomingMessages` array, and `useMultiFileAuthState("./.baileys_auth")`.
- Local behavior: the Node process can keep the WebSocket open and read/write local auth files.
- Production behavior: serverless instances are not a durable home for a long-lived socket or local session directory. The current `.gitignore` ignores `.wwebjs_auth` and `.wwebjs_cache`, but does not ignore `.baileys_auth`. A local `.baileys_auth` directory exists in the workspace and contains session material.
- Expected failure: session loss on instance replacement, reconnect loops, QR/pairing repetition, messages handled by the wrong instance, or accidental session exposure if the directory is committed.
- Recommended solution: run Baileys in a persistent worker with a durable private volume and strict single-instance ownership; move session data out of the source tree and protect it.
- Alternative: use the official WhatsApp Business Cloud API, explaining that it changes the personal WhatsApp Web functionality and pairing model.
- Functionality affected: pairing, connection restoration, message reception, and WhatsApp task sync.

### F. Global WhatsApp state is not user-isolated — critical, confirmed

- File/lines: `server/services/whatsappService.js:11,15,79,111-115`; `server/services/syncManager.js:25-40`.
- Existing implementation: one socket and one incoming-message buffer are shared by all users. The background worker loops over every user and calls `syncWhatsApp(user._id)` against the same queue.
- Expected failure: messages can be consumed by the first user processed, assigned to the wrong user, or lost for other users. A second user cannot have an independent WhatsApp session.
- Recommended solution: define the product as single-user or redesign the integration with a per-user session store, per-user worker ownership, and explicit message-to-user mapping.
- Functionality affected: all multi-user WhatsApp behavior and data isolation.

### G. Google token lifecycle — high, confirmed design gap

- File/lines: `server/config/googleOAuth.js:14-31`; `server/models/User.js:21-28`; `server/services/gmailService.js:4-7`; `server/services/calendarService.js:7-10`.
- Existing implementation: access and refresh tokens are stored, but Gmail and Calendar create OAuth clients with only the access token. No refresh-token exchange is implemented.
- Expected failure: Gmail/Calendar sync stops after access-token expiry or revocation and the user must reauthorize.
- Recommended solution: configure OAuth2 with client credentials and refresh-token handling, rotate/revoke safely, and encrypt sensitive tokens at rest.
- Functionality affected: background and manual Gmail/Calendar sync.

### H. Task mass assignment and ownership integrity — critical, confirmed

- File/lines: `server/routes/taskRoutes.js:109-117` and `:162-179`.
- Existing implementation: PATCH passes `req.body` directly to `findOneAndUpdate`; PUT spreads the entire request body into `updates`.
- Expected failure: an authenticated owner can submit fields not intended for editing, including `userId` or other model fields. This can transfer ownership or corrupt task state. The code does filter the target task by the current user before the update, but it does not restrict the update fields.
- Recommended solution: allowlist editable fields, validate types and enum values, reject unexpected fields, and add authorization tests.
- Functionality affected: task editing and any downstream sync behavior.

### I. AI command and request logging — high, confirmed

- File/lines: `server/routes/aiRoutes.js:25-28` and `:39-49`.
- Existing implementation: the complete request body is logged; AI output is parsed for a `CREATE_TASK` JSON command and spread into `Task.create`.
- Expected failure: private user prompts/tasks may appear in provider logs; malformed or over-broad AI output can populate unintended task fields. The AI output is treated as an action command without an explicit schema validation step.
- Recommended solution: remove sensitive request logging, validate AI command JSON against a strict schema, allowlist task fields, and require confirmation for consequential actions.
- Functionality affected: AI privacy and task creation.

### J. Cookie/CORS behavior across separate domains — high for hybrid deployment

- File/lines: `server/server.js:38`; `server/routes/authRoutes.js:38-44`; frontend requests use `credentials: "include"` in `client/src/App.jsx:14,31` and `Dashboard.jsx`.
- Existing implementation: CORS is configured with `process.env.CLIENT_URL`; the cookie sets `httpOnly` and `secure` in production but does not set `sameSite` or an explicit `domain`.
- Expected failure: when frontend and backend are on different sites, browsers may not send or accept the cookie under the selected SameSite policy; authentication appears to succeed and then `/me` returns 401.
- Recommended solution: choose a same-site custom-domain arrangement where possible, otherwise explicitly design cross-site cookie/CORS behavior and test with production HTTPS.
- Functionality affected: login persistence and every authenticated request.

### K. Environment-variable mismatch — high, confirmed

- Documented/loaded local names: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_EMAIL`, `PUPPETEER_EXECUTABLE_PATH`, and `GEMINI_API_KEY`.
- Code additionally uses `GROQ_API_KEY` in `server/services/aiService.js:7-9`, but it is not present in the inspected `.env` names or the README setup list.
- Expected failure: if Gemini is absent and Groq is also absent, the AI service falls back to local task listing rather than full task-creation intelligence. The route may also return an AI processing failure for some paths.
- Recommended solution: publish a non-secret environment-variable contract and validate required variables at startup without printing values.

## 7. WhatsApp deep analysis

The active implementation uses `@whiskeysockets/baileys`, not `whatsapp-web.js`. Baileys creates a WhatsApp Web socket and uses multi-file auth state. It does not require Puppeteer in the active service.

### Current behavior

- `initWhatsApp()` runs during backend startup.
- Auth state is read from `./.baileys_auth`.
- QR data is converted to a base64 data URL for the status endpoint.
- A single socket listens for connection updates and incoming messages.
- Reconnection is attempted after three seconds unless the session is logged out.
- `requestWhatsAppPairingCode()` uses the same global socket for the authenticated caller.
- Incoming messages are held in an in-memory array until a sync operation consumes them.

### Reliability assessment

This can operate on a persistent Node server or container with a private durable volume, but not reliably as a conventional serverless API function. The current design also cannot safely support multiple users because the socket and message buffer are global.

### Hosting alternatives

| Option | Personal WhatsApp compatibility | Notes |
|---|---|---|
| Railway | Good on an always-on paid service | Free plan sleeps when idle; its documentation states a bot holding a WebSocket can keep a service awake, but free services stop when the monthly usage credit is exhausted. |
| Render | Good on a paid always-on service | Free compute is intended for exploration and can sleep; paid web service is more appropriate for Baileys. |
| Oracle Cloud VM | Good | Always Free VM resources exist, but setup, security hardening, and capacity availability are user responsibilities. |
| Google Cloud VM | Good | Compute Engine has an e2-micro free tier subject to region and resource limits; operational work is manual. |
| AWS Lightsail | Good | Persistent VM; the smallest Linux plan is listed at $3.50/month, about ₹323 before tax at the audit exchange-rate assumption. |
| VPS | Good | Best fit for a single persistent process; backups, patching, firewall, TLS, monitoring, and process restart are the owner's responsibility. |
| WhatsApp Business Cloud API | Not equivalent | Official API changes the personal WhatsApp Web/pairing functionality and should only be selected if that product limitation is acceptable. |

## 8. Production security audit

### Findings

| Severity | Finding | Evidence |
|---|---|---|
| Critical | Google access and refresh tokens are stored as plaintext model fields | `server/models/User.js:21-28` |
| Critical | WhatsApp session files exist locally and `.baileys_auth` is not ignored | `server/services/whatsappService.js:25`; `.gitignore:19-20` only covers old `.wwebjs_*` paths |
| Critical | Task update endpoints allow arbitrary fields | `server/routes/taskRoutes.js:113,164` |
| Critical | WhatsApp state is global rather than user-isolated | `server/services/whatsappService.js:11,15` |
| High | Full AI request body is logged | `server/routes/aiRoutes.js:26` |
| High | No rate limiting is present on OAuth, AI, pairing, sync, or push endpoints | no rate-limit dependency or middleware found in the inspected source |
| High | No explicit schema validation for request bodies | `express.json()` is used, but no validation layer is present |
| High | Cookie/CORS settings are not designed explicitly for separate production domains | `server/server.js:38`; `server/routes/authRoutes.js:38-44` |
| Medium | Google tokens are not refreshed or encrypted at rest | `googleOAuth.js`, `gmailService.js`, `calendarService.js` |
| Medium | Old WhatsApp/Puppeteer dependencies and session directories increase bundle and supply-chain surface | `server/package.json`; local `.wwebjs_auth` |
| Medium | No account disconnect/delete workflow was found | auth routes only expose Google login, `/me`, and logout |
| Medium | No visible CSRF protection for cookie-authenticated state-changing requests | auth is cookie-based; no CSRF middleware/token was found |

### Public release versus personal use

For a single personal user on a private server, the global WhatsApp design may be operationally acceptable as a deliberate single-user limitation, but token protection, backups, logs, and session secrecy remain important.

For multiple public users, the current WhatsApp model is unsafe because one global session and one message queue do not provide user isolation. The public deployment also needs rate limiting, validation, token encryption/rotation, account deletion, privacy/terms pages, consent disclosures, abuse controls, monitoring, and a reviewed Google OAuth consent configuration.

## 9. Google OAuth and API policy readiness

The requested scopes are `profile`, `email`, `https://www.googleapis.com/auth/gmail.readonly`, and `https://www.googleapis.com/auth/calendar` in `server/routes/authRoutes.js:10-18`.

Google classifies `gmail.readonly` as a restricted scope. Google states that restricted scopes require OAuth verification unless an exception applies, and server-side storage or transmission of restricted-scope data may require a security assessment. See [Gmail scope guidance](https://developers.google.com/workspace/gmail/api/auth/scopes) and [restricted-scope verification](https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification).

Personal use, internal use, and testing can qualify for exceptions in some circumstances, but a public multi-user release must plan for consent-screen configuration, domain ownership, authorized origins, authorized redirect URIs, privacy policy, terms of service, least-privilege review, and possible verification.

## 10. Vercel compatibility and current restrictions

Vercel supports Express applications as a Node.js function, so the existence of `app.listen()` alone is not the blocker. The blocker is the workload model around the Express app: persistent socket, local session files, background interval, global in-memory queues, and long-running multi-user sync.

Current official Vercel limits include a 250 MB function bundle limit, plan-dependent memory, and request duration limits. The documented default maximum with Fluid Compute is 300 seconds; Pro/Enterprise can extend to 800 seconds, with a 30-minute beta for eligible configurations. Vercel also documents a 4.5 MB default request/response payload limit, with a larger Pro/Enterprise beta requiring additional configuration. See [Vercel limits](https://vercel.com/docs/functions/limitations) and [function duration](https://vercel.com/docs/functions/configuring-functions/duration).

These limits are not the main problem for normal task CRUD, but Gmail/Calendar/AI sync requests can become slow as data grows. The background loop cannot be treated as a durable scheduler merely because a function instance remains warm.

## 11. Hosting architecture comparison

Cost estimates use approximately **$1 = ₹92.31** as a 19 December 2026 reference rate; card conversion, taxes, region, storage, bandwidth, and AI API charges can differ. These are estimates, not quotes.

| Option | Fit | Approximate monthly hosting cost | Free-tier / sleeping behavior | Required changes and operational notes |
|---|---|---:|---|---|
| A. Entire application on Vercel | Poor for current full feature set | Frontend can be ₹0; Pro is $20 ≈ ₹1,846/month plus usage | Hobby is free but personal-use and function limits apply; functions are not an always-on WhatsApp worker | Major refactoring: separate worker, durable session storage, API URL, route contract, cookie/CORS, scheduler redesign |
| B. Frontend Vercel + backend Railway | Best low-complexity hybrid | Vercel frontend ₹0; Railway Free has $5 monthly usage; Hobby $5 minimum ≈ ₹462/month | Free services sleep when idle; Hobby is intended for always-on services and includes $5 usage | Small-to-moderate configuration changes; persistent service/volume; still needs security fixes |
| C. Frontend Vercel + backend Render | Good hybrid | Static frontend ₹0; paid web service example $7 ≈ ₹646/month plus usage; workspace Hobby $0 | Free services can sleep; paid service is preferred for Baileys | Simple deploy; persistent service; verify whether selected plan supports required always-on behavior |
| D. Frontend Vercel + VPS | Strong technical fit | Roughly ₹323/month for AWS Lightsail $3.50 plan; higher memory likely needed; Oracle/GCP may be ₹0 under eligible free tiers | Does not sleep; owner manages uptime and security | Moderate operations: Docker/process manager, TLS, firewall, backups, monitoring, volume/session protection |
| E. Vercel frontend + serverless APIs + separate WhatsApp worker | Strongest scalable architecture | Vercel frontend/API ₹0–₹1,846+; worker costs like Railway/Render/VPS | API can scale; worker remains persistent | Highest design complexity; requires queue/session ownership and idempotent jobs |
| F. Entire application in Docker on persistent server | Strongest current-architecture fit | VPS cost varies; AWS Lightsail starts at $3.50/month; managed VM or larger instance may be needed for headroom | Always-on | Moderate deployment complexity; easiest place to keep Baileys, scheduler, API, and storage together; still requires security remediation |

Official pricing references: [Vercel pricing](https://vercel.com/pricing), [Railway plans](https://docs.railway.com/pricing/plans), [Railway free plan](https://docs.railway.com/pricing/free-plan), [Render pricing](https://render.com/pricing), [AWS Lightsail pricing](https://aws.amazon.com/lightsail/pricing/), [Oracle Always Free resources](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm), and [Google Compute Engine pricing/free tier](https://cloud.google.com/products/compute).

## 12. Required environment variable names

Values are intentionally omitted.

| Variable | Used for |
|---|---|
| `GOOGLE_CLIENT_ID` | Google OAuth client |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client |
| `MONGO_URI` | MongoDB connection |
| `JWT_SECRET` | Application JWT signing |
| `CLIENT_URL` | CORS allowlist and post-login redirect |
| `VAPID_PUBLIC_KEY` | Browser push public key |
| `VAPID_PRIVATE_KEY` | Web Push signing |
| `VAPID_EMAIL` | Web Push contact identity |
| `PUPPETEER_EXECUTABLE_PATH` | Present in local environment/config context; active Baileys service does not use it |
| `GEMINI_API_KEY` | Gemini AI provider |
| `GROQ_API_KEY` | Groq fallback provider; used in code but missing from the inspected README/local environment-name list |

## 13. Recommended production architecture

```mermaid
flowchart TB
    CDN[Vercel static React frontend] --> API[Persistent Node/Express API]
    API --> DB[(MongoDB Atlas)]
    API --> Google[Google OAuth, Gmail, Calendar]
    API --> AI[Gemini/Groq]
    API --> Queue[(Durable job queue or database-backed jobs)]
    Worker[Persistent worker / Docker service] --> Queue
    Worker --> WhatsApp[Single protected Baileys session]
    Worker --> Google
    Worker --> DB
    Worker --> Push[Web Push]
```

For the existing functionality, the practical first architecture is Vercel for the frontend and a persistent Railway, Render, VPS, or Docker host for the backend and worker. A separate WhatsApp worker is preferable if multi-user support is required.

## 14. Required implementation phases

This audit does not implement these changes.

### Phase 1 — correctness and deployment contract

- Define one API base URL strategy.
- Align frontend and backend route paths and HTTP methods.
- Resolve `server.js` versus `server_new.js` entry-point ambiguity.
- Add explicit production SPA fallback behavior.
- Pin a supported Node.js version.
- Create a documented environment-variable contract without secret values.

### Phase 2 — security hardening

- Add request schema validation and allowlisted task fields.
- Encrypt or otherwise protect Google refresh/access tokens at rest.
- Implement token refresh and revocation handling.
- Remove sensitive request-body logging.
- Add rate limiting, CSRF strategy, secure cookie policy, and security headers.
- Add account disconnect/delete and provider-token revocation flows.

### Phase 3 — WhatsApp and worker architecture

- Decide whether Aevora is single-user or multi-user.
- For single-user: run Baileys as one persistent service with a protected durable volume.
- For multi-user: design per-user session ownership, durable credentials, message attribution, reconnect locking, and worker coordination.
- Replace in-memory message buffers with durable/idempotent processing where message loss is unacceptable.

### Phase 4 — production verification

- Test Google OAuth with the real production URL.
- Test Gmail access-token expiry and refresh.
- Test Calendar time zones and all-day events.
- Test WhatsApp reconnect and restart without losing session.
- Test duplicate workers and repeated job delivery.
- Test cookie behavior across the final domain arrangement.
- Test manual and automatic sync under slow AI/provider responses.

## 15. Production testing checklist

- [ ] Clean install from each lockfile succeeds on the selected Node.js version.
- [ ] Frontend production build succeeds without local-only URLs.
- [ ] `/`, `/dashboard`, direct refresh, and notification click routes work.
- [ ] Google OAuth callback returns to the production frontend.
- [ ] Cookie is set and sent on every authenticated API request.
- [ ] Logout clears the cookie in the production domain arrangement.
- [ ] Task CRUD rejects unknown fields and cross-user ownership changes.
- [ ] Gmail sync works after access-token expiry or revocation.
- [ ] Calendar sync handles all-day and timed events.
- [ ] AI provider failure returns a safe bounded error or documented fallback.
- [ ] AI task commands are schema-validated and cannot write arbitrary fields.
- [ ] WhatsApp pairing, reconnect, and process restart are tested.
- [ ] WhatsApp credentials are not in Git, logs, build artifacts, or public storage.
- [ ] Multiple users cannot see or consume one another's messages or tasks.
- [ ] Background jobs are idempotent and observable.
- [ ] Push subscriptions are removed after provider invalidation.
- [ ] Rate limits, error monitoring, backup, and alerting are active.
- [ ] Google OAuth consent-screen verification and privacy-policy requirements are satisfied for the intended user population.

## 16. Rollback strategy

1. Keep the previous frontend deployment available and use the hosting provider's instant rollback.
2. Deploy backend releases with versioned artifacts or immutable container images.
3. Do not run destructive database migrations during the first deployment; this audit found no migration framework.
4. Back up MongoDB before any schema or token-storage change.
5. Keep WhatsApp session data in a version-independent private volume and back it up securely.
6. Roll back API and worker together when the job contract changes.
7. Revoke and rotate exposed credentials immediately if a session file, token, or secret is ever committed or logged.

## 17. Final deployment readiness verdict

**Requires hybrid deployment.**

Evidence:

- The React/Vite frontend is structurally suitable for Vercel.
- Express can run on Vercel as a request-driven Node.js function, but the current backend also launches a persistent Baileys connection and a two-minute background worker.
- The current client would not reach a deployed API because it hardcodes localhost.
- Frontend and backend route contracts are already inconsistent.
- WhatsApp authentication state is filesystem-based and process-global.
- Public release has high-risk token storage, mass assignment, logging, and missing isolation controls.

The application should not be published publicly until the correctness and security findings are addressed. For a private, single-user deployment, the lowest-risk path is a persistent Docker or VPS-style host for the backend/WhatsApp worker and Vercel only for the static frontend, with the frontend/API contract and cookie configuration corrected first.

## 18. Audit limitations

This was a static, read-only audit. No deployment, build, dependency installation, database query, session deletion, external account inspection, or production request was performed. Therefore, runtime failures are labelled as confirmed static defects or predicted production behavior; they are not presented as observed production logs.

## 19. Implementation update and free-hosting assessment — 19 December 2026

The requested Phase 1 security and compatibility work has now been applied locally. No deployment, paid service, domain purchase, database change, or WhatsApp-session reset was performed.

### Applied changes

- Removed the direct `whatsapp-web.js` dependency from the clean backend dependency manifest and lockfile. The application source uses Baileys; the old local `node_modules` directory was not deleted.
- Added encrypted-at-rest storage for newly written Google OAuth secrets using AES-256-GCM, keyed by `TOKEN_ENCRYPTION_KEY` or `JWT_SECRET`. Existing plaintext values are read for compatibility and are not automatically rewritten.
- Added task-field allowlisting, security headers, and in-memory API/auth/AI/WhatsApp rate limits.
- Added a persistent, permission-restricted Baileys auth directory, a single initialization guard, bounded incoming-message buffering, and a configured WhatsApp owner check.
- Separated integration synchronization from reminder checks, added a single-worker guard, configurable intervals, persisted Gmail/Calendar checkpoints, and incremental queries. Calendar synchronization uses a one-hour overlap to avoid missing delayed updates.
- Added local AI/rule-based fallback behavior, provider quota cooldowns, and an `EMAIL_AI_ANALYSIS` switch to avoid unnecessary email AI calls.
- Added Vercel frontend API configuration, Railway configuration, a portable `Procfile`, Dockerfile, environment templates, and a resource-sampling script.

### Measured resource usage

An actual Aevora backend measurement could not be obtained in this workspace. There was no process listening on port `5000`, and the available Node processes could not be reliably attributed to this project. The observed Node process working sets ranged from approximately 30.1 MB to 96.8 MB, but those are not valid Aevora measurements and must not be used as the backend budget.

The project now includes `server/measure-resources.ps1`. Run it against the actual backend PID for at least five minutes to obtain working-set, private-memory, and CPU-time samples:

```powershell
powershell -ExecutionPolicy Bypass -File server/measure-resources.ps1 -Pid <AevoraBackendPid> -Seconds 300
```

Static build verification succeeded. The Vite production bundle was approximately 571.71 kB minified JavaScript (184.65 kB gzip) and 12.39 kB CSS (2.95 kB gzip). The build emitted a chunk-size warning. Backend JavaScript syntax checks and the offline lockfile audit completed successfully with zero reported vulnerabilities. The existing client lint command still reports 12 lint errors, chiefly unused variables and the service-worker `clients` global; these were not changed because they are unrelated to the deployment architecture.

### Suitability for ₹0 hosting

The architecture is technically suitable for a small, single-user free-hosting test on Vercel Hobby + Railway Free + MongoDB Atlas Free, provided the Railway service has persistent private storage mounted at `WHATSAPP_AUTH_DIR`, and all required environment variables are configured. The backend should remain a single instance because Baileys authentication and the worker are process-local.

However, it is not possible to guarantee reliable 24/7 WhatsApp reminders at ₹0. A persistent Baileys socket and background worker can keep a Railway service active; once free usage credit or provider quotas are exhausted, the service may sleep or stop. Therefore the correct status is **conditionally suitable for free hosting, not yet runtime-proven**. It is suitable for a personal low-volume deployment, but not for an always-on production SLA without measuring the live process and observing Railway usage.

The Vercel frontend must be built with `VITE_API_BASE_URL` pointing to the Railway backend. The backend must set `WHATSAPP_OWNER_EMAIL` or `WHATSAPP_OWNER_ID`, `TOKEN_ENCRYPTION_KEY`, `JWT_SECRET`, `CLIENT_URL`, and the provider credentials in the hosting secret manager. No secret values should be committed to the repository.
