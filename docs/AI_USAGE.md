# AI-assisted development of DueFlow

Antigravity helped implement the React interface, Express APIs, MongoDB models, authentication, planning logic and initial tests. ChatGPT helped with planning, review and documentation. The activities below used Code0 in VS Code with Codex.

## 1. Trace a new task through the MERN stack

**Goal.** Understand how the dashboard receives a newly saved task.

**Assistance and outcome.** Code0 traced the form submission through the client API, server route, controller and database model. This read-only review identified where to look if a saved task fails to appear.

**Source check.** A separate assistant review confirmed that `TaskFormModal.jsx` calls the save handler in `client/src/App.jsx`. For a new task, `handleSaveTask` calls `api.createTask`. The POST route calls the server controller, which validates the payload, takes the user ID from the session and calls `Task.create`. The client then calls `refreshPlanAndTasks`.

## 2. Investigate misleading deadline warnings

**Goal.** Check whether each warning reflected the work that could fit by the actual deadline.

**Assistance and outcome.** Code0 ran the original 14 server tests and additional scenarios. The original tests passed, but the extra checks identified three issues. An earlier shortfall could affect a later task, work outside the visible days could appear impossible, and a warning could confuse the shortage for one task with the combined shortage. No files were edited during this review.

**Arithmetic check.** With five hours available, an eight-hour task alone is three hours short. Adding a two-hour task due at the same time makes the total shortage five hours.

## 3. Fix the warnings and add regression tests

**Assistance and outcome.** I approved the targeted plan. Code0 updated `server/utils/plannerEngine.js` and `server/tests/plannerEngine.test.js`. The planner reserves only time earlier work could use, distinguishes deferred work from missed work, and explains both shortage figures. I committed and pushed the two files in `ad66908`.

**Automated verification.** A separate assistant-run check of `npm.cmd --prefix server test` passed 18 of 18 tests. The four new cases check morning versus afternoon capacity, a short display window, a mix of deferred and impossible work, and a shared deadline.

## Personal verification checklist

These checks are pending. The automated results above do not establish manual verification.

- [ ] Create a task, refresh the page and confirm that the task remains visible. Locate the save and refresh calls in App.jsx.
- [ ] Compare the shared-deadline warning with the three-hour and five-hour shortages calculated above.
- [ ] Run the server suite locally and inspect the four new results.
