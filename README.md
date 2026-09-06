# TAUSP Technical Audit

An evidence-driven assessment of what is actually implemented, integrated, and usable — as opposed to what merely exists as a file. Every percentage below is traced to specific controllers, services, components, and endpoints.

**Audited:** 2026-09-05
**Scope:** 23 controllers · 32 services · 29 entities · 2 migrations
**Excludes:** `bin/`, `obj/`, `node_modules/`, `dist/`

---

## Overall completion: 70% — Functional MVP

A strong, genuinely well-built backend and database, paired with a frontend that reaches only part of it. The gap between the two is the defining characteristic of this project right now: substantial backend capability exists that no user interface can currently trigger.

---

## 1. Executive Summary

TAUSP is a **Functional MVP**. The backend is the strongest part of the system by a wide margin: 23 controllers over 32 services with a consistent `ServiceResult<T>` error model, object-level authorization enforced through `Services/AccessGuard.cs`, JWT auth with rotating refresh tokens, account lockout, rate limiting, and audit logging. The database layer is equally solid — 29 entities with 95 explicit configuration statements in `Data/TAUPortalDbContext.cs` (14 unique indexes, explicit delete behaviors, enum-to-string conversions, decimal precision).

The limiting factor is **integration**, not backend capability. Several complete, authorized, working backend modules have no user interface that calls them at all. Most consequentially: **no page in the entire frontend creates an assessment, creates an assignment, uploads assignment materials, or submits a final letter grade.** Since final letter grade submission is what drives `Enrollment.Status → Complete` and triggers GPA recomputation (`Services/GradingService.cs` → `Services/TranscriptService.cs`), the entire transcript/GPA pipeline — which is fully implemented and verified working at the API level — is unreachable through the application.

Role completeness is uneven: Student (~80%) and Admin (~70%) are broadly usable; Instructor (~50%) can view and score individual assessments but cannot author any of the content it grades; Coordinator/Department Head (~45%) is partially blocked by a missing admin capability (no UI can assign a department head, so its two main endpoints always return 403).

There are **zero automated tests** anywhere in the repository, and `.github/workflows/` exists but is empty — no CI. One confirmed cross-platform build breaker exists (case-sensitive import mismatch) that fails on Linux/macOS while working on Windows.

---

## 2. Completion Methodology

Percentages are feature-weighted, not file-counted. Each feature was scored on six independent axes, then combined:

| Axis | Weight | What earns the score |
|---|---|---|
| Backend implementation | 20% | Controller + service + DTO exist *and* the logic is traced to completion |
| Database support | 10% | Entity, relationships, constraints, migration present |
| Frontend implementation | 20% | A real page/component, not mock/static data |
| Integration | 25% | Frontend actually calls the endpoint and handles the response |
| Authorization/security | 15% | Role check *plus* object-ownership enforcement |
| End-to-end usability | 10% | A user can complete the workflow start to finish |

Integration carries the largest single weight deliberately: this project's dominant failure mode is working backend code with no caller.

Applied rules: a model with no working API is not a feature; an endpoint with no frontend caller is capped at partial; a page on mocked data is capped at partial; a broken feature never scores as complete.

Module weight in the project total: Auth 15, Enrollment 12, Courses/Sections 12, Assessments/Assignments 12, Grading/GPA/Transcript 12, Submissions 8, Admin CRUD 10, Announcements/Calendar 7, Materials 5, Audit/Infra 7.

---

## 3. Overall Scorecard

| Dimension | Score | Basis |
|---|---|---|
| **Overall project completion** | **70%** | Weighted feature model above |
| Backend completion | 85% | 23 controllers/32 services; gaps are tests, one missing endpoint, deny-by-default authz |
| Frontend completion | 60% | ~24 of 47 page/component files fully API-integrated; several mock or orphaned |
| Database completion | 90% | 29 entities, 95 config statements, consolidated consistent migrations |
| Integration completion | 55% | Major backend modules have no UI caller |
| Security readiness | 80% | Object-level authz verified live; opt-in (not deny-by-default), no regression tests |
| Production readiness | 35% | No tests, no CI, no forwarded-headers config, cross-platform build breaker |

**Backend sub-scores:** Core modules 85% · Infrastructure 80% · Security 80%

