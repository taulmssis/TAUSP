# TAUSP Code Review

**Scope:** Full inspection of the `backend/TAUPortal` (.NET / EF Core / PostgreSQL) API and the `frontend/react` SPA, as they stand on 2026-08-21. Read-only review — nothing in the repository was modified.

**How to read this document:** each finding is tagged with a severity (Critical / High / Medium / Low / Improvement), the file(s) it lives in, what's wrong, why it matters, and a recommended direction. Severities are calibrated relative to *this* project's current stage (a student-built university portal, not yet in production) — "Critical" means "fix this before this could ever be exposed to real users or real data," not "drop everything tonight."

---

## 1. Architecture & Project Structure

The backend follows a conventional and appropriate layering for a project this size: `Controllers` → `Services` (behind interfaces in `Interfaces/`) → `TAUPortalDbContext`, with per-feature `Dtos/` folders and a `Models/Tables` + `Models/Enums` + `Models/Common` split. Controllers are thin — almost all business logic lives in services, which is exactly the right instinct and is followed consistently. Small single-purpose helper classes (`RoleValidator`, `PasswordService`, `GpaCalculator`, `GradeCalculator`, `GradeConverter`) show good decomposition instinct rather than one giant "UtilsService."

**Finding — Two incompatible error-handling conventions coexist (Medium/architectural).**
*Location:* `Services/StudentService.cs`, `UserService.cs`, `InstructorService.cs`, `PersonService.cs`, `AnnouncementService.cs`, `GradingService.cs`, `AssessmentResultService.cs`, `SubmissionService.cs`, `CalendarService.cs` vs. `Services/CourseService.cs`, `SectionServices.cs`, `SemesterService.cs`, `DepartmentService.cs`, `FacultyService.cs`, `AssessmentService.cs`, `AssignmentService.cs`.
*Problem:* Roughly half the services return `ServiceResult<T>` with a typed `ErrorType` (NotFound/Validation/Conflict/Unauthorized/Forbidden), consumed uniformly by controllers via the `ServiceResultExtensions.ToActionResult()` helper. The other half return bare nullable objects (`null` = not found) and communicate conflicts by *throwing* `InvalidOperationException`, which the corresponding controller then catches ad hoc (`catch (InvalidOperationException ex) { return Conflict(ex.Message); }`). `CourseController` and `SectionController` even mix both styles within the same class (exceptions for Create/Update, `ServiceResult` for Delete).
*Why it matters:* a new contributor implementing, say, `PATCH /api/courses/{id}` has no way to know from the interface alone whether "not found" is a `null`, a `ServiceResult.Success=false`, or a thrown exception — it has to be learned per-service. It also means the frontend can't rely on one consistent error-response shape (see Section 4/5, where `ChangePasswordPage.jsx` has to defensively check three different possible error-field names because it genuinely doesn't know which shape it'll get).
*Recommended direction:* standardize every service on `ServiceResult<T>` + `ErrorType`, and every controller on `this.ToActionResult(result)`. This is largely already-proven code (half the app already does it) — it's a mechanical migration, not a redesign.

**Finding — Heavy duplication across three parallel frontend page-sets (Medium).**
*Location:* `frontend/react/src/pages/*` (student), `tePages/*` (instructor), `coPages/*` (department-head/"co").
*Problem:* `ChangePasswordPage.jsx`, `ChangePasswordT.jsx`, and `ChangePasswordPageC.jsx` are essentially the same form copy-pasted three times (same validation regexes, same layout, same state shape). The same pattern repeats for Profile, MyCourses, CourseDetails, and Notifications.
*Why it matters:* every bugfix or design change (e.g., tightening the password policy, or fixing the duplicate-fetch issue in Section 5) has to be manually applied three times, and the three copies have already started drifting — the "C" variant (`ChangePasswordPageC.jsx`) doesn't even call the backend at all (see Section 9), while the student version does.
*Recommended direction:* extract one parameterized component (or a shared hook + role-specific thin wrapper) rather than maintaining three copies.

**Finding — No shared frontend API/auth layer (Medium, ties into Sections 4/5).**
*Location:* whole `frontend/react/src`.
*Problem:* there is no `axios` instance, no `fetch` wrapper, no `AuthContext`/`useAuth` hook anywhere. Every component that needs the current user or needs to call the API re-implements `localStorage.getItem('token')` + manual header construction + manual response parsing from scratch.
*Recommended direction:* one small API client (attaches the token, centralizes base URL, handles 401 → refresh-or-redirect) and one `AuthContext`/`useCurrentUser` hook would remove most of the duplication called out throughout this review.

**Minor consistency nits worth a quick pass:** `Controllers/AnouncementsController.cs` — the file name is misspelled ("Anouncements") while the class inside is correctly spelled `AnnouncementController`; the `Login`/`LoginResponse`/`PasswordChange`/`RefreshTokenRequest` DTOs live in the `Dtos/Authentication` folder but `LoginRequestDto`/`LoginResponseDto` are declared under the `TAUPortal.Dtos.Login` namespace instead of `TAUPortal.Dtos.Authentication` (both `AuthController.cs` and `IAuthService.cs` need two separate `using` statements as a result, for what should be one namespace).

---

## 2. Authentication & Authorization

This is the most consequential section of the review, because it contains both the best-engineered part of the codebase and its single most severe problem.

### What's implemented well

