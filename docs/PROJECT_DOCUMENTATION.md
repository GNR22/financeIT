# IT 120 – Integrative Programming and Technologies 2
## Final Project Documentation: Dockerized Application (FinanceIT)

**Institution:** Caraga State University — College of Computing and Information Sciences  
**Course:** IT 120 – Integrative Programming and Technologies 2 (1st Semester, 2026–2027)  
**Project Option:** Option 1 — Containerize an Existing Website/System  
**System Name:** FinanceIT — Budget & Expense Tracker  
**GitHub Repository:** https://github.com/GNR22/financeIT  
**YouTube Demonstration Video Link:** `[INSERT PUBLIC/UNLISTED YOUTUBE LINK HERE]`

### Group Members
| Name | Role / Contribution |
| --- | --- |
| Ryan Ranada | `[Add role, e.g., Backend Architecture, Docker & Compose Setup]` |
| `[Member 2 Name]` | `[Add role, e.g., Design Pattern Implementation & Testing]` |
| `[Member 3 Name]` | `[Add role, e.g., Frontend CRUD UI, Documentation & Demo]` |

---

## 1. System Overview

**FinanceIT** is a web-based personal Budget and Expense Tracker originally created as a static HTML/CSS + PHP + MySQL project running under XAMPP. For this final project, the system was modernized into a portable, multi-container **Dockerized Node.js + PostgreSQL** web application featuring full CRUD operations and clean object-oriented Software Design Patterns.

### Key Features
1. **Welcome & Financial Management Guide** (`welcome.html`, `Home.html`) — Entry navigation and financial literacy guide covering budgeting, saving, expense tracking, bill management, and healthy habits.
2. **Budget Tracker** (`BudgetTracker.html`) — Accepts a daily, weekly, or monthly allowance and uses the backend **Strategy Pattern** to compute daily, weekly, and monthly equivalents before storing them in PostgreSQL.
3. **Budget History (Full CRUD)** (`displaybudget.html`) — Displays stored budget records (`GET /api/budgets`), allows inline editing (`PUT /api/budgets?id=<id>`), and supports deleting records (`DELETE /api/budgets?id=<id>`).
4. **Expense Tracker** (`ExpenseTracker.html`) — Validates and stores expense descriptions, prices, and dates (`POST /api/saveexpenses`).
5. **Expense History (Full CRUD)** (`showexpense.html`) — Displays expenses with an automatic total calculation (`GET /api/expenses`), inline editing (`PUT /api/expenses?id=<id>`), and deletion (`DELETE /api/expenses?id=<id>`).
6. **Health Monitoring** (`GET /api/health`) — Verifies live container-to-database communication and reports database status and active design patterns.

---

## 2. Technologies Used

| Layer | Technology | Purpose |
| --- | --- | --- |
| Frontend | HTML5, CSS3, Vanilla JavaScript | Browser-accessible responsive UI and Fetch API CRUD interactions |
| Backend | Node.js 22 (Alpine Linux) | Lightweight HTTP server (`server.js`) and modular API route handlers |
| Database | PostgreSQL 17 (`postgres:17-alpine`) | Relational storage for `public.budget` and `public.expenses` |
| Database Driver | `pg` (`node-postgres`) | Parameterized SQL queries and connection pooling |
| Containerization | Docker & Docker Compose v2 | Packaging, multi-container networking, port mapping, and named volumes |
| Version Control | Git & GitHub | Source control, reproducible clean-environment cloning |

---

## 3. Containerization and Docker Architecture

### Containerization vs. Traditional Virtualization
- **Virtual Machines (VMs)** virtualize hardware via a hypervisor and bundle a complete guest OS per application, consuming gigabytes of RAM/disk and requiring slow boot times.
- **Docker Containers** share the host OS kernel while isolating processes, filesystems, and networking using Linux namespaces and cgroups. FinanceIT's `node:22-alpine` and `postgres:17-alpine` images are compact, start in seconds, and run identically on any developer machine or server.

### Core Docker Architecture Components Used
- **Docker Client & CLI (`docker`, `docker compose`):** Sends build, run, inspect, log, and lifecycle commands to the Docker Daemon.
- **Docker Daemon (`dockerd`) & Docker Engine:** Builds images from the `Dockerfile`, manages containers, bridge networks (`financeit_network`), and named volumes (`financeit_postgres_data`).
- **Docker Images & Registries:** Pulls official base images (`node:22-alpine`, `postgres:17-alpine`) from Docker Hub and builds the local `financeit:latest` image.
- **Docker & Modern DevOps/CI-CD:** Eliminates "works on my machine" issues (such as local XAMPP/MySQL setup differences), enables automated CI builds, and cleanly separates the web application service from the database service in a microservice-ready topology.

