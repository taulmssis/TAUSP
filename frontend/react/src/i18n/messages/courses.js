// Course Management page (adminPages/CourseManagementA.jsx).
// Shared words (Save, Saving..., Cancel, Edit, Delete, Loading...) come from common.*.
export default {
    ns: 'courses',
    en: {
        title: 'Course Management',
        subtitle: 'All courses offered across the university.',
        addCourse: '+ Add Course',
        loadFailed: "Couldn't load courses: {reason}",

        codePlaceholder: 'Course code',
        namePlaceholder: 'Course name',
        selectDepartment: 'Select department...',
        tauCredits: 'TAU Credits',
        ectsCredits: 'ECTS Credits',
        searchPlaceholder: 'Search by code or name...',

        'col.code': 'Code',
        'col.name': 'Course Name',
        'col.credits': 'Credits',
        'col.department': 'Department',
        creditsValue: '{tau} TAU / {ects} ECTS',
        noMatch: 'No courses matched your query.',

        confirmDelete: 'Delete this course?',
        createFailed: 'Could not create course: {reason}',
        deleteFailed: 'Could not delete course: {reason}',
        saveFailed: 'Could not save course: {reason}',

        editTitle: 'Edit Course',
        departmentNote: "Department can't be changed from here - delete and recreate the course to move it.",
        saveChanges: 'Save Changes',
    },
    az: {
        title: 'Fənlərin idarə edilməsi',
        subtitle: 'Universitet üzrə təklif olunan bütün fənlər.',
        addCourse: '+ Fənn əlavə et',
        loadFailed: 'Fənlər yüklənə bilmədi: {reason}',

        codePlaceholder: 'Fənnin kodu',
        namePlaceholder: 'Fənnin adı',
        selectDepartment: 'Kafedra seçin...',
        tauCredits: 'TAU kreditləri',
        ectsCredits: 'ECTS kreditləri',
        searchPlaceholder: 'Kod və ya ad üzrə axtar...',

        'col.code': 'Kod',
        'col.name': 'Fənnin adı',
        'col.credits': 'Kreditlər',
        'col.department': 'Kafedra',
        creditsValue: '{tau} TAU / {ects} ECTS',
        noMatch: 'Sorğunuza uyğun fənn tapılmadı.',

        confirmDelete: 'Bu fənn silinsin?',
        createFailed: 'Fənn yaradıla bilmədi: {reason}',
        deleteFailed: 'Fənn silinə bilmədi: {reason}',
        saveFailed: 'Fənn yadda saxlanıla bilmədi: {reason}',

        editTitle: 'Fənni redaktə et',
        departmentNote: 'Kafedranı buradan dəyişmək olmaz - fənni başqa kafedraya keçirmək üçün onu silib yenidən yaradın.',
        saveChanges: 'Dəyişiklikləri yadda saxla',
    },
};
