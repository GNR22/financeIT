# FinanceIT — Dockerized Budget & Expense Tracker

**IT 120 – Integrative Programming and Technologies 2 (Final Project)**  
A containerized Budget & Expense Tracker web application (Option 1: Containerizing an Existing System) built with HTML, CSS, JavaScript, Node.js (`pg`), and PostgreSQL 17, orchestrated with **Docker** and **Docker Compose** (and also deployable to Vercel + Supabase).

---

## Features (Full CRUD)

- **Budget Tracker** ([BudgetTracker.html](FinanceIT/HTML/BudgetTracker.html)) — Enter a daily, weekly, or monthly allowance; the backend calculates daily, weekly, and monthly equivalents and persists them via the **Repository Pattern**.
- **Budget History** ([displaybudget.html](FinanceIT/HTML/displaybudget.html)) — View all budget records, edit amounts inline (`PUT /api/budgets`), or delete records (`DELETE /api/budgets`).
- **Expense Tracker** ([ExpenseTracker.html](FinanceIT/HTML/ExpenseTracker.html)) — Record expense descriptions, prices, and dates with input validation.
- **Expense History** ([showexpense.html](FinanceIT/HTML/showexpense.html)) — View itemized expenses with an automatic total, edit entries inline (`PUT /api/expenses`), or delete entries (`DELETE /api/expenses`).
- **Financial Management Guide** ([Home.html](FinanceIT/HTML/Home.html)) — Educational tips on budgeting, saving, expense tracking, bill payments, and healthy habits.
- **Health Endpoint** (`GET /api/health`) — Verifies live container-to-database connectivity, active tables, and loaded design patterns.

---

## Multi-Container Docker Architecture

```mermaid
flowchart LR
    Browser["Web Browser (http://localhost:3000)"]
    subgraph DockerNet["Docker Compose Network: financeit_network (bridge)"]
        Web["Web Application Container\nfinanceit-web (Node.js 22 Alpine)\nPort 3000:3000"]
        DB["Database Container\nfinanceit-db (PostgreSQL 17 Alpine)\nInternal Port 5432"]
    end
    Vol[("Named Docker Volume\nfinanceit_postgres_data\n/var/lib/postgresql/data")]
    Init["Bind Mount (Read-Only)\n./docker/init.sql"]

    Browser -->|"HTTP :3000"| Web
    Web -->|"TCP db:5432 (pg Pool)"| DB
    DB --- Vol
    Init -.->|"First-boot schema init"| DB
```

---

## Project Structure

```text
financeIT/
├── Dockerfile                        # Node.js 22 Alpine container definition + HEALTHCHECK
├── docker-compose.yml                # Multi-container setup (web + db, volume, bridge network)
├── docker/
│   └── init.sql                      # Auto-creates public.budget & public.expenses on first boot
├── server.js                         # Node.js HTTP server with graceful SIGTERM/SIGINT shutdown
├── package.json                      # Dependencies (pg) and npm scripts
├── package-lock.json                 # Locked npm dependency tree for reproducible Docker builds
├── vercel.json                       # Vercel static + serverless deployment config
├── .env.example                      # Safe environment variable template (copy to .env)
├── .gitignore / .dockerignore / .vercelignore
├── docs/
│   └── PROJECT_DOCUMENTATION.md      # Full PDF-ready IT 120 project documentation
├── Documentation.docx                # Word version of project documentation
├── src/
│   ├── repositories/
│   │   ├── BaseRepository.js         # Repository Pattern (abstract base CRUD contract)
│   │   ├── BudgetRepository.js       # Repository Pattern (CRUD SQL for public.budget)
│   │   └── ExpenseRepository.js      # Repository Pattern (CRUD SQL for public.expenses)
│   └── controllers/
│       ├── BudgetController.js       # Budget validation, breakdown calculation & HTTP handlers
│       └── ExpenseController.js      # Expense validation & HTTP handlers
├── api/
│   ├── budgets.js                    # Full REST CRUD (/api/budgets)
│   ├── expenses.js                   # Full REST CRUD (/api/expenses)
│   ├── saveallowance.js              # POST /api/saveallowance (BudgetTracker form)
│   ├── displaybudget.js              # GET /api/displaybudget (HTML table rows)
│   ├── saveexpenses.js               # POST /api/saveexpenses (ExpenseTracker form)
│   ├── showexpense.js                # GET /api/showexpense (JSON)
│   └── health.js                     # GET /api/health
├── lib/
│   ├── db.js                         # PostgreSQL connection pool & .env loader
│   └── http.js                       # Body parser, ID validator, response & HTML escape helpers
└── FinanceIT/
    ├── HTML/                         # Frontend pages (welcome, Home, BudgetTracker, displaybudget, ExpenseTracker, showexpense)
    ├── CSS/                          # Page stylesheets
    └── ASSETS/                       # Used image assets (busi.jpg, shelby6.webp)
```