**Frontend by role:** Student 80% · Instructor/Teacher 50% · Coordinator 45% · Department Head 45% · Admin 70%

---

## 4. Feature-by-Feature Audit

| Feature | BE | FE | DB | Integ | Sec | Overall | Status | Main missing piece |
|---|---|---|---|---|---|---|---|---|
| **Authentication** | 95 | 90 | 100 | 95 | 90 | **94** | Complete | Tokens in localStorage; no device/session mgmt |
| **Password management** | 95 | 90 | 100 | 90 | 90 | **92** | Complete | Forgot-password is a support-contact page by design |
| **Users / Roles** | 95 | 85 | 100 | 90 | 90 | **91** | Complete | Roles seeded manually, no uniqueness constraint |
| **Students (admin CRUD)** | 95 | 85 | 100 | 90 | 85 | **90** | Complete | — |
| **Instructors (admin CRUD)** | 95 | 85 | 100 | 90 | 85 | **90** | Complete | — |
| **Courses** | 95 | 85 | 100 | 90 | 85 | **90** | Complete | — |
| **Sections / Section staff** | 95 | 80 | 100 | 85 | 90 | **88** | Mostly complete | — |
| **Enrollment** | 95 | 75 | 100 | 80 | 90 | **86** | Mostly complete | `/students/me/enrollment/available` never called by UI |
| **Departments** | 95 | 65 | 100 | 60 | 85 | **76** | Mostly complete | **No UI can assign a department head** |
| **Semesters** | 95 | 50 | 100 | 50 | 85 | **70** | Partially complete | Read-only in UI; no admin management screen |
| **Submissions** | 90 | 85 | 100 | 80 | 95 | **87** | Mostly complete | **DELETE endpoint missing** — "Remove submission" is broken |
| **Transcript / GPA / CGPA** | 95 | 85 | 100 | 85 | 95 | **91** | Mostly complete | Unreachable in practice — nothing can submit final grades |
| **Calendar** | 95 | 85 | 100 | 90 | 90 | **91** | Mostly complete | No section-meeting management API |
| **Announcements** | 95 | 80 | 100 | 85 | 95 | **89** | Mostly complete | No dedicated Notification entity |
| **Assessment results (scoring)** | 95 | 75 | 100 | 80 | 90 | **86** | Mostly complete | — |
| **Assessments (authoring)** | 95 | 0 | 100 | 0 | 95 | **46** | Partially complete | **No UI creates/edits/deletes assessments** |
| **Assignments (authoring)** | 95 | 0 | 100 | 0 | 95 | **46** | Partially complete | **No UI creates/edits/deletes assignments** |
| **Final grades (SectionGrade)** | 95 | 0 | 100 | 0 | 95 | **46** | Partially complete | **No UI submits final letter grades** |
| **Assignment materials** | 95 | 0 | 100 | 0 | 95 | **46** | Partially complete | Upload/download API exists; no UI calls it |
| **Course materials** | 95 | 40 | 100 | 10 | 95 | **57** | Broken integration | Real component orphaned; UI renders mock instead |
| **Faculties** | 95 | 30 | 100 | 0 | 85 | **51** | Broken integration | Admin page is entirely mock data |
| **Universities / GPA policies** | 90 | 0 | 100 | 0 | 85 | **44** | Partially complete | No UI at all; consumed only internally by enrollment |
| **Course prerequisites** | 60 | 0 | 100 | 0 | — | **38** | Started | Read by enrollment logic; no CRUD API, no UI |
| **Section meetings** | 40 | 0 | 100 | 0 | — | **30** | Started | Read by calendar; no CRUD API, no UI |
| **Audit logging** | 95 | 0 | 100 | 0 | 90 | **51** | Partially complete | Writes everywhere; `AuditController` has no UI reader |
| **Registration (self-signup)** | 0 | 50 | — | 0 | — | **15** | Not implemented | `RegistrationPage.jsx` exists but is unrouted; no backend |
| **Automated tests / CI** | 0 | 0 | — | — | — | **0** | Not implemented | No test project; `.github/workflows/` empty |

---

## 5. Backend Audit — 85%

### Strong parts

