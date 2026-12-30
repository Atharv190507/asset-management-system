# AssetFlow — IT Asset Management System

Full-stack IT Asset Management System for tracking hardware inventory, categories, employees, asset assignments/returns, maintenance requests, and role-based user access.

## Tech Stack

- **Backend (`assetflow-backend/`):** Spring Boot `4.1.0`, Spring Framework `7.0.8`, Spring Security `7.1.0`, Hibernate ORM `7.4.1.Final`, Jakarta EE 11, Jackson 3 (`3.1.4`) + Jackson 2 (`2.21.8`) coexistence, JJWT `0.12.5`, PostgreSQL, Lombok, JUnit 6 & Mockito 5 (Java 17+ baseline).
- **Frontend (`assetflow-frontend/`):** React 19, Vite 6, React Router 7, Lucide React, Motion 12, and React Bits (`CursorGrid`, `BlurText`, `CountUp`, `SpotlightCard`, `ClickSpark`, `Magnet`).

## Core Modules

- **Authentication & RBAC:** Stateless JWT login, BCrypt hashing, live DB role lookup on `/api/v1/auth/me` (`ADMIN`, `IT_STAFF`, `EMPLOYEE`).
- **Assets & Categories:** Serialized inventory tracking (`AVAILABLE`, `ASSIGNED`, `UNDER_MAINTENANCE`, `EXPIRED`) with category taxonomy and active-loan guards.
- **Employees & Assignments:** Atomic checkout/return workflow with date validation and custody history.
- **Maintenance Requests:** Fault reporting, `OPEN → IN_PROGRESS → RESOLVED / CANCELLED` workflow with partial unique index enforcement, preserving active assignments when an assigned asset enters repair.
- **Users:** `ADMIN`-only account management returning safe DTOs (never exposing password hashes).

## Local Setup

### 1. Database (PostgreSQL)
Create a database named `assetflow_db`.

### 2. Backend Configuration
Copy the example config and fill in your local credentials (this file is gitignored):

```powershell
Copy-Item assetflow-backend\src\main\resources\application-local.properties.example assetflow-backend\src\main\resources\application-local.properties
```

Alternatively, supply `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, and `ADMIN_DEFAULT_PASSWORD` via environment variables.

### 3. Run the Backend (`http://localhost:8081`)
```powershell
cd assetflow-backend
mvn spring-boot:run
```

After the first startup creates the tables, apply the SQL scripts:
```powershell
psql -U postgres -d assetflow_db -f assetflow-backend/db/fix_assets_status_check.sql
psql -U postgres -d assetflow_db -f assetflow-backend/db/maintenance_requests_index.sql
```

### 4. Run the Frontend (`http://localhost:5173`)
```powershell
cd assetflow-frontend
npm install
npm run dev
```

Open **`http://localhost:5173`** in your browser.

## Testing

```powershell
cd assetflow-backend
mvn test
```

*(On JDK 26, pass Mockito's `byte-buddy-agent` via `-DargLine=-javaagent:<path-to-byte-buddy-agent.jar>`.)*

## Documentation

- [SPRING_BOOT_4_MIGRATION.md](SPRING_BOOT_4_MIGRATION.md) — Detailed Spring Boot `3.3.1 → 4.1.0` migration guide
- [BACKEND_SUMMARY.md](BACKEND_SUMMARY.md) — Backend architecture, RBAC rules, problems solved, and lessons learned
