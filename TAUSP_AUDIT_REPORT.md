# TAUSP Full-Stack Codebase Audit

Date: 2026-08-26
Scope: full backend (`backend/TAUPortal/TAUPortal/`, ASP.NET Core + PostgreSQL + EF Core) and full frontend (`frontend/react/src/`, React + Vite). Every controller, service, interface, entity, DTO, migration, middleware file, and every page/component/hook/util listed in the project was read in full by one of five focused audits, then cross-checked and synthesized here. Findings are evidence-based — every issue cites the exact file(s) and, where possible, line numbers/method names — and anything that could not be fully confirmed from the available source is explicitly marked **UNVERIFIED** rather than assumed.

---

## A. Executive summary

**The repository as currently checked out does not compile.** Three independent, unrelated defects each break the build on their own — this was found and independently corroborated by two separate audit passes (auth subsystem and LMS-core subsystem), plus one additional instance confirmed directly by re-reading the source a third time while assembling this report:

1. `UserService` does not implement `IUserService` — `GetLockedAccountsAsync` and `UnlockUserAsync` are declared on the interface and called by `UsersController`, but no such methods exist anywhere in `Services/UserService.cs`.
2. `AssessmentService` does not implement `IAssessmentService` (`GetAssessmentsBySectionIdAsync`'s signature doesn't match), and `AssignmentService` does not implement `IAssignmentService` (`UploadMaterialAsync`/`DeleteMaterialAsync` are declared and called but never implemented).
3. `Middleware/ResourceAccessAuditMiddleware.cs` references `AuditEventType.ResourceAccessDenied`, and `Services/AuthService.cs` references `AuditEventType.AccountLocked` and `AuditEventType.LoginBlockedAccountLocked` — **none of these three enum members exist** in the current `Models/Enums/AuditEventType.cs`.

This means none of the code described below has actually been exercised end-to-end in its current state — every finding after this point is from careful source reading, not from a running system, and should be re-verified once the build is green.

**Biggest architectural strengths**, where the app does get things right: JWT/refresh-token design is fundamentally sound (512-bit CSPRNG refresh tokens, SHA-256 hashed at rest, correct rotation, correct reuse-detection that revokes the whole chain, correct chain tracking via `ReplacedByTokenID`); account lockout self-heals without a background job; the rate limiter's account+IP partitioning is well thought through; CORS is locked to a single origin; server-side password strength validation is real; ownership checks are done *correctly* wherever `Services/AccessGuard.cs` is actually used (grading, submissions, calendar, self-service enrollment); the DB schema/migration history is coherent and most delete-behaviors, unique constraints, and indexes are sound; no classic N+1 query patterns were found anywhere; audit logging infrastructure (once its compile errors are fixed) is a genuinely useful addition.

**Biggest weaknesses and most dangerous problems**, ranked:

1. **`PeopleController` has no authentication at all** (`[Authorize(Roles = "Admin")]` is commented out, no class- or method-level `[Authorize]` anywhere, no global fallback policy configured). Every action — list, get-by-id, create, update, delete — is reachable by an anonymous, unauthenticated HTTP client, exposing full PII (name, birth date, phone, personal/university email, nationality, address) for every person in the system and allowing anonymous tampering/deletion.
2. **Announcement reads are completely unscoped.** `AnnouncementScope` (All/Department/Section) is stored per-announcement but never enforced — every authenticated user, regardless of department or section, sees every announcement. Writes are equally unscoped: any Instructor/DepartmentHead can post an announcement into any department/section's feed, not just their own.
3. **Ownership checks are inconsistently applied across the LMS core.** They're done correctly in `GradingService`, `AssessmentResultService`, `SubmissionService`, `CalendarService`, and self-service `EnrollmentService` paths — but entirely absent in `AssessmentService`/`AssignmentService` (any instructor can create/edit/delete any section's exams and assignments by ID) and in `EnrollmentService.GetEnrollmentsAsync` (any Instructor account can page through every enrollment record in the university).
4. **A cascade-delete chain silently destroys student work.** Deleting an Assessment/Assignment cascades through `StudentSubmission` and `SubmissionFile`, contradicting the service code's own error-handling comments, which assumed the delete would be blocked by a foreign-key violation. It isn't — it just silently succeeds and deletes submitted files.
5. **Large parts of the product are hardcoded mock UI with no backend wiring**, despite working, correctly-authorized backend endpoints existing for some of them: the entire gradebook/submissions-review/materials-authoring workflow (all six frontend components across the Teacher and Coordinator roles), course registration/enrollment (`RegistrationPage.jsx`), academic record/transcript, advisor info, student management (coordinator), and section-staff management. A coordinator or instructor using these screens today believes they've saved data that was never sent to the server.
6. **GPA/CGPA computation is entirely dead code.** `GradeConverter`, `GpaCalculator`, `CourseGrade`, and the `GPARecord` table are never referenced by anything that runs, despite the frontend rendering `currentCGPA` as if it were a real, computed value.
7. **The Instructor role's primary in-app navigation is broken.** `SidebarT.jsx` is rendered with the wrong props and will throw on every click; there is no top-level "main nav" sidebar for teachers at all (unlike Student and Coordinator, which both have one).
8. **A switch-statement fallthrough bug in `App.jsx`** silently misroutes any unmatched or mistyped in-app navigation to the Coordinator's change-password page — already demonstrably triggered by two existing, real call sites (a "Grades" link and a notifications link).

