# DueFlow verification

## Manual checks

| Check | Expected result | Observed result |
|---|---|---|
| Task lifecycle | Saved changes survive a refresh and the task can be removed | Created, refreshed, edited, completed, reopened and deleted a test task |
| Account switching | Each dashboard shows its own tasks | One account showed two active tasks and the second showed zero |
| Persistence | Both active tasks remain after restarting the API | Both remained after the restart and browser refresh |
| Shared deadline | With 5h available, 8h alone lacks 3h and 2h + 8h lacks 5h | Both warnings matched. Revision was safe and the report was at risk |

![Dashboard showing the individual and combined shortages](evidence/deadline-conflict.png)

## Automated checks

I ran `npm.cmd --prefix server test` from the repository root. All 26 tests passed, including the four planner regressions. The isolated tests use database doubles where needed.

![Terminal output showing 26 passing tests](evidence/backend-tests.png)

The assistant verified the frontend production build with Vite's runner config loader after the default loader encountered a Windows permission error.

### Assistant verification during Activity 5

The assistant ran `npm.cmd --prefix server test` before changes (26 passed), then added four isolated tests. The toggle and edit tests failed before the fix because a fully logged task reopened as In Progress. After the fix, all 30 passed. The tests use a mock task and the planner to check logged minutes, completion dates, active and completed counts, accomplishments and remaining workload.

The standard build encountered a Windows access error loading the Vite configuration. `npm.cmd --prefix client run build -- --configLoader runner` succeeded. The isolated installation check could not start, so clean installation remains unverified.

## Antigravity browser checks

Antigravity reported that registration, login, saving availability, reloading nine demo tasks, risk badges, weekly allocations, Insights charts, focus task selection, timer display and theme switching worked. These checks used a separate demo account.

## Scope

A clean installation and a complete focus timer cycle were not verified. The two-account dashboard comparison covers visible results. The server tests also check ownership rules with mocked database operations.