- **Consistent architecture.** Controller → interface → service → EF Core, with a uniform `ServiceResult<T>` + `ErrorType` result model converted to HTTP by `Models/Common/ServiceResultExtensions.cs`. 25 interfaces for 32 services; DI fully wired in `Program.cs`.
- **Object-level authorization.** `Services/AccessGuard.cs` centralizes ownership checks (`IsSectionStaffAsync`, `OwnsEnrollmentAsync`, `IsSelfAsync`, `TeachesStudentAsync`, `IsEnrolledInSectionAsync`, `IsDepartmentHeadAsync`), consumed by assessment, assignment, submission, grading, calendar, transcript, announcement and course-material services.
- **Concurrency handling in the right places.** `EnrollmentService.CreateEnrollmentForSelfAsync` takes row locks (`SELECT … FOR UPDATE`) inside a transaction before capacity checks; `GradingService.SubmitLetterGradeAsync` wraps grade save + GPA recompute in one transaction.
- **Middleware layer.** `ExceptionHandlingMiddleware`, `LoginUsernameCaptureMiddleware`, `ResourceAccessAuditMiddleware`, `AuditingAuthorizationMiddlewareResultHandler`.

### Weak parts

- **Authorization is opt-in.** Every action needs its own `[Authorize]`; `Program.cs` calls plain `AddAuthorization()` with no fallback policy. A new endpoint without the attribute is silently public.
- **Naming/route inconsistency.** `Controllers/UniveristyController.cs` (typo, shapes the public route via `[Route("api/[controller]")]`); `StudentsController` exposes `DELETE /api/students/{id}/delete`.
- **No pagination** on most list endpoints — only `PeopleController` and `EnrollmentController.GetEnrollments` accept `page`/`pageSize`.
- **Dead `DbUpdateConcurrencyException` handlers** in several services with no configured concurrency token.

### Confirmed bugs

- **Missing submission DELETE endpoint.** `pages/AssignmentDetailsPage.jsx` (`handleRemove`, line ~147) issues `DELETE /api/assignments/{id}/submissions/{enrollmentId}`. `Controllers/SubmissionsController.cs` exposes only `POST {enrollmentId}`, `GET {enrollmentId}`, `GET`, and `GET {enrollmentId}/file`. The "Remove submission" button cannot work.
- **Stale `GPARecord` rows.** `TranscriptService.RecomputeGpaAsync` upserts per-semester rows but never removes a semester whose courses were all superseded by retakes.
- **Unused config key.** `appsettings.json` declares `ConnectionStrings:TAUSP`, but `Program.cs` reads `GetConnectionString("DefaultConnection")` — the committed placeholder is for a key nothing reads.

---

## 6. Frontend Audit — 60%

### Strong parts

- **Centralized API access.** Every authenticated call goes through `utils/api.jsx` (`apiFetch`) with token refresh; no raw `fetch` bypasses remain except the login call itself.
- **Route architecture is clean.** Per-role route tables (`routes/studentRoutes.jsx`, `teacherRoutes.jsx`, `coordinatorRoutes.jsx`, `adminRoutes.jsx`) composed in `App.jsx`, with `routes/ProtectedRoute.jsx` guarding each and normalizing instructor/teacher and departmenthead/coordinator aliases.
- **Real integration where it exists** — 24 files call `apiFetch`, including all student pages, most admin pages, and the gradebook/submissions/students views.

### Confirmed bugs and dead code

> **Cross-platform build breaker**
> `coPages/CourseDetailsC.jsx` lines 3–6 import from `../components/coCourses/…` (lowercase `c`). Git's canonical path is `frontend/react/src/components/CoCourses/` (capital `C`). Windows resolves this; Linux and macOS do not, so Vite fails to resolve four imports and the dev server/build fails. This is the most likely reason the project builds for some developers and not others.

- **`components/CourseMaterials.jsx` is orphaned** — imported by no file. Its backing API (`CourseMaterialsController`) is therefore unreachable from the UI.
- **Mock data presented as features:** `adminPages/FacultyManagementA.jsx` (`INITIAL_FACULTIES` constant, add/delete mutate local state only), `components/Courses/MaterialsView.jsx` (381 lines, hardcoded `weeks` `useState`), `components/CoCourses/MaterialsViewC.jsx`, `pages/AdvisorPage.jsx` (hardcoded advisor object), `pages/Example1Page.jsx`.
- **`pages/RegistrationPage.jsx`** (279 lines) is not referenced by any route file — unreachable.
- **Two spellings of the same endpoint** in use: `/api/Auth/change-password` and `/api/auth/change-password`.

