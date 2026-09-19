// Azerbaijani translations of the English sentences the TAUPortal backend returns in
// `{ error, message }` bodies (ServiceResult.ErrorMessage, PasswordValidator, rate limiter,
// exception middleware). The backend has no error codes, so the admin UI matches the
// sentence itself - see apiError.js. Anything not listed here is shown as the server sent it.
//
// Keep in sync with backend/TAUPortal/TAUPortal/{Services,Validations,Middleware,Models/Common}
// and Program.cs. A changed backend sentence silently falls back to English until updated here.
//
// Not covered on purpose (never shown by admin pages): instructor/student-portal services
// (Assessment*, Assignment*, Submission*, Grading*, CourseMaterial*, FileStorage), JWT
// challenge reasons, audit-log `details` text (stored data), Development-only ex.Message.

// Weekday / month names exactly as the .NET server prints them (English, invariant culture).
// The Azerbaijani names match messages/enums.js (day.*).
const DAYS = {
    Monday: 'Bazar ertəsi',
    Tuesday: 'Çərşənbə axşamı',
    Wednesday: 'Çərşənbə',
    Thursday: 'Cümə axşamı',
    Friday: 'Cümə',
    Saturday: 'Şənbə',
    Sunday: 'Bazar',
};

const MONTHS = {
    Jan: 'Yan', Feb: 'Fev', Mar: 'Mar', Apr: 'Apr', May: 'May', Jun: 'İyn',
    Jul: 'İyl', Aug: 'Avq', Sep: 'Sen', Oct: 'Okt', Nov: 'Noy', Dec: 'Dek',
};

// "Jan 5, 2026 09:00" -> captures: day, year, time (the month is fixed per pattern so it can be
// translated, because a template can only paste captures back verbatim).
const REG_DATE = '(\\d{1,2}), (\\d{4}) (\\d{2}:\\d{2})';

