# TAUSP System Review & Roadmap (2026-09-01)

A working account of what's been hardened, what's still open, and what order to tackle it in — compiled from a full authorization/correctness audit, live verification against real data, and three rounds of hands-on frontend testing. The original audit this project started from follows below, kept for reference.

**Scope:** Backend (ASP.NET Core / EF Core / PostgreSQL) & Frontend (React / Vite)
**Status:** Admin verified · Student/Instructor in progress

| Fixed this cycle | High-priority open | Medium-priority open | Deferred |
|---|---|---|---|
| 15 | 5 | 9 | 4 |

## Local development setup

The repo builds for some of us and not others — almost always because of one of these two things, not the code itself.

**1. .NET SDK version.** The backend targets `net10.0`, which is very new. Run `dotnet --version` — if it doesn't start with `10.`, install the .NET 10 SDK. There's no `global.json` pinning this yet, so an older SDK on your machine currently fails with a confusing error rather than a clear "wrong SDK version" message.

**2. Machine-specific secrets.** `appsettings.json` only has blank placeholders on purpose — the real values live in each developer's own local [user-secrets](https://learn.microsoft.com/en-us/aspnet/core/security/app-secrets), never committed. Without these, the backend either can't reach the database or throws the moment anything touches file storage (submissions, materials). From `backend/TAUPortal/TAUPortal/`, run:

```bash
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=localhost;Port=5432;Database=TAUSP;Username=postgres;Password=<your-local-postgres-password>"
dotnet user-secrets set "Jwt:Key" "<any-long-random-string>"
dotnet user-secrets set "FileStorage:BasePath" "C:\path\to\a\local\folder\for\uploaded\files"
dotnet user-secrets set "FileStorage:BaseUrl" "/files"
```

- **Database**: either a local PostgreSQL instance (`Host=localhost;Port=5432;...`), or the shared remote one over the METU campus VPN + an SSH tunnel (`ssh -L 5433:localhost:5432 <user>@<remote-host> -p <port>`, then point the connection string at `Port=5433`). Ask a teammate for the remote credentials if you need them.
- **`Jwt:Key`**: any sufficiently long random string — it just needs to be consistent for your own running instance; it doesn't need to match anyone else's.
- **`FileStorage:BasePath`**: any local folder that exists on your machine — this is where uploaded submissions/materials get written.

After secrets are set, apply migrations once:

```bash
dotnet ef database update
```

**Frontend**: `npm install` then `npm run dev` from `frontend/react/`. Its dev-server proxy expects the backend on `http://localhost:5056` (see `vite.config.js`) — that's the port fixed in `launchSettings.json`, so it should match automatically as long as the backend is started with `dotnet run`.

## Where things stand

The backend is in genuinely good shape. What started as a project with several real object-level authorization holes — any instructor could edit another section's assignments, submission files were served through an unauthenticated static route, GPA math had a quiet bug — has gone through a full audit-fix-verify cycle. Every fix in this document was checked against live data, not just read for correctness: seeded accounts, real API calls, real 401/403 checks, cleanup after.

The frontend is catching up in real time. Admin is tested and working. Student and Instructor testing surfaced a login bug serious enough that *no non-admin role could ever complete a login* — not a typo, a structural gap between the login form and the session context that only Admin happened to be exempt from. That's fixed now and verified against a real account through the real UI, not just reasoned about.

What's missing is what's usually missing under a two-week clock: automated tests, a couple of admin-only CRUD surfaces (course materials, section meetings), and some domain edge cases (GPA policy overlap, credit/retake race conditions) that need a deliberate decision rather than a quick patch. None of it blocks a demo. All of it is worth naming plainly rather than discovering later.

## Fixed this cycle

Grouped by what kind of problem it was, not by when it happened. Everything here was verified live — seeded test data, real HTTP calls, cleaned up after.

**Authorization & security**

- **Assignment & Assessment object authorization** — Any Instructor could previously edit or delete *any* section's assignments and assessments — role check passed, ownership was never checked. Every write path now confirms the caller actually staffs that section.
- **Announcement scope enforcement** — Creating a section- or department-scoped announcement now requires actually staffing that section or heading that department. University-wide (`All`) announcements are Admin-only by design decision. The student feed also stopped silently dropping `AudienceScope.All` announcements.
- **Private file serving** — Submission and assignment-material files were reachable through an unauthenticated static route — DB-level ownership checks meant nothing once someone had the URL. Replaced with per-resource authenticated download endpoints that reuse the existing ownership logic and force `Content-Disposition: attachment`.
- **Upload validation** — No size limit, no extension allowlist, no empty-file check. Now rejects zero-byte files, anything over a configurable cap, and disallowed extensions (`.html`, `.svg`, executables) — closing the stored-content-execution angle too.
- **Refresh-token rotation race** — Contributed by a teammate — rotation is now concurrency-safe, closing the window where two near-simultaneous refreshes could both succeed against the same token.

**Correctness & domain logic**

- **Retake counting used the wrong key** — Attempts were counted per-section instead of per-course, so retaking a course in a different section reset the attempt count to 1. Now keyed by course, matching the available-sections calculation it was already inconsistent with.
- **Section-staff role vs. entity mismatch** — A Student could be assigned `SectionRole.Instructor` with no check that they were an actual `Instructor` record. Now validated on both the bulk section-create path and the single add-staff path.
- **Transcript GPA correctness** — Three related issues in one pass: a legacy/unmapped letter grade silently vanished from the transcript instead of showing with no grade point as the code comment claimed; `GET /transcript` recomputed and wrote GPA on every read instead of being read-only; and a grade submission plus its GPA recompute weren't in one transaction, so a failure between them could leave GPA stale against a saved grade.
- **Enrollment capacity race & lifetime retake limit** — Contributed by a teammate — enrollment creation now takes row locks (`SELECT ... FOR UPDATE`) inside a transaction before checking capacity, and `University.MaxRetakes` (previously dead) is now enforced alongside the per-semester limit.
- **Stale `Instructor.Sections` model drift** — Contributed by a teammate — the old direct Instructor–Section relationship was fully removed with a real migration, resolving the two-contradictory-relationships state EF was inheriting.

**Missing surfaces & frontend**

- **Course materials had no backend at all** — The frontend shipped a working `CourseMaterials` component calling `/api/sections/{id}/materials` and `/api/materials/{id}` — neither existed server-side, only the EF model did. Built the full CRUD with the same staff/enrolled-student authorization pattern used everywhere else.
- **Gradebook route mismatch** — Both instructor and coordinator gradebook views called `/api/sections/{id}/enrollments`, which never existed — the same data was only reachable at `/api/enrollments/by-section/{id}`. Added as an alias rather than changing the frontend, since the authorized data path already existed.
- **Non-admin logins never actually completed** (was blocking) — The session context only checked for a logged-in user once, before the login form was ever submitted, and never learned about a fresh login on its own. Every non-admin role bounced straight back to the login page immediately after a fully successful server-side login — Admin was the only role explicitly exempt from that check, which is why it was the only one that appeared to work. Verified by creating a real instructor account through the real admin API and logging in through the real UI.
- **Missing `CourseDetailPage` crashed the whole app** — A route pointed at a page component that was never created, which — since every route file is imported eagerly — broke the entire frontend at Vite's import-analysis step, not just the student portal. Built the page; while tracing the same data path, also fixed a dead click handler on My Courses (was silently redirecting to the dashboard instead of opening the course) and a field-name typo that made cumulative GPA always render as an em dash on the Academic Record page.
- **Submission download broke after the file-serving fix** — A direct, unavoidable consequence of closing the unauthenticated file-serving hole — a plain link can't carry a bearer token. Submission downloads now go through an authenticated fetch that pulls a blob and triggers the save.