---

## 7. Role-by-Role Audit

### Student — 80%

| Capability | FE | BE | Integration | Authorization | Status |
|---|---|---|---|---|---|
| Login / protected routes | ✓ | ✓ | ✓ | ✓ | Works |
| Dashboard / My Courses | ✓ | ✓ | ✓ `/students/me/dashboard/courses` | ✓ | Works |
| Course detail + assessments | ✓ | ✓ | ✓ `CourseDetailPage.jsx` | ✓ | Works |
| Submit assignment | ✓ | ✓ | ✓ | ✓ | Works |
| Remove submission | ✓ | ✗ | ✗ | — | **Broken** |
| Transcript / GPA | ✓ | ✓ | ✓ `/students/me/transcript` | ✓ | Works, but empty until grades exist |
| Calendar / announcements | ✓ | ✓ | ✓ | ✓ | Works |
| Enrollment | ✓ | ✓ | ✓ `POST /api/enrollments` | ✓ | Works |
| Course materials | mock | ✓ | ✗ | ✓ | **Not integrated** |

### Instructor / Teacher — 50%

| Capability | FE | BE | Integration | Status |
|---|---|---|---|---|
| My sections | ✓ | ✓ | ✓ `/instructors/me/my-courses` | Works |
| Section students | ✓ | ✓ | ✓ | Works |
| View submissions | ✓ | ✓ | ✓ | Works |
| Score assessments | ✓ | ✓ | ✓ `POST /assessments/{id}/results` | Works |
| **Create assessments** | ✗ | ✓ | ✗ | **No UI** |
| **Create assignments** | ✗ | ✓ | ✗ | **No UI** |
| **Submit final grades** | ✗ | ✓ | ✗ | **No UI** |
| Upload materials | mock | ✓ | ✗ | **Not integrated** |

**Where the workflow stops:** an instructor can log in, see sections and students, and score assessments that already exist — but cannot author the assessments or assignments in the first place, and cannot close out a course with a final grade. Nothing downstream of grading (GPA, CGPA, transcript) can be produced through the UI.

### Coordinator / Department Head — 45%

| Capability | FE | BE | Integration | Status |
|---|---|---|---|---|
| Login / routes / profile | ✓ | ✓ | ✓ | Works |
| Change password | ✓ | ✓ | ✓ | Fixed 2026-09-05 |
| My courses / student mgmt / section mgmt | ✓ | ✓ | ✓ | Works |
| **Department sections** | ✓ | ✓ | 403 | **Blocked** |
| **Department students** | ✓ | ✓ | 403 | **Blocked** |

**Root cause:** both endpoints call `InstructorService.ResolveManagedDepartmentIdAsync`, which requires `Department.DepartmentHeadID == instructor.ID`. `adminPages/DepartmentManagementA.jsx` hardcodes `departmentHeadId: null` on create and issues no PUT at all — so no department can ever have a head assigned through the application. The backend logic is correct; the admin UI to feed it does not exist.

### Admin — 70%

Working and integrated: users (incl. lock/unlock, reset-password), students, instructors, courses, sections (incl. staff add/remove), departments (create/delete), people, change password. Evidence: `adminPages/*.jsx` → `/api/users`, `/api/students`, `/api/instructors`, `/api/courses`, `/api/sections`, `/api/departments`, `/api/people`.

Missing or mock: faculties (mock only), department-head assignment, semesters management, universities and GPA policies (no UI), audit log viewer (no UI for `AuditController`).

---

## 8. Database Audit — 90%

29 entities in `Models/Tables/`; `Data/TAUPortalDbContext.cs` is 594 lines with 95 explicit configuration statements.

- **Constraints:** 14 unique indexes (e.g. `Users.Username`, `Users.UniversityEmail`, `Students.StudentNumber`, `Departments.DepartmentName`, `Sections(CourseID, SemesterID, SectionCode)`, `Enrollments(StudentID, SectionID, AttemptNo)`, `Semesters.IsActive` filtered unique).
- **Delete behavior is deliberate:** 23 `Restrict`, 12 `Cascade`, 3 `SetNull` — cascades confined to genuinely owned children (submission files, section staff, assignment materials); reference data is restricted.
- **Enums stored as strings** (9 conversions) and **decimal precision explicitly set** (12 declarations) — avoids both magic-int drift and float rounding on GPA/credits.
- **Table splitting:** `Assignment.ID` is both PK and FK to `Assessment.ID`, which is why an assessment id doubles as an assignment id in routing.

