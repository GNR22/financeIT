# FinanceIT — Dockerized Budget & Expense Tracker

**IT 120 – Integrative Programming and Technologies 2 (Final Project)**  
A containerized Budget & Expense Tracker web application (Option 1: Containerizing an Existing System) built with HTML, CSS, JavaScript, Node.js (`pg`), and PostgreSQL 17, orchestrated with **Docker** and **Docker Compose** (and also deployable to Vercel + Supabase).

---

## Features (Full CRUD)

- **Budget Tracker** ([BudgetTracker.html](FinanceIT/HTML/BudgetTracker.html)) — Enter a daily, weekly, or monthly allowance; the backend calculates daily, weekly, and monthly equivalents via the **Strategy Pattern** and stores them in PostgreSQL.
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
├── package.json                      # Dependencies (pg) and scripts
├── vercel.json                       # Optional Vercel static + serverless deployment config
├── .env.example                      # Safe environment variable template (copy to .env)
├── .dockerignore / .gitignore        # Prevents leaking .env or bloating Docker images
├── docs/
│   └── PROJECT_DOCUMENTATION.md      # Full PDF-ready IT 120 project documentation
├── src/
│   ├── patterns/
│   │   └── DatabaseConnection.js     # Singleton Pattern (shared PostgreSQL pool)
│   ├── repositories/
│   │   ├── BaseRepository.js         # Repository Pattern (abstract base contract)
│   │   ├── BudgetRepository.js       # Repository Pattern (CRUD SQL for public.budget)
│   │   └── ExpenseRepository.js      # Repository Pattern (CRUD SQL for public.expenses)
│   ├── strategies/
│   │   └── BudgetStrategy.js         # Strategy Pattern (Daily, Weekly, Monthly calculators)
│   └── controllers/
│       ├── BudgetController.js       # Budget validation & business logic
│       └── ExpenseController.js      # Expense validation & business logic
├── api/
│   ├── budgets.js                    # Full REST CRUD (/api/budgets)
│   ├── expenses.js                   # Full REST CRUD (/api/expenses)
│   ├── saveallowance.js              # POST /api/saveallowance
│   ├── displaybudget.js              # GET /api/displaybudget (HTML rows)
│   ├── saveexpenses.js               # POST /api/saveexpenses
│   ├── showexpense.js                # GET /api/showexpense (JSON)
│   └── health.js                     # GET /api/health
├── lib/
│   ├── db.js                         # Compatibility wrapper delegating to DatabaseConnection
│   └── http.js                       # Body parser, ID validator, response & HTML escape helpers
└── FinanceIT/
    ├── HTML/                         # Frontend pages (welcome, Home, BudgetTracker, displaybudget, ExpenseTracker, showexpense)
    ├── CSS/                          # Page stylesheets
    └── ASSETS/                       # Used image assets (busi.jpg, shelby6.webp)