## Open items

Nothing here is an emergency, but the top group is worth deliberately deciding on — not discovering during a demo or, worse, after handoff.

**Worth doing before final delivery**

- **No automated tests, backend or frontend** — Every fix in this document was verified by hand — real, but not repeatable. At minimum, the authorization rules (who can touch whose section, whose enrollment, whose submission) deserve integration tests, since that's exactly the class of bug that crept back in silently more than once this cycle.
- **Authorization is opt-in, not deny-by-default** — Every controller action needs its own `[Authorize]`. A new endpoint added without one is silently public. A global fallback policy requiring authentication, with explicit `[AllowAnonymous]` only on login/refresh, removes that failure mode entirely.
- **GPA policy band overlap race** — Two concurrent policy-band inserts can pass validation independently and leave overlapping CGPA ranges; enrollment then picks one with a plain `FirstOrDefault`, which is ambiguous once that happens.
- **Defensive field-casing pattern, broader sweep** — The Academic Record and Student Management bugs fixed this cycle were both the same root cause: a component guessing at a field's casing instead of matching the backend's actual camelCase name. Those two instances are fixed; a few more `a || b ?? c` casing chains remain elsewhere and are worth confirming against real responses rather than trusting the fallback chain to save them.
- **Section meeting & course prerequisite admin CRUD** — The calendar reads section meetings and enrollment eligibility depends on prerequisites, but neither has an admin-facing API to manage them — that data currently has to be entered directly in the database.

**Worth doing, not urgent**

- **Pagination missing on large list endpoints** — Students, users, courses, sections, instructors — fine at demo scale, not at real enrollment numbers.
- **API naming inconsistencies** — `UniveristyController` (typo, shapes the public route), and `DELETE /students/{id}/delete` where the verb already says delete. Cosmetic, but part of the public contract.
- **DepartmentHead / department consistency** — An instructor's own `DepartmentID` isn't required to match the department they've been assigned to head — two sources of "which department" that can quietly disagree.
- **`Department.BelongedUni` duplicates `UniversityID`** — A free-text field and a foreign key that both claim to say which university a department belongs to, with no guarantee they agree.
- **Faculty isn't tied to University** — Allows a department's university and its faculty to point at conceptually different institutions if more than one university is ever seeded.
- **Role seeding & uniqueness** — Roles are inserted by hand rather than seeded through a migration, and nothing stops a duplicate `"Student"` row from being created.
- **Rate limiting behind a reverse proxy** — Login rate limiting and audit IPs both key off `RemoteIpAddress`, which collapses to the proxy's address in production unless forwarded headers are configured — silently pooling every real user under one rate-limit identity.
- **Stale `GPARecord` rows** — Found during live verification: if a retake supersedes every counted course in a semester, that semester's `GPARecord` is never removed — just never updated again. The transcript response itself is correct; the underlying table can drift.
- **Account lockout threshold** — 50 failed attempts in 24 hours before a lockout — worth a deliberate look rather than leaving it at whatever the first pass landed on.

**Deliberately later**

- **Session / device management** — A real `UserSession` entity, a `sid` claim, per-device logout, "log out everywhere." An extension of the current refresh-token design, not a rewrite — genuinely worth doing, just not before the more foundational items above.
- **Immediate session revocation** — Right now a revoked/deactivated account's already-issued access token stays valid until it expires (~20 minutes). Fine for a student project; a security-version claim checked per-request would close it if it ever needs to be instant.
- **Refresh token storage** — Currently in `localStorage`, readable by any injected script. An HttpOnly Secure cookie is the more resilient long-term home for it.
- **Content-signature validation on uploads** — The extension allowlist and forced-download disposition cover the practical risk today; actual magic-byte verification is the next layer if this ever handles files from less-trusted users.

## Architecture, by area

A one-line read on each part of the system as it stands today.

| Area | Status | Note |
|---|---|---|
| Backend architecture | Good | Solid foundation — `ServiceResult<T>` pattern, consistent DTO projection, ownership checks now uniform across the services that were audited this cycle. |
| Authentication | Good | JWT + rotating refresh tokens with reuse detection, account lockout, rate limiting. Genuinely strong for the project's scale. |
| Authorization | Needs attention | Strong where it's been audited; still opt-in per endpoint rather than deny-by-default, so it depends on nobody forgetting. |
| Database model | Needs attention | Mostly thoughtful. A handful of soft spots — duplicated university/department fields, unenforced retake caps — rather than structural problems. |
| Frontend architecture | Needs attention | Mid-migration from state-passed props to route-based navigation. Where the migration is incomplete is exactly where bugs have been surfacing. |
| Frontend/backend contract | Good | Much better than at the start of this cycle — most integration gaps found in testing have been closed as they're found, live, against real requests. |
| Automated testing | Missing | Absent. The single biggest gap between "audited and fixed" and "provably correct going forward." |

## Suggested order of work

For whatever time is left. Each step assumes the ones before it are done.

1. **Finish the Student and Instructor test pass.** The login fix should unblock this entirely. Work through every page for both roles the same way Admin was — real accounts, real clicks, not just a code read.
2. **Sweep for the remaining field-casing mismatches.** Same fifteen minutes of grep-and-verify that found the two already fixed. Cheap insurance against the exact bug class that's bitten twice already.
3. **Add integration tests for authorization, specifically.** Not full coverage — just the ownership rules: a student can't touch another student's data, an instructor can't touch another section's. That's the one category of bug this project has produced repeatedly.
4. **Switch to deny-by-default authorization.** One configuration change that removes an entire class of future mistake.
5. **Decide on Section Meeting & Course Prerequisite admin screens.** Only build these if the frontend actually needs them for what's left to demo — otherwise they're speculative work competing with time that has a harder deadline.
6. **Everything else in the medium-priority list.** None of it is blocking. Pick off what's cheap (the naming fixes, the pagination) before what's structural (the university/faculty/department hierarchy cleanup).

---

# Original Audit (historical)

I audited the **current `TAUSP.zip` snapshot** against the full audit spec you provided. I mapped the backend/controllers/services/entities/migrations and the React pages/components/hooks/auth utilities, then traced the important frontend → API → controller → service → DB flows. This report follows the A–G structure you requested. 

Two verification limits first: I could not compile the ASP.NET project because this environment does not have the .NET SDK installed, so anything that depends specifically on successful .NET compilation is marked **UNVERIFIED**. I did parse all frontend JS/JSX files successfully. A full Vite production build could not be verified because the ZIP contains Windows-oriented `node_modules` and this environment is Linux; the failure was dependency/platform-related rather than a confirmed source-code syntax error.

# A. Executive summary

The project is **buildable-on as an architecture**, but I would not continue rapidly adding features before a focused cleanup pass.

The backend is stronger than a typical prototype. You already have several good patterns:

