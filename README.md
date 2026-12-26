# TAUSP | University Student Portal

TAUSP is a full-stack learning management and student information system (LMS/SIS) developed as a team summer project for Türkiye–Azerbaijan University (TAU) in 2026.

The project explores how a university could consolidate academic records, course registration, teaching workflows, and administration in a single role-based portal. It is an academic prototype, not an official production service. The original demonstration server has been retired.

## Screenshots

Captured from the running application on an isolated local Windows demo with fictional accounts and academic records. No production data or live server was used.

### Student dashboard

![Student dashboard showing demo courses, announcements and upcoming events](docs/screenshots/02-student-dashboard.png)

| Academic record and GPA | Administrative course management |
| --- | --- |
| [![Academic record with fictional semester grades and GPA](docs/screenshots/03-academic-record.png)](docs/screenshots/03-academic-record.png) | [![Administrative course management with fictional courses](docs/screenshots/05-admin-courses.png)](docs/screenshots/05-admin-courses.png) |

Additional views: [Login](docs/screenshots/01-login.png) · [Enrolled courses](docs/screenshots/04-student-courses.png).

## What the portal supports

| Role | Main workflows |
| --- | --- |
| **Student** | Course enrollment and registration, course materials, assignments and submissions, announcements and calendar, grades, transcripts and GPA |
| **Instructor** | Assigned course sections, assessment and assignment management, submissions, grading, course materials and announcements |
| **Department head** | Department-level oversight, section and student management, registration and teaching workflows |
| **Administrator** | User and role management, academic units, courses, sections, semesters, registration windows, grading policies and audit logs |

The repository implements these workflows across a React interface and an ASP.NET Core API; individual features may require additional configuration or testing.

## Architecture

```text
React + Vite
     │  HTTP / JSON API
     ▼
ASP.NET Core Web API
     │
     ├── Controllers and DTOs
     ├── Services / business rules
     ├── Authentication, authorization and auditing
     └── Entity Framework Core
             │
             ▼
         PostgreSQL

Local file storage: course materials and assignment submissions
```

| Layer | Technology |
| --- | --- |
| Frontend | React, Vite, React Router, Bootstrap, CSS |
| Backend | C#, ASP.NET Core (.NET 10), Web API |
| Database | PostgreSQL, Entity Framework Core, Npgsql |
| Security | JWT access tokens, rotating refresh tokens, password hashing, role- and resource-level authorization |

## Repository structure

```text
backend/TAUPortal/
  TAUPortal/               ASP.NET Core API project
    Controllers/          HTTP endpoints
    Services/             Business logic
    Dtos/                 API request and response models
    Models/               Domain entities
    Data/                 EF Core database context
    Migrations/           Database schema changes

frontend/react/
  src/                    Pages, shared UI, routing and API integration
  public/                 Static assets
  package.json            Frontend scripts and dependencies
```

## Run locally

These are the development entry points and configuration keys used by the repository. A portable, isolated Windows demo has been verified, as described below; a fresh installation from Git alone is not yet independently reproducible because the demo seed/helper is not committed.

### Prerequisites

- .NET 10 SDK with .NET and ASP.NET Core runtimes 10.0.16 or newer on the 10.0 line (the repository selects the SDK family in `global.json`)
- PostgreSQL running locally, with an empty development database and a role allowed to apply migrations
- Node.js 22.13+ (or 24+) and npm
- Entity Framework Core CLI (`dotnet-ef`, compatible with EF Core 10)

### 1. Clone the repository

```bash
git clone https://github.com/taulmssis/TAUSP.git
cd TAUSP
```

### 2. Configure and start the backend

From the repository root:

```bash
cd backend/TAUPortal/TAUPortal
dotnet restore
```

Use .NET user secrets for local configuration. Replace each placeholder with your own development-only value; create a writable storage directory outside the repository.