`AuthService` generates refresh tokens from `RandomNumberGenerator.GetBytes(64)` (512 bits of CSPRNG entropy) and stores only a SHA-256 hash of the token in the database (`RefreshToken.TokenHash`, unique-indexed) — the raw token never touches the database, which is correct practice. On every `/api/auth/refresh` call the old token is marked `RevokedAt`, linked via `ReplacedByToken`, and a new token is issued — proper rotation. Critically, **reuse detection is actually implemented**: if a refresh token that has already been revoked (i.e., already rotated away) is presented again, `AuthService.RefreshAsync` responds by revoking *every* active refresh token belonging to that user, not just the one presented. That's the textbook defense against a stolen-and-replayed refresh token, and it's genuinely more sophisticated than what most projects at this stage bother to implement. JWT claims (`NameIdentifier`, `Name`, `Role`, `PersonID`) are re-derived from the database on both login and refresh, so a role change takes effect on next refresh rather than being permanently baked into a token. `ChangePasswordAsync` correctly revokes all of a user's refresh tokens in the same `SaveChangesAsync` call as the password update, so that part is atomic. Password hashing uses ASP.NET Core Identity's `PasswordHasher` (PBKDF2 with a random per-password salt) — a solid, unremarkable, correct choice.

### Critical finding — Authorization is effectively not enforced anywhere in the API

*Location:* every controller in `Controllers/`.
*Problem:* every single `[Authorize]` attribute in the codebase is commented out. Confirmed directly in `AnnouncementController.cs` (`//[Authorize]`), `InstructorController.cs` (every action has a commented `//[Authorize(Roles = "...")]` directly above it), `StudentsController.cs` (same pattern on every action), `PeopleController.cs` (`//[Authorize(Roles = "Admin")]`), `UsersController.cs` (`//[Authorize(Roles = "Admin")]`). The remaining controllers — `AssessmentsController`, `AssignmentsController`, `CalendarController`, `CourseController`, `DepartmentsController`, `FacultiesController`, `GradingController`, `SectionController`, `SemesterController`, `SubmissionsController` — have **no trace of an `[Authorize]` attribute at all**, not even a commented one. `Program.cs` does call `builder.Services.AddAuthentication(...)`/`AddAuthorization()` and `app.UseAuthentication()`/`app.UseAuthorization()`, so the JWT pipeline itself is wired up correctly — it's just that nothing in the controller layer actually requires it.
*Why it matters, concretely:* any unauthenticated request can currently: list every student's full PII (name, birth date, phone, personal email, nationality, address, CGPA) via `GET /api/students`; create, edit, or delete Departments, Faculties, Courses, Sections, Semesters, Students, Instructors, and Users; forge a final letter grade for any enrollment via `POST /api/enrollments/{id}/section-grade`; and — most seriously — call `POST /api/users` with an arbitrary existing `PersonID` and a `RoleID` corresponding to `Admin` (`RoleValidator.IsRoleValidForPerson` allows `Admin` unconditionally for any person) to mint a brand-new administrator account and receive its auto-generated temporary password directly in the JSON response. Combined with the CORS policy below, this isn't a "theoretical" IDOR — it's the complete absence of the authorization layer the JWT system was clearly built to support.
*Recommended direction:* re-enable `[Authorize]` (with the role restrictions already sketched out in the comments) on every controller/action that isn't intentionally public (login, refresh), and add resource-ownership checks where the service layer doesn't already have them (some already do — see below).

**What partially mitigates this today:** a few services do implement real ownership/role checks *inside* the service layer, independent of the controller-level `[Authorize]` gate — `InstructorService.GetMySectionStudentsAsync` returns `ErrorType.Forbidden` if the caller isn't actually staff on that section, and `AnnouncementService.UpdateAnnouncementAsync`/`DeleteAnnouncementAsync` return `Forbidden` if the caller isn't the announcement's creator. This is good defense-in-depth design — it's just currently the *only* layer of defense, because the outer gate is switched off.

### Critical finding — Path traversal in file upload

*Location:* `Services/FileStorageService.cs`, reached via `SubmissionService.SubmitAsync` → `SubmissionsController`.
*Problem:* `SaveFileAsync` builds the destination path as `Path.Combine(_basePath, folder, file.FileName)` using the client-supplied `IFormFile.FileName` verbatim, with no sanitization.
*Why it matters:* a multipart upload can set `FileName` to something like `..\..\..\Program.cs` or an absolute path; `Path.Combine` will happily resolve outside the intended `submissions/{assignmentId}-{enrollmentId}` folder, giving an attacker arbitrary file write on the server's filesystem (limited only by the app process's OS permissions). This is reachable today with zero authentication, since `SubmissionsController` has no `[Authorize]` either.
*Recommended direction:* never use the client-supplied filename as a path component. Generate a server-side name (a GUID, optionally preserving the extension after validating it against an allow-list), and validate/limit file size and content-type before writing.

### Critical finding — Self-recursive error helper causes a guaranteed crash