### Multi-Container Architecture Diagram

```mermaid
flowchart LR
    Browser["Web Browser\nhttp://localhost:3000"]
    subgraph Network["Docker Compose Bridge Network: financeit_network"]
        Web["Web Application Container\nfinanceit-web (node:22-alpine)\nMapped Port 3000:3000"]
        DB["Database Container\nfinanceit-db (postgres:17-alpine)\nService DNS: db:5432"]
    end
    Volume[("Docker Named Volume\nfinanceit_postgres_data\n/var/lib/postgresql/data")]
    Init["Bind Mount (Read-Only)\n./docker/init.sql"]

    Browser -->|"HTTP Requests (:3000)"| Web
    Web -->|"PostgreSQL TCP (db:5432)"| DB
    DB --- Volume
    Init -.->|"Initializes tables on first start"| DB
```

---

## 4. Software Design Pattern Implementation

### 4.1 Selected Design Patterns
FinanceIT implements the **Repository Pattern** as its primary architectural pattern, supported by the **Singleton Pattern** and **Strategy Pattern**:
1. **Repository Pattern** — `src/repositories/BaseRepository.js`, `src/repositories/BudgetRepository.js`, `src/repositories/ExpenseRepository.js`
2. **Singleton Pattern** — `src/patterns/DatabaseConnection.js`
3. **Strategy Pattern** — `src/strategies/BudgetStrategy.js`

### 4.2 Purpose
- **Repository Pattern:** Mediates between the application's controller/business layer and the PostgreSQL database by encapsulating all SQL statements (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) behind dedicated repository classes.
- **Singleton Pattern:** Guarantees that only a single `DatabaseConnection` instance and PostgreSQL connection pool are created and shared throughout the application.
- **Strategy Pattern:** Encapsulates interchangeable budget breakdown algorithms (`DailyBudgetStrategy`, `WeeklyBudgetStrategy`, `MonthlyBudgetStrategy`) so calculation behavior can vary independently from controllers and UI code.

### 4.3 Reason for Selection
In the legacy PHP version of FinanceIT, every script opened its own raw database connection and embedded SQL directly inside request handling code, while budget frequency math was locked inside a frontend `switch` block. Adopting the **Repository Pattern** isolates SQL and makes CRUD operations maintainable and testable; the **Singleton Pattern** prevents duplicate connection pools inside the Docker container; and the **Strategy Pattern** makes adding new budget frequencies (e.g., bi-weekly or yearly) trivial without altering existing business logic.

