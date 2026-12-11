# HireTrack — Internship & Job Application Tracker (MERN)

HireTrack is a full-stack MERN application that replaces the messy spreadsheet students use during placement season. You add each role you're interested in, move it through a pipeline (Wishlist → Applied → Online Assessment → Interview → Offer / Rejected), and the dashboard shows deadlines due this week, your response rate and where every application stands.

> **The problem:** during placements and off-campus hunting, applications are scattered across job portals, emails and notes. Deadlines get missed and it's hard to tell which applications are still active. HireTrack puts every application, deadline and status in one place.

![Landing page — dark mode](docs/screenshots/landing-dark.png)

---

## Features

**Accounts and security**

- Register and log in with email and password (passwords hashed with bcrypt)
- JWT authentication; protected API routes and protected React routes
- Every application is scoped to its owner, so one user can never read, edit or delete another user's data (covered by tests)
- Rate limiting on login and register, security headers with Helmet, CORS restricted to the frontend origin

**Applications**

- Create, view, edit and delete applications (company, role, status, priority, job type, work mode, location, stipend, applied date, deadline, job link, notes)
- Search by company, role or location; filter by status and priority; sort by updated date, created date, deadline or company; paginated results
- Quick add from the landing page: type "Backend Intern at Acme" and the form opens prefilled
- The applied date is filled in automatically when an application moves past Wishlist

**Dashboard and board**

- Stat cards: total, active, interviews, offers and response rate
- Pipeline bar showing how many applications are in each stage
- "Deadlines this week" list (closed applications excluded) and a recently updated list
- Kanban board: drag cards between columns to change status, with optimistic updates that roll back if the API call fails. A "Move to" menu does the same thing for keyboard and touch users.

**UI/UX**

- Dark and light mode, saved in the browser, with no flash of the wrong theme on load
- Responsive layout: on phones the table becomes stacked cards
- Validation on both sides: instant checks in the browser, then server errors shown beside the matching field
- Loading, empty and error states on every page, plus toast notifications

---

## Tech stack

| Layer      | Technology                                                                 |
| ---------- | -------------------------------------------------------------------------- |
| Database   | MongoDB with Mongoose ODM                                                  |
| Backend    | Node.js, Express 5, Zod (validation), JSON Web Tokens, bcryptjs           |
| Security   | Helmet, CORS, express-rate-limit                                           |
| Frontend   | React 19, React Router 7, Axios, Vite, lucide-react icons, plain CSS (variables for theming) |
| Testing    | Jest + Supertest + mongodb-memory-server (API), Vitest + React Testing Library (UI) |
| Tooling    | Prettier, Nodemon, Concurrently, Code0 VS Code extension                   |

---

## Architecture

```mermaid
flowchart LR
  subgraph Browser["React app (Vite, port 5173)"]
    Pages["Pages<br/>Landing · Login · Dashboard · Applications · Board"]
    Ctx["Contexts<br/>Auth · Theme · Toast"]
    Api["api/client.js<br/>Axios + JWT interceptor"]
    Pages --> Ctx
    Pages --> Api
  end

  subgraph Server["Express API (port 5000)"]
    Routes["Routes<br/>/api/auth · /api/applications"]
    MW["Middleware<br/>protect (JWT) · validate (Zod)"]
    Ctrl["Controllers<br/>business logic"]
    Models["Mongoose models<br/>User · Application"]
    Err["Central error handler"]
    Routes --> MW --> Ctrl --> Models
    Ctrl -. errors .-> Err
  end

  DB[("MongoDB")]
  Api -- "HTTP + JSON<br/>Authorization: Bearer token" --> Routes
  Models --> DB
```

**Request flow example: moving a card on the board**

1. React updates the card's column immediately (optimistic update).
2. Axios sends `PATCH /api/applications/:id` with `{ "status": "interview" }` and the JWT attached.
3. `protect` verifies the token and loads the user. `validate` checks the id and body with Zod.
4. The controller finds the application **for that user only**, applies the change, auto-fills `appliedDate` if needed, and saves.
5. The API returns the saved document. If anything fails, React moves the card back and shows a toast.

### Folder structure

