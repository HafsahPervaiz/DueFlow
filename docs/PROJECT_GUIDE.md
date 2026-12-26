# Project Guide — Understanding DueFlow

This guide explains how **DueFlow** works in practical, plain language so you can navigate, modify, and explain every part of the codebase during your technical interview.

---

## 1. Where the Application Starts

- **Backend**: Starts in `server/server.js`. It loads environment variables from `server/.env`, connects to MongoDB via `server/config/db.js`, registers Express middleware (`cors`, `express.json()`), and mounts three API route groups: `/api/tasks`, `/api/settings`, and `/api/planner`.
- **Frontend**: Starts in `client/src/main.jsx`, which loads Bootstrap 5, Bootstrap Icons, `client/src/styles/theme.css`, and renders `client/src/App.jsx`.
- **Development Proxy**: `client/vite.config.js` forwards any frontend request starting with `/api` to `http://localhost:5000`, so the React app can call `/api/tasks` directly without hardcoding server URLs.

---

## 2. What Each Major Folder Does

- `server/models/` — Mongoose schemas (`Task.js` and `Settings.js`) that define what fields are stored in MongoDB and enforce database-level validation.
- `server/controllers/` — Functions that receive HTTP requests, validate inputs, query MongoDB, and return JSON responses (`taskController.js`, `settingsController.js`, `plannerController.js`).
- `server/routes/` — Maps URL paths and HTTP methods (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) to controller functions.
- `server/utils/plannerEngine.js` — The brain of the application. Contains pure JavaScript functions for calculating daily availability, detecting deadline conflicts, distributing workload, and finding tasks for spare time.
- `server/middleware/errorHandler.js` — Catches database/validation errors and checks if MongoDB is connected (`requireDbConnection`) before running queries.
- `client/src/services/api.js` — Centralizes all `fetch()` calls to the backend so pages don't duplicate HTTP logic.
- `client/src/pages/` — The 6 main screens (`DashboardPage`, `TasksPage`, `WeeklyPlannerPage`, `InsightsPage`, `FocusModePage`, `SettingsPage`).
- `client/src/components/` — Reusable UI pieces (`Sidebar`, `TaskFormModal`, `ProgressModal`, `ConfirmModal`, `EmptyState`, `ToastBanner`).

---

## 3. Authentication & User Ownership

- **Registration & Login (`server/controllers/authController.js`)**: Passwords are never stored in plain text. `bcrypt.hash(password, 10)` generates a salted hash saved in `passwordHash` on the `User` model (`server/models/User.js`), and `toJSON` strips `passwordHash` from all API responses.
- **Sessions (`server/server.js`)**: `express-session` stores session records in MongoDB via `connect-mongo` (`dueflow.sid` HTTP-only cookie).
- **CSRF Protection & Protected Routes (`server/middleware/authMiddleware.js`)**: `requireAuth` blocks unauthenticated requests (`401`) on `/api/tasks`, `/api/settings`, and `/api/planner`. `csrfProtect` requires the custom `X-Requested-With: DueFlow` header on state-changing requests.
- **Per-User Data Isolation**: Every task and settings query includes `userId: req.session.userId`, so users can only view or modify their own data.

---

## 4. How Frontend & Backend Communicate

1. When `App.jsx` mounts, `loadAllData()` calls `api.getTasks()`, `api.getSettings()`, and `api.getPlannerOverview()` in parallel using `Promise.all`.
2. When you create, edit, delete, complete, or log time on a task, `App.jsx` sends the change to Express, waits for MongoDB to save it, and then calls `refreshPlanAndTasks()` so the conflict warnings and daily plan update immediately.
3. If the backend or MongoDB is unreachable, `App.jsx` catches the error and displays a clear **Backend Connection Unavailable** card with a retry button.

---

## 4. How a Task is Created and Stored

1. You click **Add Task** -> `TaskFormModal.jsx` opens.
2. When submitted, `TaskFormModal` converts hours + minutes into **integer minutes** (`estimatedMinutes`, `completedMinutes`) and prevents duplicate clicks with `isSubmitting`.
3. `POST /api/tasks` runs `validateTaskPayload()` in `server/utils/validation.js`, then calls `Task.create()` in MongoDB.
4. Subtasks are stored inside the same Task document as an embedded array (`subtasks: [{ title, isCompleted }]`). Subtask completion is kept separate from `completedMinutes` so checking off a step does not falsely alter time tracking.

---

## 5. How Deadline Conflict Detection Works

Look in `server/utils/plannerEngine.js` (`analyzeConflictsAndPlan`):
1. Completed tasks are excluded so they never consume future capacity.
2. Incomplete tasks are sorted by **earliest deadline first**, with **priority** (`High` > `Medium` > `Low`) as a tie-breaker.
3. Any task whose deadline is already in the past is marked **Overdue**.
4. For each upcoming task, `getAvailableMinutesBeforeDeadline()` counts productive minutes between `now` and that task's exact deadline:
   - Today's capacity is capped by remaining time before your `endTime` (so morning hours that already passed are not counted).
   - Date overrides take priority over weekly defaults.
   - Unavailable days contribute `0` minutes.
5. It compares **cumulative remaining minutes** up to that task against **available minutes before its deadline**:
   - If `cumulativeRemaining > availableBeforeDeadline`, the task is **At Risk** and a human-readable conflict message is generated.
   - If `available - cumulative < 60 minutes` or utilisation >= 85%, it is **Tight**.
   - Otherwise it is **Safe**.
6. For conflicts, `buildConflictSuggestions()` checks if any tasks in that window have `deadlineType: 'Flexible'` and suggests moving them—never automatically postponing `Fixed` deadlines.

---

## 6. Where Validation Occurs

- **Frontend (`TaskFormModal.jsx`, `ProgressModal.jsx`)**: Immediate feedback for empty titles, negative durations, or `completedMinutes > estimatedMinutes`.
- **Backend (`server/utils/validation.js` & `settingsController.js`)**: Re-validates all inputs, checks `ObjectId` format, URL format (`http://` or `https://`), and date/time formats.
- **Database (`Task.js`, `Settings.js`)**: Mongoose schema constraints act as the final safety net.

---

## 7. How to Locate & Modify Common Features

- **Change risk thresholds (e.g., Tight buffer)** -> `server/utils/plannerEngine.js` around line 270.
- **Add a new task category** -> Update the `enum` in `server/models/Task.js`, `CATEGORIES` in `client/src/components/TaskFormModal.jsx`, and filter options in `TasksPage.jsx` / `InsightsPage.jsx`.
- **Adjust light/dark theme colors** -> Edit CSS variables in `client/src/styles/theme.css`.

---

## 8. Key Technical Decisions & Limitations

- **Why store durations in integer minutes?** Avoids floating-point rounding bugs (like `0.1 + 0.2 !== 0.3` hours) and makes all math exact.
- **Why keep conflict/scheduling logic on the backend?** Single source of truth—the frontend displays calculated results instead of duplicating business logic.
- **Limitations**: Single-user mode (no login), heuristic deadline-first scheduling (not global mathematical optimisation), and requires a live MongoDB connection for persistence.