### Concerns

- `Department.BelongedUni` (free text) duplicates `Department.UniversityID` (FK) with no guarantee they agree.
- `Faculty` has no relationship to `Univeristy` — a department's university and faculty can reference conceptually different institutions.
- No enforced invariant that a `DepartmentHead` instructor's own `DepartmentID` matches the department they head.
- `Role.RoleName` has no unique constraint and roles are inserted manually rather than seeded by migration.

### Migration audit

Only two migrations remain: `20260826114717_FreshStart` (consolidated baseline) and `20260826135752_RemoveOldInstructorSectionRelationship` (drops the obsolete `Sections.InstructorID` FK/index/column). This is consistent with the current model — the earlier drifted migration chain was deliberately squashed. Applying both to an empty database recreates the current schema; verified by applying the pending migration cleanly.

---

## 9. Security Audit — 80%

### Verified strong

- **Password hashing** via ASP.NET Identity's `PasswordHasher` (`Services/PasswordService.cs`) — no custom cryptography.
- **JWT validation** with issuer, audience, lifetime and signing-key checks (`Program.cs`).
- **Refresh tokens:** cryptographically random, SHA-256 hashed before storage, rotated with reuse detection, and concurrency-safe.
- **Account lockout** (`AuthService.LoginAsync`) and **chained rate limiting** (per-account and per-IP login limiters, change-password and refresh limiters).
- **IDOR defenses verified live:** instructor B receives 403 attempting to modify instructor A's section assessments/assignments; students receive 403 for another section's assessments; submissions and materials enforce enrollment/staff ownership.
- **File access:** uploads are stored under generated GUID filenames (no client filename in the path), served only through authenticated per-resource endpoints with forced `Content-Disposition: attachment`, with empty-file, size, and extension-allowlist validation in `Services/FileStorageService.cs`.
- **CORS** scoped to `http://localhost:5173`, not a wildcard.
- **Secrets are not committed** — `appsettings.json` ships blank placeholders; real values live in per-developer user-secrets.

### Confirmed weaknesses

- **Opt-in authorization** — no fallback policy; a forgotten `[Authorize]` silently publishes an endpoint.
- **No automated tests** guarding any of the above. Authorization regressions occurred more than once during this project's history and were caught only by manual review.
- **Refresh token in `localStorage`** — readable by any injected script.
- **Rate limiting keys on `RemoteIpAddress`** with no forwarded-headers configuration; behind a proxy every user collapses into one rate-limit identity.
- **Access tokens survive deactivation** for their ~20-minute lifetime (no session/security-version check).
- No content-signature (magic byte) validation on uploads — mitigated in practice by the extension allowlist and forced-download disposition.

---

## 10. File Storage Audit

| Stage | Student submissions | Assignment materials | Course materials |
|---|---|---|---|
| Frontend selection | ✓ `AssignmentDetailsPage.jsx` | ✗ no UI | ✗ orphaned component |
| Multipart upload | ✓ | ✓ API only | n/a — stores a URL, not a file |
| Controller | ✓ `SubmissionsController` | ✓ `AssignmentsController` | ✓ `CourseMaterialsController` |
| Service → IFileStorageService | ✓ `SubmissionService.SubmitAsync` | ✓ `AssignmentService.UploadMaterialAsync` | n/a |
| Validation (size/ext/empty) | ✓ | ✓ | URL format only |
| DB metadata | ✓ `SubmissionFile` | ✓ `AssignmentMaterial` | ✓ `CourseMaterial` |
| Authenticated download | ✓ `GET …/{enrollmentId}/file` | ✓ `GET …/materials/{id}/file` | external URL |
| Delete | **Missing** | ✓ API only | ✓ API only |
| Orphan file cleanup | ✗ | ✗ | n/a |

Deleting a material or submission row removes DB metadata but never deletes the file from disk — storage grows monotonically.

---

## 11. Cross-Module Workflow Audit

