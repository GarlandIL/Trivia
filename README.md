# Folio Trivia

An editorial full-stack trivia archive, question authoring studio, and interactive quiz web application built with **React** and a **Flask + PostgreSQL** REST API.

---

## Highlights & Features

- **Editorial Broadsheet Design System:** Warm `Fraunces` serif display typography paired with `Plus Jakarta Sans` UI copy and `JetBrains Mono` tabular telemetry — zero generic boilerplate gradients.
- **Dual-Theme Color System (Dark / Light Toggle):** Defaults to **Midnight Obsidian & Warm Gold** (`#0D0F12` / `#E2B44C`) with a persistent **Porcelain & Burnished Gold** light theme toggle in the masthead and pre-paint theme hydration (no flash on reload).
- **Question Archive (`/`):**
  - Paginated question browsing (10 entries per page) with live per-section question counts.
  - Section filtering via a sticky index rail, preserving active filters across pagination and deletions.
  - Full-text keyword search (`POST /search`) with active filter banner and quick clear.
  - Single-surface cards featuring category badges, 5-pip visual difficulty meters, collapsible answer reveals, and non-blocking inline delete confirmation.
- **Question Studio (`/add`):**
  - Two-column authoring workspace with a `<textarea>` prompt editor, clickable section pills, interactive 1–5 difficulty tier selector, inline validation, and a **live archive card preview**.
- **Quiz Edition (`/play`):**
  - Play a randomized 5-question round across **All Sections** or any single category with **zero repeated questions** per round.
  - Live gameplay HUD (color-coded 5-segment progress rail, score, streak badge), keyboard-friendly gameplay (`Enter` to submit and advance), side-by-side answer comparison, and a full **Final Scorecard + Round Ledger** review.
- **Modern Frontend Engineering:** Built with React functional components + Hooks, a dedicated native `fetch` API client (no jQuery), custom SVG icon set, accessible semantics (`<nav>`, `<NavLink>`, `<button>`, `aria-live` toasts, `:focus-visible` states), and responsive layouts.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 16.8 (Hooks), React Router 5, Native `fetch` API, CSS Custom Properties |
| **Backend** | Python 3, Flask, Flask-SQLAlchemy, Flask-CORS |
| **Database** | PostgreSQL |
| **Testing** | Python `unittest` |

---

## Project Structure

```text
Trivia-main/
├── backend/
│   ├── flaskr/
│   │   └── __init__.py       # Flask REST API & error handlers
│   ├── models.py             # SQLAlchemy Question & Category models
│   ├── test_flaskr.py        # Backend unittest suite
│   ├── trivia.psql           # PostgreSQL schema & seed data
│   └── requirements.txt
└── frontend/
    ├── public/
    │   ├── index.html        # Fonts, theme pre-paint script & favicons
    │   ├── favicon.svg       # Custom Folio monogram SVG favicon
    │   └── manifest.json
    └── src/
        ├── App.js            # SPA router & shell layout
        ├── services/api.js   # Centralized fetch API client
        ├── utils/categories.js
        ├── components/       # Header, QuestionView, Question, Search, FormView, QuizView, Toast, Icons
        └── stylesheets/      # Dual-theme design tokens & component styles
```

---

## Local Setup

### Prerequisites
- **Python 3** & `pip`
- **PostgreSQL** running locally
- **Node.js & npm**

### 1. Database Setup
By default, `backend/models.py` connects to `postgresql://postgres:postgres@localhost:5432/trivia` (configurable via `DB_HOST`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME`).

Create and seed the `trivia` database from the `backend/` folder:

```bash
createdb -U postgres trivia
psql -U postgres -d trivia < trivia.psql
```

*(On Windows PowerShell: `Get-Content trivia.psql | psql -U postgres -d trivia`)*

### 2. Run the Backend
From `backend/`:

```bash
# Activate your virtual environment, then install dependencies if needed:
pip install -r requirements.txt

# Start the Flask API on http://127.0.0.1:5000
flask --app flaskr run --reload
```

*(On Windows PowerShell with the local venv: `.\venv\Scripts\python.exe -m flask --app flaskr run --reload`)*

### 3. Run the Frontend
From `frontend/`:

```bash
npm install
npm start
```

> **Node 17+ note:** This project uses `react-scripts@3.0.1` (webpack 4). On Node 17+, enable the legacy OpenSSL provider before running `npm start` or `npm run build`:
> - **PowerShell:** `$env:NODE_OPTIONS="--openssl-legacy-provider"; npm start`
> - **macOS / Linux:** `NODE_OPTIONS=--openssl-legacy-provider npm start`

Open **[http://localhost:3000](http://localhost:3000)** in your browser. API requests are automatically proxied to `http://127.0.0.1:5000`.

---

## REST API Reference

All errors return a structured JSON payload:

```json
{
  "success": false,
  "error": 404,
  "message": "Page not found"
}
```

Supported error codes: `400` (Bad request), `404` (Page not found), `422` (Unprocessable), `500` (Internal server error).

### `GET /categories`
Returns all categories, per-category question counts, and total question count.

```json
{
  "success": true,
  "categories": {
    "1": "Science",
    "2": "Art",
    "3": "Geography",
    "4": "History",
    "5": "Entertainment",
    "6": "Sports"
  },
  "category_counts": { "1": 3, "2": 4, "3": 3, "4": 4, "5": 3, "6": 2 },
  "total_questions": 19
}
```

### `GET /questions?page=<int>`
Returns 10 paginated questions ordered by ID, along with `total_questions`, `categories`, `category_counts`, and `current_category`.

### `GET /categories/<int:id>/questions?page=<int>`
Returns paginated questions for a specific category, `total_questions` in that category, and `current_category`.

### `POST /questions`
Creates a new question. Requires non-empty `question` and `answer`, integer `category`, and `difficulty` between `1` and `5`.

```json
{
  "question": "Who discovered penicillin?",
  "answer": "Alexander Fleming",
  "difficulty": 3,
  "category": 1
}
```

### `DELETE /questions/<int:id>`
Deletes a question by ID and returns `{ "success": true, "deleted": <id> }`.

### `POST /search`
Case-insensitive substring search across question prompts.

```json
{ "searchTerm": "World Cup" }
```

### `POST /quizzes`
Returns a random unseen question from the selected category (`id: 0` for all sections), excluding IDs in `previous_questions`. Returns `"question": null` when all matching questions have been asked.

```json
{
  "previous_questions": [5, 12],
  "quiz_category": { "id": 4, "type": "History" }
}
```

---

## Testing

From `backend/`:

```bash
dropdb trivia_test
createdb trivia_test
psql trivia_test < trivia.psql
python test_flaskr.py
```
