# TAUSP production audit — final report

Scope: whole repo (ASP.NET Core 10 + EF Core/Npgsql backend, React 19/Vite frontend), with Admin and Student in depth.
Status: **READ-ONLY audit. Nothing was applied to your project.** Proposed files are in `TAUSP_admin_i18n_changeset.zip`.
Full per-finding evidence (file:line, impact, fix) is in the four detailed reports saved in the TAUSP Project under `audit/` (A admin backend, B admin frontend + i18n inventory, C student backend, D student frontend + cross-cutting).

**How to read the confidence labels**
- **VERIFIED** = I re-read the cited code myself after a sub-audit reported it.
- **REPORTED** = found by a sub-audit with file:line evidence in the detailed reports; not re-checked line by line by me.
- **UNVERIFIED — requires further inspection** = depends on config, the DB or a runtime test.
- I could not run `dotnet` or `npm` here (org egress policy). Nothing was compiled or run against a real database. You said you would run the builds yourself.
- One sub-audit finding was **wrong** and is withdrawn: "AB-1 build break in InstructorMeController". It came from a stale staged copy of `IAnnouncementService.cs`. Your real file (2373 bytes) declares the three staff methods.

---

## 1. Repository / recent-commit review
- Recent work (all yours or committed this session): shared `NotificationBell`, server-side staff read tracking, unified Notifications page, staff/student Home + weekly calendar, calendar `SectionID` fix (`CalendarEventDto` + `CalendarService`).
- Those are consistent with each other. The calendar change needs a backend rebuild only, no migration.
- Repo hygiene to fix: a `Claude outputs/` folder and an empty `TAUSP/` folder sit in the repo root. Add `Claude outputs/` and `frontend/react/dist/` to `.gitignore`.
- The audit copy was missing `registration.html`, `support.html`, `public/`, three CSS files and most migrations. Anything depending on them is marked UNVERIFIED (XC-9).

