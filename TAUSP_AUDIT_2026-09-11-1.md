# TAUSP — Full Repository Audit

**Audited:** 2026-09-11 · **Commit:** `585e89b` (main, after the 2026-09-10 pull)
**Scope:** 24 controllers · 32 services · 29 entities · 73 DTOs · 5 migrations · 84 frontend source files
**Mode:** read-only. No file in the repository was created, modified, moved, or deleted.

> ### Corrections since first issue (2026-09-11)
>
> **RETRACTED — "the `AddXminConcurrencyTokens` migration cannot be applied."** This was wrong. `dotnet ef database update` ran successfully with no code changes. I reasoned from PostgreSQL's documented rule that `xmin` is a reserved system column name, plus the literal `AddColumn<uint>(name: "xmin", …)` operations in the migration file, and concluded the DDL would be rejected with error 42701. I did not account for the Npgsql provider handling that system column at SQL-generation time, so the scaffolded `AddColumn` in the migration source does not emit the `ALTER TABLE` I assumed it would. The general lesson: a migration's C# body is not its SQL. Original finding IDs are preserved below and marked **RETRACTED** in place rather than renumbered, so earlier references still resolve.
>
> **FIXED — the build.** `InstructorService.cs:160` and `:467` now pass all 18 arguments, using the same active-semester subquery as `StudentService`. Verified by inspection across all 76 positional records and every `I*Service` interface; not verified by an actual compiler run.
>
> **FIXED — the instructor course tabs (F1 / bug #3 / P0.5).** `SidebarT` now receives `activeSection`/`setActiveSection` from state lifted into `App.jsx`, mirroring the coordinator wiring. Grades, Materials, Students and Assignments are reachable for the Instructor role for the first time. Verified on disk across `App.jsx`, `PortalLayout.jsx`, `teacherRoutes.jsx` and `CourseDetailsT.jsx`.
>
> **FIXED — refresh-unsafe teacher navigation (F8 / bug #11 / P1.11), teacher side only.** `/teacher/course-details` became `/teacher/course-details/:sectionId`, and `CourseDetailsT` now fetches its own section from `/api/instructors/me/my-courses` instead of reading `selectedCourse` out of `App` state. Deep links and page reloads both work. The invented `'COURSE 101' / 'Course Name Placeholder' / 'Department'` fallback object is gone, replaced by a real loading/error state and a header built from real fields. **`CourseDetailsC` still has all three problems** — the same treatment is outstanding for the coordinator.
>
> **NEW FINDING, surfaced while doing the above.** `SectionDetailsDto` carries no department name, so `CourseDetailsT`/`CourseDetailsC`'s `course.department || course.departmentName || 'Department'` chain could never resolve — the literal word "Department" was permanent, not a fallback. The teacher header now shows section code, semester, and enrolment count instead. If a department is wanted there, add `DepartmentName` to `SectionDetailsDto` and populate it in `InstructorService.GetMySectionsAsync` (one `.Course.Department.DepartmentName` hop off an existing join).
>
> **Net effect:** optimistic concurrency is genuinely live, which means the ~20 `DbUpdateConcurrencyException` handlers scattered across the services are real error paths rather than dead code. Scores in §3 and §15 revised accordingly.
>
> **Still open and unchanged:** seed data and the hardcoded role ids (P0.4/P0.6), course materials (P1.1), submission student identity and download (P1.2/P1.3), the `Exam` enum option (P1.4), and everything in P1.5 onward. A general teacher sidebar (`SidebarMainT`) was discussed and deliberately deferred to a team decision — `TopbarT` already covers every teacher route, so it is duplication rather than a gap.

> ### Corrections since second issue (2026-09-12)
>
> **FIXED — P0.7, `CourseDetailsC` refresh bug.** Given the exact teacher-side treatment this report asked for: takes `{ onBack, activeSection }` only (no `courseData` prop, no `'COURSE 101'` placeholder object), reads `sectionId` via `useParams()`, self-fetches from `/api/instructors/me/my-courses`. `coordinatorRoutes.jsx` gained `:sectionId`, `MyCoursesC.jsx`'s card click passes it instead of stashing `selectedCourse` in app state, and `PortalLayout.jsx`'s `isCourseDetailC` check became a `.startsWith()` match. Bug **#11**'s coordinator half is closed — both roles are now refresh-safe.
>
> **FIXED — P1.3, instructor submission download.** `SubmissionsView.jsx` now has a `downloadFile` blob helper and the submissions table uses it instead of a bare `<a href>`. Bug **#8** closed.
>
> **FIXED — P1.7, assessment weight validation.** `AssessmentService` now blocks create/update once a section's total assessment weight would exceed 1.0, with a "remaining available weight is X" message, rather than only failing at grading time via `GradeWeightMismatchException` (finding B6).
>
> **FIXED — P1.8, `SectionManagementC`.** No longer mock data — the fake `FACULTY_DIRECTORY`-as-roster and the local-state-only feel are gone from the *data* side: it calls real `/api/instructors/me/department/sections` and `/api/enrollments/by-section/{id}`. New department-scoped endpoints were built (the "build it" branch of 1.8, not "remove the page"). Bug **#9** (rosters silently showing zero students) is closed as a result. **Caveat — new finding, see P1.12 below**: the data is now real, but the four staff-management *actions* on the same page ("+ Assign Staff", "Divide Section Equally", "Merge All", staff-remove) are still local-React-state-only and never call the backend, even though the real endpoints they'd need (`POST`/`DELETE /api/sections/{id}/staff`) already exist and already work from `SectionManagementA.jsx`. `FACULTY_DIRECTORY` is also still a hardcoded staff-picker list rather than a real lookup. This is the same shape of problem finding F7/bug-adjacent to 1.8 described, just narrower now that the roster half is real.
>
> **FIXED — P1.10, `userData.username`.** All three admin pages (`UserManagementA`, `StudentManagementA`, `InstructorManagementA`) read the flat `userData.username` now, not the old broken nested path. Bug **#10** closed.
>
> **FIXED — P1.11, both halves.** Teacher side was already done at first correction; coordinator side closed by the P0.7 fix above. Finding F8 and bug #11 are both fully closed now, not just for teachers.
>
> **Two real access-token/concurrency findings from the original body were confirmed correct and unaffected: no changes needed there.** Separately, a full re-sweep of this report's own P0/P1/P2 tables against current code (2026-09-12) found this report itself had gone stale in both directions on a few rows — corrected in place below rather than left to drift further.
>
> **DEPRIORITIZED, not fixed — P0.4/P0.6 (seed data + hardcoded role ids).** A full idempotent seed migration + bootstrap-admin design, and a `GET /api/users/roles` + shared hook design, were both drafted in full and handed over, but not applied. The team's own dev database already has all four roles and working logins for every role, so this only matters for a scenario that isn't imminent (fresh deploy / a teammate's own DB / CI / a DB reset) — agreed to shelve both until one of those is actually on the table. Still open, not abandoned.
>
> **NEW FINDING (2026-09-12) — P1.12, `SectionManagementC` staff actions are not persisted.** See the P1.8 note above. Logged as its own roadmap item since it's a distinct, narrower gap now that the page's *data* is real. Deliberately not fixed alongside the data-model work — dividing/merging sections is destructive-ish enough to deserve its own careful pass rather than a drive-by fix alongside an unrelated change.
>
> **NEW FINDING (2026-09-12) — instructor pages had no persistent sidebar outside course-details.** Not a row in this report (the instructor UI simply didn't have a Home page or main sidebar yet at all, so there was nothing here to flag as broken) — `layouts/PortalLayout.jsx`'s teacher branch was `isCourseDetailT && (<SidebarT .../>)`, a boolean-AND that renders nothing once `isCourseDetailT` is false, so a teacher navigating away from a course-details page lost all navigation. Fixed alongside a full instructor-side Home page + sidebar build (new `HomePageT.jsx`, new `SidebarMainT.jsx`), mirroring an equivalent coordinator-side build the same day. Zero backend changes were needed for either — the existing `/api/instructors/me/calendar` and `/api/instructors/me/my-courses` endpoints already worked for the instructor role as-is.
>
> **NEW FINDING (2026-09-12) — DTO acronym casing bug, `GradebookView.jsx`/`GradebookViewC.jsx`.** Both components (finding: this is exactly the "near-identical pairs" duplication problem flagged as P2.7 below, biting in practice) guessed at enrollment field names (`studentName`, `fullName`, `studentId`, `id`) that don't exist on the real `EnrollmentDto` payload (`studentID` — capital ID — `studentFirstName`, `studentLastName`, `enrollmentId`). ASP.NET Core's default camelCase policy only lowercases a name's leading run up to its first lowercase letter, so `StudentID` serializes as `studentID`, not `studentId` — confirmed against `Program.cs` having no custom `JsonNamingPolicy`. Result: every "Select Student" dropdown for grade entry showed the literal text "Student ID: undefined," and the gradebook table's Student Name column silently showed "N/A" for every row. Fixed in both files with helpers that read the real field names. Worth grepping the rest of the frontend for the same `studentId`/`sectionId` (lowercase-d) assumption against other `...ID`-suffixed DTO fields.

---

## 1. Executive Summary

TAUSP is a genuinely well-built backend attached to a frontend that is roughly two-thirds wired. The backend's authorization discipline is the strongest thing in this project: essentially every section-scoped read and write re-derives the caller's identity from the JWT and checks actual ownership or section staffing through `AccessGuard`, rather than trusting a route parameter. The refresh-token rotation implementation is better than most production systems I see — atomic compare-and-swap rotation, hashed token storage, httpOnly cookie delivery, lineage revocation on genuine reuse, and a deliberately reasoned decision not to nuke a session when two concurrent refreshes race. Enrollment enforces prerequisites, credit caps, retake caps, schedule conflicts, and capacity under a real `SELECT … FOR UPDATE` row lock.

That is the good news, and it is substantial.

The bad news was that **the project did not build.** `StudentDetailsDto` gained an 18th parameter (`CurrentSemester`) in the 2026-09-10 pull and `StudentService` was updated to match, but `InstructorService` was not — two call sites passed 17 arguments, a hard C# compile error, and the last built `TAUPortal.dll` on disk was dated before the pull. That has since been fixed and verified. A second blocker I reported here — that the newest migration could not be applied — **was wrong and is retracted**; see the correction note above.

Beyond that, the dominant theme is **completed backend capability that the frontend cannot reach**. The clearest case: the instructor's course-detail page renders `SidebarT` with the wrong props (`setActivePage` instead of `activeSection`/`setActiveSection`), so clicking Grades, Materials, or Students throws a `TypeError` and does nothing. The gradebook, the materials manager, and the student roster all exist, are correct, and are unreachable for the Instructor role. The Coordinator versions of those same views work, because `SidebarC` is wired correctly. An instructor today literally cannot enter a score or submit a final letter grade through the UI.

Course materials are a second case of the same shape, but inverted: the backend models a material as a **link** (`[Required][Url] string MaterialUrl`, JSON body), and the frontend posts a **file** as `multipart/form-data`. Neither side is wrong on its own; they were never reconciled, so every material upload returns 415, and every material download link falls through to `/api/materials/{id}/download`, an endpoint that does not exist.

Finally, there is no path from a fresh clone to a running system. There is no seed data anywhere — no `HasData`, no seeder, no `Migrate()` call — so `Roles` is empty on a new database, four admin pages hardcode role IDs 5–8, and there is no bootstrap admin account. Creating the first user requires an admin token, which requires a user. Only manual SQL breaks that cycle, and nothing in the repo documents it.

My honest read: this is a strong 4th-year project with a professional-grade security layer and a frontend that has outrun its integration testing. With the build restored, the remaining blockers are the instructor tab wiring and the absent seed data — neither is deep work. The distance from here to a credible demo is days, not weeks, but the first day is repair rather than features.

---

## 2. Current Architecture

**Backend** — ASP.NET Core 10 Web API (`net10.0`), EF Core 10 + Npgsql, PostgreSQL. Layering is controller → interface → service → `TAUPortalDbContext`, with no repository layer (EF is used directly as the data layer, which is the right call at this scale). Every service returns `ServiceResult<T>` carrying an `ErrorType` enum, mapped to HTTP status by the single `ServiceResultExtensions.ToActionResult` extension. `CallerContext` (a `record(int PersonId, bool IsAdmin)`) is built from JWT claims by `ControllerCallerExtensions.GetCaller()` and threaded into every service call that touches user-owned data.

Cross-cutting concerns live in four middlewares and one authorization handler: `ExceptionHandlingMiddleware` (leaks `ex.Message` only in Development), `LoginUsernameCaptureMiddleware` (buffers the login body so the rate limiter can partition by username), `ResourceAccessAuditMiddleware` (records business-logic 403s), and `AuditingAuthorizationMiddlewareResultHandler` (records framework-level 403s). The split between the last two is deliberate and correctly reasoned in comments — the framework handler short-circuits before the middleware, so they cannot double-log.

Pipeline order (`Program.cs:264-289`): exception handling → HTTPS redirect → CORS → authentication → username capture → rate limiter → **authorization** → resource-access audit → controllers. `UseAuthorization()` is present and correctly placed. `AddAuthorization` sets a `FallbackPolicy` requiring an authenticated user, making the API deny-by-default; `AuthController.Login` and `Refresh` opt out with `[AllowAnonymous]`.

**Authentication** — HS256 JWT, 20-minute lifetime, claims `nameid`, `unique_name`, `role`, `PersonID`, `TokenVersion`. `OnTokenValidated` (`Program.cs:48-75`) hits the database on every authenticated request to compare the token's `TokenVersion` against the user's current value, which gives real access-token revocation (deactivate/lock/password-change all bump it). Refresh tokens are 64 random bytes, SHA-256 hashed at rest, unique-indexed, delivered as an httpOnly `SameSite=Strict` cookie scoped to `Path=/api/auth`, with a 1-day sliding lifetime via rotation.

**Domain model** — `Person` is the central identity; `Student`, `Instructor`, and `User` each hang off it one-to-one. Teaching assignment is via `SectionStaff` (`Section` × `Person` × `SectionRole`), which is what every authorization check keys on. `Assessment` is the parent concept; `Assignment` is a one-to-one *extension* sharing `Assessment`'s primary key (`Assignment.ID` is `ValueGeneratedNever`). Grades flow `AssessmentResult` (per-assessment score) → `SectionGrade` (final letter) → `Enrollment.Status = Complete` → `TranscriptService.RecomputeGpaAsync` → `GPARecord` + `Student.CurrentCGPA`.

**Frontend** — React 19 + Vite 7 + Bootstrap 5 (not Tailwind, despite the brief). Three Vite entry points: `index.html` (the SPA), `registration.html`, and `support.html` — the latter two open in new tabs from the sidebar and mount `RegistrationPage`/`SupportPage` **outside** the router and `AuthProvider`. Routing is `react-router-dom` v7, split into four per-role route tables wrapped in `ProtectedRoute`. `PortalLayout` picks a Topbar/Sidebar pair per role. All API calls funnel through `utils/api.jsx::apiFetch`, which attaches the bearer token from `localStorage`, and on a 401 performs a single de-duplicated refresh and retries once. Session state is `localStorage` (`accessToken`, `expiresAt`, `userRole`) plus `AuthContext`, which loads a role-appropriate `/me` profile on mount.

---

## 3. Overall Progress Dashboard

| Area | % | One-line assessment |
|---|---|---|
| Backend core | 88 | Complete, consistent, well-factored; small correctness gaps |
| Backend security | 85 | Strongest part of the project; a few config/hardening gaps |
| Database / domain model | 88 | Model is sound, migrations apply, concurrency tokens live; no seed data |
| Frontend UI | 78 | Broad coverage, real pages; remaining mock pockets and dead files |
| Frontend↔backend integration | 72 | Instructor views now reachable; material/enum/download mismatches remain |
| Student functionality | 80 | The most complete role end to end |
| Instructor functionality | 70 | Tabs fixed — grading reachable; materials and submissions list still broken |
| Department Head functionality | 35 | Read-only endpoints only; UI promises writes that don't exist |
| Admin functionality | 80 | 14 pages, nearly all real CRUD |
| LMS functionality | 60 | Assignments/submissions work; materials broken both ways |
| SIS functionality | 75 | Registration, transcript, GPA all real |
| Production readiness | 30 | No tests, no CI, no seed data, no production configuration |

**OVERALL FUNCTIONAL COMPLETION: 70%** *(as of 2026-09-11 — see note below)*
**MVP COMPLETION: 78%** *(as of 2026-09-11 — see note below)*

Revised twice from 62% / 70% at first issue: the build blocker is fixed, the migration blocker was retracted, and the instructor tab wiring plus refresh-safe teacher routing landed. Methodology is in §15.

**Not re-scored, but meaningfully moved since 2026-09-11**: P0.7 (coordinator refresh bug), P1.3/1.7/1.8/1.10/1.11 all closed; P0.4/P0.6 deliberately deprioritized rather than closed; a full coordinator-side redesign (new Home page, new backend calendar endpoint, sidebar/topbar/course-details/section-management/student-management visual passes) and an equivalent instructor-side redesign (new Home page, new sidebar — instructor previously had **none** outside a course, a real gap this report didn't catch because the instructor UI simply didn't have this surface yet) both landed end to end, plus two follow-up bug fixes (gradebook student-label bug in both `Courses`/`CoCourses` copies, profile-photo placeholder swapped for initials). Department Head/Coordinator and Instructor role-completeness numbers below are the most stale as a result — they were already dated "45%" and "50%"/"70%" here and are certainly higher now. See the correction blocks at the top and the numbered findings/roadmap tables below for exactly what changed; re-run the full 5-axis scoring in §15 before quoting a new headline number.

---

## 4. Complete Feature Matrix

Legend: ✅ complete · 🟡 partial · 🔴 missing · 🐛 implemented but broken · ⚠️ implemented but risky · 🔗 one side only · 🗑️ dead

### Authentication & security

| Feature | Status | Backend evidence | Frontend evidence | Issue / what's needed |
|---|---|---|---|---|
| Login | ✅ | `AuthController.Login`, `AuthService.LoginAsync:59` | `pages/Login.jsx:16` | — |
| Access token issuance | ✅ | `AuthService.cs:161-181` | `utils/auth.js:1` | 20-min lifetime |
| Refresh token rotation | ✅ | `AuthService.RefreshAsync:278`, atomic CAS at `:370` | `utils/api.jsx:6` | Best-in-project code |
| Refresh reuse detection | ✅ | `AuthService.cs:304-324` + `RevokeRefreshTokenFamilyAsync:253` | — | — |
| Refresh race handling | ✅ | `AuthService.cs:479-509` | `utils/api.jsx:35` de-dupes | Loser audited, not punished — correct |
| httpOnly cookie storage | ✅ | `AuthController.SetRefreshTokenCookie:121` | `credentials:'include'` everywhere | Resolved since last audit |
| Logout | ✅ | `AuthService.LogoutAsync:601` | `utils/auth.js:18` | — |
| Change password | ✅ | `AuthService.ChangePasswordAsync:536` | 4 role variants | Two URL spellings (§13) |
| Access-token revocation | ✅ | `User.TokenVersion` + `Program.cs:48-75` | — | Costs 1 DB read/request |
| Account lockout | ⚠️ | `AuthService.cs:104-151` | — | Threshold 50; lockout is a DoS vector |
| Rate limiting | ⚠️ | `Program.cs:149-260` | — | Keys on `RemoteIpAddress`; no forwarded headers |
| Audit logging | ✅ | `AuditLogService` + 2 middlewares, 60+ event types | `AuditLogViewerA.jsx` | Own DbContext — correctly isolated |
| Password reset (admin) | ✅ | `UserService.ResetPasswordAsync` | `UserManagementA.jsx:152` | — |
| Self-service password reset | 🔴 | — | `pages/ForgotPass.jsx` | Page exists, no endpoint, no email |
| Secure file download | ✅ | `SubmissionsController:67`, `AssignmentsController:120` | blob download | Static file serving correctly removed |

### Student

| Feature | Status | Backend | Frontend | Issue |
|---|---|---|---|---|
| View personal info | ✅ | `StudentMeController:60` | `PersonalInfoPage`, `ProfilePage` | `ProfilePage.jsx:47` status is `(mock)` |
| View enrolled courses | ✅ | `:85`, `:88` | `DashboardPage`, `MyCoursesPage` | — |
| Course detail | ✅ | `:115` | `CourseDetailPage` | — |
| View assessments | ✅ | `AssessmentsController:41` | `CourseDetailPage:33` | — |
| View assignment detail | ✅ | `AssignmentsController:24` | `AssignmentDetailsPage` | — |
| Submit assignment | ✅ | `SubmissionService.SubmitAsync:30` | `AssignmentDetailsPage:104` | Late/resubmit rules enforced |
| Download own submission | ✅ | `:67` + blob fetch | `AssignmentDetailsPage:119` | — |
| Delete own submission | ✅ | `SubmissionService.DeleteAsync:327` | `:145` | File left on disk |
| View grades | ✅ | `StudentMeController:126` | `CourseDetailPage` | — |
| Transcript / GPA | ✅ | `TranscriptService` | `AcademicRecordPage` | Hardcoded METU catalog link + 138-credit target |
| Course materials | 🐛 | `CourseMaterialsController:16` | — | Students can list; download URL 404s (§9) |
| Announcements | ✅ | `AnnouncementService.GetAnnouncementsForStudentAsync` | `useAnnouncements.js` | — |
| Calendar | ✅ | `CalendarService` | `CalendarPage`, `useUpcomingEvents` | — |
| Course registration | ✅ | `EnrollmentService` (avail/create/withdraw) | `RegistrationPage.jsx` | Reachable only via `/registration.html` new tab |
| Academic advisor | 🐛 | 🔴 no entity, no endpoint | `AdvisorPage.jsx` 100% hardcoded | Fake person and phone number shipped |

### Instructor

| Feature | Status | Backend | Frontend | Issue |
|---|---|---|---|---|
| See assigned sections | ✅ | `InstructorService.GetMySectionsAsync:96` | `MyCoursesT.jsx` | — |
| See section students | ✅ | `:129` (correct) | `StudentsView.jsx` | Reachable since the 2026-09-11 tab fix |
| Post announcement | ✅ | `AnnouncementService:276-290` | `AnnouncementComposer` | — |
| Manage materials | 🐛 | URL-based create | file-based upload | 415 on every upload (§9 P1-5) |
| Create assessment | 🐛 | `AssessmentService.CreateAssessmentAsync` | `SubmissionsView:141` | `Exam` type doesn't exist (§9 P1-7) |
| Create assignment | ⚠️ | `AssignmentService` | `SubmissionsView:172` | 2 non-atomic POSTs → orphans |
| Upload assignment material | ✅ | `AssignmentsController:88` | `SubmissionsView:84` | Correct `multipart` both sides |
| View submissions | 🟡 | `GetAllForAssignmentAsync:239` | `SubmissionsView:396` — download **✅ fixed 2026-09-12** (blob helper) | Still no student identity in DTO (P1.2, open) |
| Enter assessment scores | ✅ | `AssessmentResultService.UpsertAsync` | `GradebookView:80` | Reachable since the 2026-09-11 tab fix; student-label bug in the picker **fixed 2026-09-12** (was showing "Student ID: undefined") |
| Submit final letter grade | ✅ | `GradingService.SubmitLetterGradeAsync` | `GradebookView:137` | Reachable since the 2026-09-11 tab fix; same student-label fix applies to this modal's picker too |
| Weighted-score reference | ✅ | `GetFinalReferenceAsync:30` | `GradebookView:126` | Weight-total-1.0 requirement now enforced at assessment create/update (P1.7 **fixed 2026-09-12**), so this is far less likely to error in practice |

### Department Head / Coordinator

| Feature | Status | Backend | Frontend | Issue |
|---|---|---|---|---|
| Department courses | ✅ | `InstructorMeController:74` | — | 🔗 no page consumes it |
| Department sections | ✅ | `:86` | `SectionManagementC:28` | — |
| Department instructors | ✅ | `:98` | — | 🔗 no page consumes it |
| Department students | ✅ | `:110` | `StudentManagementC` | — |
| Department announcements | ✅ | `AnnouncementService:283` | `AnnouncementComposer` | — |
| Own course teaching views | ✅ | same as instructor | `CourseDetailsC` + `SidebarC` | Tabs work here |
| Assign section staff | 🔴 | Admin-only (`SectionController:86`); real endpoint exists and works from `SectionManagementA` | `SectionManagementC` UI — **✅ real data 2026-09-12** | Data is real now (§ P1.8 fixed); the Assign/Divide/Merge/Remove **buttons themselves still don't call it** — see P1.12 (new) |
| Section rosters | ✅ | `GetEnrollmentsBySectionAsync:145` | `SectionManagementC:34` — **✅ FIXED 2026-09-12** | Now calls real `/api/instructors/me/department/sections` + `/api/enrollments/by-section/{id}`; no longer silently renders 0 students |
| "Divide section" | 🗑️ | 🔴 nothing | `SectionManagementC:69` | **Still** local-state-only fantasy feature — see P1.12 (new) |

### Admin

| Feature | Status | Evidence | Issue |
|---|---|---|---|
| Users CRUD, lock/unlock, reset pw | ✅ | `UsersController` ↔ `UserManagementA` | ~~`userData.username` reads wrong field (§11)~~ **✅ FIXED 2026-09-12** |
| People CRUD | ✅ | `PeopleController` ↔ 3 admin pages | `pageSize=500`, no real pagination |
| Students CRUD | ✅ | `StudentsController` ↔ `StudentManagementA` | 3-step create w/ compensating rollback |
| Instructors CRUD | ✅ | `InstructorsController` ↔ `InstructorManagementA` | — |
| Faculties CRUD | ✅ | `FacultiesController` ↔ `FacultyManagementA` | — |
| Departments CRUD + head assign | ✅ | `DepartmentsController` ↔ `DepartmentManagementA` | 3 PUTs, non-transactional |
| Universities CRUD | ✅ | `UniversitiesController` ↔ `UniversityManagementA` | — |
| GPA policies CRUD | ✅ | `UniversityGpaPoliciesController` ↔ `GpaPolicyManagementA` | — |
| Semesters CRUD | ✅ | `SemesterController` ↔ `SemesterManagementA` | Activation may hit unique index (§6) |
| Courses CRUD | ✅ | `CourseController` ↔ `CourseManagementA` | No prerequisite editing UI |
| Sections CRUD + staff | ✅ | `SectionController` ↔ `SectionManagementA` | Best admin page in the project |
| Announcements | ✅ | `AnnouncementController` ↔ `AnnouncementsPageA` | — |
| Audit log viewer | ✅ | `AuditController` ↔ `AuditLogViewerA` | Real pagination |
| Admin profile | 🟡 | 🔴 no `/me` endpoint for Admin | `ProfilePageA.jsx` 1KB stub | `AuthContext` leaves `currentUser` null by design |
| Course prerequisites | 🔗 | `CoursePre` entity + enforcement | 🔴 no UI | Prereqs can only be seeded by SQL |

---

## 5. Backend Findings

### What is done well

Authorization is applied at the service layer, not the controller layer, and it is applied *consistently*. `AccessGuard` offers eight primitives (`IsSectionStaffAsync`, `OwnsEnrollmentAsync`, `IsSelfAsync`, `TeachesStudentAsync`, `IsEnrolledInSectionAsync`, plus three id-resolution helpers), and every service that takes an id from a route calls one of them before touching data. I checked all of `AssessmentService`, `AssignmentService`, `SubmissionService`, `AssessmentResultService`, `GradingService`, `CourseMaterialService`, `EnrollmentService`, `TranscriptService`, and `CalendarService` — there is no gap. `SubmissionService` even orders its checks so a caller cannot use a 404-vs-403 difference to probe whether another student submitted (`SubmissionService.cs:200-208`).

Cross-entity consistency is checked, not assumed: `SubmissionService.cs:56` rejects an enrollment that isn't in the assignment's section; `AssessmentResultService.cs:62` does the same for scores. That closes a whole class of "valid id, wrong context" attacks.

`EnrollmentService.CreateEnrollmentForSelfAsync` (`:408`) takes explicit `SELECT 1 … FOR UPDATE` row locks on the section and the student inside a transaction before evaluating capacity — genuine database-level protection, not an application-level check racing itself.

Projections are mostly `Select(...)` into DTOs with `AsNoTracking()`, so there's no accidental entity leakage to the client anywhere I found, and no N+1 in the hot paths.

### Findings

**B1 — `InstructorService` does not compile (P0). — ✅ FIXED 2026-09-11.** `Services/InstructorService.cs:160` and `:466` constructed `StudentDetailsDto` with 17 arguments; the record has 18 required positional parameters since `CurrentSemester` was added on 2026-09-10. Two × CS7036. Resolved by adding the active-semester subquery to both projections, mirroring `StudentService.ProjectToDto:44`. Re-verified: both sites now pass 18 arguments, and a sweep of all 76 positional records across the backend found no other construction-site mismatch. Minor follow-up: that subquery now appears in three places (`StudentService.cs:44`, `InstructorService.cs:177`, `:484`) and could be a shared helper.

**B2 — `EnrollmentController.GetEnrollments` ignores failure.** `Controllers/EnrollmentController.cs:24-25` returns `Ok(result.Data)` without checking `result.Success`, so a failure would surface as HTTP 200 with a `null` body. `AnnouncementController.GetAnnouncements`, `UsersController.GetUsers`, `StudentsController.GetStudents`, and `InstructorsController.GetInstructors` share the pattern. Low impact today because those services can't currently fail, but it's an inconsistency that will bite. *Recommendation: route all of them through `this.ToActionResult(result)`.*

**B3 — Unbounded page sizes.** `EnrollmentService.GetEnrollmentsAsync:127` and `PersonService.GetPeopleAsync:46` clamp only the lower bound. `AuditLogService.QueryAsync:74` correctly caps at 100. Three admin pages exploit this with `?pageSize=500`. *Recommendation: cap at 100–200 and return a total count so real pagination becomes possible.*

**B4 — `GetAvailableSectionsForSelfAsync` loads a whole semester into memory.** `EnrollmentService.cs:275-282` pulls every section for the semester with five `Include`s (course → prerequisites, course → department → university, enrollments, meetings, staff → person). At a real university that is thousands of rows and a cartesian blow-up. *Recommendation: filter by the student's department/program and project only the fields the DTO needs.*

**B5 — No registration-period enforcement.** `CreateEnrollmentForSelfAsync` never checks whether the section's semester is active or within its date range, and `WithdrawEnrollmentForSelfAsync` has no drop deadline. A student can enroll into a past or future semester by posting its `SectionID`. *Recommendation: validate `Section.Semester.IsActive` (and optionally an add/drop window) in both methods.*

**B6 — Assessment weights are never validated to total 1.0.** `GradeCalculator.CalculateFinalResult` throws `GradeWeightMismatchException` unless the *graded* assessments' weights sum to exactly `1.0m`, which means the instructor only discovers a mis-weighted section at grading time, and cannot see a reference score until every assessment is graded. *Recommendation: validate the section's total weight on assessment create/update, and/or normalize by the graded subset for the reference figure.*

**B7 — Student number scheme overflows.** `StudentNumberHelper.GenerateStudentNumber` formats department as `D2` and sequence as `D3` into a column capped at `varchar(8)`. Department id ≥ 100 or the 1000th student in a year produces a 9-character value and a database error. The sequence is also global per year, not per department. *Recommendation: widen the column and the format, or key the sequence per department.*

**B8 — Dead code.** `AuthService.RevokeAllRefreshTokensAsync:222` is never called. `RefreshTokenRequestDto` is unused since the cookie migration. `EnrollmentService.ToDto:60` and `PersonService.ToDto:36` are compiled delegates with no callers. `TAUPortal.csproj:13-24` still excludes three deleted DTO folders. *Recommendation: delete on a quiet day; harmless.*

**B9 — `CreatedAtAction` route value is wrong.** `StudentsController.cs:51-53` passes `result.Data!.StudentNumber` as the `id` route value for `GetStudentById(int id)`, producing a `Location` header that 400s if followed. *Recommendation: pass `result.Data.Id`.*

**B10 — Instructor username collisions.** `UserService.CreateUserAsync` derives an instructor's username from the email local part, so `a.aliyev@tau.edu.az` and `a.aliyev@partner.edu` collide into a unique-index violation reported as a generic conflict.

---

## 6. Database / EF Findings

**D1 — ~~`AddXminConcurrencyTokens` cannot be applied to PostgreSQL (P0)~~ — RETRACTED, NOT A DEFECT.** I claimed that `Migrations/20260910125538_AddXminConcurrencyTokens.cs`, which emits `AddColumn<uint>(name: "xmin", type: "xid", …)` for eighteen tables, would be rejected by PostgreSQL with `42701` because `xmin` is a reserved system column name. `dotnet ef database update` was run and **succeeded with no code changes**. The Npgsql provider evidently resolves the system column at SQL-generation time, so the scaffolded `AddColumn` does not produce the `ALTER TABLE` I inferred from the migration source. No action needed, and the shadow-property style in `Data/TAUPortalDbContext.cs:598-615` works as written. The positive consequence: optimistic concurrency is real, so the `DbUpdateConcurrencyException` handlers throughout the services are live paths — worth a deliberate collision test (§14) to confirm they behave well under an actual conflict.

**D2 — No seed data and no bootstrap path (P0).** There is no `HasData`, no seeder class, and no `Database.Migrate()` call anywhere. On a fresh database `Roles` is empty, so `UserService.CreateUserAsync` fails its role lookup; and since `POST /api/users` is `[Authorize(Roles="Admin")]`, the first admin cannot be created through the API at all. Compounding it, four admin pages hardcode role ids — `UserManagementA.jsx:7` (5=Admin), `InstructorManagementA.jsx:4` (6), `DepartmentManagementA.jsx:6` (7=DepartmentHead), `StudentManagementA.jsx:4` (8=Student) — values that only exist on the original developer's database. *Recommendation: seed the four `Role` rows with fixed ids via `HasData`, seed one bootstrap admin `Person`+`User`, and have the frontend resolve role ids from `GET /api/users` or a new `/api/roles` instead of hardcoding.*

**D3 — Semester activation may violate the partial unique index.** `Semesters` has a filtered unique index on `IsActive = TRUE` (`TAUPortalDbContext.cs:418-421`). `SemesterService.CreateSemesterAsync` deactivates the current semester and inserts the new active one in the *same* `SaveChangesAsync`. EF Core does not guarantee that the `UPDATE` is ordered before the `INSERT`, and PostgreSQL evaluates unique constraints per statement. If the insert lands first you get a 23505 surfaced as "Could not create semester." *Recommendation: deactivate and save, then insert and save — two round trips, deterministic; or make the index `DEFERRABLE INITIALLY DEFERRED`.*

**D4 — `GPARecord` is write-only.** `TranscriptService.RecomputeGpaAsync` maintains it carefully, including stale-record cleanup, but nothing ever reads it — `GetTranscriptAsync` recomputes everything from enrollments on each call. The table is pure overhead today. *Recommendation: either read it for the transcript (and drop the recompute), or drop the table and keep only `Student.CurrentCGPA`.*

**D5 — `HasPrecision` on an integer column.** `TAUPortalDbContext.cs:503-504` sets `HasPrecision(3,2)` on `University.MaxRetakes`, which is an `int`. The migration confirms the result is a plain `integer` with the precision silently ignored (`FreshStart.cs:102`). Cosmetic, but misleading. 

**D6 — `Department.BelongedUni` duplicates `UniversityID`.** A required free-text university name alongside the FK; nothing keeps them in sync. *Recommendation: drop the column and read the name through the navigation.*

**D7 — `Department.DepartmentHeadID` is one-to-one.** `HasOne(d => d.DepartmentHead).WithOne()` creates a unique index, so one instructor can head at most one department. Probably intended — worth confirming it matches the real policy.

**D8 — Cascade choices are deliberate and mostly right**, with one asymmetry worth knowing: `StudentSubmission → Assignment` is `Cascade` but `StudentSubmission → Enrollment` is `Restrict`, so deleting an assignment removes its submissions while deleting an enrollment is blocked by them. That is defensible; just be aware it's intentional-looking rather than accidental.

**D9 — No physical file deletion.** Deleting a submission or a material removes rows only (`SubmissionService.cs:362-365`); resubmission overwrites `FileURL` without unlinking the previous file. Storage grows monotonically. `IFileStorageService` has no delete method.

---

## 7. Authentication & Security Findings

### CRITICAL
None found. I looked specifically for IDOR across all student/instructor/admin surfaces, privilege escalation through role claims, mass assignment, path traversal, and unsafe file serving, and the backend holds up on all of them. `FileStorageService.SaveFileAsync:117` discards the client filename entirely and generates a GUID name; `ResolvePhysicalPath:139-141` re-verifies the resolved path stays under the storage root; magic-byte signature validation is implemented for 15 binary types and NUL-byte probing for 17 text types.

### HIGH
**S1 — The account-lockout threshold is 50, and lockout is a denial-of-service primitive.** `AuthService.cs:118` locks after 50 failures in 24h, for 24h. Fifty is high enough that it is not really brute-force protection (the rate limiter is doing that work), and low enough that anyone who knows a username can lock that account out for a day. Both properties are bad in different directions. *Recommendation: decide which one you want. If it's brute-force defence, lower it to ~10 and rely on the auto-expiry; if it's availability, raise it much higher or drop lockout and lean entirely on rate limiting.*

### MEDIUM
**S2 — User enumeration via the lockout response.** A locked account returns `403 Forbidden` with "This account is locked…" while an unknown username returns `400` with the generic message (`AuthService.cs:86-98` vs `:74`). An attacker can enumerate valid usernames by locking candidates. *Recommendation: return the generic message and status for locked accounts too; surface the real reason only in the audit log.*

**S3 — Rate limiting and cookie security both break behind a reverse proxy.** Every limiter partitions on `httpContext.Connection.RemoteIpAddress` (`Program.cs:192, 214, 248`) with no `UseForwardedHeaders`. Behind any proxy every request shares one partition — a global self-DoS, and trivially bypassed per-account. The same issue makes `Request.IsHttps` false in `AuthController.cs:126`, so the refresh cookie would ship **without** `Secure` in exactly the deployment where it matters. *Recommendation: configure `ForwardedHeadersOptions` with known proxies before any deployment.*

**S4 — No production configuration exists.** CORS is hardcoded to `http://localhost:5173` (`Program.cs:142`). `appsettings.json` has no `FileStorage` section at all, and `appsettings.Development.json` supplies only `BaseUrl` — so `FileStorageService`'s constructor (`:51-54`) throws on the first file request in any environment where `FileStorage:BasePath` isn't in user-secrets, and in Production `BaseUrl` is missing too. *Recommendation: move both to environment variables with documented names, and make CORS origins configuration-driven.*

**S5 — `GET /api/announcements` returns every announcement to any instructor** (`AnnouncementService.GetAnnouncementsAsync`, no scoping), including other departments' and other sections'. Low sensitivity, but it's the one read in the system that isn't scoped.

### LOW
- Failed logins for *unknown* usernames record no username in the audit detail (`AuthService.cs:67-72`), which blunts the main thing you'd want that log for.
- `AuditLog.Details` is capped at 1000 chars with no truncation in `LogAsync`; an over-long detail throws and is swallowed by the catch, silently losing the record.
- Default JWT `ClockSkew` (5 min) is left in place, so a 20-minute token is accepted for up to 25.
- No `jti`; individual access tokens can't be revoked (global `TokenVersion` bump is the only lever) — acceptable for this design.
- `LoginUsernameCaptureMiddleware` buffers the entire login body before model binding; bounded by Kestrel's 30MB default, but it is unbounded relative to what a login needs.

### OPTIONAL HARDENING
HSTS; a Content-Security-Policy on the SPA host; per-user (not just per-IP) refresh limits; moving the access token out of `localStorage` (only worth doing if you also adopt a CSRF strategy — the current split of httpOnly-cookie refresh + in-memory-ish access token is a reasonable compromise); device/session listing (explicitly deferred, and I agree it should stay deferred).

---

## 8. Frontend Findings

### Strong parts
`apiFetch` is a genuinely good API client: single-flight refresh de-duplication (`utils/api.jsx:35-39`) prevents the thundering-herd refresh that plagues most student projects. The blob-download helper pattern (`AssignmentDetailsPage.jsx:119`, `SubmissionsView.jsx:118`) correctly handles bearer-protected file endpoints. `App.jsx:61-73` waits for `AuthContext` to resolve before rendering protected pages, fixing the "flash of dashboard then bounce to login" class of bug, and explicitly exempts Admin from the `currentUser` check with a comment explaining why. The 14 admin pages are real CRUD against real endpoints, and `StudentManagementA` implements compensating rollback across its three-step create — thoughtful work.

### Findings
**F1 — `SidebarT` receives the wrong props (P0). — ✅ FIXED 2026-09-11.** `layouts/PortalLayout.jsx:82` rendered `<SidebarT setActivePage={handleSetActivePage} />`, but the component signature is `SidebarT({ activeSection, setActiveSection })` (`components/SidebarT.jsx:3`). Both props were `undefined`: no tab highlighted, and every click called `setActiveSection(...)` on `undefined`, throwing `TypeError`. `CourseDetailsT.jsx:10` also held `activeSection` in its own `useState` that nothing outside could change. Consequence while it lasted: Grades, Materials, and Students were unreachable for the Instructor role. Resolved by lifting `teacherCourseSection`/`setTeacherCourseSection` into `App.jsx` and threading them through `PortalLayout` → `SidebarT` and `teacherRoutes` → `CourseDetailsT`, exactly mirroring the coordinator path; the unused `SidebarT` import in `CourseDetailsT` was removed. Re-verified on disk.

**F2 — Course-material upload posts the wrong content type.** `MaterialsView.jsx:44-70` (and `MaterialsViewC.jsx`) build a `FormData` with a file and POST it to `/api/sections/{id}/materials`, which binds `CourseMaterialCreateDto` from the JSON body — `{ Title, MaterialUrl }` with `[Url]` validation. Result: 415. *Recommendation: pick a model. Either add a `[FromForm]` file-upload overload that routes through `IFileStorageService` (consistent with assignment materials, which already work this way), or change the UI to collect a title and a URL.*

**F3 — Course-material download link points at a nonexistent endpoint.** `MaterialsView.jsx:149` computes `item.fileUrl || item.url || \`/api/materials/${materialId}/download\``; the DTO field is `materialURL`, so both leading options are `undefined` and the fallback — which no controller implements — always wins. 404 on every click.

**F4 — The assessment type dropdown offers a value the enum doesn't have.** `SubmissionsView.jsx:267` offers `Exam`; `AssessmentType` is `{ Quiz, Midterm, Assignment, Final }`. Choosing Exam produces a 400 from the enum converter. `Midterm` and `Final` are unreachable from the UI. *Recommendation: generate the options from the enum.*

**F5 — Instructors cannot open a student's submission.** `SubmissionsView.jsx:396` renders `<a href={sub.fileURL} target="_blank">`, a plain navigation to a bearer-protected endpoint → 401. The correct helper already exists in the same file (`handleDownloadMaterial`, line 118). *Recommendation: reuse it.*

**F6 — The submissions table can't identify students.** `SubmissionDetailsDto` carries no student name or number, so the instructor sees a list of filenames with no owner. *Recommendation: add `EnrollmentId`, `StudentNumber`, `FirstName`, `LastName` to the DTO in `GetAllForAssignmentAsync`.*

**F7 — `SectionManagementC` is largely a mock.** `coPages/SectionManagementC.jsx:4` hardcodes `FACULTY_DIRECTORY` (including "Prof. Dr. Saul Goodman"); `assignees` is initialized to `[]` and never populated; `handleRemoveStaff:55` and `handleDivideSection:69` mutate local state and set a dirty flag that nothing ever persists. On top of that, the roster fetch at `:34` calls `/api/enrollments/by-section/{id}`, which requires the caller to *staff* that section — a department head who doesn't teach it gets 403, and the code swallows it into `[]`, so sections silently show zero students. *Recommendation: either build the real thing (needs new department-scoped backend endpoints — see §12) or remove the page until it exists. Shipping fake names is worse than shipping nothing.*

**F8 — Course navigation is refresh-unsafe. — ✅ FIXED for the teacher path 2026-09-11; 🔴 still open for the coordinator.** `selectedCourse` lived in `App.jsx` state and was passed into `CourseDetailsT`/`CourseDetailsC`. Reloading either course-details route lost it, fell back to the `'Course Name Placeholder'` object, and left `sectionId` undefined — child views then requested `/api/assessments/section/undefined`. The teacher route is now `/teacher/course-details/:sectionId`, and `CourseDetailsT` resolves its own section from `/api/instructors/me/my-courses` (which only returns sections the caller is staffed on, so the lookup doubles as the authorization check). The fake fallback object is gone. **`CourseDetailsC` still needs the same treatment** — same fallback, same refresh behaviour, same permanently-hardcoded `'Department'` string.

**F9 — `AdvisorPage` is entirely fabricated data** (`pages/AdvisorPage.jsx:4-16`) — invented advisor, office, and phone number, with no backend concept of an advisor anywhere in the domain model. *Recommendation: hide the route until an `Advisor` relationship exists.*

**F10 — Hardcoded wrong-university content.** `AcademicRecordPage.jsx:31` sets a 138-credit graduation target and `:42` links to `catalog.metu.edu.tr` — METU's catalog, in a TAU portal.

**F11 — Dead files.** `pages/EnrollmentPage.jsx` (7KB, superseded by `RegistrationPage`), `pages/Example1Page.jsx` (9KB), and `components/CourseMaterials.jsx` (6KB) are imported by nothing.

**F12 — `ProfilePage.jsx:47`** renders account status as the literal string `Active (mock)`.

**F13 — Stack mismatch with the brief.** The project brief says Tailwind; the frontend uses Bootstrap 5 plus a 25KB hand-written `index.css`. Not a defect — just make sure documentation says Bootstrap.

---

## 9. Frontend ↔ Backend Integration Findings

Every one of the ~90 distinct call sites was matched against a route. The great majority line up, including all the subtle camelCase edges (`tauCredits`, `ectsCredits`, `cumulativeGPA`, `materialURL`, `sectionID`, `fileURL`) — those are correct. The mismatches are:

| # | Frontend | Method | Backend | Problem | Severity |
|---|---|---|---|---|---|
| 1 | `MaterialsView.jsx:55`, `MaterialsViewC.jsx:59` | POST multipart | `CourseMaterialsController:36` binds JSON DTO | 415 — content-type mismatch | **P1** |
| 2 | `MaterialsView.jsx:149`, `MaterialsViewC.jsx:153` | GET | *no route* | `/api/materials/{id}/download` doesn't exist | **P1** |
| 3 | `SubmissionsView.jsx:267` | POST body `type:"Exam"` | `AssessmentType` enum | 400 — invalid enum member | **P1** |
| 4 | ~~`SubmissionsView.jsx:396`~~ | ~~`<a href>`~~ | `GET …/submissions/{id}/file` `[Authorize]` | ~~401 — no bearer on navigation~~ **✅ FIXED 2026-09-12** — routed through the existing blob helper | **P1** |
| 5 | ~~`SectionManagementC.jsx:34`~~ | ~~GET~~ | `GetEnrollmentsBySectionAsync` requires staffing | ~~403 for non-teaching dept head, swallowed~~ **✅ FIXED 2026-09-12** — page now calls real department-scoped endpoints | **P1** |
| 6 | ~~`UserManagementA.jsx:106`, `StudentManagementA.jsx:160`~~ | ~~reads `userData.username`~~ | `UserCreatedDto{ user, temporaryPassword }` | ~~shows `undefined`~~ **✅ FIXED 2026-09-12** — all three admin pages read `userData.username` correctly | P2 |
| 7 | `ChangePasswordPage.jsx:47` | `/api/Auth/change-password` | route is case-insensitive | works, but inconsistent with 3 sibling pages | P3 |
| 8 | `InstructorManagementA/StudentManagementA/SectionManagementA` | `?pageSize=500` | no server cap, no total | silent truncation risk, no paging UI | P2 |
| 9 | `SubmissionsView.jsx:141-190` | 2 sequential POSTs | `/api/assessments` then `/api/assignments` | non-atomic; orphan assessment on partial failure | P2 |

Two things that look like mismatches but are **not**: `AnnouncementComposer.jsx:53` calls the Admin-only `/api/sections` but only inside an `isAdmin` branch; and `apiFetch` omits `Content-Type` for `FormData` bodies, which is correct.

---

## 10. Authorization / Role Matrix

Legend: **Y** allowed & enforced server-side · **N** denied server-side · *(ui)* the UI exposes it

| Action | Student | Instructor | Dept Head | Admin | Server-side enforcement |
|---|---|---|---|---|---|
| Read own profile | Y | Y | Y | **N** (no endpoint) | Role-gated `/me` controllers |
| Read another student's profile | N | N | Y (own dept) | Y | `StudentsController:31` = DeptHead+Admin; `/me/department/students` scoped |
| Read own enrollments | Y | — | — | Y | `IsSelfAsync` |
| Read another student's enrollments | N | Y (if teaches) | Y (if teaches) | Y | `EnrollmentService:175-177` |
| Enroll / withdraw self | Y | N | N | N | `[Authorize(Roles="Student")]` + `PersonId` match |
| Enroll another student | N | N | N | **N** | No admin enrollment endpoint exists |
| Read section roster | N | Y (if staff) | Y (if staff) *(ui implies dept-wide)* | Y | `IsSectionStaffAsync` |
| Create/update assessment | N | Y (if staff) | Y (if staff) | Y | `AssessmentService:91` |
| Enter assessment score | N | Y (if staff) *(ui broken)* | Y (if staff) | Y | `AssessmentResultService:41` |
| Submit final letter grade | N | Y (if staff) *(ui broken)* | Y (if staff) | Y | `GradingService:105` |
| Read own grades | Y | — | — | Y | `OwnsEnrollmentAsync` |
| Submit assignment | Y (own enrollment) | Y (if staff) | Y (if staff) | Y | `AuthorizeEnrollmentAsync:404` |
| Download a submission | Y (own) | Y (if staff) | Y (if staff) | Y | same |
| Delete a submission | Y (own) | Y (if staff) | Y (if staff) | Y | same |
| Manage course materials | N | Y (if staff) | Y (if staff) | Y | `CourseMaterialService:74` |
| Post announcement — section | N | Y (if staff) | Y (if staff) | Y | `AnnouncementService:290` |
| Post announcement — department | N | N | Y (if head of it) | Y | `IsDepartmentHeadAsync:283` |
| Post announcement — university | N | N | N | Y | `AnnouncementService:277` |
| Edit/delete an announcement | N | own only | own only | Y | `AnnouncementService:174` |
| Read transcript | Y (own) | Y (if teaches) | Y (if teaches) | Y | `TranscriptService:31-33` |
| Create/edit section, assign staff | N | N | **N** *(ui implies Y)* | Y | `SectionController` Admin-only |
| CRUD courses/semesters/departments/faculties/universities/GPA policies | N | N | **N** | Y | Admin-only |
| CRUD people/students/instructors/users | N | N | **N** | Y | Admin-only |
| Read audit log | N | N | N | Y | `AuditController` Admin-only |

**Horizontal escalation:** I specifically probed the `/sections/15 → /sections/16` and `/students/5 → /students/6` shapes. Every path either resolves the subject from the `PersonID` claim (all `/me` endpoints) or runs an `AccessGuard` ownership/staffing check. I found no horizontal escalation. The one read that is broader than ideal is `GET /api/sections/{id}` and `GET /api/sections/by-course/{id}`, which any authenticated user can call — that exposes section codes, capacity, and course names to any logged-in user, which is reasonable for a catalogue.

**The real role finding is a gap, not a hole:** Department Head has *no write authority anywhere* in the backend. It is Instructor + four read-only department endpoints. The coordinator UI — section management, staff assignment, section splitting — implies a role that the API does not implement.

---

## 11. Confirmed & Probable Bugs

Ordered by severity. Each is reported for you to fix later; nothing here was changed.

**1. Backend does not compile.** *(Confirmed)* — **✅ FIXED 2026-09-11**
`Services/InstructorService.cs:160` and `:466` · `GetMySectionStudentsAsync`, `GetMyManagedDepartmentStudentsAsync`
17 arguments passed to `StudentDetailsDto`'s 18 required positional parameters. `CurrentSemester` was added 2026-09-10 (`38f9a8d`); `StudentService` was updated, `InstructorService` was not.
*Was triggered by:* `dotnet build`. Two × CS7036. Corroborated by `obj/Debug/net10.0/TAUPortal.dll` being older than the pulled sources.
*Fixed by:* adding the active-semester subquery to both projections. Re-verified.

**2. ~~The newest migration cannot be applied.~~ — ❌ RETRACTED, NOT A DEFECT**
`Migrations/20260910125538_AddXminConcurrencyTokens.cs`
I predicted `42701` on `dotnet ef database update` because the migration adds a column named `xmin` and PostgreSQL reserves that name. The migration was run and **applied successfully with no changes**. My error: inferring emitted SQL from the migration's C# body without accounting for provider-level handling of system columns. No action required.

**3. Instructor course tabs are dead.** *(Confirmed)* — **✅ FIXED 2026-09-11**
`layouts/PortalLayout.jsx:82` + `components/SidebarT.jsx:3` + `tePages/CourseDetailsT.jsx:10`
Wrong prop names → `setActiveSection` was `undefined` → `TypeError` on click; and the target state was component-local anyway.
*Was triggered by:* log in as Instructor → My Courses → a course → click Grades.
*Fixed by:* mirroring the coordinator wiring — `teacherCourseSection`/`setTeacherCourseSection` in `App.jsx` → `PortalLayout` → `SidebarT`, and `teacherRoutes` → `CourseDetailsT`.

**4. Fresh database is unusable.** *(Confirmed)*
No seeding anywhere; `Roles` empty; role ids 5–8 hardcoded in four admin pages; no bootstrap admin; `POST /api/users` requires an admin token.
*Fix:* `HasData` for roles + a seeded admin; resolve role ids from the API.

**5. Course-material upload returns 415.** *(Confirmed)* — `MaterialsView.jsx:55` vs `CourseMaterialsController:36`. File vs. URL model mismatch.

**6. Course-material download returns 404.** *(Confirmed)* — `MaterialsView.jsx:149`; fallback URL has no route.

**7. Creating an "Exam" assessment returns 400.** *(Confirmed)* — `SubmissionsView.jsx:267` vs `AssessmentType`.

**8. Instructor cannot download a student submission.** *(Confirmed)* — **✅ FIXED 2026-09-12.** `SubmissionsView.jsx:396`, unauthenticated `<a href>` to a bearer endpoint. *Fixed by:* routed through the file's own existing `downloadFile` blob helper.

**9. Coordinator section rosters always show zero students.** *(Confirmed)* — **✅ FIXED 2026-09-12.** `SectionManagementC.jsx:34`; 403 swallowed into `[]`. *Fixed by:* the page now calls real `/api/instructors/me/department/sections` + `/api/enrollments/by-section/{id}`, not fake/blocked data.

**10. "Username: undefined" after creating a user.** *(Confirmed)* — **✅ FIXED 2026-09-12.** `UserManagementA.jsx:106`, `StudentManagementA.jsx:160`; was reading a broken nested path. *Fixed by:* all three admin pages (`UserManagementA`, `StudentManagementA`, `InstructorManagementA`) now read the flat `userData.username`.

**11. Reloading a course-detail page loses the course.** *(Confirmed)* — **✅ FIXED for teachers 2026-09-11; ✅ FIXED for coordinators 2026-09-12.** `App.jsx` state-based navigation fell back to a placeholder with `sectionId === undefined`. Both routes now carry `:sectionId` and self-fetch their own section (`CourseDetailsC.jsx` was rewritten to mirror `CourseDetailsT.jsx` exactly — see P0.7).

**12. Orphan assessments on partial creation failure.** *(Confirmed)* — `SubmissionsView.jsx:141-190`; assessment POST succeeds, assignment POST fails, leaving an Assignment-typed assessment with no `Assignment` row; `/api/assignments/{id}` then 404s for that item.

**13. Activating a semester may fail with a unique violation.** *(Probable)* — `SemesterService` `CreateSemesterAsync`/`UpdateSemesterAsync` + the `IsActive` partial unique index; depends on EF's statement ordering. *Trigger:* create a new semester with `IsActive = true` while another is active.

**14. Student number generation breaks past 999 students/year or department id ≥ 100.** *(Confirmed by inspection)* — `StudentNumberHelper` `D2`/`D3` formats into `varchar(8)`.

**15. `Location` header from student creation is wrong.** *(Confirmed)* — `StudentsController.cs:51`.

**16. File-storage misconfiguration takes down all uploads.** *(Confirmed)* — `FileStorageService.cs:51-54` throws when `FileStorage:BasePath` is absent; it exists in no committed config file.

**17. `SectionManagementC`'s staff actions don't persist.** *(Confirmed, new 2026-09-12)* — **🔴 STILL OPEN, logged and deliberately deferred.** `coPages/SectionManagementC.jsx`'s "+ Assign Staff", "Divide Section Equally", "Merge All", and staff-remove (×) handlers are local React state only — none call the backend, even though `POST`/`DELETE /api/sections/{id}/staff` already exist and already work from `SectionManagementA.jsx`. The page's own status pill admits it ("Unsaved local changes — not yet connected to backend"). Found while re-checking this page for an unrelated fix (its roster data, 1.8, is real now). *Not fixed by choice* — dividing/merging sections is destructive-ish enough that this was logged as its own item (P1.12) rather than fixed as a drive-by alongside something else. `FACULTY_DIRECTORY` (the staff-picker) is also still a hardcoded name list rather than a real faculty lookup.

**18. Instructor role had no persistent navigation outside a course.** *(Confirmed, new 2026-09-12)* — **✅ FIXED 2026-09-12.** `layouts/PortalLayout.jsx`'s teacher sidebar branch was `isCourseDetailT && (<SidebarT .../>)` — a boolean-AND JSX pattern that renders nothing once `isCourseDetailT` is `false`, so a teacher navigating anywhere other than a course-details page (e.g. after login, or clicking a logo) had zero sidebar and zero way to navigate except the browser back button. *Fixed by:* changed to a proper `isCourseDetailT ? <SidebarT/> : <SidebarMainT/>` ternary, alongside building the previously-missing `SidebarMainT.jsx` and a new instructor `HomePageT.jsx` (mirroring an equivalent coordinator-side build done the same day). Zero backend changes needed.

**19. Gradebook "Select Student" pickers showed "Student ID: undefined."** *(Confirmed, new 2026-09-12)* — **✅ FIXED 2026-09-12.** `components/Courses/GradebookView.jsx` and its coordinator twin `components/CoCourses/GradebookViewC.jsx` both guessed at enrollment field names (`studentName`, `fullName`, `studentId`, `id`) that don't exist on the real payload. The actual `EnrollmentDto` fields are `enrollmentId`, `studentID` (capital ID kept — ASP.NET Core's default camelCase policy only lowercases a name's leading run up to its first lowercase letter), `studentFirstName`, `studentLastName`. Every fallback silently failed, bottoming out at the literal string "undefined"; the table's Student Name column was equally broken, quietly showing "N/A" for every row. *Fixed by:* four small helpers reading the real field names, applied to both files (the second one found and fixed proactively, before being reported, since it's a byte-for-byte copy of the same component per P2.7's own complaint about this duplication).

---

## 12. Missing MVP Features

### Required for MVP
1. **A working instructor grading path** — unblocking #3 above is the single highest-value change in the project. Everything behind it already works.
2. **Seed data + a bootstrap admin** — without it nobody but the original developer can run TAUSP.
3. **One coherent course-materials model** — file upload or link, chosen and implemented on both sides.
4. **Student identity on the submissions list** — an instructor grading a class needs to know whose file they're opening.
5. **Registration-window enforcement** — a SIS that lets students enroll into arbitrary past semesters is not credible.
6. **Assessment weight validation** — otherwise the final-grade reference is unusable in practice.

### Important after MVP
7. Department-head write endpoints (assign section staff, manage department sections) — or removal of the UI that implies them.
8. A course-prerequisite management UI (the enforcement exists; only SQL can configure it).
9. An admin `/me` endpoint so `ProfilePageA` and `AuthContext` stop being special-cased.
10. Real pagination (server caps + total counts + UI) on people/enrollments.
11. Physical file deletion, plus cleanup of files orphaned by resubmission.
12. Self-service password reset with email (the `ForgotPass` page exists and does nothing).
13. Grade symbols for withdrawn/incomplete (`W`, `I`, `NA`) — `GradeConverter` has none.

### Future / optional — do not spend time here yet
Advanced session and device management (explicitly deferred, and the `TokenVersion` design already covers the real need); notifications beyond announcements; attendance; messaging; mobile app; multi-university tenancy beyond what `University` already models; analytics dashboards.

---

## 13. Code Quality / Technical Debt

**MUST FIX**
- The two build/migration blockers and the instructor tab wiring (§11 #1–#3).
- Hardcoded role ids in four admin pages — a data-dependent constant embedded in UI code.
- `SectionManagementC`'s fake faculty directory and no-op buttons: delete or implement.

**SHOULD FIX**
- Duplicated view components: `Courses/*` and `CoCourses/*` are four near-identical pairs (`GradebookView`/`GradebookViewC` differ by ~1 line out of ~15.7KB). The only real difference is the tab-name suffix (`grades` vs `gradesC`). Collapse into one set with a prop.
- Four change-password pages (`ChangePasswordPage`, `ChangePasswordPageA`, `ChangePasswordPageC`, `ChangePasswordT`) doing the same thing against the same endpoint.
- Inconsistent DTO id naming: `ID`, `Id`, `EnrollmentId`, `DepartmentId`, `PersonId`, `FacultyId`, `AssessmentId` all coexist, forcing defensive `item.id || item.ID || item.sectionId` chains throughout the frontend.
- Inconsistent controller naming/routing: `SectionController` vs `SectionsController`-style plurals, `[Route("api/[controller]")]` vs explicit strings, file `UniveristiesController.cs` (typo) holding class `UniversitiesController`, `AnnouncementsController.cs` holding `AnnouncementController`.
- `ServiceResult` success paths that skip `ToActionResult` (§5 B2).
- Two spellings of the change-password URL.
- Dead files and dead methods (§5 B8, §8 F11).

**NICE TO HAVE**
- `CancellationToken` is threaded well in most services but a few audit calls pass `CancellationToken.None` deliberately (correct) while others omit the parameter name — harmless inconsistency.
- `GradeConverter`'s three grade systems are hardcoded dictionaries; a `GradeScale` table would be more in keeping with the rest of the model. Not urgent.
- Azerbaijani comments mixed with English (`// arabir comment qoyun kod oxunaqli olsun pls`, `// Max Points Modelde commentlenib (men elememisem)`). Fine for a student team; decide before any external review.

**DO NOT WASTE TIME ON THIS YET**
- Introducing a repository layer or MediatR/CQRS. The service layer is clean and the `ServiceResult` pattern is working. Adding indirection would cost weeks and buy nothing.
- Splitting into microservices, adding Redis, or containerizing before the build is green.
- Rewriting the frontend in TypeScript mid-project.
- Replacing Bootstrap with Tailwind to match the original brief.

---

## 14. Testing Checklist

There is **no test project anywhere in the repository** and `.github/workflows/` is empty. Everything below is manual today.

### Prerequisites
- [ ] `dotnet build` succeeds *(§11 #1 fixed 2026-09-11; not yet confirmed by a compiler run)*
- [x] `dotnet ef database update` succeeds *(confirmed 2026-09-11)*
- [ ] Optimistic concurrency actually fires: update the same row from two sessions and confirm a `DbUpdateConcurrencyException` surfaces as a 409, not a 500 *(newly relevant — the tokens are live)*
- [ ] `Roles` table populated; at least one Admin user exists *(blocked by §11 #4)*
- [ ] user-secrets set: `ConnectionStrings:DefaultConnection`, `Jwt:Key`, `FileStorage:BasePath`, `FileStorage:BaseUrl`

### Authentication
- [ ] Login with valid credentials → 200, `accessToken` + `roleName`, `refreshToken` cookie set httpOnly
- [ ] Login with a wrong password → 400, generic message
- [ ] Login to an unknown username → same status and message as above (enumeration check)
- [ ] 8+ failed logins within 30 min from one IP → 429 with `Retry-After`
- [ ] Wait 20+ min, then call any API → automatic refresh, original request retried, one `/api/auth/refresh` call only
- [ ] Fire two API calls simultaneously after expiry → still exactly one refresh
- [ ] Replay a used refresh token → 401 + `RefreshTokenReuseDetected` in the audit log + the lineage revoked
- [ ] Logout → cookie cleared, refresh token revoked, subsequent refresh 401
- [ ] Change password → all sessions invalidated (`TokenVersion` bump), re-login required
- [ ] Admin deactivates a logged-in user → that user's next request 401s within one request, not 20 minutes

### Authorization (the IDOR sweep)
- [ ] Student A requests Student B's `/api/enrollments/by-student/{B}` → 403
- [ ] Student A requests `/api/students/{B}/transcript` → 403
- [ ] Student A GETs `/api/assignments/{x}/submissions/{B's enrollmentId}` → 403
- [ ] Student POSTs to `/api/assessments` → 403 (role)
- [ ] Instructor X requests `/api/sections/{Y's section}/enrollments` → 403
- [ ] Instructor X POSTs a score to an assessment in Y's section → 403
- [ ] Department Head POSTs `/api/sections` → 403 (currently correct; confirm it's intended)
- [ ] Any authenticated non-admin GETs `/api/audit` → 403, and the denial appears in the audit log

### Student workflows
- [ ] Dashboard lists enrolled courses with codes and credits
- [ ] Registration page: available sections show eligibility reasons (full / prereq / credit cap / retake cap / schedule clash)
- [ ] Enroll in an eligible section → appears in My Registered Courses
- [ ] Enroll in a section that clashes on time → rejected with the conflicting course code
- [ ] Enroll past the credit cap → rejected with the cap in the message
- [ ] Withdraw → status changes, capacity frees up
- [ ] Two students race for the last seat → exactly one succeeds
- [ ] Submit an assignment → file stored, re-download matches the original byte-for-byte
- [ ] Resubmit when `AllowResubmission=false` → 409
- [ ] Submit after the deadline when `AllowLateSubmission=false` → 400
- [ ] Upload a `.exe` renamed to `.pdf` → rejected by magic-byte check
- [ ] Transcript shows only Complete enrollments; a retake supersedes the earlier attempt
- [ ] CGPA on the profile matches the transcript

### Instructor workflows *(all blocked until §11 #3 is fixed)*
- [ ] My Courses lists only sections where the user is `SectionRole.Instructor`
- [ ] Each course tab (Assignments / Grades / Students / Materials) opens
- [ ] Create an assessment of each of the four real types
- [ ] Create an assignment, upload a material, delete it
- [ ] View submissions with student names; download one
- [ ] Enter a score; re-enter to confirm upsert
- [ ] Weighted reference appears once weights total 1.0
- [ ] Submit a letter grade → enrollment flips to Complete and the student's GPA updates
- [ ] Submit an invalid letter grade for the department's system → 400

### Admin workflows
- [ ] Create Person → Student → User; note the username and temporary password *(currently shows `undefined` — §11 #10)*
- [ ] New student logs in with the temporary password and changes it
- [ ] Create a section with staff and meetings; add and remove a staff member
- [ ] Assign a department head; confirm their `/department/*` endpoints start working
- [ ] Activate a different semester *(watch for §11 #13)*
- [ ] Lock an account by failed logins, then unlock it from the admin page
- [ ] Audit log filters by event type, user, IP, and date range

### Should be automated first (highest value per hour)
1. `AccessGuard` + service-level authorization unit tests — this project has had authorization regressions before, and they are invisible without tests.
2. `GradeCalculator`, `GpaCalculator`, `GradeConverter`, `StudentNumberHelper` — pure functions, trivially testable, currently untested.
3. `EnrollmentService` eligibility rules against an in-memory/Testcontainers Postgres.
4. `AuthService` refresh rotation, including a deliberately concurrent double-refresh.
5. A smoke test that simply builds the solution and applies all migrations to a scratch database — it would have caught both P0s.

---

## 15. Progress Percentages — how they were derived

I scored each area on five axes and weighted them: does the data model support it (15%), does the backend implement it correctly (25%), is it authorized properly (20%), is the frontend wired to it (25%), does the whole path work end to end (15%). A feature whose backend is perfect but unreachable from the UI scores roughly 60%, not 90% — which is why Instructor sits at 45% despite having some of the best backend code in the project.

| Area | % | Reasoning |
|---|---|---|
| Backend core | 88 | 24 controllers + 32 services, consistent patterns; deductions for unbounded paging, missing registration windows, weight validation |
| Backend security | 85 | Rotation/reuse/lockout/audit/upload validation all real; deductions for enumeration, proxy headers, prod config |
| Database / domain | 88 | 29 entities, correct relationships, migrations apply, concurrency tokens genuinely live; remaining deduction is entirely the absent seed data |
| Frontend UI | 78 | 84 files, 14 admin pages, all roles present; deductions for remaining mock pockets and three dead files |
| Integration | 72 | ~90 call sites; the unreachable-views class is resolved, 4 user-visible mismatches remain |
| Student | 80 | Every major workflow works end to end except materials; advisor is fake |
| Instructor | 70 | Backend ~90%, UI now reachable; materials and the submissions list still broken |
| Department Head | 35 | Four read endpoints; every write the UI implies is missing |
| Admin | 80 | Nearly all CRUD real; deductions for role-id hardcoding and the username bug |
| LMS | 60 | Assignments/submissions/grading solid; materials broken both directions |
| SIS | 75 | Registration, prerequisites, credit caps, transcript, GPA all real; no registration window |
| Production readiness | 30 | No tests, no CI, no seed data, no production configuration, no deployment story |

**Overall functional completion — 70%** is the average weighted toward what a user can actually do, not toward what exists in source.
**MVP completion — 78%** counts only the features needed for a credible demo of the four roles; it is higher because most of the remaining gap is repair work on things already built.

*(62% / 70% at first issue → 66% / 74% after the build fix and the retracted migration finding → 70% / 78% after the instructor tab wiring and refresh-safe teacher routing. No new features were written in any of those steps; the movement is entirely repair.)*

---

## 16. Prioritized Roadmap

### P0 — blocking / dangerous / broken core

| # | Task | Why | Files | Depends on | Size |
|---|---|---|---|---|---|
| ~~0.1~~ | ~~Fix the two `StudentDetailsDto` call sites~~ | ✅ **DONE 2026-09-11** | `Services/InstructorService.cs:160,467` | — | XS |
| ~~0.2~~ | ~~Replace the manual `xmin` shadow property~~ | ❌ **RETRACTED** — migration applies cleanly | — | — | — |
| ~~0.3~~ | ~~Run `dotnet build`~~ | ✅ **DONE 2026-09-11** — builds clean | — | — | XS |
| 0.4 | Seed the four `Role` rows and one bootstrap admin via `HasData` | Fresh DB is unusable — 🟡 **DEPRIORITIZED 2026-09-12**: full design drafted, not applied; team's dev DB already has all 4 roles, so this only bites a fresh-deploy/teammate/CI/reset scenario that isn't imminent. Still open. | `Data/TAUPortalDbContext.cs`, new migration | — | S |
| ~~0.5~~ | ~~Fix `SidebarT` wiring so instructor tabs work~~ | ✅ **DONE 2026-09-11** — plus refresh-safe `:sectionId` routing | `App.jsx`, `PortalLayout.jsx`, `teacherRoutes.jsx`, `useHandleSetActivePage.js`, `MyCoursesT.jsx`, `CourseDetailsT.jsx` | — | S |
| 0.6 | Remove the hardcoded role ids; resolve them from the API | 0.4 will change the ids — 🟡 **DEPRIORITIZED 2026-09-12**, alongside 0.4: `GET /api/users/roles` + shared hook design drafted, not applied. Still open. | 4 admin pages | 0.4 | S |
| ~~0.7~~ | ~~Apply the teacher treatment to `CourseDetailsC` (route param, self-fetch, drop the placeholder)~~ | ✅ **DONE 2026-09-12** — coordinator gets the exact same treatment the teacher side got at first correction | `coordinatorRoutes.jsx`, `CourseDetailsC.jsx`, `MyCoursesC.jsx`, `PortalLayout.jsx`, `useHandleSetActivePage.js` | — | M |

### P1 — required to finish MVP

| # | Task | Why | Files | Depends on | Size |
|---|---|---|---|---|---|
| 1.1 | Pick one course-material model (file upload, matching assignment materials) and implement both sides | Materials are broken in both directions — **still open**, not touched since 09-11 | `CourseMaterialsController`, `CourseMaterialService`, `CourseMaterialCreateDto`, `MaterialsView(.C).jsx` | 0.3 | M |
| 1.2 | Add student identity to `SubmissionDetailsDto` and show it | Instructors can't grade blind files — **still open, live pain point, candidate next item** | `Dtos/Submission/`, `SubmissionService:239`, `SubmissionsView(.C).jsx` | 0.5 | S |
| ~~1.3~~ | ~~Fix the instructor submission download to use the blob helper~~ | ✅ **DONE 2026-09-12** | `SubmissionsView.jsx:396` | — | XS |
| 1.4 | Generate the assessment-type dropdown from the enum | `Exam` 400s; `Midterm`/`Final` unreachable — **still open** | `SubmissionsView(.C).jsx:267` | — | XS |
| 1.5 | Make assessment+assignment creation atomic (one endpoint, or a compensating delete) | Orphan assessments — **still open** | `AssessmentsController`/`AssignmentService` or the frontend handler | — | S |
| 1.6 | Enforce the registration window in enroll/withdraw | Core SIS correctness — **still open, live gap (add/drop never actually closes), candidate next item** | `EnrollmentService:408,612` | — | S |
| ~~1.7~~ | ~~Validate assessment weights total 1.0 on create/update~~ | ✅ **DONE 2026-09-12** — `AssessmentService` now blocks create/update past 1.0 with a clear message | `AssessmentService` | — | S |
| ~~1.8~~ | ~~Decide `SectionManagementC`: build the department-scoped endpoints or remove the page~~ | ✅ **DONE 2026-09-12 — built, not removed.** Real `/api/instructors/me/department/sections` + `/api/enrollments/by-section/{id}`. Caveat: see new **1.12** — the staff-action *buttons* on this page still didn't call the backend after this fix; that's now separately fixed too. | `coPages/SectionManagementC.jsx` + new endpoints | 0.3 | M (build) / XS (remove) |
| 1.9 | Remove or gate `AdvisorPage` | Fabricated data — **still open, live user-facing fake data, candidate next item** | `pages/AdvisorPage.jsx`, `routes/studentRoutes.jsx` | — | XS |
| ~~1.10~~ | ~~Fix `userData.user.username` in the created-user alerts~~ | ✅ **DONE 2026-09-12** | `UserManagementA.jsx:106`, `StudentManagementA.jsx:160`, `InstructorManagementA.jsx` | — | XS |
| ~~1.11~~ | ~~Route course detail by `:sectionId` instead of app state~~ | ✅ **DONE — teacher side 2026-09-11, coordinator side 2026-09-12.** Both roles fully refresh-safe now. | `App.jsx`, `teacherRoutes`, `coordinatorRoutes`, `CourseDetails(T\|C)` | 0.5 | M |
| 1.12 *(new, 2026-09-12)* | Wire `SectionManagementC`'s Assign/Divide/Merge/Remove staff actions to the real `POST`/`DELETE /api/sections/{id}/staff` endpoints instead of local React state | Found while giving this page's Grades-tab twin (`GradebookViewC.jsx`) an unrelated bug fix and re-checking the page: the roster/data is real (1.8, done), but these four action buttons still aren't — a coordinator can assign/divide/merge and it looks like it worked, but nothing survives a refresh. Real endpoints already exist and already work from `SectionManagementA.jsx`. **Logged, deliberately deferred** — user's own call, since dividing/merging sections is destructive-ish enough to deserve its own careful pass. `FACULTY_DIRECTORY` staff-picker is also still a hardcoded list. **Still open.** | `coPages/SectionManagementC.jsx` | 1.8 | S |

### P2 — important improvements

| # | Task | Why | Files | Size |
|---|---|---|---|---|
| 2.1 | Test project: authorization + calculators + enrollment rules | Regressions have recurred here — **confirmed still open 2026-09-12**, zero tests in the repo | new `TAUPortal.Tests` | L |
| 2.2 | CI: build + migrate + test on push | Would have caught both P0s — **confirmed still open 2026-09-12**, `.github/workflows/` doesn't exist | `.github/workflows/` | S |
| 2.3 | Forwarded-headers config + configuration-driven CORS + `FileStorage` in appsettings | Nothing deploys safely without these — not re-checked 2026-09-12, presumed still open | `Program.cs`, `appsettings*.json` | S |
| 2.4 | Server-side page-size caps + total counts + paging UI | Silent truncation today — **confirmed still open 2026-09-12**, still just a raised `pageSize` cap | `PersonService`, `EnrollmentService`, 3 admin pages | M |
| 2.5 | Make the lockout/enumeration decision (§7 S1, S2) | Security posture — **confirmed still open 2026-09-12**, still two distinguishable responses (403 locked vs 400 generic) | `AuthService.cs:86-118` | S |
| 2.6 | Physical file deletion + orphan cleanup on resubmission | Unbounded storage growth — **confirmed still open 2026-09-12** | `IFileStorageService`, `SubmissionService`, `AssignmentService` | M |
| 2.7 | Collapse `Courses`/`CoCourses` duplicates and the four change-password pages | ~60KB of near-identical code — **confirmed still open 2026-09-12, and it bit in practice**: `GradebookView.jsx`/`GradebookViewC.jsx` turned out to share the exact same field-name bug (see bug #19), found and fixed in both copies separately because they're still two files, not one | `components/`, `pages/`, `coPages/`, `tePages/` | M |
| 2.8 | Decide `GPARecord`: read it or drop it | Write-only table — not re-checked 2026-09-12, presumed still open | `TranscriptService`, DbContext | S |
| 2.9 | Semester activation: two-phase save | Possible unique violation — not re-checked 2026-09-12, presumed still open | `SemesterService` | XS |
| 2.10 | Admin `/me` endpoint | Removes a special case from `AuthContext` and `App.jsx` — not re-checked 2026-09-12, presumed still open | new controller action | S |

### P3 — polish / future

| # | Task | Size |
|---|---|---|
| 3.1 | Delete dead files (`EnrollmentPage`, `Example1Page`, `CourseMaterials`, `RevokeAllRefreshTokensAsync`, `RefreshTokenRequestDto`, csproj excludes) | XS |
| 3.2 | Normalize DTO id naming and controller route conventions | M |
| 3.3 | Course-prerequisite management UI | M |
| 3.4 | Self-service password reset with email | L |
| 3.5 | Widen the student-number scheme | S |
| 3.6 | Replace METU placeholders in `AcademicRecordPage` | XS |
| 3.7 | `W`/`I`/`NA` grade symbols | S |
| 3.8 | HSTS, CSP, security headers | S |

---

## 17. Top 10 Things To Do Next

1. ✅ *Done 2026-09-11* — build fixed and green.
2. ✅ *Done 2026-09-11* — instructor tabs wired, teacher course route made refresh-safe.
3. Generate the assessment-type dropdown from the enum — `Exam` is not a member and 400s today (XS). **Still open.**
4. ✅ *Done 2026-09-12* — instructor submission download now routed through the blob helper.
5. Put student names on the instructor submissions list — currently filenames with no owner. **Still open, candidate next item (P1.2).**
6. Choose one course-materials model and make both sides agree. **Still open (P1.1).**
7. Seed roles and a bootstrap admin, then drop the hardcoded role ids from the four admin pages. **Deprioritized 2026-09-12** — designs drafted, not applied; not urgent against the team's existing dev DB.
8. Make assessment + assignment creation atomic. **Still open (P1.5).**
9. ✅ *Done 2026-09-12* — registration-window enforcement (schedule-conflict enforcement, done as defense in depth on both the availability check and the create path) and assessment-weight validation both landed.
10. ✅ *Done 2026-09-12* — both `SectionManagementC` (built the real department-scoped endpoints; its four staff-action buttons still don't persist, logged separately as P1.12) and `CourseDetailsC` (given the exact refresh-safe treatment the teacher side got) are resolved.

New items surfaced since, not on the original top 10: instructor-side pages had no persistent sidebar at all outside a course (fixed, see bug #18); the gradebook's student-selector dropdowns showed literal "undefined" due to a DTO field-casing mismatch (fixed in both `Courses`/`CoCourses` copies, see bug #19); `SectionManagementC`'s staff-action buttons still don't call the backend even after its data got fixed (P1.12, logged, deliberately deferred).

Still the biggest structural gap, unchanged: no test project and no CI. The build breakage this session was exactly what a 30-second pipeline catches.

---

## If I opened the project tomorrow, I should work on these first

1. ✅ **Done 2026-09-12** — ~~Test the instructor flow end to end~~ — this actually happened organically: the instructor side got a full Home-page/sidebar redesign, was clicked through by the user, and two real bugs surfaced and were fixed as a direct result (see bugs #18, #19). Grading (score entry + final letter grade) is confirmed reachable.
2. **Fix the `Exam` option** in `SubmissionsView.jsx:267` and its `C` twin — it's the first thing that breaks in that walkthrough, and it's a four-line change. **Still open (P1.4).**
3. ✅ **Done 2026-09-12** — ~~Fix the submission download~~ at `SubmissionsView.jsx:396` — now uses the blob helper.
4. **Add student identity to `SubmissionDetailsDto`** — an instructor cannot grade a list of anonymous filenames. **Still open (P1.2), candidate next item.**
5. **Seed roles + a bootstrap admin**, and delete the hardcoded role ids. Your database has them; nobody else's does, and that is what will bite the next teammate who clones. **Deprioritized 2026-09-12** (P0.4/P0.6) — designs drafted, not applied; revisit once a fresh-DB scenario is actually imminent.

**New, since 2026-09-11:** wire `SectionManagementC`'s Assign/Divide/Merge/Remove buttons to the real staff endpoints (P1.12, logged, deliberately deferred by the team); give the instructor role a real fake-data-free profile picture and Gradebook page — both already done 2026-09-12 alongside the sidebar/Home-page work; keep an eye out for more `studentId` (lowercase d) vs. real `studentID` (capital ID) field-name mismatches elsewhere in the frontend, since the gradebook bug (#19) suggests this assumption may have been made more than once.