**Student workflow — completes.** Login → session resolved (`AuthContext.loadUser` → `/students/me/profile`) → dashboard → course detail → assignment detail → submit file → view score. *First break:* "Remove submission" (missing DELETE endpoint). *Second break:* transcript and GPA render correctly but stay empty, because nothing upstream can produce a final grade.

**Instructor workflow — stops early.** Login → my sections → section students → gradebook (reads assessments, enrollments, posts scores). *First break:* there is no UI to create an assessment, so the gradebook only works for data inserted outside the application. Everything downstream — assignments, materials, final grades, GPA, transcript — is blocked behind that same missing authoring UI.

**Department Head workflow — stops immediately.** Login → coordinator routes load → department sections/students both 403. *First break:* no admin UI can set `Department.DepartmentHeadID`, so the role can never satisfy its own authorization check.

**Admin workflow — mostly completes.** Login → users/students/instructors/courses/sections/departments CRUD all function. *Breaks:* faculties (mock only), department-head assignment (absent), semesters/universities/GPA policies (no management UI).

---

## 12. Duplicate / Stale Code Audit

- **Orphaned but current:** `components/CourseMaterials.jsx` (real, integrated, imported nowhere), `pages/RegistrationPage.jsx` (unrouted).
- **Superseded mock UI still wired in:** `components/Courses/MaterialsView.jsx` and `components/CoCourses/MaterialsViewC.jsx` are rendered by `CourseDetailsT.jsx`/`CourseDetailsC.jsx` in place of the real component.
- **Likely-dead pages:** `pages/Example1Page.jsx`; `pages/NotificationPage.jsx` was deleted upstream while `NotificationsPage.jsx` remains — verify before removing.
- **Orphaned endpoints** (exist, authorized, never called by any frontend file): all of `FacultiesController`, `UniveristyController`, `UniversityGpaPolicyController`, `AuditController`; assessment/assignment create-update-delete; `GradingController`'s `final-reference` and `section-grade`; `/students/me/enrollment/available`; `/instructors/me/department/courses` and `/department/instructors`; `CalendarController`'s parameterised route (the `/me` variant is used instead).
- **Stale branches** (`front+back_end`, `feature/registration-page`, `feature/Smthidk`) are 298–316 commits behind `main` and contain a competing `MaterialsController` registering identical routes — merging any of them would break routing.

---

## 13. Build / Run Readiness

### Confirmed issues

- **Case-sensitive import mismatch** breaks Vite on Linux/macOS (see §6).
- **No CI:** `.github/workflows/` exists and is empty.
- **No test project** anywhere in the repository.

### Verified working

- Backend builds clean: `dotnet build` → 0 warnings, 0 errors (net10.0).
- `global.json` pins the SDK to 10.0.x; `package-lock.json` is committed; Vite proxies `/api` → `http://localhost:5056`, matching `launchSettings.json`.
- Frontend dev server boots clean with no console or import errors.

### Machine-specific configuration

Running requires per-developer user-secrets (`ConnectionStrings:DefaultConnection`, `Jwt:Key`, `FileStorage:BasePath`, `FileStorage:BaseUrl`). `FileStorageService`'s constructor throws if the last two are absent, so an unconfigured machine fails on the first file-related request.

---

## 14. Critical Missing Functionality

| # | Missing | Why it matters | Class | Type | Effort |
|---|---|---|---|---|---|
| 1 | **Assessment authoring UI** — no page POSTs `/api/assessments` | Instructors cannot create anything to grade; blocks assignments, grading, GPA, transcript | A | Frontend + integration | Medium |
| 2 | **Final grade UI** — nothing calls `POST /api/enrollments/{id}/section-grade` | Only path that sets `Enrollment.Status = Complete` and triggers GPA/transcript | A | Frontend + integration | Small |
| 3 | **Assignment authoring UI** — no page POSTs `/api/assignments` | Students have nothing to submit against | A | Frontend + integration | Medium |
| 4 | **Department head assignment** — `DepartmentManagementA.jsx` hardcodes null, no PUT | Department Head role is entirely non-functional without it | A | Frontend + integration | Small |
| 5 | **Case-sensitive import fix** in `coPages/CourseDetailsC.jsx` | Repository does not build on Linux/macOS | A | Frontend | Small |
| 6 | **Submission DELETE endpoint** | An existing UI button calls an endpoint that doesn't exist | A | Backend | Small |
| 7 | **Course materials wiring** — swap mock `MaterialsView` for real `CourseMaterials` | Complete backend feature is unreachable | A | Frontend | Small |
| 8 | **Assignment material upload UI** | Instructors cannot distribute course files | B | Frontend + integration | Medium |
| 9 | **Faculty management integration** — replace mock with `/api/faculties` | Admin screen silently discards everything entered | B | Frontend + integration | Small |
| 10 | **Authorization integration tests** | Only guard against regressions in the project's most repeated bug class | C | Backend | Medium |