*Location:* `Controllers/GradingController.cs` and `Controllers/SubmissionsController.cs`.
*Problem:* both controllers define a private method:
```csharp
private IActionResult ToActionResult<T>(ServiceResult<T> result)
{
    if (result.Success) return Ok(result.Data);
    return this.ToActionResult(result);
}
```
This has the exact same name and signature as the `ServiceResultExtensions.ToActionResult<T>(this ControllerBase, ServiceResult<T>)` extension method used everywhere else in the app. C#'s member lookup always prefers an in-scope instance method over an extension method with the same signature, so `this.ToActionResult(result)` on the failure branch calls *itself*, not the extension. Every failed call to any action in these two controllers recurses infinitely.
*Why it matters:* a stack overflow in .NET cannot be caught by any `try`/`catch` — it terminates the process. Concretely, `GET /api/enrollments/999999/final-reference` for a non-existent enrollment (a completely ordinary, expected "not found" case, not an edge case an attacker has to work to find) will crash the entire API for every connected user, not just the failing request. Anything that fails validation on `POST /api/assessments/{id}/results`, `POST /api/enrollments/{id}/section-grade`, or any of the `SubmissionsController` actions triggers the same crash.
*Recommended direction:* delete the private helper and call the extension method directly (`return this.ToActionResult(result);` works fine once the shadowing private method is removed), or rename it to avoid the collision.

### Realistic (non-theoretical) security concerns

