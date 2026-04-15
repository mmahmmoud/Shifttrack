# ShiftTrack — Production-Ready Shift & Attendance Management

A multi-tenant SaaS platform for managing employee shifts, GPS-verified attendance,
scheduling, and reporting — built with Next.js 15, Prisma, and MySQL 8.

---

## Architecture

```
SaaS Super-Admin (Topadmin)
  └── Clients (Tenants)
        ├── User Accounts (Admin / Staff)  — role-based
        ├── Employees                       — GPS check-in / check-out
        ├── Sites → Positions → Shifts
        ├── Shift Assignments               — per employee per day
        └── Attendance Records              — with policy calculations
```

## Tech Stack

| Layer        | Technology                              |
|--------------|-----------------------------------------|
| Framework    | Next.js 15 (App Router, standalone)     |
| Database     | MySQL 8 via Prisma ORM                  |
| Auth         | JWT in httpOnly cookies (jose)          |
| Styling      | Custom CSS design system (no UI lib)    |
| Container    | Docker multi-stage, non-root user       |
| Cron         | Alpine crond sidecar (missing punches)  |

---

## User Roles

| Role           | Portal              | Description                        |
|----------------|---------------------|------------------------------------|
| `TOPADMIN`     | `/saas/dashboard`   | SaaS super-admin                   |
| `CLIENT_ADMIN` | `/dashboard`        | Client company admin               |
| `CLIENT_STAFF` | `/dashboard`        | Client staff (limited write access)|
| `EMPLOYEE`     | `/employee`         | Field employee (mobile/web)        |

---

## Quick Start (Local Dev)

### Requirements
- Node.js 20+
- MySQL 8.0+ (or Docker)

### 1 — Start MySQL
```bash
docker compose up -d db
```

### 2 — Install dependencies
```bash
npm install
```

### 3 — Configure environment
```bash
cp .env.production.example .env
# Edit DATABASE_URL, JWT_SECRET (keep defaults for local dev)
```

### 4 — Push schema & seed
```bash
npx prisma generate
npx prisma db push
node prisma/seed.js
```

### 5 — Run dev server
```bash
npm run dev
```
Open: http://localhost:3000

### Demo credentials (after seed)

| Role        | Username  | Password      |
|-------------|-----------|---------------|
| SaaS Admin  | `admin`   | `Admin@1234`  |
| Client Admin| `manager` | `Manager@1234`|
| Employee    | `emp001`  | `Emp@1234`    |

---

## Production Deployment (Docker)

```bash
# 1. Copy and fill in production secrets
cp .env.production.example .env
# Edit: DATABASE_URL, JWT_SECRET, CRON_SECRET, DB_USER, DB_PASS

# 2. Build and start (app + MySQL + cron sidecar)
docker compose up -d --build

# 3. First-time seed only
docker compose exec app node prisma/seed.js

# 4. Verify health
curl http://localhost:3000/api/health
```

The cron sidecar runs `/api/cron/missing-punches` every 15 minutes automatically.

---

## API Reference

### Auth
| Method | Endpoint              | Description                         |
|--------|-----------------------|-------------------------------------|
| POST   | `/api/auth/login`     | Login (all roles, rate-limited)     |
| POST   | `/api/auth/logout`    | Invalidate session                  |
| GET    | `/api/auth/me`        | Current session info                |
| GET    | `/api/auth/whoami`    | Current session (JSON)              |
| GET    | `/api/health`         | Health check (DB ping)              |

### SaaS Admin — `/api/admin/v1/`
| Method      | Endpoint                              | Description                    |
|-------------|---------------------------------------|--------------------------------|
| GET/POST    | `/clients`                            | List / create clients          |
| GET/PATCH   | `/clients/[id]`                       | Client detail / update         |
| PATCH       | `/clients/[id]/status`                | Change subscription status     |
| GET/PUT     | `/clients/[id]/features`              | Manage feature flags           |
| GET         | `/clients/[id]/logs`                  | Client admin audit logs        |
| GET/POST    | `/topadmin`                           | List / create super-admins     |
| PATCH/DELETE| `/topadmin/[id]`                      | Suspend / reset / soft-delete  |
| GET         | `/features`                           | Global feature catalogue       |
| GET         | `/servicetypes`                       | Service type reference         |
| GET         | `/countries`                          | Country/city reference         |

