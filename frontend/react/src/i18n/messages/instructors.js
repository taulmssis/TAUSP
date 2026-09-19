// Admin > Instructor Management (adminPages/InstructorManagementA.jsx).
// Shared words (Cancel, Edit, Delete, Name, Email, Phone, First name, Last name,
// Loading..., Creating..., Saving...) come from `common`.
export default {
    ns: 'instructors',
    en: {
        title: 'Instructor Management',
        add: '+ Add Instructor',
        subtitle: 'Instructor accounts across the university. Click a row to see what they teach.',

        // Create form
        newPerson: 'New Person',
        existingPerson: 'Existing Person',
        selectPerson: 'Select person...',
        selectDepartment: 'Select department...',
        createsAll: 'Creates a new Person, Instructor record, and User account together.',
        fatherName: 'Father name',
        birthDate: 'Birth date',
        selectGender: 'Select gender',
        phoneOptional: 'Phone (optional)',
        personalEmailOptional: 'Personal email (optional)',
        nationalityOptional: 'Nationality (optional)',
        countryOptional: 'Country (optional)',
        cityOptional: 'City (optional)',
        addressOptional: 'Address (optional)',
        universityEmail: 'University email',
        create: 'Create Instructor',

        // List
        searchPlaceholder: 'Search by name...',
        department: 'Department',
        empty: 'No instructors matched your query.',
        loadFailed: "Couldn't load instructors: {reason}",
        confirmDelete: 'Delete this instructor?',
        deleteFailed: 'Could not delete instructor: {reason}',

        // Edit modal
        editTitle: 'Edit Instructor — {name}',
        saveChanges: 'Save Changes',
        saveFailed: 'Could not save instructor: {reason}',

        // View modal
        coursesTaught: 'Courses Taught',
        loadCoursesFailed: "Couldn't load courses: {reason}",
        notAssigned: 'Not currently assigned to any sections.',
        sectionEnrolled: 'Section {code} · {enrolled}/{capacity} enrolled',
        noHours: 'No hours set',

        // Create flow: person -> instructor -> user account, each step rolled back on failure
        personCreateFailed: 'Could not create person ({reason})',
        recordFailedRolledBack: 'Could not create instructor record ({reason}). Rolled back — no partial record left behind.',
        recordFailed: 'Could not create instructor record ({reason}).',
        accountFailedRolledBack: 'Could not create user account ({reason}). Rolled back — no partial record left behind.',
        accountFailedUntouched: 'Could not create user account ({reason}). Instructor record was rolled back; the existing person is untouched.',
        createdAlert: 'Instructor created.\nUsername: {username}\nTemporary password: {password}\n\nShare these with the instructor — they should change the password on first login.',
    },
    az: {
        title: 'Müəllimlərin idarə edilməsi',
        add: '+ Müəllim əlavə et',
        subtitle: 'Universitet üzrə müəllim hesabları. Dərs dediyi fənləri görmək üçün sətrə klikləyin.',

        // Create form
        newPerson: 'Yeni şəxs',
        existingPerson: 'Mövcud şəxs',
        selectPerson: 'Şəxsi seçin...',
        selectDepartment: 'Kafedranı seçin...',
        createsAll: 'Yeni şəxs, müəllim qeydi və istifadəçi hesabı birlikdə yaradılır.',
        fatherName: 'Ata adı',
        birthDate: 'Doğum tarixi',
        selectGender: 'Cinsiyyəti seçin',
        phoneOptional: 'Telefon (ixtiyari)',
        personalEmailOptional: 'Şəxsi e-poçt (ixtiyari)',
        nationalityOptional: 'Milliyyət (ixtiyari)',
        countryOptional: 'Ölkə (ixtiyari)',
        cityOptional: 'Şəhər (ixtiyari)',
        addressOptional: 'Ünvan (ixtiyari)',
        universityEmail: 'Universitet e-poçtu',
        create: 'Müəllim yarat',

        // List
        searchPlaceholder: 'Ada görə axtarın...',
        department: 'Kafedra',
        empty: 'Sorğunuza uyğun müəllim tapılmadı.',
        loadFailed: 'Müəllimlər yüklənə bilmədi: {reason}',
        confirmDelete: 'Bu müəllim silinsin?',
        deleteFailed: 'Müəllimi silmək mümkün olmadı: {reason}',

        // Edit modal
        editTitle: 'Müəllimi redaktə et — {name}',
        saveChanges: 'Dəyişiklikləri yadda saxla',
        saveFailed: 'Müəllimi yadda saxlamaq mümkün olmadı: {reason}',

        // View modal
        coursesTaught: 'Tədris etdiyi fənlər',
        loadCoursesFailed: 'Fənlər yüklənə bilmədi: {reason}',
        notAssigned: 'Hazırda heç bir seksiyaya təyin edilməyib.',
        sectionEnrolled: 'Seksiya {code} · {enrolled}/{capacity} yazılıb',
        noHours: 'Dərs saatları təyin edilməyib',

        // Create flow: person -> instructor -> user account, each step rolled back on failure
        personCreateFailed: 'Şəxsi yaratmaq mümkün olmadı ({reason})',
        recordFailedRolledBack: 'Müəllim qeydini yaratmaq mümkün olmadı ({reason}). Əməliyyat geri qaytarıldı — natamam qeyd qalmadı.',
        recordFailed: 'Müəllim qeydini yaratmaq mümkün olmadı ({reason}).',
        accountFailedRolledBack: 'İstifadəçi hesabını yaratmaq mümkün olmadı ({reason}). Əməliyyat geri qaytarıldı — natamam qeyd qalmadı.',
        accountFailedUntouched: 'İstifadəçi hesabını yaratmaq mümkün olmadı ({reason}). Müəllim qeydi geri qaytarıldı; mövcud şəxsə toxunulmayıb.',
        createdAlert: 'Müəllim yaradıldı.\nİstifadəçi adı: {username}\nMüvəqqəti parol: {password}\n\nBunları müəllimlə paylaşın — o, ilk girişdə parolu dəyişməlidir.',
    },
};
