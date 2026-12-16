# Folio Trivia — Frontend

React single-page application for **Folio Trivia**, featuring an editorial broadsheet layout, dual Dark/Light color system, live question authoring preview, and an interactive quiz experience.

## Architecture

- **State & Components:** Modern React functional components with Hooks (`useState`, `useEffect`, `useCallback`, `useRef`, `useContext`).
- **API Layer:** Centralized native `fetch` client in `src/services/api.js` proxied to `http://127.0.0.1:5000` (configured in `package.json`).
- **Design System:** Tokenized CSS custom properties in `src/stylesheets/index.css` supporting:
  - **Midnight Obsidian & Warm Gold** (`data-theme="dark"`, default)
  - **Porcelain & Burnished Gold** (`data-theme="light"`)
  - Theme preference persisted in `localStorage` (`folio-theme`) and applied pre-paint in `public/index.html`.
- **Views:**
  - `/` (`QuestionView`) — Archive explorer with sticky section filter rail, top search bar, single-surface cards, inline delete confirmation, and filter-aware pagination.
  - `/add` (`FormView`) — Two-column Question Studio with section pills, 1–5 difficulty tier selector, inline validation, and live card preview.
  - `/play` (`QuizView`) — Section deck selector, 5-question HUD with progress rail & streak counter, keyboard-first answer flow, and final scorecard ledger.

## Running Locally

Make sure the Flask backend is running on `http://127.0.0.1:5000` first, then run from `frontend/`:

```bash
npm install
npm start
```

> **Node 17+ note:** Because `react-scripts@3.0.1` uses webpack 4, set `NODE_OPTIONS=--openssl-legacy-provider` before `npm start` or `npm run build`:
> - **PowerShell:** `$env:NODE_OPTIONS="--openssl-legacy-provider"; npm start`
> - **macOS / Linux:** `NODE_OPTIONS=--openssl-legacy-provider npm start`

Open [http://localhost:3000](http://localhost:3000) to view the app.

## Production Build

```bash
npm run build
```

Outputs the optimized production bundle into `frontend/build/`.