### Client Admin — `/api/client/`
| Method      | Endpoint                              | Description                    |
|-------------|---------------------------------------|--------------------------------|
| GET         | `/dashboard`                          | Today's live stats             |
| GET/POST    | `/employees`                          | List / create employees        |
| GET/PATCH/DELETE | `/employees/[id]`               | Employee detail / update       |
| GET/POST    | `/sites`                              | Sites list / create            |
| GET/PATCH/DELETE | `/sites/[id]`                   | Site detail / update           |
| GET/POST    | `/positions`                          | Positions list / create        |
| GET/PATCH/DELETE | `/positions/[id]`               | Position detail / update       |
| GET/POST    | `/emppos`                             | Employee↔Position assignments  |
| GET/POST    | `/shifts`                             | Shift templates                |
| GET/PATCH/DELETE | `/shifts/[id]`                  | Shift detail / update          |
| GET/POST    | `/assignments`                        | Scheduled shifts               |
| GET/PATCH/DELETE | `/assignments/[id]`             | Assignment detail              |
| GET         | `/attendance`                         | Attendance records (paginated) |
| GET/PATCH/POST | `/attendance/[id]`               | Admin override / manual entry  |
| GET         | `/attendance/export`                  | CSV export                     |
| GET         | `/reports`                            | Aggregated attendance report   |
| GET/POST    | `/policies`                           | Attendance policies            |
| GET/POST    | `/roles`                              | RBAC roles                     |
| GET/POST    | `/accounts`                           | Client user accounts           |
| GET         | `/audit`                              | Client change audit log        |

### Employee — `/api/employee/`
| Method | Endpoint         | Description                         |
|--------|-----------------|-------------------------------------|
| GET    | `/profile`       | Employee profile                    |
| GET    | `/schedule`      | Upcoming shift assignments          |
| POST   | `/checkin`       | GPS check-in for assignment         |
| POST   | `/checkout`      | GPS check-out                       |

### Cron (internal)
| Method | Endpoint                      | Auth                    |
|--------|-------------------------------|-------------------------|
| POST   | `/api/cron/missing-punches`   | `Authorization: Bearer $CRON_SECRET` |

---

## Pages

### SaaS Admin
- `/saas/dashboard` — Platform overview stats
- `/saas/clients` — Client list with search
- `/saas/clients/[id]` — Client detail (info, features, audit log)
- `/saas/clients/[id]/edit` — Edit client
- `/saas/clients/new` — Add client wizard

### Client Admin / Staff
- `/dashboard` — Today's live attendance board
- `/employees` — Employee management (CRUD, suspend, reset PW)
- `/sites` — Sites & positions with GPS coords
- `/schedule` — Shift templates + assignment calendar
- `/attendance` — Attendance monitor with admin override
- `/reports` — Aggregated reports, CSV export
- `/settings` — Policies · Roles · Accounts · Audit log

### Employee Portal
- `/employee` — Today's shifts with check-in / check-out
- `/employee/schedule` — Upcoming schedule

---

## Key Design Notes

### Multi-tenancy
Every table carries `clients_id`. All API routes enforce tenant scope —
a client admin cannot read or write data belonging to another client.

### Attendance Engine
Check-out triggers: late_minutes, early_leave, overtime, work_minutes calculation
using the active `client_policy` for that date. Results stored in `attendance`
and `attendance_calculations` (for payroll reporting).

### Missing Punch Cron
Runs every 15 min. Handles employees who forgot to check out (`missing_checkout_action`)
and assignments with no check-in at all (`missing_checkin_action`). Policy-driven:
`auto_checkout`, `auto_checkin`, `absent`, `ignore`, or `penalty`.

### GPS Geofence
Haversine distance from `positions_lat/long` to submitted coordinates.
If outside `site_radius` metres, `atten_checkinOutside` is flagged. 
Attendance is never auto-blocked — the flag surfaces as a warning in the dashboard.

### Security
- JWT in httpOnly + Secure + SameSite=Lax cookies (7-day expiry)
- Login endpoint rate-limited: 10 attempts / minute / IP (middleware.ts)
- Security headers on all responses (X-Frame-Options, X-Content-Type, Referrer-Policy)
- HSTS enabled in production
- Cron endpoint guarded by `CRON_SECRET` bearer token
- Soft deletes throughout — referential integrity preserved
- bcrypt cost factor 10 for all passwords

### Audit Trails
- `admin_audit_logs` — every topadmin action (create/update/delete clients, features, etc.)
- `audit_logs` — every client-user action (create/update/delete employees, attendance overrides, etc.)
- Both searchable in their respective portals

---

## Environment Variables

See `.env.production.example` for full documentation of all required variables.

Minimum required:
```
DATABASE_URL=mysql://user:pass@host:3306/shifttrack
JWT_SECRET=<64-char random string>
CRON_SECRET=<32-char random hex>
```

---

## Database

Schema is in `ShifTrack.sql` and mirrored in `prisma/schema.prisma`.
Run `npx prisma db push` to apply. For production, consider `prisma migrate`.

Key tables: `topadmin`, `clients`, `client_policies`, `roles`, `permissions`,
`useraccount`, `employee`, `sites`, `positions`, `emp_pos`, `shifts`,
`shift_assignments`, `attendance`, `attendance_calculations`,
`attendance_logs` (partitioned), `audit_logs`, `admin_audit_logs`.
# Shifttrack