* ASP.NET password hashing rather than custom cryptography.
* JWT issuer/audience/lifetime/signature validation.
* Cryptographically random refresh tokens.
* Refresh tokens hashed before storage.
* Refresh-token rotation and reuse detection.
* Account lockout and rate limiting.
* Centralized error/result handling.
* Audit logging.
* `AccessGuard` for object-level authorization.
* Good ownership checks in submissions, grading, calendar, transcript, and much of enrollment.
* Several important unique indexes and FK constraints.
* DTO projection instead of blindly returning EF entities.

The problem is **consistency**.

Some parts of the backend use excellent authorization:

```text
role check
+
resource ownership
+
section membership
+
caller identity
```

while other features stop at:

```text
[Authorize(Roles = "Instructor,...")]
```

That creates real IDOR/object-level authorization vulnerabilities.

The frontend is currently the weaker half. In the ZIP snapshot, a lot of the UI is either mocked or connected to the wrong endpoint, and one bug in the shared API utility can break otherwise-correct pages globally.

The five biggest things to fix before serious new feature work are:

1. Fix `apiFetch()` — successful `200` responses currently return `undefined`.
2. Fix Assignment/Assessment/Announcement object authorization.
3. Fix migrations/model snapshot drift.
4. Stop exposing submissions/files through public static URLs.
5. Fix enrollment retake/concurrency/domain correctness.

Then clean the frontend/backend contracts.

Only after those should session/device management be added.

---

# B. Critical and high-severity issues

I did **not** find a verified “any anonymous attacker becomes admin” type Critical vulnerability. I did, however, find multiple **High** issues that are serious enough to fix before real university data is used.

## ISSUE 1 — Assignment object authorization is incomplete

**SEVERITY: High**

**FILES INVOLVED**

* `Controllers/AssignmentsController.cs`
* `Services/AssignmentService.cs`
* `Services/AccessGuard.cs`

### Current behavior

The controller checks roles, for example Instructor/DepartmentHead/Admin, but several operations don't check whether that instructor actually belongs to the assignment's section.

`AssignmentService.cs:54–65`:

```csharp
public async Task<ServiceResult<AssignmentDetailsDto>>
    GetAssignmentByIdAsync(int assignmentId, ...)
{
    var assignment = await _context.Assignments
        .Where(a => a.ID == assignmentId)
        .Select(ProjectToDto)
        .FirstOrDefaultAsync(...);

    ...
}
```

No caller is supplied.

Creation at lines `68–110`, update at `113–151`, and delete at `154–184` have the same problem.

Interestingly, assignment **material** upload is better:

```csharp
caller.IsAdmin ||
await AccessGuard.IsSectionStaffAsync(...)
```

That is the pattern the rest of this service should use.

### Why it is a problem

An Instructor role is not enough to mean:

> “This instructor may edit every assignment in the university.”

An instructor who knows another assignment ID can potentially modify/delete it.

Students are also authorized at controller level to retrieve assignment by ID, but the service does not verify enrollment in that assignment's section.

### Exact flow

```text
Instructor A
   ↓
PUT /api/assignments/123
   ↓
AssignmentsController
   ↓
Role = Instructor ✓
   ↓
AssignmentService.UpdateAssignmentAsync(123)
   ↓
No section ownership check
   ↓
Assignment belonging to Instructor B is modified
```

For a student:

```text
Student
   ↓
GET /api/assignments/123
   ↓
Student role ✓
   ↓
No enrollment check
   ↓
Assignment details/material URLs returned
```

### Recommended fix

Every operation needs `CallerContext`.

For reads:

```text
Admin
OR section staff
OR student enrolled in section
```

For writes:

```text
Admin
OR section staff with the appropriate teaching role
```

### Priority

**Immediate.**

---

## ISSUE 2 — Assessment CRUD has the same authorization hole

**SEVERITY: High**

**FILES INVOLVED**

* `Controllers/AssessmentsController.cs`
* `Services/AssessmentService.cs`
* `Services/AccessGuard.cs`

### Current behavior

`GetBySection` does proper resource authorization.

But create/update/delete mostly rely on:

```csharp
[Authorize(Roles = "Instructor, DepartmentHead, Admin")]
```

without confirming the caller staffs the target section.

### Why it is a problem

An instructor could potentially submit another section's `SectionID` or another assessment ID and modify academic data they don't manage.

### Exact flow

```text
Instructor A
   ↓
POST /api/assessments
{
  sectionId: SECTION_B
}
   ↓
Instructor role accepted
   ↓
AssessmentService verifies section exists
   ↓
No IsSectionStaffAsync(A, SECTION_B)
   ↓
Assessment created in Instructor B's section
```

### Recommended fix

Pass `CallerContext` into create/update/delete and use the same `AccessGuard.IsSectionStaffAsync()` design already used elsewhere.

### Priority

**Immediate.**

---

## ISSUE 3 — Announcement access/scoping is broken

**SEVERITY: High**

**FILES INVOLVED**

* `Controllers/AnnouncementsController.cs`
* `Services/AnnouncementService.cs`
* `frontend/react/src/utils/useAnnouncements.js`
* instructor/coordinator notification pages

### Current behavior

The generic endpoint:

```text
GET /api/announcements
```

is available to any authenticated user.

`AnnouncementService.cs:43–55` loads the entire table.

Likewise:

```text
GET /api/announcements/{id}
```

has no resource/scope authorization.

Your student-specific implementation is better but still incomplete:

```csharp
.Where(a =>
    (a.DepartmentID != null &&
     a.DepartmentID == student.DepartmentID)
    ||
    (a.SectionID != null &&
     enrolledSectionIds.Contains(a.SectionID.Value)))
```

It ignores `AudienceScope`.

Therefore an `AudienceScope.All` announcement with neither a department nor section ID may not be returned at all.

Creation also accepts arbitrary:

```csharp
AudienceScope
SectionID
DepartmentID
```

without proving the creator belongs to that section or manages that department.

### Exact flow

Current frontend:

```text
Student Notifications
   ↓
useAnnouncements.js
   ↓
GET /api/announcements
   ↓
AnnouncementService.GetAnnouncementsAsync()
   ↓
ALL announcements
```

### Recommended fix

Define the scope rules centrally:

```text
All
Department
Section
```

and enforce them both when writing and reading.

For example:

```text
Student:
  All
  + own Department
  + enrolled Sections

Instructor:
  All
  + own Department if appropriate
  + staffed Sections

DepartmentHead:
  department scopes for managed department

Admin:
  all
```

Frontend students should use:

```text
GET /api/students/me/announcements
```

not the generic endpoint.

### Priority

**Immediate.**

---

## ISSUE 4 — Uploaded student files bypass authentication

**SEVERITY: High**

**FILES INVOLVED**

* `Program.cs:239–246`
* `Services/FileStorageService.cs`
* submission/assignment material services
* `AssignmentDetailsPage.jsx`

### Current behavior

Files are served using:

```csharp
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(...),
    RequestPath = ...
});
```

before:

```csharp
app.UseAuthentication();
app.UseAuthorization();
```

More importantly, static-file middleware doesn't execute your per-resource controller authorization anyway.

So although the submission API correctly verifies ownership, the resulting file is just a URL.

