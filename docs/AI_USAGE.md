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

## Activity 4. Authentication and account isolation

I used Code0 to check how DueFlow handles sessions and keeps users' tasks separate. It helped require a private session secret, regenerate the session after registration, handle failed logout and limit sample data changes to a verified account. The changes and eight new tests are in `59777d1`.

**What I checked.** I compared two dashboards. My account showed two active tasks and the second account showed zero. This confirmed the visible difference. The automated tests used database doubles to check ownership and session handling.

## Activity 5. Pre-submission review

I asked Code0 to review the API routes, navigation, installation instructions and tracked configuration, and to run the tests and build without writing to a real database. It found outdated setup and test information, a missing single-task endpoint in the README and a possible zero-minute state when reopening a task.

**Verification and outcome.** A separate assistant-run check confirmed 26 passing server tests and a successful production build with Vite's `--configLoader runner`. The default loader encountered a Windows permission error in the sandbox. I subsequently confirmed persistence after restarting the server. A clean installation remains unverified.

**Assistant follow-up.** Code0 reproduced the reopening defect with a mock task. Both the toggle and edit paths kept every logged minute while marking the task active. Code0 added four tests, confirmed the two full-progress cases failed before the fix, and applied a shared reopening rule that preserves partial progress. All 30 isolated tests passed. Code0 also updated the package names and documentation, removed an unused client helper and verified the production build with Vite's runner loader. The isolated installation check could not start.

## Independent checks

1. I located the create and update branches in `handleSaveTask` in App.jsx and the call to `refreshPlanAndTasks` after saving. I created a task and confirmed it remained after a refresh.
2. I checked the available hours when the dashboard first showed a seven-hour combined shortage. Sunday had only three hours available. I corrected the date-specific settings to give Sunday five hours.
3. I compared the revised warning with the arithmetic. The report alone was three hours short and the two tasks together were five hours short. I also ran the server suite locally and saw 26 passes and zero failures.
4. I compared the two account dashboards and checked that both active tasks remained after a backend restart.
5. I checked the running application by creating, editing, completing, reopening and deleting a test task. The production build check was assistant-run.

[Testing evidence](TESTING.md)

Antigravity also prepared a separate demonstration account, exercised the browser interface and captured the presentation screenshots. These browser checks are recorded separately from my manual tests.