```bash
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=localhost;Port=5432;Database=TAUSP_DEV;Username=YOUR_DB_USER;Password=YOUR_DB_PASSWORD"
dotnet user-secrets set "Jwt:Key" "REPLACE_WITH_A_LONG_RANDOM_LOCAL_SIGNING_KEY"
dotnet user-secrets set "FileStorage:BasePath" "ABSOLUTE_PATH_TO_LOCAL_STORAGE"
dotnet user-secrets set "FileStorage:BaseUrl" "/files"
```

Use a unique, cryptographically random signing key of at least 32 bytes; never use the example literal as a key. If the EF CLI is not installed, install a compatible version:

```bash
dotnet tool install --global dotnet-ef --version 10.0.11
```

Apply the migrations and start the development API:

```bash
dotnet ef database update
dotnet run --launch-profile http
```

API: `http://localhost:5056`. Development OpenAPI is available at `/openapi/v1.json`.

### 3. Start the frontend

Open a second terminal at the repository root:

```bash
cd frontend/react
npm ci
npm run dev
```

The Vite frontend uses `http://localhost:5173` by default and proxies `/api` requests to the local backend. For a frontend build, run:

```bash
npm run build
```

Generated `frontend/react/dist/` output is intentionally not tracked; build it from source when needed.


### 4. Create fictional demonstration data

Migrations construct the schema but do not provision a complete demonstration database or initial administrator through a bundled, verified seed script. A fresh instance needs manually prepared local-only roles, accounts and academic records before authenticated workflows can be explored. Do not reuse existing credentials, personal data, production exports or historical test fixtures.

## Local verification

On 26 December 2026, an isolated Windows demo copy of the pre-cleanup revision (`03b9567`) was exercised with portable .NET SDK 10.0.405 (runtime 10.0.16), Node.js 22.24.0 and PostgreSQL 17.12.

- The API build completed with zero errors and six warnings; the frontend production build completed successfully (184 modules transformed).
- Schema migrations applied to a temporary PostgreSQL database. A separate, local-only helper populated fictional data.
- Five real interface views were captured; the observed API requests for these views returned HTTP 200.

This verifies the demonstrated workflows only. The seed/helper and portable environment are not part of the committed repository, so these results are not proof of clean-install reproducibility from Git alone.

## Project status and limitations

- Functional academic prototype, not a production-ready or security-certified system. No live demo server is available.
- No committed automated integration-test or CI workflow. After this demonstration, Vite, React Router and the transitive cryptography package were updated to patched releases. The cleaned checkout rebuilt successfully (backend: zero errors and five existing nullability warnings; frontend: 184 modules), and the npm and NuGet vulnerability checks reported no known vulnerable packages in the tested dependency versions on 26 December 2026. This is not a security certification.
- Use a fresh synthetic-data database and keep local configuration outside source control.
- Current tracked HTTP examples and retired helpdesk/advisor placeholders have been sanitized. Historical revisions have not been rewritten and may still contain material unsuitable for public reuse; any previously valid credentials must be rotated, and publication requires a privacy, credential and asset-rights review by the project owners. The availability of source code does not establish that historical example data is suitable for reuse.

## Contributors

Built collaboratively by the 2026 summer project team. Individual changes are recorded in the [commit history](https://github.com/taulmssis/TAUSP/commits/main/) and [pull requests](https://github.com/taulmssis/TAUSP/pulls?q=is%3Apr+is%3Aclosed).

Selected contributions by [@hesenbeyy](https://github.com/hesenbeyy) include:

- GPA calculator ([#2](https://github.com/taulmssis/TAUSP/pull/2))
- Department and faculty functionality ([#5](https://github.com/taulmssis/TAUSP/pull/5))
- Department-specific letter-grade validation ([#7](https://github.com/taulmssis/TAUSP/pull/7))

## License

The source repository includes an [MIT license](LICENSE). University names, logos, photography, third-party assets and personal information may have separate rights or restrictions. Confirm the relevant permissions before redistributing them. This project does not claim university endorsement.