**Is this ready to continue building on, or does it need cleanup first?** Cleanup first, unambiguously. Given the stated two-day window, the right use of that time is: (1) fix the three compile errors (a few hours of focused work, they're narrow and well-understood — see Phase 1 below), (2) close the two open-to-the-internet-with-real-PII holes (PeopleController auth, Announcement scoping), (3) fix the two guaranteed-crash frontend navigation bugs, and (4) decide, feature by feature, whether the mock-only screens ship as visibly "coming soon" or get triaged for a fast real wiring pass — building anything new on top of the current auth/ownership pattern before item (2) is fixed would extend the same vulnerability into new surface area.

---

## B. Critical issues

Every issue below is Critical severity, gathered from all five audit passes and de-duplicated. Each has been traced through the actual code, not inferred.

```
ISSUE: Repository does not compile — UserService missing GetLockedAccountsAsync/UnlockUserAsync
SEVERITY: Critical
FILES INVOLVED:
- Services/UserService.cs (implements IUserService, missing 2 of 7 declared methods)
- Interfaces/IUserService.cs:27-32
- Controllers/UsersController.cs:33-41, 112-126

CURRENT BEHAVIOR: IUserService declares GetLockedAccountsAsync(...) and UnlockUserAsync(int id, ...); UsersController calls both (GET /api/users/locked, PUT /api/users/{id}/unlock). UserService — the only class implementing IUserService — implements GetUsersAsync/GetUserByIdAsync/CreateUserAsync/UpdateUserAsync/DeleteUserAsync only. Neither missing method exists anywhere in the codebase (confirmed by full-repo grep).

WHY IT IS A PROBLEM: This is a CS0535 compile error — the project cannot build. It also means the "admin manually unlocks a locked account" feature does not exist in working form: it's a declared stub with no implementation, and the account-lockout feature (Section D) has no operational escape hatch.

EXACT FLOW: UsersController.UnlockUserAsync -> _userService.UnlockUserAsync(id, ct) -> no matching method on UserService -> build fails before any request can ever be served.

RECOMMENDED FIX: Implement GetLockedAccountsAsync (query Users where LockedUntil != null && LockedUntil > now, project to LockedAccountDto) and UnlockUserAsync (set LockedUntil = null, FailedLoginAttempts = 0, FirstFailedLoginAt = null, save, and emit an audit event for the manual unlock).
PRIORITY: Fix immediately — blocks the entire build.
```

```
ISSUE: Repository does not compile — AssessmentService/AssignmentService don't implement their interfaces
SEVERITY: Critical
FILES INVOLVED:
- Services/AssessmentService.cs, Interfaces/IAssessmentService.cs, Controllers/AssessmentsController.cs
- Services/AssignmentService.cs, Interfaces/IAssignmentService.cs, Controllers/AssignmentsController.cs

CURRENT BEHAVIOR: IAssessmentService.GetAssessmentsBySectionIdAsync is declared to take a CallerContext caller and return a ServiceResult<List<...>>; AssessmentsController calls it that way. AssessmentService's actual implementation takes no caller and returns a bare List<AssessmentDetailsDto> — the signatures don't match. Separately, IAssignmentService declares UploadMaterialAsync/DeleteMaterialAsync (and AssignmentsController calls them), but AssignmentService.cs contains no implementation of either method at all.

WHY IT IS A PROBLEM: Both are CS0535 compile errors. This also means none of the "students need this to see their own section's work — see AssessmentService for the enrollment check" claims in the controller's own comments can be true as written — there is no enrollment check in the actual implementation — and the entire assignment-materials-upload feature has no code to review at all.

EXACT FLOW: dotnet build fails at both AssessmentService.cs and AssignmentService.cs.

RECOMMENDED FIX: Fix GetAssessmentsBySectionIdAsync to match the interface (accept CallerContext, wrap in ServiceResult, and add a real enrollment/staff check using AccessGuard). Implement UploadMaterialAsync/DeleteMaterialAsync with a section-staff ownership check via AccessGuard.IsSectionStaffAsync, mirroring the pattern already used correctly in SubmissionService/AssessmentResultService.
PRIORITY: Fix immediately — blocks the entire build, and is a prerequisite for every ownership-check claim made about Assessments/Assignments elsewhere in this report.
```

```
ISSUE: Repository does not compile — three references to AuditEventType members that don't exist
SEVERITY: Critical
FILES INVOLVED:
- Middleware/ResourceAccessAuditMiddleware.cs:45 (AuditEventType.ResourceAccessDenied)
- Services/AuthService.cs:89 (AuditEventType.LoginBlockedAccountLocked), :138 (AuditEventType.AccountLocked)
- Models/Enums/AuditEventType.cs (current member list has none of the three)

CURRENT BEHAVIOR: AuditEventType currently defines LoginSucceeded, LoginFailed, Logout, LogoutFailed, PasswordChanged, PasswordChangeFailed, RefreshFailed, RefreshTokenIssued, RefreshTokenRevoked, RefreshTokenReuseDetected, RateLimitExceeded, AuthorizationDenied, plus the User/Academic/Enrollment/Assessment/Announcement groups. It has no ResourceAccessDenied, no AccountLocked, and no LoginBlockedAccountLocked — yet all three are referenced by name in live code.

WHY IT IS A PROBLEM: Three separate CS0117 ("does not contain a definition for ...") compile errors. This also explains why ResourceAccessAuditMiddleware — which is fully implemented and has a doc comment explaining exactly where it needs to be registered — was never actually wired into Program.cs (see High-severity finding in Section D): it likely has never successfully compiled even once, so nobody has been able to register and test it.

EXACT FLOW: Any build resolves these three symbols and fails immediately.

RECOMMENDED FIX: Add AccountLocked, LoginBlockedAccountLocked, and ResourceAccessDenied to AuditEventType (grouped with the existing Authentication & Security entries). Then, once it compiles, register app.UseMiddleware<ResourceAccessAuditMiddleware>() in Program.cs immediately after app.UseAuthorization() (it is currently never registered — see Section E).
PRIORITY: Fix immediately — blocks the entire build.
```

```
ISSUE: PeopleController has no authentication — anonymous CRUD on every person's PII
SEVERITY: Critical
FILES INVOLVED: Controllers/PeopleController.cs (lines 9-93, all actions), Services/PersonService.cs (all methods), Program.cs (no global fallback authorization policy configured)

CURRENT BEHAVIOR: PeopleController's class-level [Authorize(Roles = "Admin")] is commented out, and no individual action carries its own [Authorize]. ASP.NET Core treats an endpoint with no [Authorize] attribute as anonymous by default. Program.cs calls builder.Services.AddAuthorization() with no fallback/default policy, so there is no global backstop either. PersonService.GetPersonByIdAsync/UpdatePersonAsync/CreatePersonAsync/DeletePersonAsync take a bare int id with no CallerContext, no GetCaller() call, and no AccessGuard usage anywhere in the file.

WHY IT IS A PROBLEM: GET /api/people/{id} returns any person's full PII (name, birth date, phone, personal email, nationality, country, city, address) to anyone with network access, no token required. PUT overwrites it. DELETE removes the record (and a caught DbUpdateException on records with dependents lets an anonymous caller enumerate which IDs have linked accounts). POST creates arbitrary person records. GET (list) paginates through the entire table. This is not a scoped IDOR — it's full anonymous CRUD on the PII of every person in the system, including instructors and admins, and it doesn't require ever obtaining a JWT.

EXACT FLOW: Anonymous HTTP client (curl/Postman, no Authorization header) -> PeopleController action (no [Authorize], defaults to anonymous) -> PersonService method -> raw EF Core query/update keyed only on the client-supplied id, no ownership or role check anywhere in the chain.

RECOMMENDED FIX: Restore [Authorize] — at minimum [Authorize(Roles = "Admin")] on Create/Update/Delete/List, and a self-or-admin check (via GetCaller() + a Person-level equivalent of AccessGuard.IsSelfAsync, since that helper currently only covers Student) on GetPersonById/UpdatePerson so a person can still view/edit their own base record. Add options.FallbackPolicy = new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build(); in Program.cs as defense-in-depth so any future controller added without an explicit [Authorize] fails closed instead of open.
PRIORITY: Fix immediately — this is an active, trivially exploitable data exposure in the code as checked out, not a theoretical risk.
```

```
ISSUE: Announcement reads and writes have zero scope enforcement
SEVERITY: Critical
FILES INVOLVED: Services/AnnouncementService.cs, Interfaces/IAnnouncementService.cs, Controllers/AnnouncementsController.cs, Models/Enums/AnnouncementScope.cs

CURRENT BEHAVIOR: Announcement rows carry an AudienceScope (All/Department/Section) plus optional SectionID/DepartmentID, but AnnouncementService.GetAnnouncementsAsync/GetAnnouncementByIdAsync run a completely unfiltered query (_context.Announcements.AsNoTracking().Select(ProjectToDto).ToListAsync()) with no CallerContext parameter anywhere on the interface. AnnouncementController.GetAnnouncements requires only [Authorize] (any authenticated role, no restriction).

WHY IT IS A PROBLEM: A Department- or Section-scoped announcement (e.g. an internal notice to one department, or "class canceled" for one section) is visible to every authenticated user in the system regardless of department/section affiliation. The AudienceScope field is purely decorative — it filters nothing. Symmetrically, CreateAnnouncementAsync/UpdateAnnouncementAsync accept any SectionID/DepartmentID/AudienceScope combination with no check that the poster (an Instructor/DepartmentHead) actually belongs to that department or staffs that section — only a role check gates the write.

EXACT FLOW: A DepartmentHead in Department A posts an announcement scoped to Department A -> a student enrolled only in Department B calls GET /api/announcements (their normal notifications feed) -> AnnouncementService returns the full unfiltered list, including Department A's announcement -> the student sees it.

RECOMMENDED FIX: Add a CallerContext parameter to the read methods and filter server-side: AudienceScope.All -> everyone; .Department -> caller's own Student/Instructor DepartmentID must match, or caller.IsAdmin; .Section -> caller must be enrolled in or staffing that section, or caller.IsAdmin. On create/update, validate the poster's own department/section affiliation against the scope they're posting into, mirroring the AccessGuard pattern already used correctly in CalendarService/GradingService.
PRIORITY: Fix immediately alongside the PeopleController issue — same class of problem (a real, reachable data-scope leak with no mitigating control anywhere in the stack).
```

```
ISSUE: Deleting an Assessment or Assignment silently cascade-deletes student submissions and files
SEVERITY: Critical
FILES INVOLVED: Data/TAUPortalDbContext.cs (Assessment->Assignment, Assignment->StudentSubmission, StudentSubmission->SubmissionFile all configured Cascade), Services/AssessmentService.cs (DeleteAssessmentAsync), Services/AssignmentService.cs (DeleteAssignmentAsync)

CURRENT BEHAVIOR: The chain Assessment -> Assignment -> StudentSubmission -> SubmissionFile is Cascade all the way down. DeleteAssessmentAsync/DeleteAssignmentAsync both wrap SaveChangesAsync in a try/catch(DbUpdateException) whose comment explicitly says "cannot delete because related records still reference it" — the developer believed the delete would be blocked. It isn't blocked; it silently succeeds. (Contrast: Enrollment->StudentSubmission is correctly Restrict, so submissions are protected via that path but not via the Assessment/Assignment path — the same data is protected on one side and unprotected on the other.)

WHY IT IS A PROBLEM: An instructor deleting an assignment-type Assessment that already has real student submissions destroys every StudentSubmission and every SubmissionFile (including uploaded file references) for it, with no confirmation step, no error, and a 200 OK response that gives no indication anything was lost.

EXACT FLOW: DELETE /api/assessments/{id} on an assessment with existing submissions -> AssessmentService.DeleteAssessmentAsync removes the entity -> Postgres cascades through Assignment -> StudentSubmission -> SubmissionFile -> SaveChangesAsync returns success, no exception -> controller returns 200 OK with the deleted assessment's own DTO.

RECOMMENDED FIX: Change StudentSubmission->Assignment (and ideally AssessmentResult->Assessment) to Restrict, and have the delete services explicitly check for and reject deletion when submissions/results exist (a clear Conflict with a count), or implement soft-delete/archival once real submissions exist.
PRIORITY: Fix immediately — live, reachable data-loss path with a false sense of safety from a non-functioning catch block.
```

```
ISSUE: Any Instructor/DepartmentHead can create, edit, or delete any section's exams and assignments
SEVERITY: Critical
FILES INVOLVED: Controllers/AssessmentsController.cs, Services/AssessmentService.cs, Interfaces/IAssessmentService.cs, Controllers/AssignmentsController.cs, Services/AssignmentService.cs, Interfaces/IAssignmentService.cs

CURRENT BEHAVIOR: CreateAssessmentAsync/UpdateAssessmentAsync/DeleteAssessmentAsync/GetAssessmentDetailsAsync and the assignment equivalents take no CallerContext at either the interface or controller level and perform no AccessGuard.IsSectionStaffAsync (or equivalent) check anywhere. Only the coarse role attribute ([Authorize(Roles="Instructor, DepartmentHead, Admin")]) gates them.

WHY IT IS A PROBLEM: Any Instructor/DepartmentHead — regardless of whether they staff that section — can create, edit, or delete exam/assignment definitions (weights, deadlines, late-submission policy) for a section they have no relationship to, purely by knowing/guessing IDs. Any authenticated Student can view any assignment's full details (including direct file-download URLs) for a section they aren't enrolled in.

EXACT FLOW: Instructor A (staffs Section 5 only) sends PUT /api/assessments/{idBelongingToSection99} with a changed Weight/Title -> controller has no ownership check -> AssessmentService.UpdateAssessmentAsync loads and saves the change by ID alone. Section 99's real instructor never consented.

RECOMMENDED FIX: Resolve sectionId for the target assessment/assignment via the existing AccessGuard.GetAssessmentSectionIdAsync/GetAssignmentSectionIdAsync helpers, and require caller.IsAdmin || AccessGuard.IsSectionStaffAsync(...) before any mutation — the exact pattern already used correctly in GradingService/AssessmentResultService/SubmissionService. Add an enrollment check to the Student-facing GET paths.
PRIORITY: Fix immediately after the compile errors — this is a pattern-consistency fix once the interfaces compile, since the correct design already exists elsewhere in the same codebase.
```

```
ISSUE: Any Instructor/DepartmentHead account can dump every enrollment record in the university
SEVERITY: Critical
FILES INVOLVED: Controllers/EnrollmentController.cs, Services/EnrollmentService.cs (GetEnrollmentsAsync), Interfaces/IEnrollmentService.cs

CURRENT BEHAVIOR: GET /api/enrollments is [Authorize(Roles = "Admin,Instructor,DepartmentHead")] and calls EnrollmentService.GetEnrollmentsAsync(page, pageSize, ct), which takes no CallerContext and applies no section/department filter — it simply pages through every Enrollment in the database ordered by ID.

WHY IT IS A PROBLEM: Any authenticated Instructor — including one teaching a single, unrelated section — can enumerate every enrollment in the university: every student's name, section, course, status, and attempt number, across every department, just by paging the endpoint with a large page size.

EXACT FLOW: Instructor logs in -> GET /api/enrollments?page=1&pageSize=5000 with their own valid JWT -> role check passes (they hold the Instructor role) -> the full, unfiltered table is returned.

RECOMMENDED FIX: Restrict this endpoint to Admin only, or add a CallerContext and filter to sections the caller staffs unless caller.IsAdmin.
PRIORITY: Fix immediately — no attacker sophistication required, just a valid Instructor login.
```

```
ISSUE: Prerequisite enrollment blocking is permanently broken — no course with a prerequisite can ever be enrolled into
SEVERITY: Critical
FILES INVOLVED: Services/EnrollmentService.cs (CreateEnrollmentForSelfAsync), Services/GradingService.cs (SubmitLetterGradeAsync), Models/Enums/EnrollmentStatus.cs

CURRENT BEHAVIOR: Prerequisite checking filters the student's own enrollments by Status == EnrollmentStatus.Complete. Nothing anywhere in the backend (confirmed by repo-wide grep) ever sets an Enrollment's Status to Complete — the only transition implemented anywhere is Enrolled -> Withdrawn. SubmitLetterGradeAsync, the endpoint that records a final grade, writes only to the separate SectionGrade table and never touches Enrollment.Status.

WHY IT IS A PROBLEM: Any course that has one or more CoursePre rows becomes permanently unenrollable by any student, because the "completed courses" set the prerequisite check compares against can never be non-empty. This is a functional-correctness bug that silently defeats the entire prerequisites feature, not merely leaves it unenforced.

EXACT FLOW: Student attempts to enroll in a section whose course has a prerequisite -> requiredCourseIds.Count > 0 -> completedCourseIds query always returns empty -> enrollment is always rejected with "You have not completed all prerequisite courses," regardless of the student's actual history.

RECOMMENDED FIX: Wire SubmitLetterGradeAsync (or a dedicated "finalize section" step) to transition Enrollment.Status to Complete once a passing final grade is recorded, and check the recorded grade/points (not just status) so a failed prerequisite doesn't satisfy the requirement.
PRIORITY: High-urgency functional bug — fix alongside the other Critical items since it defeats an entire advertised feature end-to-end.
```

```
ISSUE: Students have no way to view their own grades anywhere in the system
SEVERITY: Critical
FILES INVOLVED: Controllers/GradingController.cs (class-level [Authorize(Roles = "Instructor, DepartmentHead, Admin")]), Dtos/Enrollment/EnrollmentDto.cs (no grade fields)

CURRENT BEHAVIOR: Every action in GradingController excludes the Student role. The only DTO a student can retrieve about their own enrollment (EnrollmentDto, via GetEnrollmentsByStudentAsync/GetEnrollmentById) carries no LetterGrade, no SectionGrade reference, and no computed score field at all.

WHY IT IS A PROBLEM: There is no code path anywhere in the reviewed backend by which a student can see either their weighted assessment score or their final letter grade. Grade viewing by the student is a core, expected LMS feature and it is architecturally absent, not merely insecure.

EXACT FLOW: Student calls GET /api/enrollments/{id}/final-reference or any GradingController action -> [Authorize(Roles="Instructor, DepartmentHead, Admin")] returns 403 before any service code runs, for every action.

RECOMMENDED FIX: Add a student-accessible read path — either loosen GradingController per-action with an AccessGuard.OwnsEnrollmentAsync check guarding the returned data, or add LetterGrade/score fields to a student-facing DTO backed by a new, properly-scoped read method.
PRIORITY: High-urgency product gap — should be triaged alongside the security-critical items since it's a missing core feature, not an edge case.
```

```
ISSUE: SidebarT.jsx crashes on every click for every Instructor user
SEVERITY: Critical
FILES INVOLVED: src/App.jsx (renders <SidebarT setActivePage={handleSetActivePage} />), src/components/SidebarT.jsx (declared as function SidebarT({ activeSection, setActiveSection }))

CURRENT BEHAVIOR: App.jsx passes a setActivePage prop; SidebarT.jsx destructures activeSection/setActiveSection instead — it never receives either, so every nav link's onClick calls the undefined setActiveSection.

WHY IT IS A PROBLEM: Clicking any of SidebarT's four links (Assignments/Grades/Students/Materials) throws "setActiveSection is not a function" on every teacher-role page — the entire Instructor sidebar is non-functional.

RECOMMENDED FIX: Decide what SidebarT is actually for. If it's the course-detail sub-nav (matching SidebarC's role), only render it inside CourseDetailsT with activeSection/setActiveSection wired the way SidebarC is. Build (or restore) a real SidebarMainT for the rest of the teacher routes, mirroring SidebarMainC.
PRIORITY: Fix immediately — guaranteed runtime crash on a core, always-visible piece of UI for an entire role.
```

```
ISSUE: Switch-statement fallthrough silently misroutes navigation to an arbitrary Coordinator page
SEVERITY: Critical
FILES INVOLVED: src/App.jsx (handleSetActivePage, ~lines 89-123)

CURRENT BEHAVIOR: The switch(pageName) statement's default: navigate('/dashboard'); case has no break and is positioned before all seven Coordinator case labels. Any unmatched pageName falls into default, navigates to /dashboard, then — with no break — falls straight through into the first Coordinator case's body, immediately overwriting that navigation.

WHY IT IS A PROBLEM: Any unmatched or mistyped page-name id silently routes to /coordinator/change-password instead of /dashboard. This is already demonstrably triggered: Sidebar.jsx calls setActivePage('grades') (no such case exists) and TopbarC.jsx calls setActivePage('NotificationsT') (also no such case) — both fall through today.

RECOMMENDED FIX: Add a break; after the default case and move default to the end of the switch. More durably, delete this indirection layer entirely and have each component call react-router's useNavigate() directly, since it's already available everywhere this pattern is used.
PRIORITY: Fix immediately — silently breaks in-app navigation for any current or future typo/missing case, and is already firing on real, existing call sites.
```

```
ISSUE: RegistrationPage.jsx (the enrollment feature) is entirely client-side mock data with no backend connection
SEVERITY: Critical
FILES INVOLVED: src/pages/RegistrationPage.jsx (rendered via src/registration.jsx)

CURRENT BEHAVIOR: The entire course-registration/enrollment feature — catalog lookup, prerequisite checks, capacity checks, credit-limit checks, schedule-conflict detection — runs against a hardcoded in-memory courseDatabase (4 fake courses) and a hardcoded studentCompletedCourses array. There is no fetch/apiFetch call anywhere in the file. The UI displays a literal QA hint to end users: "Available test codes: CENG213 (Valid), MATH120 (Conflict & Full)...".

WHY IT IS A PROBLEM: If this page is reachable by real students (it's linked from Sidebar.jsx as a new-tab link to /registration.html), any "enrollment" performed here is a pure client-side simulation with zero connection to the real backend — nothing persists, and a visible test-code hint ships to end users.

RECOMMENDED FIX: Wire this page to the real EnrollmentController/SectionController endpoints (the backend equivalents already exist and are correctly implemented per Section C), or, if the real enrollment flow already lives at EnrollmentPage.jsx (it does — see Section C), retire this page/route entirely to avoid two competing, inconsistent enrollment UIs.
PRIORITY: Fix immediately if this page is live in the current deployment — verify reachability first (see Section F).
```

---

## C. Frontend ↔ backend integration audit

```
FEATURE: Login / token issuance
Frontend: pages/Login.jsx -> POST /api/auth/login (relative URL, correct), saveTokens(data) on success.
Backend: AuthController.Login (anonymous) -> AuthService.LoginAsync -> issues JWT (20 min TTL) + refresh token (1 day TTL, hashed).
STATUS: Working
PROBLEMS: Login response for a locked account returns a distinguishable 403 + a message confirming the account exists and is locked — a username-enumeration side channel (see Section D).
RECOMMENDED ARCHITECTURE: Normalize the locked-account response to the same generic 400 used for "wrong username or password"; communicate lockout to the real owner via a side channel (email) instead of the login response itself.
```

```
FEATURE: Token refresh (401 handling)
Frontend: utils/api.js's apiFetch — dedupes concurrent 401s via a module-level refreshPromise, correctly verified to be a genuine single shared promise, not one-per-caller.
Backend: AuthController.Refresh -> AuthService.RefreshAsync -> correct rotation + reuse-detection.
STATUS: Working, with one gap
PROBLEMS: RefreshAsync never checks the user's LockedUntil — a locked account's existing refresh token keeps minting fresh access tokens indefinitely (see Section D, High). No concurrency token on RefreshToken means two truly simultaneous refresh calls on the same token can both succeed, forking the session chain in two (Section D).
RECOMMENDED ARCHITECTURE: Add the LockedUntil check to RefreshAsync (mirroring LoginAsync) and revoke all refresh tokens the moment an account transitions into locked state. Add a concurrency token (RowVersion or Postgres xmin) to RefreshToken and treat a losing concurrent writer as a failed/reused refresh.
```

```
FEATURE: Logout
Frontend: Only Topbar.jsx (student) calls clearTokens() + POST /api/auth/logout. TopbarT.jsx (instructor) and TopbarC.jsx (coordinator) only navigate to the login page — no token clearing, no server-side revocation call.
Backend: AuthController.Logout -> AuthService.LogoutAsync -> revokes the single presented refresh token, idempotent, correctly scoped.
STATUS: Partially working / Inconsistent
PROBLEMS: For two of three roles, "Log Out" is purely a client-side route change — accessToken/refreshToken remain valid in localStorage and the refresh token is never revoked server-side. Anyone with access to that browser/profile afterward is still treated as authenticated.
RECOMMENDED ARCHITECTURE: Extract the student Topbar's logout logic into one shared useLogout() hook/util and call it identically from all three Topbar variants.
```

```
FEATURE: Change password
Frontend: THREE independent implementations — pages/ChangePasswordPage.jsx (student), tePages/ChangePasswordT.jsx (instructor), coPages/ChangePasswordPageC.jsx (coordinator).
Backend: AuthController.ChangePassword (authenticated, any role) -> AuthService.ChangePasswordAsync -> correctly derives the caller's own id from the JWT (no IDOR), validates via IPasswordValidator, revokes all refresh tokens on success.
STATUS: Broken for one role, Inconsistent for all three
PROBLEMS: coPages/ChangePasswordPageC.jsx never calls the backend at all — handleSubmit does client-side validation only, then shows "Password updated successfully!" with a code comment literally reading "// Success simulation." The coordinator's password is never actually changed. All three forms independently duplicate validation logic with a WEAKER client-side policy than the backend enforces (6 chars + digit + special char client-side vs. 8 chars + upper + lower + digit + special server-side), so a password that passes the form can still be rejected on submit. The backend also doesn't return fresh tokens after revoking the caller's own session, and none of the three frontend pages react to that — the user silently drifts into a stale-token state until their next 401.
RECOMMENDED ARCHITECTURE: Fix ChangePasswordPageC.jsx to actually call the backend (Critical, do first). Extract one shared ChangePasswordForm/validation module used by all three role pages, matching the backend's actual policy. Have the backend return a fresh token pair (or have the frontend proactively clear tokens and redirect with an explanatory message) right after a successful change.
```

```
FEATURE: Registration / Personal Info edit
Frontend: pages/RegistrationPage.jsx (see Critical issue above — it's actually a course-enrollment mock, not identity registration, and is disconnected from the authenticated SPA). pages/PersonalInfoPage.jsx correctly self-scopes via GET /api/students/me, but has no edit form or PUT call at all despite the backend supporting edits.
Backend: The plausible identity-creation chain — POST /api/people (currently unauthenticated, Critical above), POST /api/users (Admin-only), POST /api/students (Admin-only, and currently broken — see below) — is never called from any frontend flow that was found.
STATUS: Broken
PROBLEMS: No frontend flow anywhere creates a Person/User/Student. The one page named "Registration" does course enrollment instead, with fake data. "Personal Info edit" doesn't exist as a feature — only a read-only view.
RECOMMENDED ARCHITECTURE: If self-service account registration is intended, build a real flow: PersonCreateDto form -> POST /api/people (once authorized correctly) -> admin/automated step to create the User + Student/Instructor record. Build a real edit form on PersonalInfoPage.jsx that PUTs to /api/people/{id} using the caller's own PersonID from the JWT, with the backend additionally checking caller.PersonId == id (or admin) rather than trusting the route id alone even once authorization is restored.
```

```
FEATURE: Student creation (admin)
Frontend: N/A (no admin UI for this was found in the audited files).
Backend: StudentsController.CreateStudent -> StudentService.CreateStudentAsync builds a new Student without ever setting the required, NOT-NULL, unique StudentNumber field. The generation machinery that exists for exactly this (StudentNumberSequenceService, StudentNumberHelper) is never called anywhere, and StudentNumberSequenceService isn't even registered in Program.cs's DI container.
STATUS: Broken
PROBLEMS: Every attempt to create a Student either fails to compile (StudentNumber is a C# required member) or, if that were bypassed, fails at the database's NOT NULL constraint — surfaced to the admin as a generic "data conflict" with no indication of the real cause.
RECOMMENDED ARCHITECTURE: Wire StudentNumberSequenceService + StudentNumberHelper into CreateStudentAsync (get the next per-year sequence, generate the check-digited number, assign it before save), and register StudentNumberSequenceService in Program.cs.
```

```
FEATURE: Academic Record / transcript view
Frontend: pages/AcademicRecordPage.jsx — 100% hardcoded mock transcript data, no apiFetch call anywhere in the file.
Backend: No transcript/GPA endpoint was identified in the audited scope; separately confirmed that GPA computation itself is dead code (see below), so even a wired-up call would currently have nothing real to return.
STATUS: Broken (not wired)
PROBLEMS: Every student sees an identical fabricated transcript regardless of real enrollment/grade history.
RECOMMENDED ARCHITECTURE: Build a real transcript/GPA endpoint (student-self-scoped, following the JWT-personId pattern already used correctly by GET /api/students/me) once GPA computation itself is implemented (see Section F), then wire this page to it.
```

```
FEATURE: Profile view (student / instructor / department-head variants)
Frontend: pages/ProfilePage.jsx (student) and tePages/ProfilePageT.jsx (instructor) both correctly use useAuth() and only read fields that genuinely exist on their respective DTOs — these two are correctly wired. coPages/ProfilePageC.jsx (department-head) does NOT use useAuth() at all — it's fully hardcoded placeholder content, including joke text ("Prof. Dr. Saul Goodman", "Skibidi Engineering").
Backend: GET /api/students/me (student), GET /api/instructors/me (instructor and department-head — same endpoint) — both correctly self-scoped via the JWT's PersonID claim, no IDOR.
STATUS: Working (student, instructor) / Broken (department-head)
PROBLEMS: A department head sees fabricated data despite the real data being one useAuth() call away — very plausibly because AuthContext.jsx's ME_ENDPOINT_BY_ROLE map has no 'coordinator' entry at all (see TopbarC finding below), so useAuth() may structurally return null for that role today. InstructorDetailsDto also lacks the fields (Office, Office Hours, Research Interests) that ProfilePageC's UI implies exist.
RECOMMENDED ARCHITECTURE: Wire ProfilePageC.jsx to useAuth() like ProfilePageT.jsx. Confirm/fix the role-to-endpoint mapping in AuthContext first. Either add the missing Instructor fields backend-side or trim the UI to what the DTO actually provides.
```

```
FEATURE: Student Management (department head / coordinator)
Frontend: coPages/StudentManagementC.jsx — fully hardcoded DEPARTMENT_STUDENTS array (4 fake students), no apiFetch usage anywhere.
Backend: GET /api/instructors/me/managed-department/students already exists, is correctly [Authorize(Roles = "DepartmentHead")], and is correctly department-scoped (ResolveManagedDepartmentIdAsync).
STATUS: Broken (frontend not wired) / Working (backend)
PROBLEMS: A real, properly-secured backend feature sits completely unused; the admin tool shows fake data to real department heads.
RECOMMENDED ARCHITECTURE: Wire StudentManagementC.jsx to the existing endpoint.
```

```
FEATURE: Enrollment (self-service)
Frontend: pages/EnrollmentPage.jsx — correctly calls GET /api/students/me, GET /api/enrollments/by-student/{studentId}, GET /api/courses, GET /api/sections/by-course/{courseId}, POST /api/enrollments, PUT /api/enrollments/{id}/withdraw.
Backend: EnrollmentController -> EnrollmentService.CreateEnrollmentForSelfAsync / WithdrawEnrollmentForSelfAsync — correctly ownership-scoped throughout.
STATUS: Partially working
PROBLEMS: Capacity check is a TOCTOU race (two students can both pass a "one seat left" check and both enroll, oversubscribing the section — Section E). The prerequisite check can never be satisfied by any student (Critical issue above) — any course with a prerequisite is permanently unenrollable. Duplicate-enrollment and duplicate-attempt races ARE correctly handled by a DB unique index.
RECOMMENDED ARCHITECTURE: Fix the Complete-status wiring first (it defeats an entire feature). Add transactional/locking protection around the capacity check.
```

```
FEATURE: Gradebook (instructor entering grades)
Frontend: tePages/CourseDetailsT.jsx -> components/Courses/GradebookView.jsx, and coPages/CourseDetailsC.jsx -> components/CoCourses/GradebookViewC.jsx. Neither variant makes any network call — both hold hardcoded 3-row mock arrays; "Submit Grade" writes to local state and shows a plain alert().
Backend: GradingController (POST/GET .../results, POST .../section-grade, GET .../final-reference) -> AssessmentResultService/GradingService, both correctly ownership-checked via AccessGuard.IsSectionStaffAsync.
STATUS: Broken
PROBLEMS: The backend is sound but entirely unreachable from the real product UI in both role variants. Even once wired, SectionGrade.LetterGrade isn't validated against the section's department GradeSystem, and the weighted-score reference can become permanently uncomputable if an assessment's weights don't sum to exactly 1.0, with no diagnostic surfaced to the instructor.
RECOMMENDED ARCHITECTURE: Wire GradebookView/GradebookViewC to the real endpoints — ideally as one component parameterized by role rather than two independently hand-maintained copies (they were already found to have drifted mock data between them). Add department-GradeSystem-aware letter-grade validation server-side.
```

```
FEATURE: Grade viewing (student)
Frontend: No component calls a grade-related endpoint as a student anywhere in the audited scope.
Backend: GradingController excludes the Student role entirely (Critical issue above).
STATUS: Broken / not implemented
PROBLEMS: See the Critical issue above — this is architecturally absent, not just insecure.
RECOMMENDED ARCHITECTURE: See Critical issue above.
```

```
FEATURE: Assignment creation (authoring)
Frontend: No component in the audited scope calls POST /api/assignments or POST /api/assessments — this authoring workflow was not found anywhere in the reviewed frontend (UNVERIFIED whether it exists elsewhere in the app outside the audited file list).
Backend: AssignmentsController.CreateAssignment / AssessmentsController.CreateAssessment -> no section-ownership check at all (Critical issue above).
STATUS: Broken (backend authorization gap); frontend authoring UI UNVERIFIED
PROBLEMS: See Critical issue above.
RECOMMENDED ARCHITECTURE: See Critical issue above.
```

```
FEATURE: Assignment submission
Frontend: pages/AssignmentDetailsPage.jsx -> GET /api/assignments/{id}, GET/POST .../submissions/{enrollmentId}, and a DELETE call with no matching backend route at all.
Backend: SubmissionsController -> SubmissionService.SubmitAsync/GetForStudentAsync, both correctly ownership-checked.
STATUS: Partially working
PROBLEMS: Submit/view are correctly authorized. "Remove submission" always fails (404) — no DELETE action exists in SubmissionsController. GET /api/assignments/{id} (loaded first on this page) has no enrollment check, so a student not enrolled in the section can still view its description/deadline/materials. Uploaded files have no server-side type/size validation (the frontend claims a 100MB limit that the backend never enforces). Served files are reachable unauthenticated once the URL is known — see Section E.
RECOMMENDED ARCHITECTURE: Add the missing DELETE route with an ownership check; add an enrollment check to GetAssignmentByIdAsync; add file validation; route file downloads through an authenticated action instead of static-file serving.
```

```
FEATURE: Materials upload/view (course & assignment materials)
Frontend: components/Courses/MaterialsView.jsx (instructor) and components/CoCourses/MaterialsViewC.jsx (coordinator) — both entirely local-state mocks with zero network calls, and structurally different UIs from each other (not even a copy-paste drift — two independently designed mock UIs for the same feature).
Backend: AssignmentsController.UploadMaterial/DeleteMaterial exist at the controller/interface level but have no implementation at all (build-breaking, Critical above). There is no backend surface whatsoever for course-level CourseMaterial (the entity is fully modeled and wired into the DbContext, but no controller/service ever references it).
STATUS: Broken
PROBLEMS: This is the least-implemented feature in the app — mock UI sitting on a backend foundation that, even if wired up, doesn't compile for the assignment-materials half, and doesn't exist at all for the course-materials half.
RECOMMENDED ARCHITECTURE: Decide product intent (assignment-scoped materials, course-scoped materials, or both) before investing further; implement the missing service methods with AccessGuard.IsSectionStaffAsync gating for writes and enrollment/staff gating for reads.
```

```
FEATURE: Section staff management (coordinator)
Frontend: coPages/SectionManagementC.jsx — entirely hardcoded mock data; "Save All Changes to Server" runs a fake setTimeout + alert(), with a code comment confirming it was never wired up ("// Future API Call Example...").
Backend: SectionController.AddStaff/RemoveStaff -> SectionService.AddStaffAsync/RemoveStaffAsync — Admin-only, fully and correctly implemented (duplicate-assignment check, "can't remove the only instructor" guard, DB unique index backstop).
STATUS: Broken (frontend) / Working (backend)
PROBLEMS: The one case in this audit where the backend is fully correct and the frontend is 100% disconnected mock — a coordinator believes changes were saved; a page refresh silently discards them.
RECOMMENDED ARCHITECTURE: Wire the save/assign/remove handlers to the real SectionController endpoints, replacing the mock arrays with real data fetches.
```

```
FEATURE: My Courses (student dashboard course list)
Frontend: components/Sidebar.jsx hardcodes a 2-item "Example 1 / Example 2" course submenu instead of using real data. pages/DashboardPage.jsx correctly fetches real courses and has proper loading/error/empty states, but clicking any real course card navigates to pages/Example1Page.jsx, which never receives the clicked course's data and renders a fully hardcoded 14-week calendar/announcements/events regardless of which course was clicked. pages/MyCoursesPage.jsx separately calls GET /api/courses and treats each item as if it carries enrollmentId/sectionID — fields that plausibly belong to an enrollment list, not a course catalog (UNVERIFIED — CourseController wasn't in this audit's scope).
Backend: /api/courses exists (UNVERIFIED exact shape); the real per-student data source appears to be /api/enrollments/by-student/{studentId}, which EnrollmentPage.jsx already uses correctly.
STATUS: Broken
PROBLEMS: The primary "view my course" flow for every student — the single most-used feature in a student portal — lands on a static scaffold page with fabricated content ("The website is in maintenance... Frontend Team") regardless of which real course was clicked.
RECOMMENDED ARCHITECTURE: Build a real course-detail page for students (parallel to CourseDetailsT/CourseDetailsC) that receives and renders the actually-selected course's data; remove Example1Page from the live route table. Point MyCoursesPage at the enrollments endpoint, matching EnrollmentPage's already-correct pattern.
```

```
FEATURE: Notifications / Announcements
Frontend: FOUR near-identical components. pages/NotificationsPage.jsx (plural, student) is the only one wired to real data (useAnnouncements() -> GET /api/announcements) and is correctly routed. pages/NotificationPage.jsx (singular) is dead code, never imported anywhere. tePages/NotificationsPageT.jsx (instructor) is imported in App.jsx but has NO route rendering it anywhere — instructors have no working notifications page at all. coPages/NotificationsPageC.jsx (coordinator) is routed but shows only static hardcoded fake content.
Backend: There is no Notification entity/controller/service anywhere in the backend — "notifications" is entirely the Announcement feature under a different name on the frontend. GET /api/announcements itself has the Critical unscoped-read issue described in Section B.
STATUS: Broken / Inconsistent across roles
PROBLEMS: Genuine dead code (NotificationPage.jsx) sitting one letter away from the real one (naming-collision risk); a full role (Instructor) has no reachable notifications UI; the Coordinator variant never reflects real data; and the one functional page inherits the department/section announcement-scope leak.
RECOMMENDED ARCHITECTURE: Delete the dead singular NotificationPage.jsx. Fix the Announcement scoping issue first (Section B), then add the missing route for NotificationsPageT and wire NotificationsPageC to the same useAnnouncements() hook the student page already uses correctly.
```

```
FEATURE: Calendar
Frontend: pages/CalendarPage.jsx / utils/useUpcomingEvents.js -> GET /api/students/{studentId}/calendar.
Backend: CalendarController -> CalendarService.GetStudentCalendarAsync — explicitly checks caller.IsAdmin || AccessGuard.IsSelfAsync(...) || AccessGuard.TeachesStudentAsync(...) before returning data, with an inline comment explaining exactly why (studentId comes from the route, so without this check anyone signed in could read anyone's timetable).
STATUS: Working
PROBLEMS: None found — this is the one feature in the entire audit where ownership scoping was done correctly, documented, and verified end to end.
RECOMMENDED ARCHITECTURE: None needed; use this service as the reference pattern when fixing the ownership gaps found elsewhere (Assessments, Assignments, Enrollment-list, People, Announcements).
```

```
FEATURE: Advisor info
Frontend: pages/AdvisorPage.jsx — a single hardcoded advisor object with fabricated data (including an implausible "01:00 AM - 01:01 AM" office-hours range), no fetch call.
Backend: No advisor-specific endpoint identified in the audited scope; the underlying data (an assigned Instructor per Student, if the product intends one) would presumably come from InstructorsController/PeopleController, out of this audit's scope.
STATUS: Broken (not wired)
PROBLEMS: Every student sees the same fake advisor with fabricated personal contact info.
RECOMMENDED ARCHITECTURE: Identify or build the real "my advisor" endpoint and wire this page to it, with loading/error/empty states matching DashboardPage.jsx's pattern.
```

---

## D. Authentication and session management analysis

### 1. What's already good

- **Refresh token generation**: `RandomNumberGenerator.GetBytes(64)` — 512 bits of CSPRNG entropy, Base64-encoded. No issue.
- **Hashing at rest**: unsalted SHA-256 of the token (`RefreshToken.TokenHash`, unique-indexed). Acceptable specifically because the input is itself a 512-bit random value, not a low-entropy secret — brute-forcing/rainbow-tabling it is infeasible regardless of salt.
- **Rotation**: every successful refresh generates a new token, marks the old row `RevokedAt`, links the chain via `ReplacedByToken`, and inserts the new row — all in one `SaveChangesAsync`. Correct in the single-request case.
- **Reuse detection**: presenting an already-revoked token correctly triggers `RevokeAllRefreshTokensAsync` for that user, nuking the entire chain — textbook behavior.
- **Account lockout self-heals** without a background job (checked and cleared inline on the next login attempt after `LockedUntil` has passed).
- **Rate limiting** partitions correctly by both `(ip, username)` and `ip` alone for login, with separate policies for change-password and refresh.
- **`ChangePasswordAsync` revokes all refresh tokens** on a successful password change — the security-conscious choice (kills every other session, including ones an attacker may still hold).
- **CORS** is locked to a single explicit origin, not `AllowAnyOrigin`.
- **Password policy** is real and enforced server-side (8–128 chars, upper+lower+digit+special, no whitespace).
- **`AuthController`'s `ChangePassword`/`Logout`** correctly derive the acting user's ID from the JWT claim rather than trusting any client-supplied ID — no IDOR there.

### 2. What's dangerous or incomplete

- **Three compile errors touch this subsystem directly** (Section B) — `UserService`'s missing admin-unlock methods and the two missing `AuditEventType` members used by `AuthService`/`ResourceAccessAuditMiddleware`. Until these are fixed, none of the lockout or resource-access-audit code has ever actually run.
- **`RefreshAsync` never checks `LockedUntil`.** A user (or an attacker holding a stolen refresh token) with a valid pre-lock refresh token can keep calling `/api/auth/refresh` indefinitely after the account is locked, retaining full API access through a "locked" account. High severity — this defeats the purpose of the lockout feature for any session established before the lock.
- **No concurrency control on `RefreshToken` rotation.** Two truly simultaneous refresh calls presenting the same still-valid token can both pass the `RevokedAt == null` check and both commit, forking one input token into two independently-valid sessions. Medium severity, real under load or targeted abuse — add a concurrency token (`RowVersion` or Postgres `xmin`) and handle `DbUpdateConcurrencyException` by treating the losing request as a failed/reused refresh.
- **Both access and refresh tokens are stored in `localStorage`.** Readable by any JavaScript on the page's origin — a single XSS anywhere in this large app (not itself found in this audit, but not ruled out either) would hand an attacker both tokens: a 20-minute access token and a 1-day, still-bearer refresh token. The standard mitigation (httpOnly refresh cookie, memory-only access token) isn't used.
- **Username enumeration via the locked-account response.** `LoginAsync` correctly returns an identical generic message for "no such user" vs "wrong password," but a locked account gets a distinct HTTP 403 with a message confirming both that the account exists and that it's locked — a clear side channel.
- **The checked-in JWT signing key is an empty string** in `appsettings.json`, with no override in `appsettings.Development.json` and no fail-fast startup validation. If nothing outside the reviewed files supplies a real key, login throws on first use rather than failing loudly at startup. **UNVERIFIED** whether a real key is supplied via secrets/environment/production config not included in this review — but the checked-in baseline itself is unsafe and unvalidated.
- **No `UseForwardedHeaders` configured.** If this app sits behind any reverse proxy/load balancer (a common production topology), every IP-keyed rate limiter and every audit log's IP field collapses onto the proxy's own address — rate limits become shared across the entire user base, and per-user IP tracking in the audit log becomes useless. **UNVERIFIED**, deployment-dependent.
- **Admin-created accounts get a temporary password with no forced-change flow.** `CreateUserAsync` generates and returns a plaintext temp password but there's no `MustChangePassword` flag and no login-time gate forcing a change — the account can stay on an admin-known credential indefinitely.
- **`ResourceAccessAuditMiddleware` is fully implemented but never registered** in `Program.cs` (separately from its compile error) — once fixed, add `app.UseMiddleware<ResourceAccessAuditMiddleware>()` right after `app.UseAuthorization()`.
- **Logout only revokes the refresh token; the access token remains valid** for up to its full 20-minute TTL after logout (inherent to stateless JWTs — a defensible tradeoff at this TTL, but worth being explicit that it's real, especially combined with the `localStorage` exposure above).

### 3. Integrating session/device management

Given the existing rotation design, **no new entity is required.** Because rotation revokes the predecessor on every refresh, at any point in time there is exactly one *unrevoked, unexpired* `RefreshToken` row per active session per user — `WHERE UserID = X AND RevokedAt IS NULL AND ExpiresAt > now()` already gives a correct "list of active sessions" query today, and `LastUsedAt` already gives a free "last active" timestamp per session.

What's actually missing is metadata, not structure:
- Add `UserAgent` (string) and `IpAddress` (string) columns to `RefreshToken`, populated at issuance in both `LoginAsync` and the rotation path in `RefreshAsync` (re-populated on every rotation, since each rotation creates a new row).
- Optional but recommended: a stable `SessionId` (GUID) set once at login and copied forward unchanged through every rotation in the chain — makes "show this session's full rotation history" a cheap indexed lookup instead of walking `ReplacedByTokenID` backward, and gives a stable ID for a "revoke this session" UI action that survives the user's next silent refresh.
- New endpoints needed (none currently exist): `GET /api/auth/sessions` (list unrevoked/unexpired tokens for the caller, with the new metadata), `POST /api/auth/sessions/{id}/revoke` (single-session revoke), and a "revoke all except current" variant of the existing (currently `private`, unconditional) `RevokeAllRefreshTokensAsync`/`MarkAllRefreshTokensRevokedAsync` helpers.

### 4. Does the refresh-token design need changes?

No structural rewrite — the rotation/reuse-detection/hashing design is sound and should be kept as-is. The concrete changes needed are additive: the two new columns above, a concurrency token to close the race-condition gap, and the `LockedUntil` check added to `RefreshAsync`.

### 5. Recommended entity/relationship structure

```
RefreshToken
  ID (PK)
  UserID (FK -> User)
  TokenHash (unique)
  CreatedAt
  ExpiresAt
  LastUsedAt
  RevokedAt (nullable)
  ReplacedByTokenID (nullable, self-FK)
  UserAgent (string, new)
  IpAddress (string, new)
  SessionId (GUID, new, optional — same value across a whole rotation chain)
  RowVersion (byte[], new — concurrency token, or use Postgres xmin instead of adding a column)
```

No new table is needed for "sessions" themselves — a session *is* the live head of a `RefreshToken` rotation chain, and the query above already expresses that.

### 6. Recommended login → refresh → logout → revoke-session flow

1. **Login**: validate credentials (existing), check `LockedUntil` (existing), issue access token + refresh token, and now also capture `UserAgent`/`IpAddress` from the request onto the new `RefreshToken` row, along with a freshly generated `SessionId`.
2. **Refresh**: validate the presented token (existing checks), **additionally check the user's `LockedUntil`** (new), rotate under a concurrency-safe write (new), and copy the same `SessionId` forward onto the new row while re-populating `UserAgent`/`IpAddress` from the current request.
3. **List sessions**: `GET /api/auth/sessions` returns each caller's unrevoked, unexpired `RefreshToken` rows (one per `SessionId`), with `UserAgent`, last-used IP, and `LastUsedAt`, flagging which one is the caller's current session (match against the token used for the request, or `SessionId` if the client sends it).
4. **Revoke one session**: `POST /api/auth/sessions/{sessionId}/revoke` — set `RevokedAt` on the live head row for that `SessionId` (Admin-only for revoking *another* user's session; self-service for the caller's own).
5. **Logout (current device)**: unchanged — revoke the single presented token.
6. **Logout everywhere**: expose the existing `MarkAllRefreshTokensRevokedAsync`/`RevokeAllRefreshTokensAsync` logic as a real endpoint (`POST /api/auth/logout-all`), and add a "logout everywhere except this device" variant that excludes the caller's own current `SessionId`.
7. **Account lock transition**: when `LockedUntil` is set (in `LoginAsync`'s failed-attempt path), immediately call the revoke-all helper so existing sessions die at the moment of lock rather than merely being blocked on their next refresh (closes the High-severity gap in §2).

---

## E. Architecture problems, ranked

1. **Ownership-check inconsistency is the single biggest architectural problem in the backend.** `Services/AccessGuard.cs` is a well-designed, correctly-used helper — but it's used by `GradingService`, `AssessmentResultService`, `SubmissionService`, `CalendarService`, and self-service `EnrollmentService` paths, and used by **nothing else**: not `PersonService`, `StudentService`, `InstructorService`, `UserService`, `AssessmentService`, `AssignmentService`, or `AnnouncementService`. This strongly suggests the pattern was established partway through development and never retrofitted onto the rest of the codebase. Every Critical ownership/scope finding in Section B (People, Announcements, Assessments, Assignments, Enrollment-list) is an instance of this same gap.

2. **Static file serving bypasses the entire authorization pipeline.** `app.UseStaticFiles(...)` is registered before `app.UseAuthentication()`/`app.UseAuthorization()` in `Program.cs`, mapped directly at the file storage path with no auth check of its own. All the correct ownership logic in `SubmissionService` only gates whether the API *hands you* a file URL — once you have it (browser history, a forwarded link, server logs), the file is downloadable by anyone, unauthenticated, forever, with no revocation and no audit trail.

3. **Cascade-delete behavior is inconsistent and, in one chain, dangerous** (the Assessment→Assignment→StudentSubmission→SubmissionFile chain — Section B Critical). Elsewhere the delete-behavior choices are sound (Restrict on most FK relationships that should block deletion, SetNull on `Announcement→User`/`AuditLog→User` to preserve history after a user is removed, Cascade only on genuinely-owned child records).

4. **An incomplete migration leaves a dead, dangerous shadow column.** `Section` has no `InstructorID` property/navigation in code, but EF's convention still creates a shadow FK column because `Instructor.cs` still declares `ICollection<Section> Sections`. A migration named `RemoveSectionInstructorColumn` exists immediately after the migration that made this column nullable — but its `Up()`/`Down()` are both empty; the column was never actually dropped. Any pre-migration `Section` row with a legacy `InstructorID` value can silently block deleting that Instructor with an undiagnosable FK-violation error, since nothing in the DTO/API layer exposes this column at all.

5. **File upload has no validation anywhere.** `FileStorageService.SaveFileAsync` accepts any `IFormFile` with no extension/content-type allow-list and no application-enforced size limit — combined with problem #2 above (unauthenticated static serving), an uploaded `.html` file with an embedded script would be served back, inline, from the app's own origin.

6. **GPA/CGPA computation is entirely dead code.** `GradeConverter`, `GpaCalculator`, `CourseGrade`, and the `GPARecord` table are referenced nowhere outside their own definitions. This is a headline feature implied by both the data model and the frontend (`currentCGPA`), silently absent end-to-end.

7. **Grade correctness has no server-side validation.** `SectionGrade.LetterGrade` is free text, never checked against the section's department `GradeSystem` (METU/ITU/Hacettepe each define a different valid letter set). An instructor can record `"asdf"` as an official final grade with no rejection.

8. **Over-fetching and avoidable round trips in `SectionService`**, not correctness bugs but real inefficiency: `BaseQuery()` always includes full `Enrollments` and `Staff.Person` collections even for listing endpoints that only need counts, and `AddStaffAsync`/`RemoveStaffAsync`/`CreateSectionAsync` each re-query the full section graph a second time after `SaveChangesAsync` purely to rebuild a response DTO that could have been assembled from data already in memory.

9. **DI container is otherwise clean** — all 22 interfaces have exactly one registration, correct `Scoped` lifetimes throughout, no captive-dependency issues (`AuditingAuthorizationMiddlewareResultHandler` is correctly `Singleton` because it service-locates its `Scoped` dependency per-request rather than capturing it in its constructor). The one oddity — `TAUPortalDbContext` registered via both `AddDbContextFactory` and a manual `AddScoped` wrapper — is unusual but not a bug; simplify to a single `AddDbContext<...>()` unless something genuinely needs the factory (none found).

10. **Frontend: the `handleSetActivePage` string-dispatch indirection layer is the root cause of most reported frontend bugs.** ~20 components call `setActivePage('someString')` instead of `react-router`'s already-available `useNavigate()`, with no compiler check tying each string to a real case — this single pattern is the direct cause of the switch-fallthrough bug, the `TopbarC` wrong-notification-destination bug, and the dead "Grades" link, all in Section B/F.

11. **Frontend: the Instructor role has no top-level navigation at all** (Section B Critical) — Student and Coordinator each get a two-tier sidebar (main nav + in-course nav); Instructor gets only the in-course-style component, unconditionally, on every route.

12. **Frontend: Sidebar/Topbar duplication shows a partial, inconsistent migration to shared data hooks** — `Topbar.jsx`/`TopbarT.jsx` use `useAuth()`/`useAnnouncements()` for real data; `TopbarC.jsx` uses neither, plausibly because `AuthContext.jsx`'s role-to-endpoint map has no `'coordinator'` entry at all — worth confirming what the backend's actual role-claim string is for that persona.

---

## F. Missing functionality / suspicious code

**Confirmed dead code:**
- `pages/NotificationPage.jsx` (singular) — never imported anywhere; duplicates hardcoded content also found in `Topbar.jsx`.
- `tePages/NotificationsPageT.jsx` — imported in `App.jsx` but never rendered by any route; unreachable dead import.
- `TAUPortal.csproj` references `Swashbuckle.AspNetCore` — never used anywhere (the app uses the built-in `AddOpenApi()`/`MapOpenApi()` instead); dead package reference.
- `GradeConverter.cs`, `GpaCalculator.cs`, `CourseGrade.cs` — referenced nowhere outside their own files.
- `CourseMaterial` entity — fully modeled and wired into `TAUPortalDbContext`, referenced by no controller or service anywhere.

**Confirmed hardcoded/mock content shipped in production-shaped code:**
- `pages/RegistrationPage.jsx` — entire enrollment feature, plus a literal QA test-code hint visible to end users.
- `pages/Example1Page.jsx` — the landing page for every real course click; hardcoded calendar/announcements/events, one fake "Homework 1," and unprofessional placeholder copy ("The awakening of the Backend").
- `pages/AdvisorPage.jsx` — one fixed fake advisor with implausible office hours for every student.
- `components/Sidebar.jsx` — hardcoded "Example 1 / Example 2" course submenu instead of real course data.
- `TopbarC.jsx` — hardcoded "COORDINATOR NAME" / "CN" and two fake notification items.
- `Topbar.jsx` (student) — two hardcoded notification items and a fixed "2" badge despite `useAnnouncements()` already existing.
- `coPages/StudentManagementC.jsx`, `coPages/SectionManagementC.jsx`, `coPages/ProfilePageC.jsx` — all fully mock, no backend calls.
- `components/Courses/GradebookView.jsx`, `SubmissionsView.jsx`, `MaterialsView.jsx` and their `CoCourses` "C" counterparts — all six are mock, and the "C" variants show evidence of independent hand-edits drifting from their "T" counterparts (e.g. one seed grade is `52` in one copy and `85` in the other for the same fake student).
- `pages/HomePage.jsx` — welcome copy reads "First time building a website kinda nervous."

**Confirmed broken/unimplemented features:**
- Admin unlock of a locked account (Section B — compile error, no implementation).
- Assignment-materials upload/delete (Section B — compile error, no implementation).
- Course-level materials, any role (no backend surface exists at all).
- Student grade viewing (Section B — architecturally absent).
- GPA/CGPA computation (dead code end-to-end).
- Prerequisite-gated enrollment (Section B — permanently broken, blocks all enrollment where a prerequisite exists).
- "Remove submission" button (`AssignmentDetailsPage.jsx`) — calls a `DELETE` route that doesn't exist on the backend.
- Personal Info edit — view-only on the frontend despite a working backend `PUT` endpoint.
- Student account creation — broken by the missing `StudentNumber` generation wiring.

**Suspicious code worth a second look (not confirmed as bugs, flagged for the team):**
- `CourseUpdateDto` omits the department field entirely, so a course's department can never be changed via the API — may be intentional, undocumented either way.
- `Course.CourseCode` is only unique per-department, not globally — may be intentional (department-scoped codes), unconfirmed.
- `coPages/CourseDetailsC.jsx` imports from `'../components/coCourses/...'` (lowercase) while the real directory is `components/CoCourses` (capital C) — resolves on case-insensitive filesystems (typical local dev) but would fail on case-sensitive ones (typical Linux CI/production) — worth confirming the actual build/deploy environment before this ships unnoticed.

---

## G. Recommended refactoring plan

```
PHASE 1 — Critical fixes (do these first; nothing else can be trusted until the build is green and the two open PII/data holes are closed)
1. Add the missing AuditEventType members (AccountLocked, LoginBlockedAccountLocked, ResourceAccessDenied).
2. Implement UserService.GetLockedAccountsAsync/UnlockUserAsync.
3. Fix AssessmentService.GetAssessmentsBySectionIdAsync's signature to match IAssessmentService (add CallerContext + a real AccessGuard.IsSectionStaffAsync check), and implement AssignmentService.UploadMaterialAsync/DeleteMaterialAsync with the same check.
4. Restore authorization on PeopleController (class-level [Authorize(Roles="Admin")] plus a self-or-admin path for GetPersonById/UpdatePerson); add a global FallbackPolicy requiring authentication as a backstop.
5. Add scope enforcement to AnnouncementService's read AND write paths (department/section affiliation check via CallerContext + AccessGuard-style logic).
6. Fix the Assessment/Assignment cascade-delete chain (change StudentSubmission->Assignment to Restrict; add an explicit "has submissions" check before allowing delete).
7. Add AccessGuard.IsSectionStaffAsync checks to AssessmentsController/AssignmentsController's Create/Update/Delete/GetDetails actions.
8. Restrict or scope EnrollmentController.GetEnrollments.
9. Fix SidebarT.jsx's prop mismatch (or split it into a real SidebarMainT + course-detail-only SidebarT).
10. Fix App.jsx's switch-statement fallthrough (add the missing break, move default to the end).
11. Register app.UseMiddleware<ResourceAccessAuditMiddleware>() in Program.cs (depends on #1).

PHASE 2 — Frontend/backend integration cleanup
1. Wire ChangePasswordPageC.jsx to the real backend endpoint; consolidate all three change-password forms into one shared component/validation source matching the backend's actual policy.
2. Wire Gradebook/Submissions/Materials views (both role variants) to their already-correct backend endpoints.
3. Wire StudentManagementC.jsx and SectionManagementC.jsx to their already-correct backend endpoints.
4. Fix or retire RegistrationPage.jsx (either wire it to real enrollment endpoints or remove it in favor of the already-working EnrollmentPage.jsx).
5. Build a real course-detail landing page for students and stop routing real course clicks to Example1Page.jsx.
6. Wire AdvisorPage.jsx and AcademicRecordPage.jsx to real endpoints (the latter depends on Phase 4's GPA work).
7. Add the missing DELETE /api/assignments/{id}/submissions/{enrollmentId} route.
8. Fix StudentNumber generation in StudentService.CreateStudentAsync (wire in the existing, currently-unused sequence/helper services).
9. Delete the dead NotificationPage.jsx; add the missing route for NotificationsPageT; wire NotificationsPageC to real data.
10. Fix the coCourses/CoCourses import-casing mismatch before it ships to a case-sensitive build environment.

PHASE 3 — Authentication/session management
1. Add the LockedUntil check to AuthService.RefreshAsync (mirroring LoginAsync), and revoke all sessions at the moment an account transitions into locked state.
2. Add a concurrency token to RefreshToken and handle DbUpdateConcurrencyException in RefreshAsync as a failed/reused refresh.
3. Normalize the locked-account login response to the same generic message/status used for other failures (close the enumeration channel).
4. Add UserAgent/IpAddress (and optionally SessionId) columns to RefreshToken; add GET /api/auth/sessions, POST /api/auth/sessions/{id}/revoke, and a "logout everywhere" endpoint per Section D's flow.
5. Move the refresh token to an httpOnly cookie and the access token to memory-only storage on the frontend (a larger, coordinated frontend+backend change — schedule deliberately rather than blocking the above on it).
6. Add a MustChangePassword flag and enforce it at login for admin-created accounts.
7. Confirm JWT key/connection-string handling in the real deployment config and add fail-fast startup validation regardless.
8. Confirm deployment topology and add UseForwardedHeaders if this sits behind any proxy/load balancer.

PHASE 4 — Architecture improvements
1. Route file downloads (submissions, assignment materials) through an authenticated controller action instead of unauthenticated static-file serving; add file type/size validation to FileStorageService.
2. Write a real migration to drop the orphaned Section.InstructorID shadow column.
3. Wire SubmitLetterGradeAsync to transition Enrollment.Status to Complete on a passing grade (fixes the permanently-broken prerequisite check), and validate LetterGrade against the section's department GradeSystem.
4. Implement GPA/CGPA computation end-to-end (GradeConverter -> CourseGrade -> GpaCalculator -> GPARecord), triggered on grade finalization.
5. Add transactional/locking protection to the enrollment capacity check.
6. Decide product intent for course-level vs. assignment-level materials and build the missing backend surface accordingly (or delete the unused CourseMaterial table if it's not needed).
7. Trim SectionService.BaseQuery()'s over-fetching for listing endpoints; stop re-querying the full section graph after every mutation when the in-memory entity already has what's needed.
8. Replace App.jsx's setActivePage string-dispatch indirection with direct useNavigate() calls throughout, removing an entire class of future navigation bugs.
9. Build a real SidebarMainT for Instructor top-level navigation, matching SidebarMainC's pattern.
10. Remove the dead Swashbuckle package reference; simplify the DbContext's double registration to a single AddDbContext<...>() call.
```