Once someone knows that URL, the DB authorization is irrelevant.

### Why it is a problem

Student assignments are private academic data.

They should not effectively become:

```text
whoever knows URL → can download
```

### Recommended architecture

Store submissions privately and expose something like:

```text
GET /api/submissions/{submissionId}/files/{fileId}
```

Then:

```text
JWT
 ↓
resolve caller
 ↓
student owns enrollment
OR
caller staffs section
OR
admin
 ↓
stream file
```

For student submissions, use:

```http
Content-Disposition: attachment
```

instead of browser-inline execution where possible.

### Priority

**Immediate before storing real submissions.**

---

## ISSUE 5 — File-upload validation is effectively absent

**SEVERITY: High**

**FILES INVOLVED**

* `FileStorageService.cs:18–39`
* assignment material upload DTOs
* submission upload DTOs

### Good part

This part is correct:

```csharp
var extension = Path.GetExtension(file.FileName);
var storedFileName = $"{Guid.NewGuid():N}{extension}";
```

You aren't using the user filename as a filesystem path, which strongly reduces path traversal risk.

### Missing protections

I found no server-side:

* file size limit;
* extension allowlist;
* content-type validation;
* actual file signature validation;
* zero-byte rejection;
* per-user quota;
* per-assignment quota;
* malicious-content scanning;
* safe Content-Disposition policy.

The frontend says something like “Maximum file size: 100MB,” but UI text is **not security enforcement**.

A modified client can ignore it.

### Additional problem

You preserve arbitrary extensions.

A user can potentially upload active web content such as:

```text
.html
.svg
```

and then your static file server may host it.

### Recommended fix

At a minimum:

```text
server-side max file size
allowed extensions
allowed MIME types
basic signature checking where practical
private submission storage
forced-download response
```

### Priority

High.

---

## ISSUE 6 — Core frontend `apiFetch()` is broken on successful requests

**SEVERITY: High functional failure**

**FILE**

`frontend/react/src/utils/api.jsx`

This is probably the single biggest reason many “backendified” pages appear empty.

Your function currently effectively has:

```js
if (res.status === 401) {
  try {
    ...
  } catch {
    ...
  }

  return res;
}
```

The exact structure at lines `40–68` means:

```js
return res;
```

is inside the `401` branch.

Therefore:

```text
200 OK → function reaches end → undefined
403    → undefined
404    → undefined
```

Then callers do:

```js
const response = await apiFetch(...);

if (!response.ok) ...
```

but `response` is `undefined`.

### Correct implementation

```js
export async function apiFetch(url, options = {}) {
  const token = localStorage.getItem('accessToken');

  const headers = {
    ...options.headers,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  let res = await fetch(url, {
    ...options,
    headers,
  });

  if (res.status === 401) {
    try {
      refreshPromise =
        refreshPromise ||
        doRefresh().finally(() => {
          refreshPromise = null;
        });

      const newToken = await refreshPromise;

      res = await fetch(url, {
        ...options,
        headers: {
          ...options.headers,
          Authorization: `Bearer ${newToken}`,
        },
      });
    } catch {
      clearTokens();

      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
  }

  return res;
}
```

### Priority

**Fix this before backendifying another page.**

Otherwise you'll debug endpoints that are actually returning successful responses.

---

## ISSUE 7 — Migration history/model state is broken

**SEVERITY: High**

**FILES**

* `20260824132856_AddAuditLogTable.cs`
* `20260825233152_AddUniversityAndGpaPolicy.cs`
* `TAUPortalDbContextModelSnapshot.cs`

This is the error you already hit.

The older migration creates:

```csharp
migrationBuilder.CreateTable(
    name: "AuditLogs",
```

and then the newer migration creates `AuditLogs` again.

That directly explains:

```text
42P07: relation "AuditLogs" already exists
```

But there's an additional problem in the same new migration.

It does:

```csharp
ALTER Departments
ADD UniversityID NOT NULL DEFAULT 0;
```

before the Universities table is created and before a valid University ID is backfilled.

For existing departments, the data becomes:

```text
UniversityID = 0
```

Then later:

```text
FK Departments.UniversityID
    → Universities.ID
```

is added.

If University `0` doesn't exist—which an identity PK normally won't produce—the FK addition can fail.

### Recommended migration path

Use a transitional migration:

```text
1. Create Universities
2. Add Departments.UniversityID nullable
3. Insert/backfill appropriate university IDs
4. Alter UniversityID to NOT NULL
5. Add FK
6. Create GPA policies
```

Do not use `0` as a fake FK.

### Priority

**Immediate because your DB updates are currently blocked.**

---

## ISSUE 8 — Old Instructor→Section relationship still exists in EF's model

**SEVERITY: High architecture/database drift**

You moved section teaching relationships to:

```text
SectionStaff
```

which is the better design.

But `Instructor.cs` still exposes:

```csharp
ICollection<Section> Sections
```

while `Section` no longer has the original instructor FK.

The latest EF snapshot still models a shadow:

```text
Sections.InstructorID
```

relationship.

You even have:

```text
RemoveSectionInstructorColumn
```

but that migration is empty.

### Why it matters

Your source model is effectively saying two contradictory things:

```text
Section ↔ staff through SectionStaff
```

and:

```text
Instructor ↔ Sections directly
```

EF sees the stale navigation and tries to preserve the old relationship.

### Recommended fix

Remove the stale `Instructor.Sections` navigation, unless you explicitly intend to maintain it.

Then generate a correct migration and inspect the SQL before applying it.

### Priority

High, especially before generating more migrations.

---

# C. Frontend ↔ backend integration audit

This is currently the weakest system boundary.

## 1. Login

**Frontend**

`pages/Login.jsx`

```text
POST /api/auth/login
```

**Backend**

```text
AuthController
→ AuthService.LoginAsync
```

**STATUS: Partially working**

The HTTP request itself is correct.

The problem is role handling in the ZIP snapshot:

```js
if (role === 'instructor' || role === 'teacher') {
    ...
} else {
    setUserRole(role);
    setActivePage('home');
}
```

Backend roles are:

```text
Student
Instructor
DepartmentHead
Admin
```

Therefore:

```text
Student        → home ✓
Instructor     → teacher ✓
DepartmentHead → student home ✗
Admin          → student home ✗
```

Your newer frontend push may supersede this exact finding, but **this is definitely broken in the uploaded ZIP snapshot**.

The correct contract is:

```text
Student        → /home
Instructor     → /teacher/...
DepartmentHead → /coordinator/...
Admin          → /admin/...
```

---

## 2. AuthContext / topbars / profile

**Frontend**

`context/AuthContext.jsx`

uses:

```js
student: '/api/students/me',
instructor: '/api/instructors/me',
departmenthead: '/api/instructors/me',
```

**Backend**

`GET /api/students/me` returns only:

```json
{
  "personId": ...,
  "username": "...",
  "isAdmin": false
}
```

But your topbar/profile code wants fields like:

```text
firstName
lastName
departmentName
universityEmail
...
```

Those come from:

```text
GET /api/students/me/profile
```

and the equivalent instructor profile endpoint.

**STATUS: Broken**

This is a direct DTO mismatch.

It also combines badly with the `apiFetch()` bug.

### Recommended architecture

Either make a universal endpoint:

```text
GET /api/auth/me
```

returning common identity/profile information,

or keep role-specific endpoints but have AuthContext call:

```text
Student        → /api/students/me/profile
Instructor     → /api/instructors/me/profile
DepartmentHead → /api/instructors/me/profile
```

---

## 3. Student Dashboard / My Courses

**Frontend**

Both use:

```text
GET /api/courses
```

**Backend**

That is the general course catalog.

But you already implemented:

```text
GET /api/students/me/dashboard/courses
```

**STATUS: Broken / wrong dataset**

The frontend expects enrollment-specific fields like:

```text
enrollmentId
sectionId
sectionCode
```

but `/api/courses` returns course records, not student enrollment records.

### Correct flow

```text
DashboardPage
   ↓
GET /api/students/me/dashboard/courses
   ↓
StudentMeController
   ↓
EnrollmentService
   ↓
only current student's enrollments
```

---

## 4. Enrollment

**Frontend**

`EnrollmentPage.jsx`:

```text
GET /api/students/me
↓
meData.studentId
↓
GET /api/enrollments/by-student/{studentId}
```

But `/api/students/me` doesn't return `studentId`.

So this becomes effectively:

```text
/api/enrollments/by-student/undefined
```

It also manually:

```text
GET /api/courses
→ find course
→ GET /api/sections/by-course/{courseId}
→ choose section
→ POST /api/enrollments
```

while backend already has:

```text
GET /api/students/me/enrollment
GET /api/students/me/enrollment/available
```

**STATUS: Broken and unnecessarily complicated**

Use the `/me` APIs.

---

## 5. Calendar/upcoming events

`CalendarPage.jsx` and `useUpcomingEvents.js` repeat the same bad pattern:

```text
GET /api/students/me
→ me.studentId
→ GET /api/students/{studentId}/calendar
```

Again, `studentId` isn't returned.

Backend already exposes:

```text
GET /api/students/me/profile/calendar
```

**STATUS: Broken**

Use the existing self endpoint.

---

## 6. Student announcements

Frontend:

```text
useAnnouncements.js
→ GET /api/announcements
```

Backend has the safer student endpoint:

```text
GET /api/students/me/announcements
```

**STATUS: Functionally connected but security/scoping wrong**

Switch frontend to `/me/announcements` after fixing its `AudienceScope` logic.

---

## 7. Assignment details and submission

**Frontend**

Assignment details fetch:

```text
GET /api/assignments/{id}
```

Submission:

```text
POST /api/assignments/{assignmentId}/submissions/{enrollmentId}
```

**Backend**

SubmissionService has comparatively strong checks:

```text
student owns enrollment
assignment belongs to enrollment's section
section authorization for staff
```

**STATUS: Partially working**

Good:

* submission ownership;
* assignment/enrollment section consistency;
* resubmission rules appear implemented.

Bad:

* assignment GET itself isn't scoped;
* files become public static URLs;
* server doesn't enforce the frontend's advertised 100MB limit;
* selected assignment is held only in React state, so refreshing the details URL loses it.

Instead of:

```text
/assignment-details
+
selectedAssignment in App state
```

prefer:

```text
/courses/:enrollmentId/assignments/:assignmentId
```

and reload data using the route IDs.

---

## 8. Academic record / transcript

**Frontend**

`AcademicRecordPage` is still mock/hardcoded in this snapshot.

**Backend**

A real transcript implementation exists:

```text
GET /api/students/{studentId}/transcript
```

with object authorization.

**STATUS: Backend exists, frontend disconnected**

I'd also add:

```text
GET /api/students/me/transcript
```

so students never need to send their own Student ID.

There is a backend design issue here too: `GET transcript` recalculates and writes GPA records, discussed later.

---

## 9. Instructor courses

`MyCoursesT.jsx` uses:

```text
GET /api/instructors/me/my-courses
```

Backend exposes exactly that.

**STATUS: Contract looks correct, but currently affected by broken `apiFetch()`**

This is one of the better-matched integrations.

---

## 10. Instructor section students

Frontend:

```text
GET /api/instructors/me/sections/{sectionId}/students
```

Backend:

```text
GET /api/instructors/me/my-courses/{sectionId}/students
```

**STATUS: Broken — route mismatch**

Change frontend to:

```text
/api/instructors/me/my-courses/{sectionId}/students
```

or rename the backend contract deliberately and consistently.

---

## 11. Instructor gradebook

**Frontend**

`GradebookView` still contains local/hardcoded data.

**Backend**

Actual grading APIs and assessment results exist.

**STATUS: Backend available, frontend not integrated**

This should be one of the easier pages to backendify after auth/API fixes.

---

## 12. Instructor submissions

Frontend `SubmissionsView` is largely mock/local.

Backend submission retrieval/grading logic exists.

**STATUS: Partially implemented system, frontend not connected**

---

## 13. Instructor course materials

Frontend materials UI behaves like a real system but is largely client-side/mock.

You have a `CourseMaterial` entity in the backend, but I found **no controller/service API for CourseMaterial**.

Assignment materials are a different concept.

**STATUS: Missing backend API**

You need to decide the model explicitly:

```text
CourseMaterial
  = general section material

AssignmentMaterial
  = attached to a specific assignment
```

Then implement section-scoped CourseMaterial CRUD.

---

## 14. Department Head — My Courses

Frontend currently calls:

```text
/api/instructors/me/sections
/api/instructors/me/managed-department/courses
```

Neither exists.

Backend exposes:

```text
/api/instructors/me/department/sections
/api/instructors/me/department/courses
```

**STATUS: Broken**

This is a straightforward route correction.

---

## 15. Department Head — student management

Backend exposes:

```text
GET /api/instructors/me/department/students
```

but `StudentManagementC` still contains hardcoded department students.

**STATUS: Backend exists, frontend mock**

---

## 16. Department Head — section management

Backend has section/admin functionality and department-section queries.

Frontend `SectionManagementC` contains hardcoded initial sections/faculty data and local UI behavior.

**STATUS: Mostly mock**

Also be careful with permissions here: department heads probably shouldn't automatically get global Admin-style `SectionController` access. You'll likely want department-scoped mutations.

---

## 17. Admin

Backend has substantial Admin functionality:

```text
users
students
instructors
courses
sections
departments
faculties
semesters
universities
...
```

Frontend snapshot has no real Admin application.

**STATUS: Missing frontend**

---

## 18. Password change

Backend password change is comparatively solid:

* verifies current password;
* validates new password;
* changes hash;
* revokes refresh tokens.

Student/teacher pages generally use shared API handling, but the coordinator implementation uses raw `fetch()`.

**STATUS: Inconsistent frontend integration**

All authenticated calls should go through the same API layer.

---

## 19. Logout

Topbars use raw logout requests.

Backend logout is authenticated.

That creates an awkward case:

```text
access token expires
↓
user presses logout
↓
logout returns 401
↓
frontend clears local credentials
↓
server refresh token may remain active
```

That isn't ideal.

Logout by refresh token should be designed so an expired access token doesn't prevent revocation of that refresh credential.

---

# D. Authentication and session/device management

## What is already good

Your current auth architecture is a **good base** for session management.

Refresh tokens are generated using cryptographically random bytes and stored as SHA-256 hashes rather than plaintext.