```
hiretrack/
├── server/
│   ├── src/
│   │   ├── config/        env.js (settings), db.js (Mongo connection)
│   │   ├── models/        User.js, Application.js
│   │   ├── validators/    schemas.js (Zod schemas for every request)
│   │   ├── middleware/    auth.js, validate.js, errorHandler.js
│   │   ├── controllers/   authController.js, applicationController.js
│   │   ├── routes/        authRoutes.js, applicationRoutes.js
│   │   ├── utils/         ApiError.js
│   │   ├── scripts/       seed.js (demo data)
│   │   ├── app.js         builds the Express app (exported for tests)
│   │   └── server.js      connects to MongoDB, then starts listening
│   └── tests/             auth.test.js, applications.test.js
├── client/
│   └── src/
│       ├── api/           client.js (Axios setup), services.js (API calls)
│       ├── context/       AuthContext, ThemeContext, ToastContext
│       ├── components/    AppLayout, ApplicationForm, ApplicationModal, Modal, ProtectedRoute, ui
│       ├── pages/         Landing, AuthPages, Dashboard, Applications, Board, NotFound
│       ├── hooks/         useDebounce
│       ├── utils/         constants, format, validateApplication
│       ├── styles/        tokens.css (theme colours), base, landing, app
│       └── test/          Vitest tests
└── docs/screenshots/
```

### REST API

All responses are JSON: `{ success, data?, message?, details? }`.

| Method | Endpoint                    | Auth | Description                                                                   |
| ------ | --------------------------- | ---- | ----------------------------------------------------------------------------- |
| GET    | `/api/health`               | –    | API and database status                                                       |
| POST   | `/api/auth/register`        | –    | Create an account, returns `{ token, user }`                                  |
| POST   | `/api/auth/login`           | –    | Log in, returns `{ token, user }`                                             |
| GET    | `/api/auth/me`              | ✔    | Current user                                                                  |
| GET    | `/api/applications`         | ✔    | List. Query: `search`, `status`, `priority`, `sort`, `page`, `limit` (max 100) |
| POST   | `/api/applications`         | ✔    | Create (company and role required)                                            |
| GET    | `/api/applications/stats`   | ✔    | Counts per status, response rate, deadlines in the next 7 days, recent        |
| GET    | `/api/applications/:id`     | ✔    | Get one                                                                       |
| PATCH  | `/api/applications/:id`     | ✔    | Update any subset of fields                                                   |
| DELETE | `/api/applications/:id`     | ✔    | Delete                                                                        |

