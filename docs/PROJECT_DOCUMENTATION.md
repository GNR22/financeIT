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
2. **Budget Tracker** (`BudgetTracker.html`) — Accepts a daily, weekly, or monthly allowance, computes daily, weekly, and monthly equivalents on the backend, and stores them via the **Repository Pattern**.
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

### 4.1 Selected Design Pattern
FinanceIT implements the **Repository Pattern**:
- `src/repositories/BaseRepository.js` (abstract base repository)
- `src/repositories/BudgetRepository.js` (budget CRUD repository)
- `src/repositories/ExpenseRepository.js` (expense CRUD repository)

### 4.2 Purpose
The **Repository Pattern** separates data-access logic (SQL queries and database operations) from business logic and HTTP routing. Instead of writing SQL directly inside API endpoints, the controllers call simple, uniform methods such as `findAll()`, `findById()`, `create()`, `update()`, and `delete()`.

### 4.3 Reason for Selection
FinanceIT is a CRUD-based budget and expense tracker that runs against two PostgreSQL environments: a local PostgreSQL container (`financeit-db`) in Docker Compose and Supabase in the cloud. Using the Repository Pattern keeps all parameterized SQL queries for `public.budget` and `public.expenses` inside dedicated repository classes, so switching environments or updating a table schema does not require rewriting API route or controller code.

### 4.4 Implementation
1. **Abstract Contract (`BaseRepository.js`):** Defines the shared CRUD interface (`findAll`, `findById`, `create`, `update`, `delete`) and receives the shared database query module (`lib/db.js`).
2. **Concrete Repositories (`BudgetRepository.js`, `ExpenseRepository.js`):** Extend `BaseRepository` and implement parameterized PostgreSQL queries for `public.budget` and `public.expenses`.
3. **Controllers (`BudgetController.js`, `ExpenseController.js`):** Validate incoming requests, compute budget breakdowns, and delegate all database reads and writes to the repositories.

### 4.5 Code Implementation

#### A. Abstract Base Repository (`src/repositories/BaseRepository.js`)
```javascript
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
*Explanation:* Prevents direct instantiation of the abstract base class and enforces a consistent CRUD contract across all repositories while allowing dependency injection for testing.

#### B. Expense Repository (`src/repositories/ExpenseRepository.js`)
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

### 4.6 Architecture / Class Diagram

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
    BudgetController --> BudgetRepository : CRUD persistence
    ExpenseController --> ExpenseRepository : CRUD persistence
```

### 4.7 Benefits and Limitations
- **Benefits:**
  - Cleanly separates HTTP routing, input validation, and SQL queries.
  - Boosts maintainability because changing a query or column only affects one repository file.
  - Centralizes parameterized queries (`$1`, `$2`, ...) to protect against SQL injection.
  - Easy to unit test with an in-memory mock data source without needing a live database.
- **Limitations:**
  - Introduces extra files and boilerplate code for a small two-table application.
  - Requires keeping `BaseRepository.js` aligned whenever new shared query methods are added across subclasses.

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
- **Design Pattern Unit Tests:** Verified Repository Pattern (`BaseRepository` abstract guard, `BudgetRepository`, and `ExpenseRepository`) with an in-memory mock data source.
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
7. **Software Design Pattern Source Code:** Code view of `BaseRepository.js`, `BudgetRepository.js`, and `ExpenseRepository.js`  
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
