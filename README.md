# DueFlow — Deadline & Workload Planner

**DueFlow** is a MERN stack personal workload and deadline planning web application built for students, interns, and working professionals who juggle overlapping assignments, exams, assessments, and personal commitments.

DueFlow compares your **remaining task effort** against your **realistic daily productive availability** before each deadline, detects time shortages in advance, suggests a flexible day-by-day plan, and helps you use spare time slots effectively.

---

## Can both tasks fit before the deadline?

With five productive hours left, an eight-hour report is **three hours short**. Add two hours of higher-priority revision due at the same time and the **combined shortage becomes five hours**. DueFlow shows both numbers so the user can see how much work needs to move.

[See the verified warning](docs/evidence/deadline-conflict.png) · [Testing results](docs/TESTING.md) · [Code0 activities](docs/AI_USAGE.md)

![Weekly planner with four hours allocated on Monday and Tuesday](docs/screenshots/04-weekly-planner.png)

[Dashboard](docs/screenshots/02-dashboard.png) · [Tasks](docs/screenshots/03-tasks.png) · [Insights](docs/screenshots/06-insights.png) · [Focus mode](docs/screenshots/07-focus-mode.png) · [Sign in](docs/screenshots/01-login.png) · [Dark mode](docs/screenshots/08-dark-mode.png)

## Problem Statement

Conventional task managers record deadlines and checklists, but leave users to figure out on their own whether they actually have enough productive hours to finish everything on time. A task due tomorrow cannot be completed using free hours next weekend, and unexpected schedule changes quickly make static plans outdated.

## Proposed Solution

DueFlow uses transparent, rule-based JavaScript calculations on the backend to:
- Evaluate cumulative workload against productive time available **before each deadline**.
- Classify tasks as **Safe**, **Tight**, **At Risk**, or **Overdue** with plain-language explanations.
- Distribute remaining work into realistic daily capacity without rigid hour-by-hour timetables.
- Automatically recalculate the plan whenever tasks, progress, or availability change.
- Distinguish **Fixed** deadlines (exams, assessments) from **Flexible** deadlines (self-study, personal projects) when suggesting conflict resolutions.

## Target Users

- University students managing assignments, practicals, and examinations.
- Interns and job applicants balancing technical assessments and interviews.
- Working professionals tracking overlapping deliverables.

---

## Features & Functionality

- **Authentication & User Profile**: Registration, login, logout, `bcrypt` password hashing, persistent MongoDB-backed sessions (`express-session` + `connect-mongo`), CSRF protection, editable profile, and strict per-user data isolation.
- **Dashboard & Workload Overview**: Sage & Sand welcome banner, circular Chart.js daily workload utilisation ring, clickable summary cards (Active tasks, Completed today, At risk), conflict warnings, today's tasks, and upcoming deadlines.
- **Task Management & Subtasks**: Create, edit, delete (with confirmation), complete/reopen tasks, manage checklist subtasks, log partial progress, search, filter (status, category, priority, Fixed/Flexible), and sort.
- **Availability & Preferences**: Configure weekday productive hours, daily active time windows (`startTime`–`endTime`), unavailable days, date-specific overrides, display name, and light/dark theme.
- **Deadline Conflict Detection**: Cumulative and individual shortage detection, same-day deadline handling, and human-readable conflict explanations.
- **Flexible Workload Distribution & Weekly Planner**: Week-by-week view (Previous / Current / Next week) with daily capacity bars, suggested allocations, and overloaded-day indicators.
- **Available Time Finder**: Select `15m`, `30m`, `45m`, `1h`, `2h`, or a custom duration to find pending tasks that fit right now (or partial-progress suggestions).
- **Productivity Insights & Accomplishments**: Data-driven Chart.js summaries (task status, remaining workload by category), plus daily/weekly/monthly completion counts, recent completion history, and milestone badges.
- **Focus Mode**: Optional 25-minute / 50-minute session timer linked to active tasks to log elapsed minutes directly to task progress.

---

## Technologies Used

- **Frontend**: React 18, Vite, JavaScript (JSX), React Router, Bootstrap 5, Bootstrap Icons, Custom CSS variables (Light/Dark themes), Chart.js (`react-chartjs-2`), Native Fetch API.
- **Backend**: Node.js, Express.js, dotenv, cors, bcrypt, express-session and connect-mongo.
- **Database**: MongoDB with Mongoose ODM.
- **Testing**: Node.js built-in test runner (`node --test`).

---

## Application Architecture & Folder Structure