---

## Software Design Pattern Implementation

FinanceIT visibly implements the **Repository Pattern** in `src/repositories/`:

### 1. Selected Design Pattern
- **Repository Pattern** (`src/repositories/BaseRepository.js`, `src/repositories/BudgetRepository.js`, and `src/repositories/ExpenseRepository.js`)

### 2. Purpose
The **Repository Pattern** separates data-access logic (SQL queries and PostgreSQL operations) from business logic and HTTP routing. Instead of writing raw SQL inside API endpoints, the controllers call clean, uniform methods (`findAll()`, `findById()`, `create()`, `update()`, `delete()`).

### 3. Reason for Selection
FinanceIT is a CRUD-based budget and expense tracker running against PostgreSQL in both a Docker Compose container (`financeit-db`) and Supabase in the cloud. Keeping all parameterized SQL queries for `public.budget` and `public.expenses` inside dedicated repository classes means switching environments or adjusting table schemas never requires rewriting API route handlers or controllers.

### 4. Implementation
- [BaseRepository.js](src/repositories/BaseRepository.js) acts as an abstract base class defining the shared CRUD contract (`findAll`, `findById`, `create`, `update`, `delete`) and holding the database query helper ([lib/db.js](lib/db.js)).
- [BudgetRepository.js](src/repositories/BudgetRepository.js) extends `BaseRepository` to manage all parameterized PostgreSQL queries for `public.budget`.
- [ExpenseRepository.js](src/repositories/ExpenseRepository.js) extends `BaseRepository` to manage all parameterized PostgreSQL queries for `public.expenses`.
- [BudgetController.js](src/controllers/BudgetController.js) and [ExpenseController.js](src/controllers/ExpenseController.js) handle input validation, business logic, and HTTP responses while delegating all database reads and writes to the repositories.

### 5. Code Implementation (Key Excerpts)

**Abstract Base Contract** ([src/repositories/BaseRepository.js](src/repositories/BaseRepository.js)):
```js
class BaseRepository {
  constructor(dataSource = db) {
    if (new.target === BaseRepository) {
      throw new Error('BaseRepository is abstract and cannot be instantiated directly.');
    }
    this.db = dataSource;
  }

  async findAll() { throw new Error('findAll() must be implemented by subclass'); }
  async findById(_id) { throw new Error('findById(id) must be implemented by subclass'); }
  async create(_data) { throw new Error('create(data) must be implemented by subclass'); }
  async update(_id, _data) { throw new Error('update(id, data) must be implemented by subclass'); }
  async delete(_id) { throw new Error('delete(id) must be implemented by subclass'); }
}
```

**Concrete Repository** ([src/repositories/BudgetRepository.js](src/repositories/BudgetRepository.js)):
```js
class BudgetRepository extends BaseRepository {
  async findAll() {
    const { rows } = await this.db.query(
      'SELECT id, perday, perweek, permonth FROM public.budget ORDER BY id ASC'
    );
    return rows;
  }

  async create({ perday, perweek, permonth }) {
    const { rows } = await this.db.query(
      `INSERT INTO public.budget (perday, perweek, permonth)
       VALUES ($1, $2, $3) RETURNING id, perday, perweek, permonth`,
      [Number(perday).toFixed(2), Number(perweek).toFixed(2), Number(permonth).toFixed(2)]
    );
    return rows[0];
  }

  async update(id, { perday, perweek, permonth }) {
    const { rows } = await this.db.query(
      `UPDATE public.budget SET perday = $1, perweek = $2, permonth = $3
       WHERE id = $4 RETURNING id, perday, perweek, permonth`,
      [Number(perday).toFixed(2), Number(perweek).toFixed(2), Number(permonth).toFixed(2), id]
    );
    return rows[0] || null;
  }

  async delete(id) {
    const { rows } = await this.db.query(
      'DELETE FROM public.budget WHERE id = $1 RETURNING id',
      [id]
    );
    return rows.length > 0;
  }
}
```