- **CORS is fully open** (`Program.cs`: `.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod()`). Appropriate for local dev only; must be scoped to the actual deployed frontend origin(s) before this goes anywhere near production, and doing so only matters once authorization is actually enforced.
- **No rate limiting or lockout** on `/api/auth/login`, `/refresh`, or `/change-password` — brute force and credential stuffing are currently unthrottled. This is made somewhat easier by predictable username generation (`UserService.CreateUserAsync`: students get `u{studentId}`, admins get `admin{personId}`), which narrows the guessing space for who to target.
- **No server-side password strength enforcement.** `AuthService.ChangePasswordAsync` only checks that the *old* password verifies; the length/complexity rules seen in `ChangePasswordPage.jsx` (min 6 chars, one digit, one special character) exist only in client-side JavaScript and are trivially bypassed by calling the API directly.
- **Refresh tokens have no absolute session ceiling.** Each rotation resets `ExpiresAt` to 24 hours from *now*, with nothing capping how many times that can repeat — an actively-refreshed session (legitimate or attacker-held) never truly expires. Reuse detection helps only once the legitimate holder tries to use a token that's already been rotated away; it doesn't cap total session lifetime.
- **Both tokens end up in `localStorage`** once the frontend is wired to use the refresh token (currently it isn't — see Section 5), which is readable by any injected script (the standard SPA bearer-token/XSS trade-off, not unique to this app, but worth stating rather than assuming).

### Nice-to-have hardening

`PasswordService.VerifyPassword` treats `PasswordVerificationResult.SuccessRehashNeeded` as a plain success without ever actually rehashing and persisting the upgraded hash — low priority today, but means a future .NET upgrade to the default hashing parameters won't automatically migrate existing users' stored hashes. There is no visible forgot-password/reset-token backend endpoint (`AuthController` only has login/refresh/change-password/logout) even though `ForgotPass.jsx` exists on the frontend — it appears to be a UI-only placeholder today.

---

## 3. Database & EF Core

The schema itself reflects real relational-modeling care for a project at this stage. Composite primary keys are used correctly for pure join/weak entities (`CoursePre` on `{CourseID, PreCourseID}`, `GPARecord` on `{StudentID, SemesterID}`); 1:1 relationships are modeled properly (`User`↔`Person`, `Student`↔`Person`, `Instructor`↔`Person`, and `Assignment`↔`Assessment` via a shared primary key with `ValueGeneratedNever()` — a deliberate table-splitting pattern). Delete behavior choices are thoughtful rather than defaulted: `Restrict` is used for "reference data" relationships (Department→Faculty, Course→Department, Section→Course/Semester, Enrollment→Student/Section) so a stray delete can't silently cascade away academic history, while `Cascade` is reserved for genuinely dependent child rows (`AssessmentResult`, `Assignment`, `AssignmentMaterial`, `StudentSubmission`, `SubmissionFile`, `CourseMaterial`, `SectionGrade`, `GPARecord`, `RefreshToken`). Unique indexes are well chosen and match real business constraints: `Username`/`UniversityEmail` on `User`, `RefreshToken.TokenHash`, `Course(DepartmentID, CourseCode)`, `Section(CourseID, SemesterID, SectionCode)`, `SectionStaff(SectionID, PersonID)`, `Enrollment(StudentID, SectionID, AttemptNo)` (this one is a nice touch — it correctly supports course retakes rather than assuming one enrollment per student per section ever), `AssessmentResult(AssessmentID, EnrollmentID)`, and `StudentSubmission(AssignmentID, EnrollmentID)`. The filtered unique index enforcing "only one active `Semester` at a time" (`HasFilter("\"IsActive\" = TRUE").IsUnique()`) is a genuinely elegant use of a Postgres partial index to encode a business invariant at the database layer rather than trusting application code alone.

**Finding — `DbUpdateConcurrencyException` handling is dead code (Medium).**
*Location:* `Services/InstructorService.cs`, `StudentService.cs`, `UserService.cs`, `AnnouncementService.cs` (all catch `DbUpdateConcurrencyException` on update); `Data/TAUPortalDbContext.cs` (`OnModelCreating`).
*Problem:* none of the entities have a configured concurrency token (no `[Timestamp]`/`RowVersion` byte array, no Postgres `xmin` mapping). Without one, EF Core has nothing to compare on update, so `DbUpdateConcurrencyException` will essentially never actually be thrown by a real concurrent-edit conflict in this schema as it stands today.
*Why it matters:* the catch blocks give the impression optimistic concurrency is handled, but it isn't wired up — two simultaneous edits to the same `Student` or `Instructor` record will just silently last-write-wins instead of surfacing the "someone else modified this" conflict the code is written to detect.
*Recommended direction:* map a real concurrency token — Postgres's `xmin` system column via `.IsRowVersion()` is a common zero-migration way to get this in Npgsql — if optimistic concurrency protection is actually wanted; otherwise the dead catch blocks should at least not imply protection that isn't there.

**Finding — TOCTOU races on "duplicate" checks, inconsistently handled (Medium).**
*Location:* `CourseService.CreateCourseAsync`/`UpdateCourseAsync`, `SectionService.CreateSectionAsync`/`UpdateSectionAsync`, `SemesterService.CreateSemesterAsync`/`UpdateSemesterAsync`, `DepartmentService`, `FacultyService`.
*Problem:* each of these does "query for an existing conflicting row via `AnyAsync` → if none found, insert" with no transaction or serializable isolation, so two concurrent requests can both pass the check before either commits. The database's unique indexes will correctly reject the second insert — but `SaveChangesAsync` in these particular services isn't wrapped in a `try/catch (DbUpdateException)` the way `Student`/`Instructor`/`User`/`Announcement` services are, so the practical outcome is an unhandled exception rather than a clean `409 Conflict`.
*Recommended direction:* add the same `DbUpdateException` → `Conflict` handling already used elsewhere in the codebase to these services; the unique indexes already do the hard part of actually preventing the bad data, this is purely about turning the resulting exception into a clean API response.

**Finding — Denormalized `Student.CurrentCGPA` isn't reconciled with `GPARecord` history (Medium/Low).**
*Location:* `Models/Tables/Student.cs`, `Models/Tables/GPARecord.cs`, `Services/StudentService.cs`, `Services/GpaCalculator.cs`.
*Problem:* `Student` carries a persisted `CurrentCGPA` field, and there is a full `GPARecord` table tracking per-semester GPA history, plus a `GpaCalculator.CalculateGpa` helper clearly built to derive one from the other — but no service in the codebase actually calls `GpaCalculator` against a student's `GPARecords` to (re)compute `CurrentCGPA`. `StudentService.CreateStudentAsync`/`UpdateStudentByIdAsync` simply accept whatever `CurrentCGPA` value is passed in the DTO.
*Why it matters:* if `CurrentCGPA` is meant to reflect the student's actual academic record, it can silently drift out of sync with the `GPARecord` rows that are supposed to be its source of truth, since nothing recomputes or validates it against them.
*Recommended direction:* either wire `GpaCalculator` into a recompute step whenever a `GPARecord`/`SectionGrade` changes, or, if `CurrentCGPA` is intentionally admin-editable (e.g., for transfer-credit students), document that explicitly so it isn't mistaken for a derived value later.

**Finding — Section enrollment count loads full enrollment collections just to count them (Medium, performance-adjacent — see also Section 7).**
*Location:* `Services/SectionServices.cs`, `BaseQuery()`.
*Problem:* every section list/detail query does `.Include(s => s.Enrollments)` (plus `.Include(Staff).ThenInclude(Person)`) and then computes `s.Enrollments.Count(e => e.Status == Enrolled)` inside the in-memory `ToDto` mapper, meaning every enrollment row for every returned section is fully materialized just to be counted and discarded.
*Recommended direction:* push the count into the query projection (`s.Enrollments.Count(e => e.Status == EnrollmentStatus.Enrolled)` inside a `Select`), the same pattern `InstructorService.GetMySectionsAsync` already uses correctly elsewhere in this same codebase.

**What's already correct and worth acknowledging:** enums are consistently mapped as strings (`HasConversion<string>`) for DB readability; `HasPrecision` is explicitly set on every GPA/credit/score decimal column, avoiding the classic silent-truncation surprise with default `decimal` mapping; `AsNoTracking()` is used correctly and consistently on read-only projections throughout; there is no reliance on lazy loading anywhere (navigation properties aren't `virtual` and lazy loading isn't configured), so the codebase avoids the classic EF Core N+1 trap by deliberately using eager `Include`/`Select` projection instead.

---

## 4. API & Backend

**Finding — Two incompatible error-response shapes reach the client (Medium — see also Section 1).**
*Location:* `Models/Common/ErrorResponse.cs` + `ServiceResultExtensions.ToActionResult` vs. ad hoc `NotFound("string")`/`BadRequest(new { message = "..." })` calls in `CourseController`, `SectionController`, `SemesterController`, `DepartmentsController`, `FacultiesController`, `AssessmentsController`, `AssignmentsController`.
*Why it matters:* this isn't just a style nit — it's already visibly biting the frontend. `ChangePasswordPage.jsx` has to write `data?.errorMessage || data?.message || data?.title || 'Failed to update password.'` specifically because it can't be sure which of three possible shapes a given endpoint will return.
*Recommended direction:* same as Section 1 — converge on `{ Error, Message }` via the existing extension everywhere.

**Finding — Inconsistent `CancellationToken` usage (Low).**
*Location:* `StudentsController`, `InstructorController`, `PeopleController`, `UsersController`, `AnnouncementController` accept and thread a `CancellationToken`; `AssessmentsController`, `AssignmentsController`, `CourseController`, `SectionController`, `SemesterController`, `FacultiesController`, `DepartmentsController`, `GradingController`, `SubmissionsController` do not.
*Why it matters:* low impact at current data volumes, but it means requests to roughly half the API can't be cancelled if the client disconnects mid-request, while the other half can — an inconsistency worth resolving as the dataset grows.

**Finding — Validation lives almost entirely in service code, not at the API boundary (Low/Medium).**
*Location:* `Models/Tables/Assessment.cs` (`[Range(0,1)]` on `Weight`), `AssessmentResult.cs` (`[Range(0,100)]` on `Score`), `Student.cs`/`GPARecord.cs` (`[Range]` on CGPA/GPA) vs. the corresponding `*CreateDto`/`*UpdateDto` records, which carry no data-annotation validation at all.
*Problem:* `[Range]` attributes on the EF *entities* don't get enforced by ASP.NET Core's automatic model validation, which only inspects the *action parameter* (the DTO). Since the DTOs themselves have no annotations, these `[Range]` attributes provide no actual protection at the API boundary today — `AssessmentResultService.UpsertAsync` has to manually re-check `Score` is between 0–100 in code, effectively duplicating a rule the entity already declares but that isn't actually wired to anything.
*Recommended direction:* move the relevant `[Range]`/`[Required]`/`[StringLength]` validation onto the DTOs (where `[ApiController]` will enforce it automatically and return a standard 400), and treat the entity-level attributes as documentation rather than enforcement, or remove them if redundant.

**What's done well here:** controllers are consistently thin, delegating essentially all logic to services; the `ServiceResult`/`ToActionResult` pattern, where it's used, produces genuinely clean, predictable controller code; ownership checks that do exist (`InstructorService`, `AnnouncementService`) are correctly modeled as `Forbidden` rather than silently succeeding or returning `NotFound`; I did not find any endpoint that echoes raw exception details or stack traces back to the client — error messages returned are static, safe, user-appropriate strings throughout the code I reviewed.

---

## 5. Frontend & Backend Integration

**Finding — Duplicate `/api/students/me` fetch on the Profile page (Medium — matches a previously recorded project note).**
*Location:* `components/Topbar.jsx` and `pages/ProfilePage.jsx`, both independently `useEffect`-fetch `GET /api/students/me` on mount with no shared cache or context.
*Why it matters:* since `Topbar` is always mounted alongside every page, visiting `/profile` fires the identical authenticated request twice in parallel for the same data, for no benefit.
*Recommended direction:* a single `AuthContext`/`useCurrentUser` hook populated once (e.g., at login or app mount) and read by both components.

+**Finding — The refresh-token system is completely unused by the frontend (High — the biggest gap between what the backend supports and what the app actually does).**
*Location:* `pages/Login.jsx` vs. `Services/AuthService.cs`/`Dtos/Authentication/LoginResponseDto.cs`.
*Problem:* `LoginResponseDto` includes a `RefreshToken`, but `Login.jsx` only ever persists `token`, `role`, and `expiresAt` to `localStorage` — the refresh token is received and discarded. No code anywhere in the frontend calls `POST /api/auth/refresh`.
*Why it matters:* the rotation/reuse-detection system described in Section 2 — genuinely the most carefully engineered part of the backend — currently has no client that exercises it at all. In practice this means every user session simply dies after the 20-minute access-token lifetime, with no silent renewal, and (per the next finding) no graceful handling when that happens either.
*Recommended direction:* store the refresh token, and add logic (either a proactive timer before `expiresAt`, or a reactive 401-triggered retry) that calls `/api/auth/refresh`, updates stored tokens, and retries the original request — with a fallback to redirecting to `/login` if the refresh itself fails. 

**Finding — No handling of expired/invalid tokens (Medium, related to the above).**
*Location:* `Topbar.jsx`, `ProfilePage.jsx` (and likely other data-fetching pages).
*Problem:* both catch fetch failures and either `console.error` them or show an inline "Couldn't load profile" message; neither redirects to `/login` nor attempts any recovery.
*Why it matters:* a user whose 20-minute token has quietly expired is left looking at a partially broken page rather than being bounced back to sign in — combined with the point above, there is currently no path back to a working session short of a manual logout/login.

**Finding — `Login.jsx` calls a hardcoded absolute localhost URL (High for deployability).**
*Location:* `pages/Login.jsx`: `fetch('http://localhost:5056/api/auth/login', ...)`.
*Problem:* every other component in the app calls relative `/api/...` paths, which work because `vite.config.js` proxies `/api` → `http://localhost:5056` **during `npm run dev` only**. Login bypasses that convention entirely.
*Why it matters:* the Vite dev proxy does not exist in a production build or on any other machine — this means the single most critical flow in the entire application (logging in) will not function outside the exact developer's local dev server as currently written.
*Recommended direction:* change to the same relative `/api/auth/login` pattern used everywhere else (and introduce a proper environment-based API base URL for real deployments, since a reverse proxy or same-origin serving will eventually be needed anyway).

**Finding — Client-side role is not derived from the verified token, and both frontend and backend authorization are effectively bypassable together (High, compounds the Section 2 findings).**
*Location:* `App.jsx` (`useState(() => localStorage.getItem('userRole') || 'student')`), `Login.jsx` (writes `userRole` after login).
*Problem:* the app's notion of "what role is this user" lives in a plain `localStorage` string, set once at login and never re-validated against the JWT's actual `Role` claim afterward. Nothing stops `localStorage.setItem('userRole','teacher')` from instantly rendering the instructor UI shell. Separately, `App.jsx`'s `<Routes>` tree registers *both* the student and teacher route sets unconditionally — only the `Topbar`/`Sidebar` chrome is conditionally swapped — so navigating directly to `/teacher/my-courses` renders it regardless of `userRole` at all.
*Why it matters on its own:* even once Section 2's backend authorization is fixed, actual API calls would then correctly fail for a user faking a role — so the backend fix is the real, load-bearing protection. But right now, with the backend gate also off, there is *no* layer, client or server, actually enforcing who can see or do what.
*Recommended direction:* fix backend authorization first (it's the only layer that can't be spoofed from the browser); once that's real, also gate the frontend route tree by the verified role for a decent UX (avoid rendering pages that will just error), rather than only swapping chrome.

**Finding — Debug logging and a stray merge-conflict marker were left in committed code (Low).**
*Location:* `components/Topbar.jsx` (multiple `console.log` calls printing whether a token exists, the raw response body, and the full parsed student object including name/email on every page load); `components/TopbarT.jsx` (lines 106–109 contain a commented-out, unresolved git conflict marker: `//<<<<<<< HEAD` ... `//=======` ... `//>>>>>>> 4aabc621648418f0249b4aefd8b336e3a86c38eb`).
*Why it matters:* harmless to execution (it's commented out and doesn't affect the build), but it's a sign a merge wasn't fully reviewed before being committed, and it's worth a quick repo-wide search for any siblings of the same pattern. The `console.log`s should simply be removed before this is shown to real users — logging a student's PII to the browser console on every page load is unnecessary exposure.

**What's done reasonably well:** loading and error states are actually present on the pages inspected (`ProfilePage`, `ChangePasswordPage`) with real spinners/error text, which is a genuine step above a lot of prototype-stage apps; the change-password form's client-side validation (length, digit, special character) is a nice touch even though it needs a server-side mirror (Section 2).

---

## 6. Security Summary

To directly answer the brief: here is everything above, sorted strictly by how real and how severe it is, with nothing exaggerated and nothing downplayed.

**Critical (must fix before this touches real user data):**
1. No `[Authorize]` enforcement anywhere — full anonymous read/write access to essentially the entire academic dataset, including the ability to mint new admin accounts (Section 2).
2. Unsanitized client filename used in server-side file path construction — path traversal / arbitrary file write, reachable without authentication (Section 2).
3. Self-recursive `ToActionResult` helpers in `GradingController`/`SubmissionsController` — a guaranteed, trivially-triggered process crash on any failed request to those endpoints (Section 2).

**Realistic (genuinely exploitable once the above are visible/live, not sky-is-falling but not hypothetical either):**
- Wide-open CORS policy.
- No rate limiting or lockout on authentication endpoints, combined with predictable, guessable username generation.
- No server-side password strength enforcement (client-only today).
- Refresh tokens with no absolute session ceiling — an actively-refreshed token (legitimate or stolen) never truly expires.

**Nice-to-have hardening (worth doing, not urgent):**
- Rehash-on-verify for the password hasher when a rehash is flagged as needed.
- A real DB concurrency token so the existing `DbUpdateConcurrencyException` handling isn't dead code.
- Basic file-upload size/type limits.
- A global exception-handling middleware so no unhandled exception path (Section 3/8) can ever surface framework-default output to a client.

Nothing found here rises to "theoretical only" — every item above has a concrete, stated way to trigger it with the code as currently written.

---

## 7. Performance & Optimization

The read paths are, on the whole, already better-optimized than the average project at this stage: `AsNoTracking()` is applied consistently on list/detail queries (`InstructorService`, `StudentService`, `PersonService`, `AnnouncementService`, `UserService`, `AssignmentService`), and several services reuse a single compiled `Expression<Func<TEntity, TDto>>` projection between their list and detail endpoints, which both avoids duplicating the mapping logic and ensures only the needed columns are ever selected rather than loading full entities. No navigation property is `virtual`/lazy-loaded anywhere, so the classic EF Core N+1-via-lazy-loading trap simply doesn't exist in this codebase — a genuinely good architectural default that a lot of otherwise-more-polished projects get wrong.

The one concrete inefficiency is `SectionService.BaseQuery()` fully materializing every section's `Enrollments` collection via `Include` purely to `Count()` it afterward in memory (already detailed in Section 3) — worth fixing before enrollment volume grows, not urgent today. `CalendarService.GetStudentCalendarAsync` expands each enrolled section's weekly meetings into individual calendar events with a day-by-day loop across the full semester date range, computed fresh on every request with no caching — at the scale of one semester (roughly 120 days) × a handful of sections per student this is not a current problem, just something to watch if this endpoint is ever called much more frequently or over much longer date ranges.

No caching layer exists anywhere in the app. That's appropriate right now — reference data like Faculties/Departments/Semesters changes rarely and would be a safe, low-risk candidate for a light in-memory cache later, but adding one today would be optimizing before there's a demonstrated need.

Pagination exists only on `PeopleController.GetPeople` (`page`/`pageSize` query params); `GetUsers`, `GetStudents`, `GetInstructors`, `GetAnnouncements`, `GetCourses`, `GetSections`, `GetSemesters`, and `GetFaculties` all return their full table with no limit. At a single university's current scale this is unlikely to be a real problem yet, but the pattern already exists and works in `PeopleController` — it's a cheap, mechanical fix to apply the same approach to `Students`/`Users` before those tables grow into the thousands.

On the frontend, the one measurable, already-real inefficiency is the duplicate `/api/students/me` fetch described in Section 5 — everything else observed (loading states, conditional rendering) looked reasonable for the current scale.

---

## 8. Error Handling & Reliability

Where the `ServiceResult<T>`/`ErrorType`/`ToActionResult()` pattern is actually used, it's a clean and well-thought-out design, and it's worth stating plainly that this is a real strength of the codebase, not just "acceptable." The problem is that it isn't used everywhere (Sections 1 and 4), and that gap has concrete reliability consequences:

**Finding — Some `ServiceResult` failures never set `ErrorType`, silently defaulting to a 500 if ever routed through the shared extension (Medium).**
*Location:* `CourseService.DeleteCourseAsync`, `SectionService.Fail(...)`, `SemesterService`, `DepartmentService.DeleteDepartmentAsync`, `FacultyService.DeleteFacultyAsync` all construct failing `ServiceResult`s with only `ErrorMessage` set, leaving `ErrorType` at its default (`ErrorType.None`).
*Why it matters:* today these controllers happen to bypass `ToActionResult()` and manually return `NotFound(result.ErrorMessage)`, which masks the problem — but it's a latent trap: any future refactor that routes these through the documented shared pattern (as every other resource in the app does) will silently return `500 Internal Server Error` for what is actually a 404/409, because the switch in `ServiceResultExtensions.ToActionResult` falls through to its default case for `ErrorType.None`.
*Recommended direction:* set the correct `ErrorType` on every failing `ServiceResult`, everywhere, as part of the broader convergence recommended in Sections 1/4.

**Finding — No global exception-handling middleware (Medium).**
*Location:* `Program.cs`.
*Problem:* there is no `app.UseExceptionHandler(...)`/`ProblemDetails` configuration anywhere in the pipeline. Combined with the services identified in Section 3 that don't catch `DbUpdateException` around their `SaveChangesAsync` calls, a real unique-constraint race (which the database's own indexes are specifically there to catch) currently has no consistent landing place — it becomes whatever ASP.NET Core's default unhandled-exception behavior is for the current hosting environment, which differs between Development and Production and isn't shaped to match this API's established `ErrorResponse` contract.
*Recommended direction:* add a small global exception-handling middleware that maps unhandled exceptions to the same `ErrorResponse { Error, Message }` shape already used for handled failures, so clients never have to special-case "the framework's raw error format" as a fourth possible response shape on top of the three already described in Section 4.