```

---

## Software Design Pattern Implementation

FinanceIT visibly implements **three complementary Software Design Patterns** in `src/`:

### 1. Selected Design Patterns
- **Primary Pattern:** **Repository Pattern** (`src/repositories/BaseRepository.js`, `BudgetRepository.js`, `ExpenseRepository.js`)
- **Supporting Pattern 1:** **Singleton Pattern** (`src/patterns/DatabaseConnection.js`)
- **Supporting Pattern 2:** **Strategy Pattern** (`src/strategies/BudgetStrategy.js`)

### 2. Purpose
- **Repository Pattern:** Separates PostgreSQL data-access logic (SQL queries and row mapping) from HTTP controllers and business rules behind a uniform CRUD interface (`findAll`, `findById`, `create`, `update`, `delete`).
- **Singleton Pattern:** Ensures only one `DatabaseConnection` instance and PostgreSQL `Pool` exist across the application lifecycle.
- **Strategy Pattern:** Encapsulates interchangeable daily, weekly, and monthly budget conversion formulas so calculation behavior can be selected dynamically at runtime.

### 3. Reason for Selection
In the original version of FinanceIT, database credentials and raw SQL statements were duplicated in every single endpoint file, and frequency calculation logic was hardcoded in a rigid `switch` block inside the HTML frontend. Migrating FinanceIT to a containerized multi-service Docker architecture required clean separation of concerns so switching between Docker PostgreSQL and external cloud PostgreSQL (Supabase) happens in one place (`DatabaseConnection`), all SQL stays isolated in repositories, and budget formulas can be extended cleanly.

### 4. Implementation
- Controllers ([BudgetController.js](src/controllers/BudgetController.js), [ExpenseController.js](src/controllers/ExpenseController.js)) receive requests from `api/*.js` and `server.js`, validate input, and never write raw SQL.
- Controllers call [BudgetRepository.js](src/repositories/BudgetRepository.js) and [ExpenseRepository.js](src/repositories/ExpenseRepository.js), both extending [BaseRepository.js](src/repositories/BaseRepository.js).
- Both repositories obtain their connection pool via `DatabaseConnection.getInstance()` in [DatabaseConnection.js](src/patterns/DatabaseConnection.js).
- When `POST /api/saveallowance` or `POST /api/budgets` receives `{ amount, frequency }`, `BudgetController` invokes `BudgetCalculator.forFrequency(frequency).calculate(amount)` from [BudgetStrategy.js](src/strategies/BudgetStrategy.js).

### 5. Code Implementation (Key Excerpts)

**Repository Pattern** ([src/repositories/BudgetRepository.js](src/repositories/BudgetRepository.js)):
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
}
```

**Singleton Pattern** ([src/patterns/DatabaseConnection.js](src/patterns/DatabaseConnection.js)):
```js
class DatabaseConnection {
  constructor(token) {
    if (token !== SINGLETON_TOKEN) {
      throw new Error('DatabaseConnection is a Singleton. Use DatabaseConnection.getInstance().');
    }
    this.pool = null;
  }

  static getInstance() {
    if (!globalThis.__financeitDbInstance) {
      globalThis.__financeitDbInstance = new DatabaseConnection(SINGLETON_TOKEN);
    }
    return globalThis.__financeitDbInstance;
  }
}
```

**Strategy Pattern** ([src/strategies/BudgetStrategy.js](src/strategies/BudgetStrategy.js)):
```js
class DailyBudgetStrategy extends BudgetCalculationStrategy {
  calculate(amount) {
    return { perday: amount, perweek: amount * 7, permonth: amount * 30 };
  }
}

class BudgetCalculator {
  static forFrequency(frequency) {
    const StrategyClass = STRATEGIES[frequency.trim().toLowerCase()];
    return new BudgetCalculator(new StrategyClass());
  }
  calculate(amount) {
    return this.strategy.calculate(Number(amount));
  }
}
```

### 6. Architecture Diagram

```mermaid
classDiagram
    class DatabaseConnection {
        <<Singleton>>
        -Pool pool
        +getInstance() DatabaseConnection
        +getPool() Pool
        +query(text, params) Promise
        +close() Promise
    }

    class BaseRepository {
        <<Abstract>>
        #DatabaseConnection db
        +findAll()
        +findById(id)
        +create(data)
        +update(id, data)
        +delete(id)
    }

    class BudgetRepository {
        +findAll()
        +create(data)
        +update(id, data)
        +delete(id)
    }

    class ExpenseRepository {
        +findAll()
        +create(data)
        +update(id, data)
        +delete(id)
    }

    class BudgetCalculationStrategy {
        <<Interface>>
        +calculate(amount)
    }

    class DailyBudgetStrategy { +calculate(amount) }
    class WeeklyBudgetStrategy { +calculate(amount) }
    class MonthlyBudgetStrategy { +calculate(amount) }

    class BudgetCalculator {
        -BudgetCalculationStrategy strategy
        +forFrequency(frequency) BudgetCalculator
        +calculate(amount)
    }

    class BudgetController {
        -BudgetRepository repository
        +listJson(req, res)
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
    BaseRepository --> DatabaseConnection : uses Singleton
    BudgetController --> BudgetRepository : persists via
    BudgetController --> BudgetCalculator : calculates via
    ExpenseController --> ExpenseRepository : persists via
    BudgetCalculator --> BudgetCalculationStrategy : delegates to
    BudgetCalculationStrategy <|-- DailyBudgetStrategy
    BudgetCalculationStrategy <|-- WeeklyBudgetStrategy
    BudgetCalculationStrategy <|-- MonthlyBudgetStrategy
```

### 7. Benefits and Limitations
- **Benefits:** Clean separation of concerns; zero duplicated SQL or DB credentials; easy unit testing via dependency injection (mock repositories/strategies); adding a new budget frequency (e.g., `BiWeeklyBudgetStrategy`) does not require modifying controllers or SQL; single pooled connection prevents connection exhaustion inside containers.
- **Limitations:** Adds more files and classes compared to a single procedural script; Singleton global state must be carefully managed or reset during isolated unit tests; simple apps with very few tables incur a small abstraction overhead.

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
| `POST` | `/api/budgets` | Creates a budget using `{ amount, frequency }` (Strategy Pattern) or `{ perday, perweek, permonth }` |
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

## Alternative Run Modes

### Run Locally Without Docker (Node.js + External/Supabase PostgreSQL)
```bash
npm install
node server.js
```
Open `http://localhost:3000`. *(On Windows PowerShell where `.ps1` scripts are restricted, run `node server.js` or `npm.cmd start`.)*

### Deploy to Vercel
Set `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `DB_SSLMODE`, and `DATABASE_URL` in **Vercel Project Settings -> Environment Variables**, then deploy with `vercel --prod` (or via GitHub integration).

---

## Documentation Deliverable

A complete, PDF-ready project documentation report aligned with all IT 120 rubric sections is located at [docs/PROJECT_DOCUMENTATION.md](docs/PROJECT_DOCUMENTATION.md).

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
