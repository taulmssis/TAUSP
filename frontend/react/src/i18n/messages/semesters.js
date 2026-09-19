// Semester Management page (adminPages/SemesterManagementA.jsx).
// Shared words (Name, Active, Save, Saving..., Cancel, Edit, Delete, Loading...) come from common.*.
export default {
    ns: 'semesters',
    en: {
        title: 'Semester Management',
        subtitle: 'Academic semesters. Only one semester may be active at a time.',
        addSemester: '+ Add Semester',
        loadFailed: "Couldn't load semesters: {reason}",

        namePlaceholder: 'Name (e.g. Fall 2026)',
        'col.startDate': 'Start Date',
        'col.endDate': 'End Date',
        empty: 'No semesters.',

        confirmDelete: 'Delete this semester?',
        createFailed: 'Could not create semester: {reason}',
        updateFailed: 'Could not update semester: {reason}',
        deleteFailed: 'Could not delete semester: {reason}',
    },
    az: {
        title: 'Semestrlərin idarə edilməsi',
        subtitle: 'Tədris semestrləri. Eyni anda yalnız bir semestr aktiv ola bilər.',
        addSemester: '+ Semestr əlavə et',
        loadFailed: 'Semestrlər yüklənə bilmədi: {reason}',

        namePlaceholder: 'Ad (məs. Payız 2026)',
        'col.startDate': 'Başlama tarixi',
        'col.endDate': 'Bitmə tarixi',
        empty: 'Semestr yoxdur.',

        confirmDelete: 'Bu semestr silinsin?',
        createFailed: 'Semestr yaradıla bilmədi: {reason}',
        updateFailed: 'Semestr yeniləmək mümkün olmadı: {reason}',
        deleteFailed: 'Semestr silinə bilmədi: {reason}',
    },
};