```text
Deadline-Planner/
├── client/                     # React + Vite frontend
│   ├── src/
│   │   ├── components/         # Reusable UI (Sidebar, Modals, Toast, EmptyState)
│   │   ├── pages/              # Auth, Dashboard, Tasks, WeeklyPlanner, Insights, Focus, Settings
│   │   ├── services/api.js     # Fetch API client for backend REST endpoints
│   │   ├── styles/theme.css    # Light/Dark CSS variables and layout styles
│   │   ├── utils/formatters.js # Duration, date, and badge helpers
│   │   ├── App.jsx             # Root routing, theme state, global data sync
│   │   └── main.jsx            # React entry point
│   ├── index.html
│   └── vite.config.js          # Proxies /api to http://localhost:5000
├── server/                     # Node.js + Express backend
│   ├── config/db.js            # MongoDB connection helper
│   ├── controllers/            # Auth, task, settings and planner handlers
│   ├── middleware/             # Session, CSRF, database and error checks
│   ├── models/                 # Mongoose schemas (User, Task, Settings)
│   ├── routes/                 # Auth, tasks, settings and planner endpoints
│   ├── tests/                  # Isolated tests and separate live API check
│   ├── utils/
│   │   ├── plannerEngine.js    # Conflict detection, scheduling & time finder
│   │   ├── sampleData.js       # Relative-date demonstration dataset
│   │   ├── seedRunner.js       # Optional CLI seed script
│   │   ├── sessionSecret.js    # Required session secret check
│   │   └── validation.js       # Request payload & ObjectId validation
│   ├── .env.example
│   └── server.js               # Express app entry point
├── docs/
│   ├── PROJECT_GUIDE.md        # Architecture and request flow
│   ├── TESTING.md              # Verification records
│   ├── evidence/               # Screenshots
│   └── AI_USAGE.md             # Transparent AI & Code0 usage log
├── .gitignore
└── README.md
```

---

## Database Design

1. **`users` Collection (`server/models/User.js`)**:
   - `firstName`, `lastName`, `email` (unique, lowercase), `passwordHash` (bcrypt-hashed, excluded from JSON), `headline`
2. **`tasks` Collection (`server/models/Task.js`)**:
   - `userId` (ObjectId ref to `User`), `title`, `description`, `category` (`Academic`, `Internship`, `Work`, `Personal`, `Other`)
   - `deadline` (Date), `estimatedMinutes` (Integer >= 5), `completedMinutes` (Integer >= 0)
   - `priority` (`High`, `Medium`, `Low`), `status` (`Pending`, `In Progress`, `Completed`)
   - `deadlineType` (`Fixed`, `Flexible`), `resourceLink` (optional URL), `completedAt` (Date)
   - `subtasks`: Embedded array of `{ title, isCompleted }`
3. **`settings` Collection (`server/models/Settings.js`)**:
   - Per-user configuration document (`userId` unique)
   - `displayName`, `theme` (`light` | `dark`)
   - `weeklyAvailability`: Per-weekday `{ isAvailable, startTime, endTime, productiveMinutes }`
   - `dateOverrides`: Array of `{ date, isAvailable, startTime, endTime, productiveMinutes, note }`

---

## Important API Endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register a new user account and start session |
| `POST` | `/api/auth/login` | Log in with email and password |
| `POST` | `/api/auth/logout` | Destroy session and log out |
| `GET` | `/api/auth/me` | Fetch current authenticated user |
| `PUT` | `/api/auth/profile` | Update user profile details |
| `GET` | `/api/health` | Check server and MongoDB connection status |
| `GET` | `/api/tasks` | List tasks with optional search, filter, and sort params |
| `POST` | `/api/tasks` | Create a new task with validation |
| `GET` | `/api/tasks/:id` | Retrieve one task for the signed-in user |
| `PUT` | `/api/tasks/:id` | Update task fields or subtasks |
| `DELETE` | `/api/tasks/:id` | Delete a task |
| `PATCH` | `/api/tasks/:id/toggle` | Toggle task between Completed and Pending/In Progress |
| `PATCH` | `/api/tasks/:id/progress` | Log additional completed minutes |
| `GET` | `/api/settings` | Fetch user availability and preferences |
| `PUT` | `/api/settings` | Update availability, overrides, display name, or theme |
| `GET` | `/api/planner` | Run conflict detection and daily workload distribution |
| `GET` | `/api/planner/available-time?minutes=30` | Find tasks fitting within a free duration |
| `POST` | `/api/planner/seed` | Optionally load relative-date demonstration tasks |

---

## Workload Distribution & Conflict Detection Logic

All duration math uses **integer minutes** and **local time** (`server/utils/plannerEngine.js`):
1. **Daily Availability**: Checks `dateOverrides` first, then `weeklyAvailability`. Today's capacity is capped by the remaining minutes between the current time and the configured `endTime` so past hours are never counted.
2. **Cumulative Conflict Check**: Incomplete tasks are sorted by `deadline` ascending, then `priority` (`High` > `Medium` > `Low`). For each task, cumulative remaining minutes are compared against total productive minutes available between `now` and that task's exact deadline:
   - **Overdue**: Deadline has already passed.
   - **At Risk**: Cumulative or individual remaining effort exceeds available minutes before the deadline.
   - **Tight**: No shortage, but remaining buffer is under 60 minutes or utilisation is >= 85%.
   - **Safe**: Sufficient capacity with comfortable buffer.