*Classification: A = required by existing architecture · B = strongly implied by the current product · C = likely required for a usable portal · D = optional enhancement*

---

## 15. Important but Non-Critical

- **Deny-by-default authorization** — add a fallback policy in `Program.cs`, mark login/refresh `[AllowAnonymous]`. *(Class A · Backend · Small)*
- **Section meeting CRUD** — calendar reads meetings that can only be inserted by hand. *(Class B · Backend + frontend · Medium)*
- **Course prerequisite CRUD** — enrollment eligibility depends on data with no management API. *(Class B · Backend + frontend · Medium)*
- **Pagination** on students/users/courses/sections/instructors list endpoints. *(Class C · Backend + frontend · Medium)*
- **Semester / university / GPA-policy admin UI.** *(Class B · Frontend · Medium)*
- **Audit log viewer** for `AuditController`. *(Class C · Frontend · Small)*
- **Forwarded-headers configuration** for correct client IPs behind a proxy. *(Class C · Backend · Small)*
- **Stale `GPARecord` cleanup** in `TranscriptService.RecomputeGpaAsync`. *(Class A · Backend · Small)*
- **Decide `RegistrationPage.jsx`'s fate** — wire it up or delete it. *(Class D · Frontend · Small)*

---

## 16. Nice to Have

- Rename `UniveristyController` and normalize `DELETE /students/{id}/delete` → `DELETE /students/{id}`.
- Standardize on one casing for `/api/auth/change-password`.
- Session/device management (`UserSession`, `sid` claim, log-out-everywhere).
- Move refresh token to an HttpOnly cookie.
- Orphaned-file cleanup when material/submission rows are deleted.
- Replace scattered defensive field-casing chains (`a || b || C`) with the backend's actual camelCase names.
- Remove `DbUpdateConcurrencyException` handlers or introduce a real concurrency token.

---

## 17. Priority Roadmap

Ordered by dependency first, then priority — later items assume earlier ones are done.

| # | Priority | Task | Path | Depends on | Effort |
|---|---|---|---|---|---|
| 1 | **P0** | Fix `coCourses` → `CoCourses` import casing | `coPages/CourseDetailsC.jsx` | — | S |
| 2 | **P0** | Add `DELETE /api/assignments/{id}/submissions/{enrollmentId}` | `SubmissionsController.cs`, `SubmissionService.cs` | — | S |
| 3 | **P0** | Add department-head assignment to admin UI (select + PUT) | `adminPages/DepartmentManagementA.jsx` | — | S |
| 4 | **P1** | Assessment authoring UI (create/edit/delete) | new component under `components/Courses/`; `/api/assessments` | — | M |
| 5 | **P1** | Assignment authoring UI, tied to an assessment | `/api/assignments` | #4 | M |
| 6 | **P1** | Final grade submission UI in the gradebook | `components/Courses/GradebookView.jsx` → `POST /api/enrollments/{id}/section-grade` | #4 | S |
| 7 | **P1** | Swap mock materials view for real `CourseMaterials` | `tePages/CourseDetailsT.jsx`, `coPages/CourseDetailsC.jsx` | #1 | S |
| 8 | **P1** | Assignment material upload UI | `/api/assignments/{id}/materials` | #5 | M |
| 9 | **P2** | Faculty management → real API | `adminPages/FacultyManagementA.jsx` | — | S |
| 10 | **P2** | Authorization integration tests | new test project | — | M |
| 11 | **P2** | Deny-by-default authorization policy | `Program.cs` | #10 | S |
| 12 | **P2** | Section meeting + prerequisite CRUD | new controllers/services | — | M |
| 13 | **P3** | Pagination, API naming, forwarded headers, GPARecord cleanup | various | — | M |

---

## 18. Top 10 Missing / Broken