The rotation model is also correct in principle:

```text
Refresh token A
   ↓ rotate
A revoked
   ↓
Refresh token B
   ↓ rotate
B revoked
   ↓
Refresh token C
```

You track replacement chains:

```text
ReplacedByToken
```

and detect reuse of a revoked refresh token.

JWTs contain useful identity information:

```text
NameIdentifier → User ID
Name           → username
Role
PersonID
```

The authentication middleware validates normal JWT properties.

Those are strong foundations.

---

## Refresh-token concurrency problem

Current `RefreshAsync()` roughly does:

```text
SELECT refresh token
↓
if RevokedAt == null
↓
generate replacement
↓
mark old revoked
↓
insert replacement
↓
SaveChanges
```

There is no row lock/concurrency token/atomic conditional update around the “is still active → consume token” operation.

Two requests arriving together can both initially observe:

```text
RevokedAt == null
```

and race.

Your frontend tries to mitigate this using:

```js
let refreshPromise = null;
```

which prevents multiple same-tab requests from refreshing independently.

That's good.

But it does not protect:

```text
Tab A
Tab B
another browser process
mobile client
attacker replay
```

With localStorage, multiple tabs can share the same refresh token.

A race can therefore become:

```text
Tab A rotates token R → R1

Tab B still uses R
↓
backend sees reuse
↓
RevokeAllRefreshTokensAsync(userId)
↓
ALL sessions killed
```

That's especially undesirable once device management exists.

---

## Locked accounts

Refresh currently checks:

```csharp
!storedToken.User.IsActive
```

but does not check:

```text
LockedUntil
```

So a user locked because of suspicious login attempts can continue using an already-established refresh session.

Decide explicitly whether lockout means:

```text
"new login prohibited"
```

or:

```text
"account access temporarily prohibited"
```

For a security lockout, refresh should also be blocked.

---

## Role/deactivation changes and existing JWTs

JWTs are stateless.

If an Admin does:

```text
User.IsActive = false
```

an already-issued access token remains cryptographically valid until expiration.

Same concept for:

```text
role change
password change
session revocation
```

Your current access-token lifetime appears to be around 20 minutes from the configuration/code pattern.

That may be acceptable for a student project, but it is a deliberate tradeoff.

---

# Recommended session model

Don't identify sessions by IP.

IP is metadata, not device identity.

Add a real entity like:

```text
User
 └── UserSession
       ├── RefreshToken
       ├── RefreshToken
       └── RefreshToken
```

For example:

```csharp
UserSession
{
    Id
    UserId

    CreatedAt
    LastSeenAt

    InitialIpAddress
    LastIpAddress
    UserAgent

    RevokedAt
    RevokedReason

    DeviceLabel // optional/display only
}
```

Then add:

```csharp
RefreshToken.SessionId
```

Every rotation stays inside the same session:

```text
Session A
R1 → R2 → R3

Session B
R4 → R5
```

---

## Login flow

```text
POST /auth/login
   ↓
verify credentials
   ↓
create UserSession
   ↓
generate access token
   ↓
generate refresh token
   ↓
RefreshToken.SessionId = session.Id
   ↓
return credentials
```

Add a claim such as:

```text
sid = session ID
```

to the access token.

---

## Refresh flow

Use a transaction/atomic consume operation:

```text
find hash
↓
validate session active
↓
validate token active
↓
atomically revoke current token
↓
create replacement with SAME SessionId
↓
commit
```

If a revoked token is reused:

```text
revoke that Session
```

rather than automatically revoking every device.

You can still have a deliberately stronger security action for severe account compromise.

---

## Single-device logout

```text
DELETE /api/auth/sessions/{sessionId}
```

Authorization:

```text
session.UserId == caller.UserId
```

Then:

```text
Session.RevokedAt = now
all active refresh tokens in session revoked
```

---

## Logout all devices

```text
POST /api/auth/logout-all
```

Revoke every active UserSession belonging to that user.

---

## Session listing

```text
GET /api/auth/sessions
```

Response might expose:

```json
[
  {
    "id": "...",
    "device": "Chrome on Windows",
    "createdAt": "...",
    "lastSeenAt": "...",
    "lastIp": "...",
    "isCurrent": true
  }
]
```

Don't expose refresh-token hashes or chain details.

---

## Should access tokens check session status?

You have two reasonable choices.

### Simpler model

Access token:

```text
5–15 minute lifetime
```

Session revocation blocks future refreshes.

The already-issued JWT can survive for a few minutes.

This preserves stateless JWT validation.

For your project, this is probably sufficient initially.

### Immediate-revocation model

JWT contains:

```text
sid
securityVersion
```

Every request checks active session/security version, ideally from cache.

That gives immediate logout/deactivation but sacrifices some of JWT's statelessness.

I would **not** add that complexity immediately unless your requirements demand instant session termination.

---

## Token storage in frontend

Current refresh tokens are stored in `localStorage`.

That makes them available to JavaScript, therefore an XSS vulnerability could steal the long-lived credential.

A more mature architecture is:

```text
access token → memory
refresh token → HttpOnly Secure SameSite cookie
```

You don't have to rewrite everything immediately, but it's worth considering when implementing sessions.

---

# E. Architecture / database / API problems

## 1. Retake logic is inconsistent and wrong

This is a concrete academic-data bug.

In available-section calculation:

```csharp
.GroupBy(e => e.Section.CourseID)
```

Correct: attempts belong to a **course**.

But enrollment creation does:

```csharp
CountAsync(e =>
    e.StudentID == student.ID &&
    e.SectionID == request.SectionID)
```

That's attempts for the exact **section**.

A retake usually occurs in a new section.

Example:

```text
CENG213 / Fall
Section ID 10
AttemptNo 1

CENG213 / Spring
Section ID 52
```

Current creation code sees:

```text
previous attempts in Section 52 = 0
```

and creates:

```text
AttemptNo = 1
```

instead of `2`.

That can break:

* retake limits;
* transcript supersession;
* GPA;
* policy calculations.

Change it to course-based counting.

---

## 2. `University.MaxRetakes` appears unused

You introduced both:

```text
MaxRetakesPerSemester
MaxRetakes
```

Enrollment code enforces the per-semester value.

I did not find enforcement of the total `MaxRetakes`.

So that database policy field currently appears dead/incomplete.

---

## 3. Enrollment capacity check has a race

Current flow:

```text
count active enrollments
↓
if count < capacity
↓
insert enrollment
```

Two concurrent requests for the final seat can both observe:

```text
count = 29
capacity = 30
```

then both insert.

Result:

```text
31 students in capacity 30
```

Database constraints currently do not protect this.

You need transactional/locking or another concurrency-safe allocation strategy.

---

## 4. Credit-limit checks have similar race behavior

Two simultaneous enrollment requests can both calculate the same current credit load, then both pass individually while exceeding the maximum in aggregate.

---

## 5. Multiple sections of the same course

The DB uniqueness constraint is roughly based on:

```text
StudentID
SectionID
AttemptNo
```

That does not prevent:

```text
Student
→ Course CENG213 Section 1
→ Course CENG213 Section 2
→ same semester
```

unless service logic prevents it.

The current check only looks for the exact `SectionID`.

If students should only take one section of a course in a semester, add that rule.

---

