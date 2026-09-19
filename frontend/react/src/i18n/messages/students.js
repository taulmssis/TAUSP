// Admin > Student Management (adminPages/StudentManagementA.jsx).
// Shared words (Cancel, Edit, Delete, Name, Phone, First name, Last name, Loading...,
// Creating..., Saving...) come from `common`.
export default {
    ns: 'students',
    en: {
        title: 'Student Management',
        add: '+ Add Student',
        subtitle: 'University-wide student roster and accounts. Click a row to see grades and enrollment.',

        // Create form
        newPerson: 'New Person',
        existingPerson: 'Existing Person',
        selectPerson: 'Select person...',
        selectDepartment: 'Select department...',
        createsAll: 'Creates a new Person, Student record, and User account together.',
        fatherName: 'Father name',
        birthDate: 'Birth date',
        selectGender: 'Select gender',
        phoneOptional: 'Phone (optional)',
        personalEmailOptional: 'Personal email (optional)',
        nationalityOptional: 'Nationality (optional)',
        countryOptional: 'Country (optional)',
        cityOptional: 'City (optional)',
        addressOptional: 'Address (optional)',
        admissionDate: 'Admission date',
        cgpaOptional: 'CGPA (optional)',
        yearOfStudy: 'Year of study',
        universityEmail: 'University email',
        create: 'Create Student',

        // List
        searchPlaceholder: 'Search by name or ID...',
        colStudentId: 'Student ID',
        department: 'Department',
        colYearOfStudy: 'Year of Study',
        cgpa: 'CGPA',
        graduated: 'Graduated',
        empty: 'No students matched your query.',
        loadFailed: "Couldn't load students: {reason}",
        confirmDelete: 'Delete this student?',
        deleteFailed: 'Could not delete student: {reason}',

        // Edit modal
        editTitle: 'Edit Student — {name}',
        yearHint: 'Normally advanced automatically at the start of each Fall semester - edit here only to correct it.',
        saveChanges: 'Save Changes',
        saveFailed: 'Could not save student: {reason}',

        // View modal
        loadDetailsFailed: "Couldn't load student details: {reason}",
        lastTermGpa: 'Last Term GPA',
        notPassed: 'Not Passed',
        courseUnit_one: 'course',
        courseUnit_other: 'courses',
        enrolledCourses: 'Enrolled Courses',
        notEnrolled: 'Not currently enrolled in anything.',
        section: 'Section {code}',
        sectionWithInstructor: 'Section {code} · {instructor}',

        // Create flow: person -> student -> user account, each step rolled back on failure
        personCreateFailed: 'Could not create person ({reason})',
        recordFailedRolledBack: 'Could not create student record ({reason}). Rolled back — no partial record left behind.',
        recordFailed: 'Could not create student record ({reason}).',
        accountFailedRolledBack: 'Could not create user account ({reason}). Rolled back — no partial record left behind.',
        accountFailedUntouched: 'Could not create user account ({reason}). Student record was rolled back; the existing person is untouched.',
        createdAlert: 'Student created.\nUsername: {username}\nTemporary password: {password}\n\nShare these with the student — they should change the password on first login.',
    },
    az: {
        title: 'Tələbələrin idarə edilməsi',
        add: '+ Tələbə əlavə et',
        subtitle: 'Universitet üzrə tələbə siyahısı və hesabları. Qiymətləri və yazılma məlumatlarını görmək üçün sətrə klikləyin.',

        // Create form
        newPerson: 'Yeni şəxs',
        existingPerson: 'Mövcud şəxs',
        selectPerson: 'Şəxsi seçin...',
        selectDepartment: 'Kafedranı seçin...',
        createsAll: 'Yeni şəxs, tələbə qeydi və istifadəçi hesabı birlikdə yaradılır.',
        fatherName: 'Ata adı',
        birthDate: 'Doğum tarixi',
        selectGender: 'Cinsiyyəti seçin',
        phoneOptional: 'Telefon (ixtiyari)',
        personalEmailOptional: 'Şəxsi e-poçt (ixtiyari)',
        nationalityOptional: 'Milliyyət (ixtiyari)',
        countryOptional: 'Ölkə (ixtiyari)',
        cityOptional: 'Şəhər (ixtiyari)',
        addressOptional: 'Ünvan (ixtiyari)',
        admissionDate: 'Qəbul tarixi',
        cgpaOptional: 'CGPA (ixtiyari)',
        yearOfStudy: 'Təhsil ili',
        universityEmail: 'Universitet e-poçtu',
        create: 'Tələbə yarat',

        // List
        searchPlaceholder: 'Ad və ya ID üzrə axtarın...',
        colStudentId: 'Tələbə ID-si',
        department: 'Kafedra',
        colYearOfStudy: 'Təhsil ili',
        cgpa: 'CGPA',
        graduated: 'Məzun olub',
        empty: 'Sorğunuza uyğun tələbə tapılmadı.',
        loadFailed: 'Tələbələr yüklənə bilmədi: {reason}',
        confirmDelete: 'Bu tələbə silinsin?',
        deleteFailed: 'Tələbəni silmək mümkün olmadı: {reason}',

        // Edit modal
        editTitle: 'Tələbəni redaktə et — {name}',
        yearHint: 'Adətən hər Payız semestrinin əvvəlində avtomatik artırılır - yalnız düzəliş üçün burada dəyişdirin.',
        saveChanges: 'Dəyişiklikləri yadda saxla',
        saveFailed: 'Tələbəni yadda saxlamaq mümkün olmadı: {reason}',

        // View modal
        loadDetailsFailed: 'Tələbə məlumatları yüklənə bilmədi: {reason}',
        lastTermGpa: 'Son semestrin GPA-sı',
        notPassed: 'Keçilməyib',
        courseUnit_one: 'fənn',
        courseUnit_other: 'fənn',
        enrolledCourses: 'Yazıldığı fənlər',
        notEnrolled: 'Hazırda heç bir fənnə yazılmayıb.',
        section: 'Seksiya {code}',
        sectionWithInstructor: 'Seksiya {code} · {instructor}',

        // Create flow: person -> student -> user account, each step rolled back on failure
        personCreateFailed: 'Şəxsi yaratmaq mümkün olmadı ({reason})',
        recordFailedRolledBack: 'Tələbə qeydini yaratmaq mümkün olmadı ({reason}). Əməliyyat geri qaytarıldı — natamam qeyd qalmadı.',
        recordFailed: 'Tələbə qeydini yaratmaq mümkün olmadı ({reason}).',
        accountFailedRolledBack: 'İstifadəçi hesabını yaratmaq mümkün olmadı ({reason}). Əməliyyat geri qaytarıldı — natamam qeyd qalmadı.',
        accountFailedUntouched: 'İstifadəçi hesabını yaratmaq mümkün olmadı ({reason}). Tələbə qeydi geri qaytarıldı; mövcud şəxsə toxunulmayıb.',
        createdAlert: 'Tələbə yaradıldı.\nİstifadəçi adı: {username}\nMüvəqqəti parol: {password}\n\nBunları tələbə ilə paylaşın — o, ilk girişdə parolu dəyişməlidir.',
    },
};