## 2. Admin — confirmed bugs
| ID | Sev | Where | Issue | Impact | Fix | Conf. |
|---|---|---|---|---|---|---|
| AF-1 | P1 | `SectionManagementA.jsx:383,385` | Reads `st.personId`; DTO property is `PersonID` → JSON `personID` | "Remove staff" calls `DELETE /api/sections/{id}/staff/undefined` (400); React keys undefined | Use `st.personID` | VERIFIED |
| AF-2 | P1 | `UserManagementA.jsx:110,157`, `InstructorManagementA.jsx:181`, `StudentManagementA.jsx:222` | `POST /api/users` returns `UserCreatedDto(User, TemporaryPassword)`, UI prints `userData.username` | Account-created dialog shows "Username: undefined" | `userData.user.username` | VERIFIED |
| AF-3 | P1 | `InstructorManagementA.jsx:264` | Calls `GET /api/instructors/{id}/sections`; no such route in `InstructorsController` | Instructor detail modal always 404 | Add endpoint or remove feature | VERIFIED |
| AF-5 / XC-1 | P1 | `utils/auth.js:21`, `AuthController.cs:98-99` | Logout is `fetch` with no `Authorization`, action is `[Authorize]` | 401: refresh token never revoked, cookie never cleared, no audit entry | Use `apiFetch` (or send bearer) | VERIFIED |
| AB-3 | P1 | `Helpers/StudentNumberHelper.cs:9`, `TAUPortalDbContext.cs:411` | Number = `yy` + dept `D2` + seq `D3` + check digit = 8 chars; column `MaxLength(8)` | 1000th admission of a year, or any department ID ≥ 100, fails; sequence value is burned | Widen column/format; validate | VERIFIED |
| AB-2 / AF-16 | P1 | `UserService` (no caller id in `UpdateUserAsync`/`DeleteUserAsync`) | No self-lockout / last-admin guard | Admin can delete/deactivate themselves or the last admin | Pass `CallerContext`, block self and last admin | VERIFIED (no caller parameter) |
| AB-4 | P1 | `StudentsController.cs:31-32` | `GetStudentById` allows `DepartmentHead` with no department scoping | Any head reads any student's PII (birth date, phone, address, CGPA) | Scope to head's department | VERIFIED |
| AF-4 / AB-18 | P1 | `StudentManagementA.jsx` | "Year of study" and "Graduated" fields have no backend counterpart | Column blank, sort degraded, input silently dropped | Add fields to DTO/entity or remove UI | REPORTED |
| AF-6 / AB-24 | P1 (size-dependent) | Section/Instructor/Student pages | `/api/people?pageSize=500`, ordered by ID, no paging | Above 500 people the newest are missing from pickers | Server search endpoint | REPORTED |
| AF-7/8 / XC-3 | P2 | many pages, `ExceptionHandlingMiddleware`, rate limiter | Most mutations show only `Status: N`; 429/500 bodies are PascalCase `{Error,Message}` but UI reads `message` | Users never see validation/lock/rate-limit reasons; login shows "Invalid username or password." for 429/500 | Make middleware camelCase (or read both); read server message | VERIFIED for casing in `Login.jsx:30`; REPORTED for pages |
| AF-9 | P2 | `AuditLogViewerA.jsx` | "Clear" reloads with stale filters, `to` date excludes that day, load error blanks page, filter list has 65 of 67 event types | Confusing audit search | Fix state reset, inclusive end date, add 2 missing events | REPORTED |
| AF-10 / XC-6 | P2 | `ChangePasswordPageA.jsx` | Success shown, but server bumped `TokenVersion`; next call logs user out silently | Looks like a crash | Log out with message after success | REPORTED |
| AF-11 / AB-12 | P2 | `AnnouncementService.cs:539-541`, `AnnouncementsPageA.jsx` | Admin can delete only their own announcements but UI offers Delete on all; `Announcement.User` FK is Restrict → authors can't be deleted | 403s; undeletable users | Allow admin delete; SetNull/handle | REPORTED |
| AB-5 | P2 | Person/Student/Instructor services | No audit logging at all | Sensitive changes untraceable | Add `IAuditLogService` calls | REPORTED |
| AB-6 | P2 | `StudentService` | `CurrentCGPA` admin-writable, unvalidated, unaudited, drives credit/retake band | Silent policy bypass | Validate range, audit | REPORTED |
| AB-7 | P2 | Section DTO vs DB | `SectionCode` DTO 20 chars, column 10 | 500/409 on 11–20 chars | Align limits | REPORTED |
| AB-8 | P2 | `SectionService` delete | Section with meetings can't be deleted (Restrict FK, meetings not removed first) | Delete always fails once meetings exist | Delete meetings in same transaction | REPORTED |
| AB-9/10 | P2 | ~63 `catch (DbUpdateException)` | Exception discarded, no `ILogger`, all causes → 409; audit `Details` > 1000 chars silently drops the row | No diagnostics; lost audit rows | Log; truncate `Details` | REPORTED |
| AB-11 | P2 | Update DTOs | No validation/trimming on many DTOs; uniqueness case-sensitive | Dirty data | DataAnnotations + normalize | REPORTED |
| AB-14 / XC-8 | P2 | `UserService`, login | Temporary passwords never expire, not forced to change | Shared credentials live forever | `MustChangePassword` flag | REPORTED |
| AB-15, 16, 17, 19–23, AF-12–15, 17–19 | P2 | various | Dept-head assignment non-atomic; semester single-active index ordering (UNVERIFIED, needs Postgres test); no prerequisite CRUD; hard-coded role IDs 5–8; 3-call non-atomic onboarding; deleting Student/Instructor leaves User row; registration open forever when no window; unscoped `GET /api/enrollments`; no double-submit guards; topbar lists load once and go stale; whole-page error with no retry | See detailed report B/A | — | REPORTED |
| AB-25…34, AF-20…25 | P3 | various | xmin not sent to client; role change/password reset don't bump `TokenVersion`; username/email case handling; enum parsing accepts undefined values; audit paging has no total; `Location` header uses student number; sidebar/Profile menu oddities; modal a11y; `jwt.js` reads wrong role claim URI | Minor | See report | REPORTED |

## 3. Admin — missing functionality
Department edit (AF-25); course prerequisite management (AB-17: rules enforced, cannot be viewed or edited); admin delete of others' announcements; forced password change; language switcher (delivered as a change-set, section 13); retry buttons on load errors.

## 4. Admin backend / data integration
- Every admin action has an explicit `[Authorize]`; no DTO leaks `PasswordHash` or tokens; mutations for Users, Departments, Faculties, Universities, GPA policies, Courses, Semesters, Sections are audited (REPORTED, verified-correct list in report A).
- Contract mismatches: AF-1, AF-2, AF-3, AF-4, plus multipart-vs-JSON course materials (below).
- The `Restrict` FK pattern is safe against orphaning but surfaces as a generic 409 (AB-9).