## 6. Registration windows are absent

I didn't find domain enforcement for:

* registration start;
* registration end;
* add/drop deadline;
* withdrawal deadline.

If these are project requirements, they're currently missing.

Right now possession of valid IDs is a large part of what determines whether an enrollment operation is allowed.

---

## 7. Final grade + GPA update isn't transactional

`GradingService.cs`:

```text
save SectionGrade
mark Enrollment Complete
SaveChanges
↓
TranscriptService.RecomputeGpaAsync
↓
second SaveChanges
```

If GPA recomputation fails:

```text
final grade = saved
enrollment = Complete
GPA = stale
```

Those operations should be part of one transaction or redesigned so GPA is safely recomputed later.

---

## 8. GET transcript writes to the database

`TranscriptService.GetTranscriptAsync()` calls:

```csharp
ComputeAndPersistAsync(...)
```

which eventually:

```csharp
_context.GPARecords.Add(...)
student.CurrentCGPA = ...
await _context.SaveChangesAsync(...)
```

So:

```text
GET /transcript
```

is not actually read-only.

That's surprising API semantics and can introduce write contention.

Better:

```text
grade changed
→ update GPA

GET transcript
→ read only
```

---

## 9. Transcript's bad-grade comment doesn't match behavior

The comment says an invalid legacy letter grade:

> is still shown on the transcript

but the catch executes:

```csharp
continue;
```

before `courseDtos.Add(...)`.

So it isn't shown at all.

Either change the behavior or the comment.

---

## 10. Optimistic concurrency handling is mostly fake right now

Many services catch:

```csharp
DbUpdateConcurrencyException
```

and return:

> “modified by someone else”

But I found no actual EF concurrency token such as:

```text
[Timestamp]
IsConcurrencyToken()
PostgreSQL xmin
```

Without one, normal concurrent updates generally become:

```text
last writer wins
```

Catching the exception doesn't create optimistic concurrency by itself.

---

## 11. Section staff accepts arbitrary people

`SectionService` verifies staff `PersonID`s exist.

But it doesn't verify that a person given:

```text
SectionRole.Instructor
```

actually corresponds to an `Instructor` record.

So database semantics can become:

```text
Person = Student
SectionStaff.Role = Instructor
```

Controller role checks prevent some direct privilege abuse, but the data model becomes invalid.

Validate role/entity compatibility.

---

## 12. Department head consistency isn't enforced

When assigning:

```text
DepartmentHeadID
```

the service verifies only that the instructor exists.

It doesn't verify:

```text
Instructor.DepartmentID == this department
```

This creates multiple competing sources of department membership.

An instructor could head Department A while their own `DepartmentID` says Department B.

That may be intended for transitions, but if so it needs a defined invariant.

---

## 13. `BelongedUni` duplicates `UniversityID`

`Department` now has both:

```text
BelongedUni string
UniversityID FK
```

Those can disagree.

For example:

```text
BelongedUni = "METU"
UniversityID = 2 // TAU
```

Use the FK relationship as source of truth and remove the redundant free-text value after migration.

---

## 14. Faculty isn't tied to University

You now have:

```text
Department → University
Department → Faculty
```

but apparently not:

```text
University → Faculty
```

That allows nonsensical combinations if multiple universities exist:

```text
Department university = University A
Faculty = faculty conceptually belonging to University B
```

A cleaner hierarchy is:

```text
University
  ↓
Faculty
  ↓
Department
```

unless Faculty is deliberately global.

---

## 15. Role names need a uniqueness constraint/seed

You had to manually add:

```text
Admin
Instructor
DepartmentHead
Student
```

That is a deployment smell.

Role data should be seeded through migrations/application bootstrap.

Also enforce:

```text
UNIQUE(RoleName)
```

so duplicate `"Student"` roles cannot exist.

---

## 16. GPA policy overlap is service-only

Your service checks overlapping GPA ranges, which is good.

But two concurrent inserts could both pass before either commits.

Then enrollment uses `FirstOrDefaultAsync` to choose a policy.

Overlapping bands would make selection ambiguous.

This deserves either serialization/transactional enforcement or stronger DB-level design.

---

## 17. No global authenticated-by-default policy

You currently use:

```csharp
builder.Services.AddAuthorization();
```

and rely on attributes.

A safer long-term posture is:

```text
all endpoints require authentication by default
```

then explicitly:

```csharp
[AllowAnonymous]
```

only on login/refresh/etc.

That prevents a future developer forgetting `[Authorize]`.

---

## 18. IP-based rate limiting needs proxy support

Rate limits/audit use:

```csharp
RemoteIpAddress
```

Behind a reverse proxy, you may see the proxy address for everyone unless forwarded headers are correctly configured.

That can cause:

```text
all users share one rate-limit identity
```

and useless audit IPs.

Configure trusted proxies/forwarded headers for production.

---

## 19. `LoginUsernameCaptureMiddleware` reads the login request body

This is reasonable for account+IP rate limiting, but make sure body size is bounded and the middleware isn't willing to buffer arbitrarily large login bodies.

---

## 20. API naming inconsistencies

I found:

```text
UniveristyController
```

typo.

With `[controller]`, this potentially gives you:

```text
/api/Univeristy
```

as part of the public API.

There are also inconsistencies like:

```text
DELETE /api/students/{id}/delete
```

instead of:

```text
DELETE /api/students/{id}
```

And route naming mixes:

```text
/api/Auth
/api/students/me
/api/Departments
...
```

ASP.NET routing may tolerate case, but your public contract should still be consistent.

---

## 21. Pagination is missing across many large collections

Examples include broad lists of:

```text
students
users
courses
sections
announcements
instructors
people
```

Fine with 20 demo records.

Not fine with thousands of students.

Add pagination where lists can grow significantly.

---

# F. Missing / suspicious / incomplete functionality

The following items are either confirmed unfinished or strongly disconnected in this snapshot.

### Frontend mock/hardcoded areas

* `AcademicRecordPage`
* much of student registration
* `Example1Page`
* parts of Sidebar course data
* instructor Gradebook
* instructor Submissions
* instructor Materials
* coordinator Gradebook
* coordinator Submissions
* coordinator Materials
* coordinator `StudentManagementC`
* coordinator `SectionManagementC`
* several profile/status/semester labels
* course-detail placeholders

Some static things are fine. FAQ/support information doesn't need a database simply because everything else does.

But academic records, students, courses, grades, sections, submissions, etc. should not be frontend constants.

---

## Course materials

`CourseMaterial` exists as an entity, but I found no controller/service/interface handling it.

So general course materials don't currently have a complete backend feature.

---

## Course prerequisite administration

The prerequisite model is used by enrollment eligibility, but I didn't find a complete public CRUD workflow for admins to configure prerequisite relationships.

That means an important enrollment rule depends on data that may need to be entered manually.

---

## Section meeting management

Calendar reads section meetings, but I didn't find a complete section-meeting CRUD API.

If admins/coordinators should configure schedules through the portal, that feature is incomplete.

---

## Admin frontend

Backend functionality exists; frontend doesn't.

---

## Automated password reset

The frontend Forgot Password page appears closer to a support/contact workflow rather than a real password-reset token flow.

That is okay **if intentional**.

If users are supposed to recover their password autonomously, then the backend functionality is missing.

