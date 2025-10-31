## Quick context

- This repo is a small two-part app:
  - Frontend: `my-numer/` — React (Vite) single-page app. Dev: `npm run dev` (Vite). Build: `npm run build`.
  - Backend: `backend/` — minimal Express API using `mysql2/promise`. Start: `npm start` (runs `node server.js`).

Ports:
- Frontend (Vite) defaults to 5173. Backend listens on port 4000 in `backend/server.js`.

Key files to open first
- `backend/server.js` — DB pool, CORS enabled, routes such as `GET /api/bisection`. Note: there is an unfinished `app.get("/api/falseposition")` line.
- `my-numer/package.json` — dev scripts (`dev`, `build`, `preview`, `lint`).
- `my-numer/src/components/*` — algorithm implementations (e.g. `Bisection.jsx`, `FalsePosition.jsx`), UI patterns and fetch usage.

Big-picture architecture and data flow
- One frontend single-page app (React + Vite) communicates with a tiny Express backend over HTTP. The frontend components call endpoints like:
  - `http://127.0.0.1:4000/api/bisection` (see `Bisection.jsx`)
  - `http://127.0.0.1:4000/api/falseposition` (see `FalsePosition.jsx`) — backend route appears incomplete.
- Backend reads from a MySQL database (`db_numer`) via `mysql2` and returns JSON rows. See the DB config in `backend/server.js` and the query `SELECT * FROM bisection ORDER BY RAND() LIMIT 1`.

Project-specific conventions and patterns (important for code changes)
- Algorithm code lives inside the React components and often uses small OOP classes:
  - Example: `Bisection.jsx` defines `class RootFindingMethod` and `class BisectionMethod extends RootFindingMethod` then instantiates them in the React component.
  - Some components use class components (`Bisection.jsx`) while others use functional hooks (`FalsePosition.jsx`). When adding a new algorithm, match the surrounding file style.
- Math expression handling:
  - Equations are passed as strings to `mathjs.evaluate(equation, { x })`. Always guard against invalid expressions (check for `isNaN` / `isFinite`).
- Iteration/result shapes vary between components — pay attention when reading or transforming results:
  - `Bisection.jsx` uses objects like `{ iteration, xl, xr, xm, fxm, error }`.
  - `FalsePosition.jsx` uses `rows` with uppercase keys `{ XL, XR, XM, FXM, ERR }`.
  - Keep case/keys consistent when editing UI or shared utilities.
- Charts: Chart.js + `react-chartjs-2` is used; components construct `{ datasets }` objects and options inside the same file (no centralized chart util).

Developer workflows (how to run, build, debug)
- Start backend (from repo root):
  - cd backend; npm install; npm start
  - The server prints `Server started on http://localhost:4000` and exposes `/api/*` endpoints.
- Start frontend (from repo root):
  - cd my-numer; npm install; npm run dev
  - Open the Vite URL (typically `http://localhost:5173`).
- Build frontend for production:
  - cd my-numer; npm run build; to preview: `npm run preview`.
- Linting: `cd my-numer; npm run lint` (ESLint configured in `my-numer/eslint.config.js`).

Integration points and external dependencies
- Backend dependencies: `express`, `cors`, `mysql2` (see `backend/package.json`).
- Frontend dependencies: `react`, `react-dom`, `chart.js`, `react-chartjs-2`, `mathjs` (see `my-numer/package.json` & top-level `package.json`).
- Database: MySQL expected. DB connection configured in `backend/server.js` (change host/user/password/database to match local phpMyAdmin).

Files you will likely edit for common changes
- Add backend endpoints or change queries: `backend/server.js`.
- Add/modify UI or algorithm code: `my-numer/src/components/` (each algorithm is self-contained).
- App routing: `my-numer/src/App.jsx`.
- Global styles: `my-numer/src/css/style.css`.

Quick verification checklist (after edits)
1. Start backend: `cd backend; npm install; npm start` — confirm `GET /` returns a simple status text and `GET /api/bisection` returns a JSON row.
2. Start frontend: `cd my-numer; npm install; npm run dev` — open UI and navigate to `/bisection` or click the card on the home page.
3. In the Bisection UI, click 'สุ่มโจทย์' (Random) to validate front→back fetch uses `http://127.0.0.1:4000/api/bisection`.

Notes & gotchas discovered in source
- `backend/server.js` contains an unfinished route `app.get("/api/falseposition")` — the frontend expects `GET /api/falseposition` (see `FalsePosition.jsx`). Be careful: finishing the endpoint is required for that feature to work.
- Message text in the UI is in Thai; maintain locale/context when modifying UI strings.
- The code mixes class components and functional components; prefer to match existing style in a file rather than converting without reason.

If anything is unclear or you want more detail (data schema for `db_numer`, sample DB rows, or guidance for adding automated tests), tell me which piece to expand and I will update this file.