I did not find evidence of any operation in the reviewed code leaving the database in a partially-written state — every business operation shown funnels through a single `SaveChangesAsync` call, so EF's implicit per-call transaction covers atomicity as the code is currently written (e.g., refresh-token rotation and password-change-plus-token-revocation are each one `SaveChangesAsync`). This is correct today but fragile only in the sense that nothing would flag it if a future change split one of these into two separate save calls — worth a comment at each of these call sites noting *why* they must stay atomic.

404/401/403 modeling, where implemented, is appropriate and specific rather than generic — `Forbidden` is used correctly (not conflated with `NotFound` or a blanket 400) in the two ownership-check cases that exist (`InstructorService`, `AnnouncementService`).

---

## 9. Progress Map

Rather than one overall percentage, here's an honest picture by area:

**Solid and essentially done:** the relational schema and EF Core configuration (Section 3); the refresh-token rotation/reuse-detection mechanics specifically (Section 2); the student-facing frontend flows (login, dashboard, profile, courses, calendar, change password) in terms of UI completeness and real API wiring.

**Implemented but needs real work before it's trustworthy:** authorization enforcement (mechanically almost a one-line-per-action fix — uncomment and configure `[Authorize]` — but until it's done, nothing else in this list can be called "secure"); the two-dialect error-handling convention (needs consolidation, not a rewrite); file upload/storage (the save-side logic exists but has no sanitization and no size/type limits, and — separately — the static-file-serving middleware needed to actually *retrieve* an uploaded file back out is commented out in `Program.cs`, so uploaded file URLs currently point nowhere reachable); the instructor (`tePages`) frontend experience (a mix of real API calls and pages still duplicated from the student versions).