Error codes: `400` validation, malformed id or invalid JSON · `401` missing, invalid or expired token · `404` not found (also returned for another user's data) · `409` email already registered · `429` too many auth attempts · `500` unexpected error.

---

## Setup and installation

**Prerequisites:** Node.js 18 or newer, plus MongoDB, either local ([MongoDB Community Server](https://www.mongodb.com/try/download/community)) or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster.

```bash
# 1. Clone
git clone https://github.com/<your-username>/hiretrack.git
cd hiretrack

# 2. Install root tools, server and client dependencies
npm run install:all

# 3. Configure the API
cp server/.env.example server/.env        # Windows PowerShell: Copy-Item server/.env.example server/.env
#    then edit server/.env: set MONGO_URI and a long random JWT_SECRET

# 4. (Optional) load demo data. Login: demo@hiretrack.dev / demo1234
npm run seed
```

## Running the application

```bash
npm run dev
```

This starts both apps together:

- API at http://localhost:5000 (check http://localhost:5000/api/health)
- React app at http://localhost:5173 (Vite forwards `/api` requests to the API)

To run them separately: `npm run dev --prefix server` and `npm run dev --prefix client`.

**Production build:** `npm run build --prefix client` writes static files to `client/dist`. Set `VITE_API_URL` (see `client/.env.example`) to the deployed API URL, and set `CLIENT_URL` on the server to the deployed frontend URL.

## Testing

```bash
npm test                     # runs both suites
npm test --prefix server     # 28 API integration tests (Jest + Supertest)
npm test --prefix client     # 13 UI and utility tests (Vitest + Testing Library)
```

The API tests start a throwaway in-memory MongoDB (`mongodb-memory-server`), so they never touch your real data. The first run downloads a MongoDB binary, which takes a minute.

**What is tested**

- Auth: register, password hashing, duplicate email (409), weak password and email validation, login success, the same error for a wrong password and an unknown email, token required, invalid token
- Applications: create with defaults, auto applied date, field validation, unknown fields rejected, auth required, list, filter, search (including regex characters such as `.*`), pagination and sort, invalid query, get, malformed and missing id, update, empty update rejected, delete, **cross-user access blocked**
- Stats: counts per status, response rate, active count, deadline window (rejected excluded), empty state
- Errors: unknown route 404, malformed JSON 400, health check
- UI: form validation, trimmed submit values, server errors mapped to fields, edit prefill, date helpers, quick-add parser

**Bugs found and fixed while testing**

1. **Quick add lost its prefill after registering.** Found during an end-to-end run of the flow: landing page, then register, then the form. After signing up, the redirect from the auth page dropped the router state that carried the prefilled role and company. Fixed by forwarding `location.state` through the `<Navigate>` redirect.
2. **The sixth board column was cut off** at laptop widths, and long column names wrapped. Fixed the column widths and made long labels truncate.
3. **The header overflowed on phones** (390 px wide), pushing the logout button off screen. Simplified the header on mobile.
4. **A date test depended on the machine's timezone.** Fixed it to use a midday timestamp so it passes everywhere.

**Edge cases handled by design**

- Search text is escaped before it becomes a MongoDB regex, so input like `.*` is treated literally (covered by a test).
- The search box is debounced, and responses from older requests are ignored, so fast typing never shows stale results.
- Deleting the last item on a page moves you back one page instead of showing an empty page.

---

## Screenshots

| Dark | Light |
| ---- | ----- |
| ![Landing dark](docs/screenshots/landing-dark.png) | ![Landing light](docs/screenshots/landing-light.png) |
| ![Dashboard dark](docs/screenshots/dashboard-dark.png) | ![Dashboard light](docs/screenshots/dashboard-light.png) |
| ![Applications dark](docs/screenshots/applications-dark.png) | ![Applications light](docs/screenshots/applications-light.png) |
| ![Board dark](docs/screenshots/board-dark.png) | ![Board light](docs/screenshots/board-light.png) |

Form validation and the mobile layout:

<img src="docs/screenshots/form-errors-dark.png" width="640" alt="Form validation" /> <img src="docs/screenshots/mobile-applications.png" width="220" alt="Mobile layout" />

**Demo video:** _<add a 1–2 minute Loom or YouTube link here>_

---

## AI development experience: Code0

<!--
  ✏️ FILL THIS IN YOURSELF after actually using Code0 in VS Code.
  Evaluators can ask you about any of these, so describe only what really happened.
  For each task: what you asked Code0, what it gave you, what you checked or changed yourself, and the result.
-->

I used the [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) as a pair programmer throughout development. I treated its output as a draft: I reviewed every suggestion, ran the tests, and changed or rejected code that didn't fit the architecture.

| #   | Task | How Code0 helped | What I verified myself | Outcome |
| --- | ---- | ---------------- | ---------------------- | ------- |
| 1   | _e.g. Understanding the request flow_ | _…_ | _…_ | _…_ |
| 2   | _e.g. Generating Supertest cases for the applications API_ | _…_ | _…_ | _…_ |
| 3   | _e.g. Debugging the quick-add prefill being lost after register_ | _…_ | _…_ | _…_ |
| 4   | _e.g. Refactoring the stats endpoint into one aggregation_ | _…_ | _…_ | _…_ |
| 5   | _e.g. Reviewing the Board's optimistic update and rollback_ | _…_ | _…_ | _…_ |

**What worked well:** _…_

**Where I had to correct it:** _…_

---

## Known limitations

- **Token storage:** the JWT is kept in `localStorage`, which is simple but readable by injected scripts if an XSS bug ever existed. A production version would use an httpOnly cookie with refresh tokens.
- **Board size:** the board loads up to 100 applications (the API's page limit) and shows a notice beyond that.
- **Drag and drop** uses the HTML5 API, which doesn't work on touch screens. The "Move to" menu on each card covers phones.
- **Dates** are stored as calendar dates in UTC. For users far west of UTC (the Americas), a date could display one day early. This doesn't affect India (UTC+5:30).
- **Rate limiting** is in memory, so it resets on restart and isn't shared across multiple server instances.
- **No reminders or notifications yet.** Deadlines appear on the dashboard but aren't emailed.

## Possible next steps

Email reminders for deadlines, CSV import and export, httpOnly cookie sessions, an activity timeline per application, and deployment with CI running the tests.

---

**Author:** Anushka Srivastava · [GitHub](https://github.com/anu091104) · [LinkedIn](https://linkedin.com/in/anushka0904)