1. No UI creates assessments — `/api/assessments` POST/PUT/DELETE have zero callers
2. No UI submits final letter grades — blocks the entire GPA/transcript pipeline
3. No UI creates assignments — `/api/assignments` POST has zero callers
4. No UI can assign a department head — Department Head role permanently 403s
5. Case-sensitive import breaks the build on Linux/macOS
6. "Remove submission" calls a DELETE endpoint that does not exist
7. `CourseMaterials.jsx` orphaned; UI renders a 381-line mock instead
8. `FacultyManagementA.jsx` is entirely mock despite a complete backend
9. Zero automated tests; `.github/workflows/` empty
10. No UI for universities, GPA policies, semesters management, or audit logs

---

## 19. Top 10 Done Well

1. Object-level authorization centralized in `AccessGuard` and applied consistently — verified live with 403/200 checks
2. Authentication: hashed passwords, JWT validation, rotating refresh tokens with reuse detection, lockout, rate limiting
3. Uniform `ServiceResult<T>` error model mapping cleanly to HTTP status codes
4. Database design: 14 unique indexes, deliberate delete behaviors, enum-as-string, explicit decimal precision
5. Enrollment concurrency handled properly with row locks inside a transaction
6. Grade submission and GPA recomputation wrapped in a single transaction
7. Private file serving: GUID filenames, authenticated per-resource downloads, forced attachment disposition, upload validation
8. Clean per-role route architecture with a working `ProtectedRoute` guard
9. Centralized `apiFetch` with token refresh — no raw authenticated fetches left
10. Audit logging wired through nearly every mutating operation

---

## 20. Exact Recommended Next Steps

1. Fix the four `../components/coCourses/…` imports in `frontend/react/src/coPages/CourseDetailsC.jsx` to `CoCourses` — unblocks every non-Windows teammate.
2. Add `DeleteSubmissionAsync` to `Services/SubmissionService.cs` + `ISubmissionService`, and `[HttpDelete("{enrollmentId}")]` to `Controllers/SubmissionsController.cs`, reusing `AuthorizeEnrollmentAsync`.
3. Add a department-head selector to `frontend/react/src/adminPages/DepartmentManagementA.jsx` (populate from `/api/instructors`, send `departmentHeadId`, add the missing `PUT /api/departments/{id}` call).
4. Build an assessment authoring form for instructors calling `POST/PUT/DELETE /api/assessments`, surfaced from `tePages/CourseDetailsT.jsx`.
5. Extend that form to create the paired `Assignment` via `POST /api/assignments` when type is `Assignment`.
6. Add a final-grade column and submit action to `components/Courses/GradebookView.jsx` calling `POST /api/enrollments/{enrollmentId}/section-grade`, then verify a student's transcript populates end-to-end.
7. Replace `MaterialsView`/`MaterialsViewC` with `components/CourseMaterials.jsx` in `CourseDetailsT.jsx`/`CourseDetailsC.jsx`.
8. Rewrite `adminPages/FacultyManagementA.jsx` against `/api/faculties`.
9. Add an assignment-materials upload panel calling `POST /api/assignments/{id}/materials` and the existing authenticated download route.
10. Create a test project and cover the ownership rules first: cross-student enrollment access, cross-section instructor writes, submission ownership.
11. Add the deny-by-default authorization fallback policy in `Program.cs`.
12. Fix stale `GPARecord` rows in `TranscriptService.RecomputeGpaAsync`.

---

## 21. Project Maturity Classification

### Functional MVP

Not a prototype: the backend is production-shaped, with layered architecture, transactional integrity, real authorization enforcement, audit logging, and a carefully constrained schema. Multiple complete user journeys work end to end — a student can log in, enrol, view a course, submit an assignment, and read a transcript; an admin can manage users, students, instructors, courses and sections.

Not yet nearly complete: two of five roles cannot perform their defining function (an instructor cannot author or finalize anything; a department head cannot pass its own authorization check), several complete backend modules have no interface at all, one confirmed defect prevents the project from building on non-Windows machines, and there is no automated test or CI safety net of any kind.

**The single most valuable next move is not more backend work.** It is connecting the interface to the backend capability that already exists — particularly assessment authoring and final grade submission, which together unlock grading, GPA, CGPA and transcript for every user in the system.