### 6. Architecture Diagram

```mermaid
classDiagram
    class BaseRepository {
        <<Abstract>>
        #db
        +findAll()
        +findById(id)
        +create(data)
        +update(id, data)
        +delete(id)
    }

    class BudgetRepository {
        +findAll()
        +findById(id)
        +create(data)
        +update(id, data)
        +delete(id)
    }

    class ExpenseRepository {
        +findAll()
        +findById(id)
        +create(data)
        +update(id, data)
        +delete(id)
    }

    class BudgetController {
        -BudgetRepository repository
        +listJson(req, res)
        +listHtml(req, res)
        +create(req, res)
        +update(req, res)
        +remove(req, res)
    }

    class ExpenseController {
        -ExpenseRepository repository
        +list(req, res)
        +create(req, res)
        +update(req, res)
        +remove(req, res)
    }

    BaseRepository <|-- BudgetRepository
    BaseRepository <|-- ExpenseRepository
    BudgetController --> BudgetRepository : persists via
    ExpenseController --> ExpenseRepository : persists via
```

### 7. Benefits and Limitations
- **Benefits:** Cleanly separates HTTP routing, input validation, and SQL queries; improves maintainability (changing a query or column only affects one repository file); centralizes parameterized queries against SQL injection; and enables fast unit testing with an in-memory mock data source.
- **Limitations:** Introduces extra files and boilerplate for a small two-table application, and requires keeping `BaseRepository.js` aligned whenever new shared query methods are added across subclasses.

---

## Prerequisites

- **Docker Desktop** (includes Docker Engine and Docker Compose v2) — required for containerized deployment.
- **Git** — to clone the repository.
- *(Optional, for running without Docker)* **Node.js 20+** and PostgreSQL.

---

## Quick Start with Docker Compose (Recommended)

Follow these steps in a clean environment:

1. **Clone the repository:**
   ```bash
   git clone https://github.com/GNR22/financeIT.git
   cd financeIT
   ```

2. **Create your `.env` file from the template:**
   - On PowerShell (Windows):
     ```powershell
     Copy-Item .env.example .env
     ```
   - On macOS / Linux:
     ```bash
     cp .env.example .env
     ```
   Open `.env` and set a strong `POSTGRES_PASSWORD` (do **not** commit `.env`).

3. **Build and start both containers (`financeit-web` and `financeit-db`):**
   ```bash
   docker compose up --build -d
   ```

4. **Verify running containers and health:**
   ```bash
   docker compose ps
   docker compose logs
   ```
   Open your browser:
   - **Web App:** `http://localhost:3000` (redirects to `/HTML/welcome.html`)
   - **Health Check:** `http://localhost:3000/api/health`

5. **Verify Volume Persistence Across Restarts:**
   - Add a budget entry and an expense in the web app.
   - Stop and remove the containers (keeping the named volume):
     ```bash
     docker compose down
     ```
   - Inspect the persisted volume:
     ```bash
     docker volume ls
     docker volume inspect financeit_postgres_data
     ```
   - Recreate the containers:
     ```bash
     docker compose up -d
     ```
   - Refresh `http://localhost:3000/HTML/displaybudget.html` and `http://localhost:3000/HTML/showexpense.html` — all saved records remain intact.

---

## Docker CLI & Container Lifecycle Commands

| Purpose | Docker Command |
| --- | --- |
| Check Docker version | `docker --version` |
| Check Docker Compose version | `docker compose version` |
| Build the application image | `docker build -t financeit .` |
| List Docker images | `docker images` |
| Run standalone web container (using `.env`) | `docker run -d --name financeit-standalone -p 3000:3000 --env-file .env financeit` |
| Display running containers | `docker ps` |
| Display all containers (running & stopped) | `docker ps -a` |
| View container logs | `docker logs financeit-web` |
| Inspect a container | `docker inspect financeit-web` |
| Stop a container | `docker stop financeit-web` |
| Start a stopped container | `docker start financeit-web` |
| Remove a stopped container | `docker rm financeit-standalone` |
| Build and run Compose services | `docker compose up --build -d` |
| Display Compose services | `docker compose ps` |
| View Compose logs | `docker compose logs -f` |
| Stop Compose services (preserves volume) | `docker compose down` |
| Stop Compose services and remove volume | `docker compose down -v` |
| Query PostgreSQL inside the DB container | `docker exec -it financeit-db psql -U financeit_user -d financeit -c "SELECT * FROM budget; SELECT * FROM expenses;"` |