### 4.4 Implementation
1. **Database Layer (`Singleton`):** `DatabaseConnection.getInstance()` loads environment variables (`DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `DB_SSLMODE`) and initializes one shared `pg.Pool`.
2. **Data Access Layer (`Repository`):** `BaseRepository` defines the standard CRUD contract (`findAll`, `findById`, `create`, `update`, `delete`) and receives `DatabaseConnection.getInstance()`. `BudgetRepository` and `ExpenseRepository` implement parameterized PostgreSQL queries for `public.budget` and `public.expenses`.
3. **Calculation Layer (`Strategy`):** `BudgetCalculator.forFrequency(frequency)` selects `DailyBudgetStrategy`, `WeeklyBudgetStrategy`, or `MonthlyBudgetStrategy` at runtime and computes `{ perday, perweek, permonth }`.
4. **Controller & API Layer:** `BudgetController` and `ExpenseController` (`src/controllers/`) handle validation and HTTP status codes, delegating math to `BudgetCalculator` and persistence to `BudgetRepository` / `ExpenseRepository`.

### 4.5 Code Implementation

#### A. Singleton Pattern (`src/patterns/DatabaseConnection.js`)
```javascript
class DatabaseConnection {
  constructor(token) {
    if (token !== SINGLETON_TOKEN) {
      throw new Error(
        'DatabaseConnection is a Singleton. Use DatabaseConnection.getInstance() instead of new.'
      );
    }
    this.pool = null;
  }

  static getInstance() {
    if (!globalThis.__financeitDbInstance) {
      globalThis.__financeitDbInstance = new DatabaseConnection(SINGLETON_TOKEN);
    }
    return globalThis.__financeitDbInstance;
  }

  async query(text, params = []) {
    return this.getPool().query(text, params);
  }
}
```
*Explanation:* A private `Symbol` (`SINGLETON_TOKEN`) prevents direct instantiation with `new`. All repositories call `DatabaseConnection.getInstance()` to reuse one shared `pg.Pool`.

#### B. Repository Pattern (`src/repositories/ExpenseRepository.js`)
```javascript
class ExpenseRepository extends BaseRepository {
  async findAll() {
    const { rows } = await this.db.query(
      `SELECT id, "Expenses", "Price", TO_CHAR("Date", 'YYYY-MM-DD') AS "Date"
       FROM public.expenses ORDER BY "Date" ASC, id ASC`
    );
    return rows;
  }

  async create({ item, amount, date }) {
    const { rows } = await this.db.query(
      `INSERT INTO public.expenses ("Expenses", "Price", "Date")
       VALUES ($1, $2, $3)
       RETURNING id, "Expenses", "Price", TO_CHAR("Date", 'YYYY-MM-DD') AS "Date"`,
      [item, Number(amount).toFixed(2), date]
    );
    return rows[0];
  }

  async update(id, { item, amount, date }) {
    const { rows } = await this.db.query(
      `UPDATE public.expenses SET "Expenses" = $1, "Price" = $2, "Date" = $3
       WHERE id = $4
       RETURNING id, "Expenses", "Price", TO_CHAR("Date", 'YYYY-MM-DD') AS "Date"`,
      [item, Number(amount).toFixed(2), date, id]
    );
    return rows[0] || null;
  }

  async delete(id) {
    const { rows } = await this.db.query(
      'DELETE FROM public.expenses WHERE id = $1 RETURNING id',
      [id]
    );
    return rows.length > 0;
  }
}
```
*Explanation:* All parameterized SQL queries live exclusively in the repository. Controllers call `this.repository.findAll()`, `create()`, `update()`, and `delete()` without knowing SQL table or column details.

#### C. Strategy Pattern (`src/strategies/BudgetStrategy.js`)
```javascript
class DailyBudgetStrategy extends BudgetCalculationStrategy {
  calculate(amount) {
    return { perday: amount, perweek: amount * 7, permonth: amount * 30 };
  }
}

class WeeklyBudgetStrategy extends BudgetCalculationStrategy {
  calculate(amount) {
    return { perday: amount / 7, perweek: amount, permonth: amount * 4 };
  }
}

class MonthlyBudgetStrategy extends BudgetCalculationStrategy {
  calculate(amount) {
    return { perday: amount / 30, perweek: amount / 4.33, permonth: amount };
  }
}
```
*Explanation:* Each frequency calculation implements the same `calculate(amount)` contract. `BudgetCalculator.forFrequency(frequency)` instantiates the matching strategy dynamically during `POST /api/saveallowance` and `POST /api/budgets`.

### 4.6 Architecture / Class Diagram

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

    class BudgetCalculationStrategy {
        <<Interface>>
        +calculate(amount)
    }

    class DailyBudgetStrategy
    class WeeklyBudgetStrategy
    class MonthlyBudgetStrategy

    class BudgetCalculator {
        -BudgetCalculationStrategy strategy
        +forFrequency(frequency) BudgetCalculator
        +setStrategy(strategy)
        +calculate(amount)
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
    BaseRepository --> DatabaseConnection : uses Singleton
    BudgetController --> BudgetRepository : CRUD persistence
    BudgetController --> BudgetCalculator : calculates breakdown
    ExpenseController --> ExpenseRepository : CRUD persistence
    BudgetCalculator --> BudgetCalculationStrategy : delegates to
    BudgetCalculationStrategy <|-- DailyBudgetStrategy
    BudgetCalculationStrategy <|-- WeeklyBudgetStrategy
    BudgetCalculationStrategy <|-- MonthlyBudgetStrategy
```

### 4.7 Benefits and Limitations
- **Benefits:**
  - Clear modular structure (controllers, repositories, strategies, DB singleton).
  - Eliminates duplicated SQL and connection setup; parameterized queries protect against SQL injection.
  - Easy to test with mock repositories and strategies without needing a live database.
  - Open/Closed compliance: adding a new frequency strategy requires adding one class rather than editing controller logic.
- **Limitations:**
  - Introduces extra classes and directories compared to small procedural scripts.
  - A Singleton pool holds shared state across the process and requires explicit cleanup (`close()`) on graceful container shutdown (`SIGTERM`).

---

## 5. Docker Implementation Details

### 5.1 Dockerfile Explanation (`Dockerfile`)
- **`FROM node:22-alpine`:** Lightweight official Node.js 22 image based on Alpine Linux.
- **Dependency Layer Caching:** Copies `package.json` and `package-lock.json` first and runs `npm ci --omit=dev` so unchanged dependencies are cached between builds.
- **Minimal Runtime Payload:** Copies only `api/`, `lib/`, `src/`, `server.js`, and `FinanceIT/{HTML,CSS,ASSETS}`. `.dockerignore` excludes `.env`, `.git`, `node_modules`, and documentation.
- **Non-Root Security:** Uses `USER node` so the application process does not run as `root` inside the container.
- **Container Healthcheck:** Periodically queries `http://127.0.0.1:3000/api/health` to verify both the Node HTTP server and PostgreSQL connection.
- **Graceful Shutdown:** `server.js` listens for `SIGTERM`/`SIGINT` to close active connections and the PostgreSQL pool cleanly during `docker stop`.

### 5.2 Docker Compose Configuration (`docker-compose.yml`)
- **Two Services (`web` and `db`):**
  - `db` (`financeit-db`, `postgres:17-alpine`) initializes the schema automatically via `./docker/init.sql:/docker-entrypoint-initdb.d/init.sql:ro`, persists data in named volume `financeit_postgres_data`, and runs a `pg_isready` health check.
  - `web` (`financeit-web`, built from `Dockerfile`) waits for `db` to become healthy (`depends_on: db: condition: service_healthy`), maps host port `3000` to container port `3000`, and connects over the private `financeit_network` bridge using `DB_HOST=db`.
- **Environment Variable Security:** Credentials are supplied via `.env` (gitignored); `docker-compose.yml` requires `POSTGRES_PASSWORD` from the environment and contains no hardcoded passwords.

---

## 6. Testing Results & Screenshot Evidence Checklist

### Automated Verification
- **Design Pattern Unit Tests:** Verified Singleton enforcement (`getInstance()` returns identical instance; direct `new` throws), Strategy Pattern calculations (`DailyBudgetStrategy`, `WeeklyBudgetStrategy`, `MonthlyBudgetStrategy`), and Repository CRUD delegation with mocked DB.
- **HTTP & CRUD Integration Tests:** Verified all static pages (`welcome.html`, `Home.html`, `BudgetTracker.html`, `displaybudget.html`, `ExpenseTracker.html`, `showexpense.html`), CSS/image assets, `/api/health`, and full `POST -> GET -> PUT -> DELETE` CRUD lifecycles for both `/api/budgets` and `/api/expenses`.

### Screenshots to Attach Before Exporting to PDF
Replace the placeholders below with your actual screenshots captured after running Docker Desktop:

1. **Docker & Docker Compose Versions:** `docker --version` and `docker compose version`  
   `[Insert Screenshot 1]`
2. **Docker Image Build & Image List:** `docker build -t financeit .` and `docker images`  
   `[Insert Screenshot 2]`
3. **Docker Compose Multi-Container Startup & Running Status:** `docker compose up --build -d` and `docker compose ps`  
   `[Insert Screenshot 3]`
4. **Application Accessible via Mapped Port (`http://localhost:3000`):** Welcome, Budget Tracker, Budget History (Create/Edit/Delete), Expense Tracker, Expense History (Create/Edit/Delete), and `/api/health`  
   `[Insert Screenshot 4]`
5. **Volume Persistence Proof:** `docker compose down` -> `docker volume inspect financeit_postgres_data` -> `docker compose up -d` -> records still visible in browser  
   `[Insert Screenshot 5]`
6. **Container Lifecycle Commands:** `docker logs financeit-web`, `docker inspect financeit-web`, `docker stop`, `docker start`, `docker ps -a`  
   `[Insert Screenshot 6]`
7. **Software Design Pattern Source Code:** Code view of `DatabaseConnection.js`, `BudgetRepository.js`, `ExpenseRepository.js`, and `BudgetStrategy.js`  
   `[Insert Screenshot 7]`

---

## 7. Advantages and Limitations of Using Docker

### Advantages
- **Environment Consistency:** Eliminates local setup mismatches (Node versions, PostgreSQL versions, OS differences).
- **Portability & Fast Onboarding:** Any team member or instructor can clone the GitHub repo, copy `.env.example` to `.env`, and start both app and database with a single command (`docker compose up --build -d`).
- **Isolation & Clean Teardown:** Containers, networks, and volumes stay isolated from the host OS and can be removed cleanly with `docker compose down`.
- **Multi-Service Orchestration:** Docker Compose manages service startup order (`condition: service_healthy`), internal DNS (`DB_HOST=db`), and persistent storage declaratively.

### Limitations
- **Host Resource Overhead on Windows/macOS:** Docker Desktop runs a lightweight Linux VM (WSL 2 on Windows), consuming extra RAM compared to running native processes.
- **Learning Curve:** Requires understanding images, layers, networks, volumes, and secret management (`.env` vs image baking).
- **Stateful Data Care:** Deleting volumes (`docker compose down -v`) permanently wipes containerized database data unless backed up externally.