3. **Flexible Distribution**: Remaining minutes are allocated day-by-day up to each task's deadline without exceeding daily capacity. Any overflow is explicitly reported under `unscheduledWork`.

---

## Prerequisites & Installation

- **Node.js** (20.8.0 or newer, tested on v24.19.0) and **npm**
- **MongoDB** (local Community Server on `127.0.0.1:27017` or a MongoDB Atlas connection string)

Clone the repository and open the project folder.

```bash
git clone https://github.com/HafsahPervaiz/DueFlow.git
cd DueFlow
```

### 1. Configure Environment Variables

Create `server/.env` from `server/.env.example`:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/cadence_planner
CLIENT_URL=http://localhost:5173
SESSION_SECRET=
```

Set `SESSION_SECRET` to a private value generated from at least 32 random bytes.
Keep it out of version control. The server refuses to start if it is missing or blank.

### 2. Install Dependencies

```bash
npm --prefix server ci
npm --prefix client ci
```

### 3. Run the Application

Start the backend (in `server/`):
```bash
npm run dev
```

Start the frontend (in `client/`):
```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

### Optional Sample Data

You can load demonstration tasks from **Settings -> Load Sample Tasks** in the UI, or via CLI in `server/`:
```bash
npm run seed -- --userId YOUR_TEST_ACCOUNT_ID
```

Use the 24-character MongoDB ID of an existing disposable account. The CLI refuses
to overwrite existing tasks unless you add `--replace`, which deletes all tasks
for that account before inserting samples. Use only on a test database.

---

## Testing

From the repository root, run `npm.cmd --prefix server test` for the isolated
suite. Authentication and ownership tests use in-memory doubles. The separate
live API check writes database records and requires a disposable database.

Run backend unit tests (using Node's built-in test runner):
```bash
cd server
npm test
```

All 30 isolated server tests passed. They cover the following cases.

- Authentication, session validation, account isolation and user-specific sample data
- Shortage detection (Case A: 8h required vs 5h available = 3h short)
- Early deadline protection (Case B: early shortage not masked by later weekly hours)
- Completed task exclusion (Case C)
- Partial progress subtraction (Case D)
- Reopening through the status toggle or edit form, including workload and dashboard counts
- Unavailable days & date overrides
- Same-day deadline & current-time window capping
- Overdue task classification
- Multiple tasks sharing a deadline & Fixed vs Flexible suggestions
- Daily/weekly/monthly accomplishments & milestones
- Available Time Finder filtering & sorting
- Empty task list handling
- Input validation & ObjectId checks
- Four planner regressions covering missed deadlines, deferred work, mixed shortages and shared-deadline messages

Run live API, auth, isolation, and MongoDB integration checks (requires Atlas IP whitelist / running MongoDB):
```bash
cd server
node tests/liveApiCheck.js
```

Verify frontend production build:
```bash
cd client
npm run build
```

---

If Windows denies access while Vite loads its config, run this from the repository root in PowerShell. It writes the build to a temporary folder.

```powershell
npm.cmd --prefix client run build -- --configLoader runner --outDir "$env:TEMP/dueflow-build-check"
```

## Known Limitations

- **Rule-Based Heuristic**: Uses deterministic deadline-first + priority sorting rather than mathematical optimisation; it provides practical daily suggestions rather than guaranteed optimal schedules.
- **Local Timezone Assumption**: Designed around the user's local system timezone (tested for India Standard Time).
- **Live MongoDB Required for Persistence**: All task and settings endpoints require a running MongoDB instance (local or Atlas); only the UI theme preference is cached in `localStorage`.

---

## AI-Assisted Development

Antigravity helped build the MERN application and initial tests. ChatGPT helped with planning, review and documentation. I used the Code0 extension in VS Code with Codex for five activities.

1. **Trace task creation.** Code0 mapped the React form, Express route, MongoDB write and dashboard refresh.
2. **Review deadline warnings.** Additional scenarios revealed three inconsistencies that the original 14 tests missed.
3. **Correct and test the planner.** Code0 helped revise risk calculations and warning text and add four regression tests. All 18 server tests passed on commit `ad66908`.
4. **Review account isolation.** Code0 helped tighten session handling and sample data ownership and add eight tests in commit `59777d1`.
5. **Check submission readiness.** Code0 reviewed routes, setup and tracked files, then fixed task reopening and added four tests. The suite grew from 26 to 30 passing tests. Vite built with the alternate config loader.

See [the AI usage log](docs/AI_USAGE.md) for the evidence and verification steps.