**Partially implemented / prototype-stage:** the department-head/"co" (`coPages`) frontend experience — `GradebookViewC.jsx` and `ChangePasswordPageC.jsx` use hardcoded local mock data and never call the backend at all (a submitted "grade" only updates in-memory React state and shows an `alert()`, it never reaches `POST /api/assessments/{id}/results`); `coPages/SectionManagementC.jsx` and `StudentManagementC.jsx` are empty stub files (17 and 24 bytes respectively); the frontend's use of the refresh-token system (backend fully supports it, frontend never calls it — a completely missing link between two otherwise-finished halves, detailed in Section 5); forgot-password (a frontend page exists, no backend endpoint does).

**Missing entirely:** rate limiting/account lockout; server-side password policy enforcement; a global exception-handling middleware; production-appropriate CORS configuration; any automated test project (I did not find one anywhere in the repository — this matters most for `GradeCalculator`/`GpaCalculator`/`GradeConverter`, since grading math is exactly the kind of logic where a silent regression is expensive and a unit test is cheap); DB concurrency tokens to back the existing (currently inert) `DbUpdateConcurrencyException` handling.

---

## 10. Suggested Next Steps

### Priority 1 — Must fix before calling the project complete
1. Re-enable `[Authorize]` (with the role restrictions already sketched in the commented-out attributes) across every controller action that isn't intentionally public, and add ownership checks where the service layer doesn't already have them.
2. Fix the self-recursive `ToActionResult` helpers in `GradingController` and `SubmissionsController` — this is a guaranteed crash, not a "someday" item.
3. Stop trusting the client-supplied filename in `FileStorageService.SaveFileAsync`; generate server-side filenames and add basic size/type limits.
4. Scope CORS to the real frontend origin(s) once authorization is enforced.
5. Wire the frontend to actually store and use the refresh token (call `/api/auth/refresh` proactively or on 401, redirect to `/login` when refresh itself fails).
6. Fix `Login.jsx`'s hardcoded `http://localhost:5056` URL — use the same relative `/api/...` convention as every other component.
7. Add server-side password-strength validation matching the rules already written client-side.
8. Add a global exception-handling middleware so no unhandled exception ever reaches a client in framework-default form.