---

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Checks PostgreSQL connectivity, tables, and active patterns |
| `GET` | `/api/budgets` | Lists all budget records as JSON |
| `POST` | `/api/budgets` | Creates a budget using `{ amount, frequency }` or `{ perday, perweek, permonth }` |
| `PUT` | `/api/budgets?id=<id>` | Updates an existing budget record |
| `DELETE` | `/api/budgets?id=<id>` | Deletes a budget record |
| `POST` | `/api/saveallowance` | Form endpoint for creating a budget (used by `BudgetTracker.html`) |
| `GET` | `/api/displaybudget` | Returns budget records rendered as HTML `<tr>` rows |
| `GET` | `/api/expenses` | Lists all expense records as JSON |
| `POST` | `/api/expenses` | Creates an expense record (`{ item, amount, date }`) |
| `PUT` | `/api/expenses?id=<id>` | Updates an existing expense record |
| `DELETE` | `/api/expenses?id=<id>` | Deletes an expense record |
| `POST` | `/api/saveexpenses` | Form endpoint for creating an expense (used by `ExpenseTracker.html`) |
| `GET` | `/api/showexpense` | Lists all expense records as JSON |

---

## Database Modes (Docker Container vs. Supabase)

[lib/db.js](lib/db.js) reads connection settings from environment variables so the same codebase supports both local multi-container Docker and cloud Supabase PostgreSQL:

| Run Mode | Database Target | How Connection Is Configured |
| --- | --- | --- |
| `docker compose up --build -d` | Local `postgres:17-alpine` container (`financeit-db`) | `docker-compose.yml` sets `DB_HOST=db`, `DB_SSLMODE=disable`, and runs `docker/init.sql` automatically |
| `docker run --env-file .env ...` | External / Supabase PostgreSQL | Passes `DB_HOST`, `DB_USERNAME`, `DB_PASSWORD`, and `DB_SSLMODE=require` from `.env` |
| `node server.js` (local) | External / Supabase PostgreSQL | Loads `.env` automatically in `lib/db.js` |
| Vercel Deployment | Supabase PostgreSQL (Session Pooler) | Reads encrypted environment variables from Vercel Project Settings |

### Database Schema (`docker/init.sql` & Supabase)

```sql
CREATE TABLE IF NOT EXISTS public.budget (
    id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    perday NUMERIC(10,2) NOT NULL,
    perweek NUMERIC(10,2) NOT NULL,
    permonth NUMERIC(10,2) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.expenses (
    id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    "Expenses" VARCHAR(255) NOT NULL,
    "Price" NUMERIC(10,2) NOT NULL,
    "Date" DATE NOT NULL
);
```

---

## Alternative Run Modes

### Run Locally Without Docker (Node.js + External/Supabase PostgreSQL)
```bash
npm install
node server.js
```
Open `http://localhost:3000`. *(On Windows PowerShell where `.ps1` scripts are restricted, run `node server.js` or `npm.cmd start`.)*

### Deploy to Vercel
Set `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `DB_SSLMODE`, and `DATABASE_URL` in **Vercel Project Settings -> Environment Variables**, then deploy with `vercel --prod` (or via GitHub integration). Live deployment: `https://financeit-murex.vercel.app`.

---

## Documentation Deliverables

- Markdown report (PDF-ready): [docs/PROJECT_DOCUMENTATION.md](docs/PROJECT_DOCUMENTATION.md)
- Word document: [Documentation.docx](Documentation.docx)

---

## References (`Home.html`)

- https://www.fscb.com/blog/7-money-management-tips-to-improve-your-finances
- https://mymoneycoach.ca/budgeting/what-is-a-budget-planning-forecasting#:~:text=Budgeting%20is%20the%20process%20of,or%20would%20like%20to%20do.
- https://www.investopedia.com/terms/s/savings.asp
- https://www.bpi-aia.com.ph/en/about-us/articles/building-my-wealth/5-reasons-why-you-should-track-your-daily-expenses-and-how
- https://www.dryrun.com/blog/why-should-i-care-about-paying-my-bills-on-time
- https://www.prulifeuk.com.ph/en/explore-pulse/health-financial-wellness/healthy-habits-healthy-wallet-how-good-health-boosts-your-savings/

---

## Security Note
- Never commit `.env` or real database credentials to GitHub. `.env` and `.env.*` are excluded via `.gitignore`, `.dockerignore`, and `.vercelignore`.
