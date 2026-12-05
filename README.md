# Qaryati — Palestinian Villages Knowledge API

[![backend](https://github.com/tasneemsawalha/Qaryati-Database/actions/workflows/ci.yml/badge.svg)](https://github.com/tasneemsawalha/Qaryati-Database/actions/workflows/ci.yml)

**قريتي — دليل القرى الفلسطينية**

Qaryati is a versioned REST API for documenting Palestinian villages: names and alternative names, administrative affiliation, geography, population history, history, heritage, landmarks, local economy and public facilities. Every important fact carries its source, every change is audited, and information only becomes **VERIFIED** after review by a trusted member.

Built with **NestJS 12 · TypeScript · PostgreSQL 17 · Prisma 7 · Docker**. The backend is the graded deliverable; an optional Arabic React UI lives in [`frontend/`](frontend/README.md).

### Website Preview
## Website Preview 

**Qaryati | قريتي** is a bilingual Palestinian villages knowledge platform supporting **Arabic 🇵🇸 and English 🌍**.

The website provides a seamless language switch between **Arabic (RTL)** and **English (LTR)**, with responsive layouts, **Light & Dark Mode**, interactive village maps, historical population timelines, and sourced village information.

### Arabic Interface

<p align="center">
  <img src="docs/screenshots/01-home.jpg" alt="Qaryati Arabic Homepage" width="48%" />
  <img src="docs/screenshots/09-map.jpg" alt="Qaryati Interactive Village Map" width="48%" />
</p>

### English Interface 

Explore Palestinian village information in English, with full support for left-to-right layouts and Dark Mode.

<p align="center">
  <img src="docs/screenshots/11-village-dark-en.jpg" alt="Qaryati English Village Page in Dark Mode" width="78%" />
</p>

### Mobile Responsive Design 

Qaryati is fully responsive and works across desktop, tablet, and mobile devices, with support for Arabic and English interfaces.

<p align="center">
  <img src="docs/screenshots/08-mobile.jpg" alt="Qaryati mobile responsive interface" width="300" />
</p>

### Explore Qaryati Online

**[🌐 Open the Live Website](https://tasneemsawalha.github.io/Qaryati-Database/)**

**[📖 Explore Swagger API](https://qaryati-api.onrender.com/api-docs)**



## Contents

- [Links](#links)
- [Team and responsibilities](#team-and-responsibilities)
- [Requirements coverage](#requirements-coverage)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [Database schema (ERD)](#database-schema-erd)
- [API overview](#api-overview)
- [Roles and permissions](#roles-and-permissions)
- [Performance results](#performance-results)
- [Quick start with Docker](#quick-start-with-docker)
- [Live deployment (Render)](#live-deployment-render)
- [Local development](#local-development)
- [Testing](#testing)
- [Real village data](#real-village-data)
- [Web UI](#web-ui)
- [Documentation index](#documentation-index)

## Links

| What | Where |
|---|---|
| **Live website** (Arabic / English, works on mobile) | https://tasneemsawalha.github.io/Qaryati-Database/ |
| Live API | https://qaryati-api.onrender.com |
| Live Swagger documentation | https://qaryati-api.onrender.com/api-docs |
| Health check | https://qaryati-api.onrender.com/api/v1/health/ready |
| Local Swagger (Docker) | http://localhost:3000/api-docs |
| Local web UI (Docker) | http://localhost:8080 |
| Exported OpenAPI spec | [`docs/openapi.json`](docs/openapi.json) |

> The free Render plan stops idle services. The first request after a pause can take about a minute while the service wakes up; the website shows a "waking the server" message while it waits.

## Team and responsibilities

Each member developed their parts on separate feature branches and merged them into `main` through pull requests.

| Member | Course parts | Main pull requests |
|---|---|---|
| Tasneem Sawalha ([tasneemsawalha](https://github.com/tasneemsawalha)) | 1. Village identity, names and administration · 2. Geography · 3. Population records · Render deployment | [#1](https://github.com/tasneemsawalha/Qaryati-Database/pull/1), [#2](https://github.com/tasneemsawalha/Qaryati-Database/pull/2), [#3](https://github.com/tasneemsawalha/Qaryati-Database/pull/3), [#20](https://github.com/tasneemsawalha/Qaryati-Database/pull/20) |
| Saja Yaseen ([saja-yaseen](https://github.com/saja-yaseen)) | 4. History, heritage and landmarks · 5. Agriculture, economy and community · 6. External API integration | [#4](https://github.com/tasneemsawalha/Qaryati-Database/pull/4), [#5](https://github.com/tasneemsawalha/Qaryati-Database/pull/5), [#7](https://github.com/tasneemsawalha/Qaryati-Database/pull/7), [#8](https://github.com/tasneemsawalha/Qaryati-Database/pull/8) |
| Dana Zaben ([Dana-rami](https://github.com/Dana-rami)) | 7. Data quality, provenance and change history · 8. Application requirements · Real village seed data · Web UI | [#10](https://github.com/tasneemsawalha/Qaryati-Database/pull/10), [#11](https://github.com/tasneemsawalha/Qaryati-Database/pull/11), [#12](https://github.com/tasneemsawalha/Qaryati-Database/pull/12), [#15](https://github.com/tasneemsawalha/Qaryati-Database/pull/15) |
| Hoor ([hoor-y](https://github.com/hoor-y)) | 9. Software engineering decisions · 10. Architecture and code quality | [#14](https://github.com/tasneemsawalha/Qaryati-Database/pull/14) |
| Dima Hazeem ([dimaHazeem](https://github.com/dimaHazeem)) | 11. API documentation · 12. Performance and load testing · 13. Documentation | [#13](https://github.com/tasneemsawalha/Qaryati-Database/pull/13) |

## Requirements coverage

| # | Requirement | Implementation | Details |
|---|---|---|---|
| 1 | Village identity, names and administration | `Village` + `VillageName` (alternative, transliteration, former, historical names with sources), governorate and local council, name origin with source; search, filter, sort and pagination on `GET /villages` | [API.md](docs/API.md) |
| 2 | Geography and location | Paired coordinates, location description, structured nearby places, elevation and land area | [ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| 3 | Population records | `PopulationRecord` per village, year and source; history endpoint; conflicting sources are kept side by side | [data-quality-provenance.md](docs/data-quality-provenance.md) |
| 4 | History, heritage and landmarks | Sourced historical overview; `EVENT` (timeline, year required), `LANDMARK` and `HERITAGE` entries | [history-heritage-api.md](docs/history-heritage-api.md) |
| 5 | Agriculture, economy and community | `ECONOMY` and `FACILITY` entries, kept as context only (no service-management features) | [agriculture-economy-api.md](docs/agriculture-economy-api.md) |
| 6 | External API integration | Open-Meteo geocoding behind a replaceable provider interface, with deadlines, one bounded retry, 24-hour cache and rate control | [external-api-integration.md](docs/external-api-integration.md), [ADR 004](docs/adr/004-external-api.md) |
| 7 | Data quality, provenance and change history | Required sources, four roles, DRAFT → VERIFIED review, transactional audit log, optimistic versions (409 instead of silent overwrite) | [data-quality-provenance.md](docs/data-quality-provenance.md), [ADR 002](docs/adr/002-provenance-concurrency.md) |
| 8 | Application requirements | NestJS, PostgreSQL, Prisma ORM plus parameterized raw SQL, versioned `/api/v1`, token authentication with roles, Docker Compose | [technology-stack.md](docs/technology-stack.md), [ADR 003](docs/adr/003-authentication.md) |
| 9 | Software engineering decisions | Module boundaries, DTO validation, error model, transactions, indexing, caching, logging with request IDs, configuration, testing, security settings | [ARCHITECTURE.md](docs/ARCHITECTURE.md), [SECURITY.md](docs/SECURITY.md), [TESTING.md](docs/TESTING.md) |
| 10 | Architecture and code quality | Modular monolith with domain rules independent of HTTP and the database | [ADR 001](docs/adr/001-architecture.md) |
| 11 | API documentation | Swagger UI with request/response schemas, auth flow and error formats | [API.md](docs/API.md), [openapi.json](docs/openapi.json) |
| 12 | Performance and load testing | k6 read and write scenarios, evidence-based search optimization | [RESULTS.md](performance/RESULTS.md), [ADR 005](docs/adr/005-search-optimization.md) |
| 13 | Documentation | This README and the `docs/` folder | [Documentation index](#documentation-index) |

## Technology stack

| Layer | Choice | Why |
|---|---|---|
| Language | TypeScript (Node.js 24) | Type safety across the whole team |
| Framework | NestJS 12 | Modules, dependency injection, guards and validation out of the box |
| Database | PostgreSQL 17 | Relational integrity, transactions and trigram indexes |
| ORM | Prisma 7 (+ parameterized `Prisma.sql`) | Type-safe queries; raw SQL where it is measurably better |
| Validation | class-validator / class-transformer | Unknown fields rejected, clear error messages |
| API docs | Swagger / OpenAPI | Generated from the code, exported to `docs/openapi.json` |
| Tests | Jest, Supertest, real PostgreSQL integration test | Fast unit tests plus real transaction behaviour |
| Load tests | k6 | Read and write scenarios with before/after evidence |
| Delivery | Docker, Docker Compose, GitHub Actions, Render | Same setup locally, in CI and in production |

Full justification: [technology-stack.md](docs/technology-stack.md).

## Architecture

```mermaid
flowchart LR
  Client --> HTTP[Versioned controllers / validation / rate limits]
  HTTP --> Auth[Authentication and role guard]
  HTTP --> Villages[Village service]
  HTTP --> Knowledge[Population and knowledge service]
  HTTP --> Geo[Geocoding service]
  Auth --> Prisma[Prisma / PostgreSQL adapter]
  Villages --> Prisma
  Knowledge --> Prisma
  Geo --> Port[GeocodingProvider interface]
  Port --> OpenMeteo[Open-Meteo adapter]
  Prisma --> DB[(PostgreSQL)]
```

| Module | Responsibility |
|---|---|
| `src/villages` | Village identity, geography, aliases, search, statistics |
| `src/knowledge` | Population records and typed knowledge entries |
| `src/auth` | Registration, login sessions, role guard, role changes |
| `src/geocoding` | External geocoding behind a provider interface |
| `src/common` | Domain rules, error filter, validation messages, configuration, OpenAPI |
| `src/prisma` | Database client and transactional audit helper |

More detail and trade-offs: [ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Database schema (ERD)

```mermaid
erDiagram
  Village ||--o{ VillageName : aliases
  Village ||--o{ PopulationRecord : population_history
  Village ||--o{ KnowledgeEntry : documented_facts
  User ||--o{ Session : authenticates
  User ||--o{ AuditLog : performs
  Village {
    int id PK
    string arabicName
    string governorate
    json nearbyPlaces
    int version
    enum status
  }
  PopulationRecord {
    int id PK
    int villageId FK
    int year
    int population
    string source
    int version
  }
  KnowledgeEntry {
    int id PK
    int villageId FK
    enum kind
    string title
    string source
    int year
    int version
  }
  AuditLog {
    int id PK
    int actorId FK
    int villageId
    string action
    json before
    json after
  }
```

`AuditLog.villageId` deliberately has no foreign key, so change history survives a village deletion.

## API overview

All endpoints are under `/api/v1`. Full schemas and examples are in Swagger.

| Area | Method and path | Description | Access |
|---|---|---|---|
| Health | `GET /health`, `GET /health/ready` | Liveness and database readiness | Public |
| Auth | `POST /auth/register` | Create a READER account | Public |
| | `POST /auth/login` | Sign in and get a bearer token | Public |
| | `GET /auth/me`, `POST /auth/logout` | Current account, end session | Signed in |
| | `PATCH /auth/users/{id}/role` | Change a user's role | Admin |
| Villages | `GET /villages` | Search, filter, sort, paginate | Public |
| | `GET /villages/{id}` | Read one village | Public |
| | `POST /villages`, `PATCH /villages/{id}` | Create or update | Editor, Admin |
| | `POST /villages/{id}/verify` | Mark as verified | Verifier, Admin |
| | `DELETE /villages/{id}` | Delete (with version) | Admin |
| | `GET /villages/{id}/audit` | Change history | Verifier, Admin |
| | `GET /villages/stats/by-governorate` | Villages per governorate (raw SQL) | Public |
| Population | `GET /villages/{villageId}/population` | Population history | Public |
| | `POST`, `PATCH .../population/{id}` | Add or update a record | Editor, Admin |
| | `POST .../population/{id}/verify` | Verify a record | Verifier, Admin |
| | `DELETE .../population/{id}` | Delete a record | Admin |
| Entries | `GET /villages/{villageId}/entries?kind=` | Events, landmarks, heritage, economy, facilities | Public |
| | `POST`, `PATCH .../entries/{id}` | Add or update an entry | Editor, Admin |
| | `POST .../entries/{id}/verify` | Verify an entry | Verifier, Admin |
| | `DELETE .../entries/{id}` | Delete an entry | Admin |
| Geocoding | `GET /geocoding?name=` | Coordinate suggestions from the external provider | Public |

Every error uses one format:

```json
{"error":{"status":409,"code":"HTTP_409","message":"Resource changed; reload and reconcile before retrying","requestId":"uuid","path":"/api/v1/villages/1","timestamp":"ISO-8601"}}
```

See [API.md](docs/API.md) for status codes, pagination and the authentication flow.

## Roles and permissions

| Action | Anonymous | Reader | Editor | Verifier | Admin |
|---|:-:|:-:|:-:|:-:|:-:|
| Read villages, population and entries | ✓ | ✓ | ✓ | ✓ | ✓ |
| Create and update | | | ✓ | | ✓ |
| Verify | | | | ✓ | ✓ |
| Read audit history | | | | ✓ | ✓ |
| Delete | | | | | ✓ |
| Change user roles | | | | | ✓ |

Writes without an explicit role policy are denied by default. Editing a verified record returns it to DRAFT. Changing a role revokes that user's sessions.

## Performance results

k6 load tests on 10,000 synthetic villages (median of three runs per stage):

| Scenario | Avg ms | p95 ms | Requests/s | Error rate |
|---|---:|---:|---:|---:|
| Read (search) before | 141.35 | 188.37 | 41.08 | 0.00% |
| Read (search) after | 18.76 | 33.36 | 83.12 | 0.00% |
| Write before | 11.49 | 29.84 | 79.77 | 0.00% |
| Write after | 13.27 | 33.99 | 77.95 | 0.00% |

**Bottleneck:** name search across Arabic names, English names and aliases scanned the tables. **Fix:** `pg_trgm` GIN indexes plus a parameterized UNION query. **Result:** search p95 dropped by about 82%, with a small write cost from index maintenance. Method, raw results and query plans: [performance/RESULTS.md](performance/RESULTS.md).

## Quick start with Docker

1. Copy `.env.example` to `.env`. Choose a long, URL-safe PostgreSQL password (or percent-encode it in a custom connection URL). Do not reuse production credentials.
2. Run `docker compose up --build -d`. The database health check gates migrations; migration success gates the API.
3. Open http://localhost:3000/api-docs (API) or http://localhost:8080 (web UI). Readiness is `/api/v1/health/ready`.
4. Bootstrap a new administrator once. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in your terminal environment, then run:

```sh
docker compose exec -e ADMIN_EMAIL -e ADMIN_PASSWORD api npm run admin:create
```

Use a 12–128 character password. This command refuses to replace an existing user and records a bootstrap audit event. Remove the password from the terminal environment afterward. No default admin account or committed password is supplied.

5. `POST /api/v1/auth/login`, then use the returned token in Swagger's **Authorize** dialog. Register collaborators with `/auth/register`; an administrator grants EDITOR or VERIFIER using `/auth/users/{id}/role`.

`docker compose down` stops containers and retains the volume. Do not use `down -v` against data you need. Existing data requires a backup before migration.

## Live deployment (Render)

The backend was deployed on Render on 30 November 2026 using Docker and PostgreSQL 17.

| Check | Result |
|---|---|
| Docker image build | Succeeded |
| Database connection | Established |
| Prisma migrations | All four applied |
| Health check (`/api/v1/health/ready`) | HTTP 200, `{"status":"ready"}` |
| Swagger UI | Available at `/api-docs` |

Latest verification: [VERIFICATION.md](docs/VERIFICATION.md).

For the public website to call the API, Render's `CORS_ORIGINS` environment variable must include `https://tasneemsawalha.github.io` (comma-separated with any existing origins).

## Local development

Use Node **24.9 or newer**, npm, and PostgreSQL. The NestJS 12 packages use ESM; Node 24 supports loading them from this project's existing CommonJS output.

```sh
npm ci
npm run prisma:generate
# Configure DATABASE_URL in .env for YOUR development database
npm run db:migrate
npm run build
npm run start:dev
```

The Compose database is exposed only on loopback, port **5433**, to avoid colliding with an existing 5432 installation. `prisma.config.ts` is the single Prisma configuration. Prisma clients are regenerated, not shipped as stale generated code.

## Testing

| Suite | Command | What it covers | Latest result |
|---|---|---|---|
| Unit and HTTP contract tests | `npm test -- --runInBand` | Domain rules, validation, permissions, error format, geocoding resilience (database mocked) | 137 / 137 passed |
| PostgreSQL integration test | `npm run test:integration` | Real transactions, conflicts, cascade, audit, session revocation | Passed |
| Load tests | see [performance/README.md](performance/README.md) | Read and write scenarios with k6 | See [Performance results](#performance-results) |
| CI | GitHub Actions on every push and pull request | Build, tests and integration test against a disposable PostgreSQL | Passing |

For the integration test:

1. Create a dedicated PostgreSQL database whose name includes `test`.
2. Set `TEST_DATABASE_URL` and temporarily set `DATABASE_URL` to that same URL; run `npm run db:migrate`.
3. Run `npm run test:integration`. Test data is synthetic and cleanup is scoped to the created user/village.

To run both suites with isolated container infrastructure, use `docker compose -p qaryati-check -f docker-compose.test.yml up --build --abort-on-container-exit --exit-code-from tests`, then `docker compose -p qaryati-check -f docker-compose.test.yml down`. The fourth migration requires PostgreSQL's `pg_trgm` extension (included in the standard PostgreSQL image); on managed databases, arrange extension privileges before deployment.

## Real village data

[`seed/real-villages.json`](seed/README.md) contains 17 real Palestinian villages from 9 governorates (Sebastia, Beita, Battir, Taybeh, Jifna, Aboud, Arraba, Deir Istiya, Kafr Qaddum, Bil'in, Burqin, Zababdeh, 'Aqqaba, Al-Auja, Al-Walaja, Wadi Fukin, Anabta). Every figure carries its source, unknown values stay empty, and one deliberate example keeps two conflicting 1997 population figures from different sources. Load it through the API with an Editor or Admin account:

```sh
SEED_EMAIL=you@example.com SEED_PASSWORD='your-password' npm run seed:villages
```

The script waits and retries when it reaches the API rate limit. On a deployment without a terminal (such as Render), an Admin can load the same file from the website: **Admin → Import the real villages**.

## Web UI

A React + Vite website built only on the public API, published on GitHub Pages: **https://tasneemsawalha.github.io/Qaryati-Database/**. Buttons follow the user's role, while the backend still enforces every permission. Details: [frontend/README.md](frontend/README.md).

| Feature | Notes |
|---|---|
| Arabic and English | One click switches language and direction (RTL / LTR); names, governorates, labels and numbers follow the language |
| Light and dark themes | Follows the device setting at first; the choice is remembered |
| Living map | Each village is a circle sized by its population in the chosen census year; ▶ plays through the years. Filter by governorate, click a village for a population chart and growth since the previous record. Offline Natural Earth base map (public domain), no tile service |
| Mobile friendly | Menu, map, timeline and tables adapt to small screens |
| Admin import | Loads the sourced seed villages through the API, waiting on rate limits |
| Server wake-up notice | Explains the delay while the free Render instance starts |

![Home page with search, governorate filters and village cards](docs/screenshots/01-home.jpg)

![Living map: circles sized by population, with a timeline and a village preview](docs/screenshots/09-map.jpg)

![The map in English and dark mode, in 1945](docs/screenshots/10-map-dark-en.jpg)

<details>
<summary><b>More screenshots</b> (village page, timeline, population, editing, audit log, statistics, admin, mobile)</summary>

**Village page:** identity, geography and sources, with a small map

![Village page](docs/screenshots/02-village.jpg)

**Timeline:** historical events ordered by year

![Timeline](docs/screenshots/03-timeline.jpg)

**Population history:** two sources disagree for 1997, and both records are kept

![Population history](docs/screenshots/04-population.jpg)

**English and dark mode:** population chart and records with their sources

![Village page in English and dark mode](docs/screenshots/11-village-dark-en.jpg)

**Editing:** validation errors from the API are shown to the user

![Village form](docs/screenshots/05-form.jpg)

**Audit log:** who changed what and when, with before/after snapshots

![Audit log](docs/screenshots/06-audit.jpg)

**Statistics:** villages per governorate (raw SQL endpoint)

![Statistics](docs/screenshots/07-stats.jpg)

**Admin:** role changes and the import of the real villages

![Admin page](docs/screenshots/13-admin.jpg)

**Mobile:** home page and the living map

<img src="docs/screenshots/08-mobile.jpg" alt="Mobile home page" width="300"> <img src="docs/screenshots/12-mobile-map.jpg" alt="Mobile map" width="300">

</details>

## Documentation index

| Document | Contents |
|---|---|
| [API.md](docs/API.md) | Conventions, pagination, authentication flow, error model |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Components, ERD, consistency rules, indexes, caching |
| [technology-stack.md](docs/technology-stack.md) | Stack justification and where each application requirement is met |
| [data-quality-provenance.md](docs/data-quality-provenance.md) | Sources, roles, verification, audit, conflict strategy |
| [history-heritage-api.md](docs/history-heritage-api.md) | History, timeline, heritage and landmarks |
| [agriculture-economy-api.md](docs/agriculture-economy-api.md) | Economy and public facilities |
| [external-api-integration.md](docs/external-api-integration.md) | Geocoding integration, timeouts, retries, caching |
| [SECURITY.md](docs/SECURITY.md) | Passwords, tokens, CORS, rate limits, secrets |
| [TESTING.md](docs/TESTING.md) | Running and structuring tests |
| [VERIFICATION.md](docs/VERIFICATION.md) | Verification evidence over time |
| [performance/RESULTS.md](performance/RESULTS.md) | Load-test method and results |
| [ADRs](docs/adr/) | Architecture decision records 001–005 |