## 5. Azerbaijani localization plan (implemented as a proposed change-set)
- **Existing i18n:** none (confirmed). `<html lang="en">` hard-coded; only `accessToken/expiresAt/token/userRole` in localStorage.
- **Architecture (smallest clean, no new dependency):** `LanguageProvider` wraps only the Admin branch of `PortalLayout`. `useLanguage()` returns `t`, `fmt`, `lang`. Catalog = one file per page with `en` and `az` side by side, namespaced. Preference persisted in `localStorage['tau.lang']`. `<html lang>` follows the choice (needed for correct `İ/ı` upper-casing). Outside the provider everything is English, so Teacher/Coordinator use of the shared `AnnouncementComposer` is unchanged.
- **Switcher:** EN | AZ toggle at the start of the Admin topbar-right.
- **Formatting:** dates, numbers (`3,14`), relative time, `localeCompare`, and case-insensitive search all use the active locale (`az-Latn-AZ`).
- **Enums:** display through label maps; wire values, roles, routes and API fields are untouched.
- **Backend messages:** the API has no error codes, so a client-side table (142 exact sentences + 53 patterns) translates known server messages; unknown ones stay in English. No API change.
- **Size:** 614 keys per language across 22 catalog modules, 16 pages + 5 shared components.
- **Not localizable from the frontend:** audit-log `details` text, browser-native validation bubbles and `date`/`datetime-local` pickers (follow browser language), network error strings from the browser.
- **Native review needed** for terminology: Fənn, Seksiya, Kafedra, Qeydiyyat dövrü, Köməkçi müəllim, Heyət, "Yazılıb", audit event names (full list in the sub-reports' "terminology to confirm").

## 6. Student — bugs
| ID | Sev | Issue | Conf. |
|---|---|---|---|
| SB-1 | P1 | Registration **fails open**: null windows treated as open (`EnrollmentService.cs:97-108`), new semesters/sections created with no windows, semester active/date never checked | VERIFIED |
| SB-2 | P1 | **Failed courses satisfy prerequisites**: any letter grade incl. FF sets `Complete` (`GradingService.cs:183-186`); prerequisite check only looks for `Complete` (`EnrollmentService.cs:443-448`) | VERIFIED |
| SB-3 | P1 | Every past enrollment (Withdrawn, other section) counts as a retake; a student can hold two `Enrolled` seats in one course; unique index is not partial | REPORTED |
| SB-4 | P1 if config absent | `FileStorageService` ctor throws when `FileStorage:BasePath`/`BaseUrl` missing; dev appsettings has only `BaseUrl`; every `/api/students/me/*` action depends on it | **UNVERIFIED — requires further inspection** (check production env/secrets) |
| SB-5 / AB-13 | P2 | `PUT /api/students/me/announcements/{id}/read` returns any announcement's full content (no audience check) | REPORTED |
| SB-6 | P2 | No department/university eligibility on registration; grade-system mismatch silently drops courses from GPA/CGPA | REPORTED |
| SB-7/8 | P2 | Submission delete skips deadline/resubmission/grading checks; Withdrawn/Complete enrollments can still submit and read content | REPORTED |
| SB-9/26/27 | P2/P3 | Files written before DB save (orphans), no quota/rate limit; 100 MB limit unreachable behind default body limit, oversize likely 500 not 413; header-only content check | REPORTED |
| SB-10/11/12 | P2 | Any staff (incl. TA) on any past/present enrollment reads a student's whole transcript; any Instructor/DepartmentHead can list all enrollments; unbounded page size | REPORTED |
| SB-13 | P2 | Stored `CurrentCGPA` only refreshed on grade submit; diverges from live transcript; admin-seeded transfer CGPA overwritten | REPORTED |
| SB-14/15 | P2 | Cartesian eager-loading on registration/section reads; `Include(...).Select(e => e.Section)` may drop includes so time-conflict check/calendar meetings could silently not work | SB-14 REPORTED; SB-15 **UNVERIFIED — requires further inspection** (SQL log or two-overlap test) |
| SB-16…35 | P3 | No draft/published state for grades; retake replaces better grade; GPA crash on 0 total credits (transcript 500, grade rollback); banker's rounding; weights must sum to exactly 1.0; TAs can record final grades; UTC deadlines vs zone-less meetings; no semester roll-over | REPORTED |
| SF-1 | P2 | Dashboard calendar link passes `'calendar'`, router only knows `'Calendar'` (`DashboardPage.jsx:270`, `useHandleSetActivePage.js:19`) | VERIFIED |
| SF-2 | P2 | Assignment page reads `details.title`; DTO field is `assessmentTitle` (`AssignmentDetailsPage.jsx:195`) | VERIFIED |
| SF-3 | P2 | Completed courses/final grades vanish from My Courses (every endpoint filters `Enrolled`) | REPORTED |
| SF-4/5 | P2 | Credit meter hard-coded to 20; Drop Course is one click, irreversible, and re-register counts as a retake | REPORTED |
| SF-7/8/9 | P2 | Mock content shown to students (Advisor page, "Backendi varmi?", "Active (mock)", METU badges); academic record uses METU labels/138 target and counts failed as completed; warning banner fires on partially graded semesters | REPORTED |
| SF-21 | P1 (staff) | `SubmissionsView.jsx:407` links straight to file URL → 401; instructors can't open submissions | line VERIFIED, 401 REPORTED |

## 7. Student — missing functionality
Section materials for students (SF-13), no download endpoint for materials, publish/hide state for grades (SB-16), semester roll-over / "Dropped" status usage (SB-31), academic standing computed server-side (currently front-end only), assignment edit for staff (SF-22).

## 8. Student integration
- **Course materials:** frontend sends multipart, backend `CourseMaterialCreateDto(Title, MaterialUrl)` is JSON-bound; no download endpoint (VERIFIED earlier).
- **Withdraw:** `WithdrawEnrollmentForSelfAsync` checks ownership and `Status == Enrolled` only — no deadline/semester window (VERIFIED earlier).
- Calendar `SectionID` fix is in and consistent with the Home pages.
- API call matrices for every page are in reports B and D.

## 9. Shared backend / architecture
- No structured error codes → clients match English text (see section 5).
- ~63 discarded `DbUpdateException`s and no `ILogger` in services (AB-9).
- Inconsistent error body casing (middleware vs `ToActionResult`) (XC-3).
- Non-atomic multi-step client flows (admin onboarding, assessment + assignment creation).
- No API base-URL/env handling in the frontend; production only works same-origin behind a proxy (XC-10).

## 10. Security / authorization
1. Logout doesn't revoke the session (XC-1, VERIFIED).
2. DepartmentHead PII IDOR (AB-4, VERIFIED) and broad enrollment/transcript reads (SB-10/11).
3. No self-lockout / last-admin guard (AB-2, VERIFIED).
4. Rate limits keyed on the socket IP with no `ForwardedHeaders`; cookie `Secure` follows `Request.IsHttps` → behind a proxy the whole campus shares one 10/min login limit and the cookie may lack `Secure` (XC-2, deployment-conditional).
5. Lockout after 50 attempts / 24 h, lock message reveals account existence, login timing enumeration (from earlier reading of `AuthService`).
6. Temporary passwords never expire (AB-14).
7. Refresh race across tabs can force logout and revoke the winner's token (XC-4).
8. Access token in localStorage, no CSP/security headers, third-party CSS without SRI (XC-11).
9. Client role comes from `localStorage.userRole`, not the JWT (XC-12); server enforces roles on every action, so UI-only.
10. Config that must exist outside the repo: `Jwt:Key`, `FileStorage:*`, CORS, `AllowedHosts`, forwarded headers, request size limits (XC-16, UNVERIFIED).

## 11. Performance / DB
- `SectionService.BaseQuery` and registration availability eager-load enrollments, staff and meetings in one tracked, Cartesian query (SB-14, AB-24).
- Unbounded list endpoints and 500-row people fetches; `TopbarA` loads six unbounded lists at page load.
- Add `AsNoTracking`/split queries; paging with total counts (audit list has none).
- Add a partial unique index for active enrollments per student+course if the business rule is one active seat.

## 12. Recommended improvements (split)
**Essential (before real users):** SB-1 registration window default closed; SB-2 prerequisite must require passing grade; AB-3 student-number format; AB-4/SB-10–12 scoping; AB-2 last-admin guard; XC-1 logout; XC-3 camelCase error bodies; AF-1/AF-2/AF-3 UI bugs; SB-4 confirm `FileStorage` config; XC-2 forwarded headers; course-material upload/download contract.
**Recommended:** AB-5/6 audit coverage; AB-9 logging; withdraw deadline; SB-3 retake rules; SB-7/8 submission guards; force password change; refresh race fix; server-side academic standing; replace mock student content.
**Optional:** diacritic-tolerant search (az `i`/`ı`), CSP/SRI, roles seeded in code, department edit UI, prerequisite CRUD, true optimistic concurrency (send xmin).

## 13. Prepared change-sets (READY FOR REVIEW — NOT APPLIED)
Delivered: `TAUSP_admin_i18n_changeset.zip` (51 files, paths relative to the repo's `frontend/react/`).

**NEW (30):** `src/i18n/LanguageContext.jsx`, `format.js`, `enumLabel.js`, `apiError.js`, `serverErrors.js`, `src/i18n/messages/{index,common,enums,nav,topbar,entity,home,profile,password,users,faculties,departments,universities,gpaPolicies,courses,sections,semesters,registrationWindow,instructors,students,audit,announcements}.js`, `src/components/LanguageSwitcher.jsx` + `.css`, `scripts/check-i18n.mjs`.
**MODIFICATION (21, complete files):** the 16 `adminPages/*A.jsx`, `components/TopbarA.jsx`, `SidebarMainA.jsx`, `EntityInfoModal.jsx`, `AnnouncementComposer.jsx`, `layouts/PortalLayout.jsx` (import + `LanguageProvider` around the admin branch).

- **Dependencies:** none (no npm packages). Backend: none, no migration, no API change.
- **Risks:** see section 14 self-review.
- **Not part of it (needs your decision):** fixes for AF-1/2/3, AB-3, SB-1/2, logout, error casing. I kept them out so the localization diff stays text-only.
- **On apply:** original repo files are mostly CRLF; convert the new/modified files to CRLF to match (`sed -i 's/$/\r/'`), keep new files' trailing newline. The `check-i18n` script needs `"type":"module"`, which your `package.json` already has: run `node scripts/check-i18n.mjs` from `frontend/react`.

**How it was verified:** all 51 files pass an esbuild syntax check; the whole admin route tree + `PortalLayout` bundles against your unchanged files; `check-i18n` reports OK (614 keys/language, 469 used, no missing keys, no EN/AZ drift, no placeholder mismatches); an SSR smoke render in Azerbaijani produced the translated sidebar, switcher and Faculty page (`Naviqasiya`, `İstifadəçilər`, `3,14`, `19 sen 2026`). **Not done:** no browser/visual test, no Vite build (npm unavailable here) — please run `npm run build` and click through the admin pages in AZ before merging. Backend patches: none were written, so nothing is uncompiled.

## 14. Self-review of the change-set (as a PR reviewer)
- English text is meant to be byte-identical to the original, with these deliberate exceptions: (a) `Status: N` texts now show the server message or "Request failed (status N)."; (b) role filter/cell now show "Department Head" instead of raw `DepartmentHead` (one-line revert per place if you want raw); (c) Home/Audit date cells use a fixed short format instead of browser-default `toLocaleString()`; (d) the announcement composer's load errors read "Could not load departments: {reason}" instead of "(Status: N)"; (e) fallback text can nest parentheses: "Could not create person (Request failed (status 500).)".
- Load-error strings are stored already translated, so they don't re-translate when the language is switched (page reload fixes it). Data loads are deliberately not re-run on switch.
- `utils/useAnnouncements.js` still throws `Status: N` in English (shared with other roles, left alone).
- Known bugs (AF-1, AF-2, AF-3, AF-4) are carried over unchanged on purpose.
- Uppercase table headers rely on `<html lang="az">` — handled by the provider, restored on unmount.
- Roboto's coverage of `ə` (U+0259) is **UNVERIFIED — requires further inspection**; check the AZ pages visually.
- AZ text is machine-authored: needs a native-speaker pass (terminology list above). Text is ~15–30% longer than English; fixed-width inputs/modals may clip — check visually.
- One earlier inconsistency (İTU vs ITU) was fixed before packaging.

## 15. Regression checklist
1. `dotnet build`, `npm run build` clean.
2. Admin: every sidebar page loads in EN and AZ; switch language mid-page and after reload; preference survives logout/login.
3. Admin CRUD per page (create/edit/delete faculty, department, course, section + meetings + staff, semester, registration window, university, GPA policy, user, instructor, student) — confirm English wording unchanged and errors readable.
4. Teacher/Coordinator: open `AnnouncementComposer` — still English, still works. Student portal unchanged.
5. AZ: search "İsmayıl"/"ismayıl" in topbar; check `İ/ı` in uppercase table headers; check a modal with a long AZ label for clipping.
6. If you apply any P0/P1 fixes: register with no window set (should fail), fail a prerequisite course then register, create the 1000th student of a year, DepartmentHead GET another department's student, logout then use the old refresh cookie.

## 16. Priority list
- **P0:** none confirmed. (The withdrawn AB-1 would have been P0; it is a false positive.)
- **P1:** SB-1, SB-2, AB-3, AB-4, AB-2, XC-1, AF-1, AF-2, AF-3, AF-4, SF-21, SB-3, SB-4 (config), XC-2 (if behind a proxy).
- **P2:** XC-3, AF-7/8, AF-9–11, AF-13–19, AB-5–24, SB-5–15, XC-4/6/7/8/10, SF-1–13, SF-22.
- **P3:** remaining AB-25–34, AF-20–25, SB-16–35, XC-5/11–16, SF-14–20.