---

## Automated tests

I found **no meaningful backend or frontend tests** in the project snapshot.

At this size, that is now a real problem.

Authorization especially should no longer be validated manually.

Minimum backend integration tests should include:

```text
Student A cannot access Student B enrollment
Student A cannot submit for Student B
Student cannot read unenrolled assignment
Instructor A cannot edit Instructor B assessment
Instructor A cannot edit Instructor B assignment
Instructor cannot grade unrelated section
DepartmentHead cannot manage unrelated department
Revoked refresh token cannot be reused
Inactive user cannot refresh
Locked account policy behaves as intended
Concurrent refresh allows only one rotation
```

And frontend:

```text
Student login → student home
Instructor login → instructor home
DepartmentHead login → coordinator home
Admin login → admin home

401 → one refresh → retry
200 apiFetch → Response returned
failed refresh → credentials cleared
```

---

# Additional frontend architecture findings

Your `App.jsx` in the ZIP is doing too much:

```text
routing
role normalization
authorization
layout choice
navigation naming
selected course state
selected assignment state
coordinator mode state
```

all in one file.

There is also a concrete bug:

```js
case 'ChangePasswordT':
  ...
  break;

default:
  navigate('/dashboard');

// Coordinator cases below here
case 'ChangePasswordPageC':
```

`default` belongs at the end of the switch.

That routing setup should eventually become:

```text
App.jsx
roleUtils.js
ProtectedRoute.jsx
PortalLayout.jsx
StudentRoutes
InstructorRoutes
DepartmentHeadRoutes
AdminRoutes
```

using React Router's `<Outlet />`.

Also don't default an unknown role to:

```js
'student'
```

Unknown role should mean:

```text
invalid auth state
→ login
```

not “pretend this user is a student.”

---

# Frontend token/API architecture

Right now API logic is only partly centralized.

Some components use:

```text
apiFetch()
```

while others use raw:

```text
fetch()
```

for authenticated calls.

That means refresh handling works differently depending on which screen the user is on.

Make the rule:

```text
Unauthenticated endpoint:
  normal public API method

Authenticated endpoint:
  shared API client
```

Examples of public calls:

```text
login
refresh
forgot-password request, if implemented
```

Everything else should use the authenticated client.

---

# Styling/documentation drift

Your audit prompt says:

```text
Tailwind CSS
```

but the frontend snapshot is primarily Bootstrap/custom CSS and doesn't appear to have Tailwind as a package dependency.

Not a bug by itself, but documentation and actual architecture have diverged.

Clean that up so future developers aren't debugging an imaginary Tailwind stack.

---

# Build verification status

### Backend

**UNVERIFIED**

I could not run:

```text
dotnet build
dotnet test
```

because the environment doesn't include the .NET SDK.

I therefore haven't claimed compilation success.

### Frontend

All JS/JSX source files in the snapshot passed Babel parsing.

A real production Vite bundle could not be verified because the ZIP's `node_modules` contains dependencies for a different OS/platform. The failure involved Rollup's native Linux package rather than an identified JSX syntax failure.

So:

```text
Syntax parsing: VERIFIED
Production build: UNVERIFIED
```

---

# G. Recommended refactoring plan

## PHASE 0 — Unblock the database

Do this **before anything else**.

1. Fix/recreate `AddUniversityAndGpaPolicy`.
2. Remove the duplicate `AuditLogs` creation.
3. Handle `Department.UniversityID` migration without fake FK `0`.
4. Remove stale `Instructor.Sections`.
5. Regenerate/inspect the model snapshot.
6. Verify live DB schema matches migration history.
7. Seed the four roles through code/migration instead of manual pgAdmin setup.

Do not generate another pile of migrations on top of the current inconsistent snapshot.

---

# PHASE 1 — Fix foundational runtime/security bugs

1. Fix `apiFetch()` return placement.
2. Fix Assignment object authorization.
3. Fix Assessment object authorization.
4. Fix Announcement scope/read/write authorization.
5. Move student submissions out of public static-file access.
6. Add server-side upload limits/type policy.
7. Add file cleanup when DB operations fail/delete.
8. Fix course-based retake attempt counting.
9. Enforce overall `MaxRetakes` if that field is intentional.
10. Decide and implement enrollment concurrency strategy.

At the end of this phase, your backend becomes significantly safer without a rewrite.

---

# PHASE 2 — Fix existing frontend/backend integrations

Start with pages that already claim to be backendified.

1. AuthContext → proper profile endpoint.
2. Topbar/profile verification.
3. Dashboard → `/students/me/dashboard/courses`.
4. My Courses → same appropriate enrollment data.
5. Enrollment → `/students/me/enrollment`.
6. Available registration → `/students/me/enrollment/available`.
7. Calendar → `/students/me/profile/calendar`.
8. Announcements → `/students/me/announcements`.
9. Instructor students route → `/my-courses/{sectionId}/students`.
10. Coordinator routes → `/department/...`.
11. Normalize Student/Instructor/DepartmentHead/Admin in exactly one place.
12. Add real Admin route/layout.
13. Replace selectedCourse/selectedAssignment transient state with route IDs.

After each page, test:

```text
loading
success
empty
401
403
404
409
server unavailable
```

---

# PHASE 3 — Backendify the remaining pages

In roughly this order:

```text
Student academic record
Instructor gradebook
Instructor submissions
Course materials
Coordinator students
Coordinator sections
Coordinator grading
Admin frontend
```

Do not build a new endpoint automatically just because a frontend page needs data.

First check whether a proper endpoint already exists.

Your current backend already implements more than the frontend is using.

---

# PHASE 4 — Add automated tests

Do this **before session/device management**, not afterward.

Especially object authorization.

Without tests, the current pattern is dangerous:

```text
Service A uses AccessGuard
Service B forgets
Service C uses different check
```

Tests turn authorization requirements into enforced rules.

---

# PHASE 5 — Session/device management

Then add:

```text
UserSession
RefreshToken.SessionID
JWT sid claim
session list
revoke session
logout all sessions
last-used metadata
IP/User-Agent metadata
```

Also make refresh rotation atomic.

This is an extension of your existing architecture, not a rewrite.

---

# PHASE 6 — Domain/data integrity cleanup

Then deal with:

```text
registration windows
add/drop deadlines
retake rules
course/section duplicate enrollment rules
department/university/faculty hierarchy
department-head invariants
GPA transaction design
optimistic concurrency
pagination
API naming/versioning
```

These matter, but they are less urgent than authorization and broken integration.

---

# Bottom line

I would characterize the project right now as:

```text
Backend architecture:       good foundation
Authentication design:      good foundation, incomplete concurrency/session semantics
Authorization:              strong in some services, dangerously inconsistent in others
Database model:             generally thoughtful but currently migration/model drifted
Frontend architecture:      prototype-to-production transition
Frontend/backend contracts: currently poor/inconsistent
Testing:                    essentially absent
Ready for more features:    only after a focused cleanup pass
```

The **first code change I would make right now is `apiFetch()`** because it can make correct backend endpoints look broken.

Then I would immediately fix **Assignment + Assessment + Announcement authorization**, repair the migration chain, and only then continue page-by-page backendification.

That gets you much more value than jumping directly into device management while the existing API boundary is still unstable.