### Priority 2 — Important improvements
1. Converge every service onto `ServiceResult<T>` + a correctly-set `ErrorType`, and every controller onto `this.ToActionResult(result)`.
2. Add `DbUpdateException` handling to the services that currently lack it (`Course`, `Section`, `Semester`, `Department`, `Faculty`, `Assessment`, `Assignment`, and the grading-adjacent services).
3. Add a real DB concurrency token (e.g., Postgres `xmin` via `.IsRowVersion()`) so the existing `DbUpdateConcurrencyException` handling actually protects against anything.
4. Add rate limiting/lockout to `/api/auth/login`, `/refresh`, and `/change-password`.
5. Centralize frontend API access into one client/hook to eliminate the duplicated `/api/students/me` fetch and the copy-pasted fetch/error-handling boilerplate across pages.
6. Consolidate the genuinely-duplicated `pages/`/`tePages/`/`coPages/` components (starting with the three near-identical Change Password forms) into one parameterized component.
7. Decide whether `Student.CurrentCGPA` is derived or admin-entered, and either wire `GpaCalculator` into a real recompute path or document the current manual behavior explicitly.
8. Standardize `CancellationToken` acceptance and pagination across all list endpoints.

### Priority 3 — Nice-to-have / professional polish
1. Rehash-on-verify when the password hasher reports `SuccessRehashNeeded`.
2. Remove the leftover debug `console.log`s in `Topbar.jsx` and the committed merge-conflict marker in `TopbarT.jsx` (and search for any similar leftovers elsewhere).
3. Fix the `Dtos.Login` vs. `Dtos.Authentication` namespace mismatch and the `AnouncementsController.cs` filename typo.
4. Either finish or clearly mark as placeholders the fully-mock `coPages` components rather than leaving them wired into navigation as if functional.
5. Push `SectionService`'s enrollment count into the query projection instead of materializing full `Enrollment` collections.

