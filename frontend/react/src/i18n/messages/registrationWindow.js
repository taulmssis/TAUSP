// Registration window page (adminPages/RegistrationWindowManagementA.jsx).
// Shared words (Save, Saving..., Clear, Loading...) come from common.*.
export default {
    ns: 'registrationWindow',
    en: {
        title: 'Registration',
        subtitle: 'Restrict when students may self-register for courses. Set a default window for a whole semester, and optionally override the open or close date for individual sections.',
        loadFailed: "Couldn't load registration windows: {reason}",

        semesterLabel: 'Semester:',
        semesterActive: '{name} (active)',

        defaultOpen: 'Semester default open',
        defaultClose: 'Semester default close',
        saveDefault: 'Save default window',
        defaultHint: "Leave blank for no restriction on that side. Applies to every section in this semester that doesn't have its own override below.",

        'col.course': 'Course',
        'col.section': 'Section',
        'col.overrideOpen': 'Override Open',
        'col.overrideClose': 'Override Close',
        inherits: 'inherits semester default',
        noSections: 'No sections in this semester.',

        updateSemesterFailed: "Could not update the semester's registration window: {reason}",
        updateSectionFailed: "Could not update this section's registration window: {reason}",
    },
    az: {
        title: 'Qeydiyyat',
        subtitle: 'Tələbələrin fənlərə özləri qeydiyyatdan keçə biləcəyi vaxtı məhdudlaşdırın. Bütün semestr üçün standart qeydiyyat dövrü təyin edin və istəsəniz, ayrı-ayrı seksiyalar üçün açılış və ya bağlanış tarixini fərdi qaydada dəyişin.',
        loadFailed: 'Qeydiyyat dövrləri yüklənə bilmədi: {reason}',

        semesterLabel: 'Semestr:',
        semesterActive: '{name} (aktiv)',

        defaultOpen: 'Semestr üzrə standart açılış',
        defaultClose: 'Semestr üzrə standart bağlanış',
        saveDefault: 'Standart dövrü yadda saxla',
        defaultHint: 'Həmin tərəf üzrə məhdudiyyət qoymamaq üçün boş buraxın. Bu semestrdə aşağıda öz fərdi tarixi olmayan bütün seksiyalara tətbiq olunur.',

        'col.course': 'Fənn',
        'col.section': 'Seksiya',
        'col.overrideOpen': 'Fərdi açılış',
        'col.overrideClose': 'Fərdi bağlanış',
        inherits: 'semestrin standart tarixini götürür',
        noSections: 'Bu semestrdə seksiya yoxdur.',

        updateSemesterFailed: 'Semestrin qeydiyyat dövrünü yeniləmək mümkün olmadı: {reason}',
        updateSectionFailed: 'Bu seksiyanın qeydiyyat dövrünü yeniləmək mümkün olmadı: {reason}',
    },
};