export default {
    // English backend sentence (verbatim, exactly as the server sends it) -> Azerbaijani
    exact: {
        // ---- Generic fallbacks (ToActionResult defaults, middleware, rate limiter) ----
        'Resource not found.': 'Resurs tapılmadı.',
        'Invalid request.': 'Yanlış sorğu.',
        'Request conflicts with current state.': 'Sorğu cari vəziyyətlə ziddiyyət təşkil edir.',
        'Authentication required.': 'Autentifikasiya tələb olunur.',
        'Access denied.': 'Giriş qadağandır.',
        'An unexpected error occurred.': 'Gözlənilməz xəta baş verdi.',
        'Too many attempts. Please wait before trying again.': 'Çox sayda cəhd edildi. Yenidən cəhd etməzdən əvvəl bir az gözləyin.',

        // ---- Framework (ASP.NET model binding) ----
        'One or more validation errors occurred.': 'Bir və ya bir neçə doğrulama xətası baş verdi.',
        'A non-empty request body is required.': 'Sorğunun məzmunu boş ola bilməz.',

        // ---- Not found ----
        'User not found.': 'İstifadəçi tapılmadı.',
        'Person not found.': 'Şəxs tapılmadı.',
        'Role not found.': 'Rol tapılmadı.',
        'Student not found.': 'Tələbə tapılmadı.',
        'Instructor not found.': 'Müəllim tapılmadı.',
        'Department not found.': 'Kafedra tapılmadı.',
        'Department head (instructor) not found.': 'Kafedra müdiri (müəllim) tapılmadı.',
        'Faculty not found.': 'Fakültə tapılmadı.',
        'University not found.': 'Universitet tapılmadı.',
        'GPA policy not found.': 'GPA siyasəti tapılmadı.',
        'Course not found.': 'Fənn tapılmadı.',
        'Section not found.': 'Seksiya tapılmadı.',
        'Course or Semester not found.': 'Fənn və ya semestr tapılmadı.',
        'Semester not found.': 'Semestr tapılmadı.',
        'Announcement not found.': 'Elan tapılmadı.',
        'Enrollment not found.': 'Yazılma tapılmadı.',

        // ---- Users ----
        'This person already has a user account.': 'Bu şəxsin artıq istifadəçi hesabı var.',
        'This role is not valid for this person.': 'Bu rol həmin şəxs üçün uyğun deyil.',
        'Unable to generate a username for this person.': 'Bu şəxs üçün istifadəçi adı yaratmaq mümkün olmadı.',
        'Could not create user due to a data conflict.': 'İstifadəçi məlumat ziddiyyətinə görə yaradıla bilmədi.',
        'This user was modified by someone else. Please reload and try again.': 'Bu istifadəçi başqası tərəfindən dəyişdirilib. Səhifəni yeniləyin və yenidən cəhd edin.',
        'Could not update user due to a data conflict.': 'İstifadəçi məlumat ziddiyyətinə görə yenilənə bilmədi.',
        'Cannot delete this user because related records still reference them.': 'Bu istifadəçini silmək mümkün deyil, çünki ona bağlı qeydlər hələ də mövcuddur.',
        'Could not unlock user due to a data conflict.': 'İstifadəçinin kilidi məlumat ziddiyyətinə görə açıla bilmədi.',
        'Could not reset password due to a data conflict.': 'Parol məlumat ziddiyyətinə görə sıfırlana bilmədi.',

        // ---- People ----
        'This person was modified by someone else. Please reload and try again.': 'Bu şəxs başqası tərəfindən dəyişdirilib. Səhifəni yeniləyin və yenidən cəhd edin.',
        'Could not update person due to a data conflict.': 'Şəxs məlumat ziddiyyətinə görə yenilənə bilmədi.',
        'A person with the same personal information already exists.': 'Eyni şəxsi məlumatlara malik şəxs artıq mövcuddur.',
        'Could not create person due to a data conflict.': 'Şəxs məlumat ziddiyyətinə görə yaradıla bilmədi.',
        'Cannot delete this person because related records still reference them.': 'Bu şəxsi silmək mümkün deyil, çünki ona bağlı qeydlər hələ də mövcuddur.',

        // ---- Students ----
        'This person is already a student.': 'Bu şəxs artıq tələbədir.',
        'This person is already an instructor and cannot also be a student.': 'Bu şəxs artıq müəllimdir və eyni zamanda tələbə ola bilməz.',
        'Could not create student due to a data conflict.': 'Tələbə məlumat ziddiyyətinə görə yaradıla bilmədi.',
        'This student was modified by someone else. Please reload and try again.': 'Bu tələbə başqası tərəfindən dəyişdirilib. Səhifəni yeniləyin və yenidən cəhd edin.',
        'Could not update student due to a data conflict.': 'Tələbə məlumat ziddiyyətinə görə yenilənə bilmədi.',
        'Cannot delete this student because related records still reference them.': 'Bu tələbəni silmək mümkün deyil, çünki ona bağlı qeydlər hələ də mövcuddur.',

        // ---- Instructors ----
        'You are not authorized to access this section.': 'Bu seksiyaya giriş icazəniz yoxdur.',
        'This person is already an instructor.': 'Bu şəxs artıq müəllimdir.',
        'This person is already a student and cannot also be an instructor.': 'Bu şəxs artıq tələbədir və eyni zamanda müəllim ola bilməz.',
        'Could not create instructor due to a data conflict.': 'Müəllim məlumat ziddiyyətinə görə yaradıla bilmədi.',
        'This instructor was modified by someone else. Please reload and try again.': 'Bu müəllim başqası tərəfindən dəyişdirilib. Səhifəni yeniləyin və yenidən cəhd edin.',
        'Could not update instructor due to a data conflict.': 'Müəllim məlumat ziddiyyətinə görə yenilənə bilmədi.',
        'Cannot delete this instructor because related records still reference them.': 'Bu müəllimi silmək mümkün deyil, çünki ona bağlı qeydlər hələ də mövcuddur.',
        'You are not registered as an instructor.': 'Siz müəllim kimi qeydiyyatdan keçməmisiniz.',
        'You do not head a department.': 'Siz heç bir kafedraya rəhbərlik etmirsiniz.',

        // ---- Departments ----
        'A department with this name already exists.': 'Bu adda kafedra artıq mövcuddur.',
        'Could not create department due to a data conflict.': 'Kafedra məlumat ziddiyyətinə görə yaradıla bilmədi.',
        'This department was modified by someone else. Please reload and try again.': 'Bu kafedra başqası tərəfindən dəyişdirilib. Səhifəni yeniləyin və yenidən cəhd edin.',
        'Could not update department due to a data conflict.': 'Kafedra məlumat ziddiyyətinə görə yenilənə bilmədi.',
        'Cannot delete this department because related records still reference it.': 'Bu kafedranı silmək mümkün deyil, çünki ona bağlı qeydlər hələ də mövcuddur.',

        // ---- Faculties ----
        'A faculty with this name already exists.': 'Bu adda fakültə artıq mövcuddur.',
        'Could not create faculty due to a data conflict.': 'Fakültə məlumat ziddiyyətinə görə yaradıla bilmədi.',
        'This faculty was modified by someone else. Please reload and try again.': 'Bu fakültə başqası tərəfindən dəyişdirilib. Səhifəni yeniləyin və yenidən cəhd edin.',
        'Could not update faculty due to a data conflict.': 'Fakültə məlumat ziddiyyətinə görə yenilənə bilmədi.',
        'Cannot delete this faculty because related records still reference it.': 'Bu fakültəni silmək mümkün deyil, çünki ona bağlı qeydlər hələ də mövcuddur.',

        // ---- Universities ----
        'A university with this name already exists.': 'Bu adda universitet artıq mövcuddur.',
        'Could not create university due to a data conflict.': 'Universitet məlumat ziddiyyətinə görə yaradıla bilmədi.',
        'This university was modified by someone else. Please reload and try again.': 'Bu universitet başqası tərəfindən dəyişdirilib. Səhifəni yeniləyin və yenidən cəhd edin.',
        'Could not update university due to a data conflict.': 'Universitet məlumat ziddiyyətinə görə yenilənə bilmədi.',
        'Cannot delete this university because related records (departments, GPA policies) still reference it.': 'Bu universiteti silmək mümkün deyil, çünki ona bağlı qeydlər (kafedralar, GPA siyasətləri) hələ də mövcuddur.',

        // ---- GPA policies ----
        'MinCGPA cannot be greater than MaxCGPA.': 'Minimum CGPA maksimum CGPA-dan böyük ola bilməz.',
        'This CGPA range overlaps an existing policy for this university.': 'Bu CGPA aralığı bu universitet üçün mövcud siyasətlə üst-üstə düşür.',
        'Could not create GPA policy due to a data conflict.': 'GPA siyasəti məlumat ziddiyyətinə görə yaradıla bilmədi.',
        'This GPA policy was modified by someone else. Please reload and try again.': 'Bu GPA siyasəti başqası tərəfindən dəyişdirilib. Səhifəni yeniləyin və yenidən cəhd edin.',
        'Could not update GPA policy due to a data conflict.': 'GPA siyasəti məlumat ziddiyyətinə görə yenilənə bilmədi.',
        'Could not delete GPA policy due to a data conflict.': 'GPA siyasəti məlumat ziddiyyətinə görə silinə bilmədi.',

        // ---- Courses ----
        'A course with this code already exists in this department.': 'Bu kodlu fənn bu kafedrada artıq mövcuddur.',
        'Could not create course due to a data conflict.': 'Fənn məlumat ziddiyyətinə görə yaradıla bilmədi.',
        'This course was modified by someone else. Please reload and try again.': 'Bu fənn başqası tərəfindən dəyişdirilib. Səhifəni yeniləyin və yenidən cəhd edin.',
        'Could not update course due to a data conflict.': 'Fənn məlumat ziddiyyətinə görə yenilənə bilmədi.',
        'Cannot delete this course because related records still reference it.': 'Bu fənni silmək mümkün deyil, çünki ona bağlı qeydlər hələ də mövcuddur.',

        // ---- Sections ----
        'This section code already exists for this course and semester.': 'Bu seksiya kodu bu fənn və semestr üçün artıq mövcuddur.',
        'A section must have at least one Instructor.': 'Seksiyanın ən azı bir müəllimi olmalıdır.',
        'Could not create section due to a data conflict.': 'Seksiya məlumat ziddiyyətinə görə yaradıla bilmədi.',
        'This section was modified by someone else. Please reload and try again.': 'Bu seksiya başqası tərəfindən dəyişdirilib. Səhifəni yeniləyin və yenidən cəhd edin.',
        'Could not update section due to a data conflict.': 'Seksiya məlumat ziddiyyətinə görə yenilənə bilmədi.',
        'You do not manage the department this section belongs to.': 'Bu seksiyanın aid olduğu kafedranı siz idarə etmirsiniz.',
        'This person is already assigned to this section.': 'Bu şəxs artıq bu seksiyaya təyin edilib.',
        'Invalid role.': 'Yanlış rol.',
        'This person is not a registered instructor.': 'Bu şəxs qeydiyyatlı müəllim deyil.',
        'This person is not assigned to this section.': 'Bu şəxs bu seksiyaya təyin edilməyib.',
        'Cannot remove the only instructor from a section.': 'Seksiyadan yeganə müəllimi çıxarmaq olmaz.',
        'Could not remove this staff member due to a data conflict.': 'Bu heyət üzvü məlumat ziddiyyətinə görə çıxarıla bilmədi.',
        'Cannot delete this section because related records still reference it.': 'Bu seksiyanı silmək mümkün deyil, çünki ona bağlı qeydlər hələ də mövcuddur.',

        // ---- Semesters and registration windows (semester + section) ----
        'A semester with this name already exists.': 'Bu adda semestr artıq mövcuddur.',
        'Could not create semester due to a data conflict.': 'Semestr məlumat ziddiyyətinə görə yaradıla bilmədi.',
        'This semester was modified by someone else. Please reload and try again.': 'Bu semestr başqası tərəfindən dəyişdirilib. Səhifəni yeniləyin və yenidən cəhd edin.',
        'Could not update semester due to a data conflict.': 'Semestr məlumat ziddiyyətinə görə yenilənə bilmədi.',
        'Cannot delete this semester because related records still reference it.': 'Bu semestri silmək mümkün deyil, çünki ona bağlı qeydlər hələ də mövcuddur.',
        'Registration close date must be after the open date.': 'Qeydiyyatın bağlanma tarixi açılma tarixindən sonra olmalıdır.',
        'Could not update the registration window due to a data conflict.': 'Qeydiyyat dövrü məlumat ziddiyyətinə görə yenilənə bilmədi.',

        // ---- Announcements ----
        'You are not the creator of this announcement.': 'Siz bu elanın müəllifi deyilsiniz.',
        'Could not create announcement due to a data conflict.': 'Elan məlumat ziddiyyətinə görə yaradıla bilmədi.',
        'This announcement was modified by someone else. Please reload and try again.': 'Bu elan başqası tərəfindən dəyişdirilib. Səhifəni yeniləyin və yenidən cəhd edin.',
        'Could not update announcement due to a data conflict.': 'Elan məlumat ziddiyyətinə görə yenilənə bilmədi.',
        'Cannot delete this announcement because related records still reference it.': 'Bu elanı silmək mümkün deyil, çünki ona bağlı qeydlər hələ də mövcuddur.',
        'Only an administrator may post a university-wide announcement.': 'Universitet üzrə elanı yalnız administrator yerləşdirə bilər.',
        'DepartmentID is required for a department-scoped announcement.': 'Kafedra üzrə elan üçün kafedra ID-si tələb olunur.',
        'You do not manage this department.': 'Siz bu kafedranı idarə etmirsiniz.',
        'SectionID is required for a section-scoped announcement.': 'Seksiya üzrə elan üçün seksiya ID-si tələb olunur.',
        'You are not assigned to this section.': 'Siz bu seksiyaya təyin edilməmisiniz.',
        'Unknown audience scope.': 'Naməlum hədəf auditoriya.',

        // ---- Password rules (PasswordValidator) and change-password / login / logout ----
        'Password is required.': 'Parol tələb olunur.',
        'Password must not contain whitespace.': 'Parolda boşluq olmamalıdır.',
        'Password must contain at least one uppercase letter.': 'Parolda ən azı bir böyük hərf olmalıdır.',
        'Password must contain at least one lowercase letter.': 'Parolda ən azı bir kiçik hərf olmalıdır.',
        'Password must contain at least one digit.': 'Parolda ən azı bir rəqəm olmalıdır.',
        'Password must contain at least one special character.': 'Parolda ən azı bir xüsusi simvol olmalıdır.',
        'The current password is incorrect.': 'Cari parol yanlışdır.',
        'New password must be different from the current password.': 'Yeni parol cari paroldan fərqli olmalıdır.',
        'The password could not be updated. Please try again.': 'Parolu yeniləmək mümkün olmadı. Yenidən cəhd edin.',
        'Invalid username or password.': 'İstifadəçi adı və ya parol yanlışdır.',
        'This account is locked due to repeated failed login attempts. Contact an administrator to unlock it.': 'Bu hesab dəfələrlə uğursuz giriş cəhdinə görə kilidlənib. Kilidi açmaq üçün administratora müraciət edin.',
        'Invalid refresh token.': 'Yeniləmə tokeni yanlışdır.',
        'Refresh token has been revoked.': 'Yeniləmə tokeni ləğv edilib.',
        'Refresh token has expired.': 'Yeniləmə tokeninin müddəti bitib.',
        'Refresh token has already been used or revoked.': 'Yeniləmə tokeni artıq istifadə olunub və ya ləğv edilib.',
        'User account is inactive.': 'İstifadəçi hesabı qeyri-aktivdir.',
        'Could not log out. Please try again.': 'Çıxış etmək mümkün olmadı. Yenidən cəhd edin.',

        // ---- Enrollments / transcript / calendar (student-facing, but admins can hit them) ----
        'You are not permitted to view this student\'s enrollments.': 'Bu tələbənin yazılmalarına baxmaq icazəniz yoxdur.',
        'You are not permitted to view this enrollment.': 'Bu yazılmaya baxmaq icazəniz yoxdur.',
        'No student record is associated with this account.': 'Bu hesabla əlaqələndirilmiş tələbə qeydi yoxdur.',
        'This section is full.': 'Bu seksiya doludur.',
        'You are already enrolled in this section.': 'Siz artıq bu seksiyaya yazılmısınız.',
        'You have not completed all prerequisite courses.': 'Siz ilkin tələb olunan bütün fənləri tamamlamamısınız.',
        'Could not create enrollment due to a data conflict.': 'Yazılma məlumat ziddiyyətinə görə yaradıla bilmədi.',
        'You cannot withdraw an enrollment that is not yours.': 'Sizə aid olmayan yazılmadan çıxa bilməzsiniz.',
        'Only active enrollments can be withdrawn.': 'Yalnız aktiv yazılmalardan çıxmaq olar.',
        'This enrollment was modified by someone else. Please reload and try again.': 'Bu yazılma başqası tərəfindən dəyişdirilib. Səhifəni yeniləyin və yenidən cəhd edin.',
        'Could not withdraw enrollment due to a data conflict.': 'Yazılmadan çıxış məlumat ziddiyyətinə görə mümkün olmadı.',
        'You do not have access to this student\'s transcript.': 'Bu tələbənin transkriptinə giriş icazəniz yoxdur.',
        '\'from\' must not be after \'to\'.': '\'from\' tarixi \'to\' tarixindən sonra ola bilməz.',
        'You are not allowed to view this student\'s calendar.': 'Bu tələbənin təqvimini görmək icazəniz yoxdur.',
    },

    // Interpolated backend sentences: [RegExp anchored ^...$, 'Azerbaijani template with $1 $2 capture refs']
    patterns: [
        // ---- Sections ----
        [/^Invalid role: (.+)$/, 'Yanlış rol: $1'],
        [/^Person\(s\) not found: (.+)$/, 'Şəxs(lər) tapılmadı: $1'],
        [/^Person\(s\) assigned as Instructor are not registered instructors: (.+)$/, 'Müəllim kimi təyin edilmiş şəxs(lər) qeydiyyatlı müəllim deyil: $1'],
        // ValidateMeetings: one pattern per weekday so the day name can be translated.
        ...Object.entries(DAYS).map(([en, az]) => [
            new RegExp('^Meeting end time must be after start time \\(' + en + ' (\\d{2}:\\d{2})-(\\d{2}:\\d{2})\\)\\.$'),
            'Dərs vaxtının bitmə saatı başlama saatından sonra olmalıdır (' + az + ' $1-$2).',
        ]),
        ...Object.entries(DAYS).map(([en, az]) => [
            new RegExp('^This section lists two overlapping meeting times on ' + en + '\\.$'),
            'Bu seksiyada iki dərs vaxtı üst-üstə düşür (' + az + ').',
        ]),

        // ---- Password length rules (PasswordValidator MinLength / MaxLength) ----
        [/^Password must be at least (\d+) characters long\.$/, 'Parol ən azı $1 simvol uzunluğunda olmalıdır.'],
        [/^Password must be no more than (\d+) characters long\.$/, 'Parol $1 simvoldan uzun olmamalıdır.'],

        // ---- Enrollment ----
        [/^This section's schedule conflicts with (.+?), which you're already enrolled in\.$/, 'Bu seksiyanın cədvəli artıq yazıldığınız $1 fənni ilə üst-üstə düşür.'],
        [/^Enrolling would exceed your (.+?)-credit limit for this semester\.$/, 'Yazılma bu semestr üçün $1 kredit limitinizi aşacaq.'],
        [/^You have reached the maximum of (\d+) lifetime retakes\.$/, 'Ömür boyu maksimum $1 təkrar götürmə limitinə çatmısınız.'],
        [/^You may only retake (\d+) course\(s\) per semester\.$/, 'Hər semestrdə yalnız $1 fənni təkrar götürə bilərsiniz.'],
        // CheckRegistrationWindow: "Jan 5, 2026 09:00 UTC" - one pattern per month.
        ...Object.entries(MONTHS).map(([en, az]) => [
            new RegExp('^Registration for this section opens ' + en + ' ' + REG_DATE + ' UTC\\.$'),
            'Bu seksiya üçün qeydiyyat $1 ' + az + ' $2, $3 (UTC) tarixində açılır.',
        ]),
        ...Object.entries(MONTHS).map(([en, az]) => [
            new RegExp('^Registration for this section closed on ' + en + ' ' + REG_DATE + ' UTC\\.$'),
            'Bu seksiya üçün qeydiyyat $1 ' + az + ' $2, $3 (UTC) tarixində bağlanıb.',
        ]),

        // ---- Framework model-binding messages (single message only; a body with several
        // errors is joined into one string by apiError.js and stays English) ----
        [/^The (\w+) field is required\.$/, '$1 sahəsi tələb olunur.'],
        [/^The field (\w+) must be a string with a minimum length of (\d+) and a maximum length of (\d+)\.$/, '$1 sahəsi ən azı $2, ən çoxu $3 simvol olmalıdır.'],
        [/^The field (\w+) must be a string with a maximum length of (\d+)\.$/, '$1 sahəsi ən çoxu $2 simvol olmalıdır.'],
        [/^The field (\w+) must be a string or array type with a minimum length of '(\d+)'\.$/, '$1 sahəsi ən azı $2 element (simvol) ehtiva etməlidir.'],
        [/^The field (\w+) must be a string or array type with a maximum length of '(\d+)'\.$/, '$1 sahəsi ən çoxu $2 element (simvol) ehtiva edə bilər.'],
        [/^The field (\w+) must be between (.+?) and (.+?)\.$/, '$1 sahəsinin qiyməti $2 ilə $3 arasında olmalıdır.'],
    ],
};