### Features worth considering (clearly optional, not required for "complete")
A real forgot-password/reset-token flow to back the existing `ForgotPass.jsx` UI; real notifications (the current dropdown content in `Topbar.jsx` is entirely hardcoded sample text) rather than static placeholders; an audit log for grade changes and administrative actions, given this is an academic-records system where "who changed this grade and when" is a reasonable thing to want later; a lightweight cache for rarely-changing reference data (Faculties/Departments/Semesters) once there's real traffic to justify it; and a small unit-test suite around `GradeCalculator`/`GpaCalculator`/`GradeConverter`, since grading arithmetic is cheap to test and expensive to get subtly wrong in production.

---

## Overall Assessment

TAUSP is a noticeably more carefully engineered project than most work at this stage — the entity-relationship model shows real understanding of the domain (retakes, table-splitting for Assignment/Assessment, a filtered unique index for "one active semester," sensible cascade-vs-restrict choices throughout), and the refresh-token rotation-with-reuse-detection implementation in particular would not look out of place in a production codebase. The `ServiceResult`/`ErrorType` pattern, where it's used, is genuinely well designed. Query patterns are deliberately N+1-averse and make good use of `AsNoTracking()` and compiled projections. This is not a shallow CRUD scaffold — there's real design thinking in it.

That said, the project is not ready to be called complete or safe to expose to real user data in its current state, for one specific, fixable reason more than any other: **the authorization layer that the rest of the architecture was clearly built to support is switched off everywhere.** Every `[Authorize]` attribute in the codebase is commented out, which means the sophisticated JWT/refresh-token system currently protects nothing — any request can reach any endpoint. That single gap, combined with the unrelated file-path-traversal bug and the guaranteed-crash bug in two controllers, means the honest answer to "is this secure" is no, not yet — but also that none of those three things require a redesign to fix; they're each a bounded, well-understood change. The remaining issues (the two competing error-handling conventions, the dead concurrency-token handling, the frontend's unused refresh token, the mock department-head pages) are real but are maintainability and completeness gaps rather than correctness or safety risks, and none of them would surprise a reviewer of a project at this stage.

In short: the bones are good — better than good, in places — and the path from here to "genuinely production-appropriate" runs through a short, concrete Priority-1 list rather than through any structural rework.
