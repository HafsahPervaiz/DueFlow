# AI-Assisted Development & Code0 Usage Log

This document transparently tracks AI tools used during the development of **Cadence — Deadline Conflict Avoidance Planner**, separating completed assistance from pending **Code0** VS Code review activities.

---

## Part 1: Completed AI Assistance (Antigravity)

| Field | Details |
| :--- | :--- |
| **AI Tool Used** | Antigravity |
| **Development Activity** | Full-stack MERN scaffolding, planner engine design, frontend UI, and unit test suite |
| **Problem / Objective** | Build a clean, student-understandable MERN application implementing deadline conflict detection, flexible workload distribution, available time finder, and light/dark theming |
| **Assistance Received** | Generated Express/Mongoose backend models, REST controllers, `plannerEngine.js` rule-based conflict/scheduling functions, `node:test` unit tests, React + Bootstrap 5 UI pages, and documentation |
| **Relevant Files** | `server/utils/plannerEngine.js`, `server/models/Task.js`, `server/models/Settings.js`, `server/controllers/*`, `server/tests/*`, `client/src/*`, `README.md`, `docs/PROJECT_GUIDE.md` |
| **Independent Verification Performed** | Executed `node --test tests/*.test.js` (12/12 unit tests passing) and `npm run build` in `client/` (Vite production bundle verified); pending live MongoDB connection & manual UI walkthrough |
| **Final Outcome** | Core backend, planner engine, frontend build, and automated unit tests verified |
| **Related Git Commit** | Initial milestone commits in local Git history |

---

## Part 2: Pending Code0 VS Code Extension Activities

> **Note**: The activities below are templates prepared for genuine **Code0** (`frigga.code0`) usage inside VS Code. Do not mark them complete until you have actually performed and verified each activity in VS Code.

### Activity 1: Architecture & Codebase Understanding (Pending)
- **AI Tool Used**: Code0 (VS Code Extension)
- **Development Activity**: Codebase walkthrough and architecture review
- **Problem / Objective**: Verify understanding of how `App.jsx`, `plannerEngine.js`, and MongoDB models interact
- **Assistance Received**: *(To be filled after using Code0)*
- **Relevant Files**: `server/server.js`, `server/utils/plannerEngine.js`, `client/src/App.jsx`
- **Independent Verification Performed**: *(To be filled)*
- **Final Outcome**: Pending
- **Related Git Commit**: *(Optional)*

### Activity 2: Deadline Conflict Calculation Verification (Pending)
- **AI Tool Used**: Code0 (VS Code Extension)
- **Development Activity**: Review edge cases in `plannerEngine.js` (same-day deadlines, partial progress, unavailable days)
- **Problem / Objective**: Confirm conflict detection and shortage explanations are accurate and explainable
- **Assistance Received**: *(To be filled after using Code0)*
- **Relevant Files**: `server/utils/plannerEngine.js`, `server/tests/plannerEngine.test.js`
- **Independent Verification Performed**: *(To be filled)*
- **Final Outcome**: Pending
- **Related Git Commit**: *(Optional)*

### Activity 3: Backend Validation & Error Handling Review (Pending)
- **AI Tool Used**: Code0 (VS Code Extension)
- **Development Activity**: Audit `taskController.js`, `settingsController.js`, and `validation.js` for edge-case inputs
- **Problem / Objective**: Ensure invalid payloads, bad ObjectIds, and database errors return clean HTTP responses
- **Assistance Received**: *(To be filled after using Code0)*
- **Relevant Files**: `server/utils/validation.js`, `server/controllers/taskController.js`, `server/middleware/errorHandler.js`
- **Independent Verification Performed**: *(To be filled)*
- **Final Outcome**: Pending
- **Related Git Commit**: *(Optional)*

### Activity 4: Additional Edge-Case Tests or Enhancement (Pending)
- **AI Tool Used**: Code0 (VS Code Extension)
- **Development Activity**: Add an extra unit test or small UI/API improvement guided by Code0
- **Problem / Objective**: Strengthen test coverage and verify end-to-end functionality with live MongoDB
- **Assistance Received**: *(To be filled after using Code0)*
- **Relevant Files**: `server/tests/*`
- **Independent Verification Performed**: *(To be filled)*
- **Final Outcome**: Pending
- **Related Git Commit**: *(Optional)*
