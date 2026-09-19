// Section Management page (adminPages/SectionManagementA.jsx), including the meeting-time
// editor, the staff pills / Add Staff modal and the searchable person picker.
// Shared words (Save, Saving..., Cancel, Add, Edit, Delete, Loading...) come from common.*.
// Day names (dropdown + short form in the table) come from enums.day.* / enums.dayShort.*.
export default {
    ns: 'sections',
    en: {
        title: 'Section Management',
        subtitle: 'Course sections and instructor staffing.',
        addSection: '+ Add Section',
        loadFailed: "Couldn't load sections: {reason}",

        sectionCode: 'Section code',
        selectCourse: 'Select course...',
        selectSemester: 'Select semester...',
        capacity: 'Capacity',

        // Staff role labels. The wire values (Instructor / TeachingAssistant) are unchanged;
        // the original UI showed the raw value, so the English text of the second one stays
        // "TeachingAssistant".
        'role.Instructor': 'Instructor',
        'role.TeachingAssistant': 'TeachingAssistant',
        selectInstructor: 'Select instructor...',
        selectStudent: 'Select student...',
        noMatches: 'No matches',

        'col.course': 'Course',
        'col.section': 'Section',
        'col.semester': 'Semester',
        'col.staff': 'Staff',
        meetingHours: 'Meeting Hours',
        noHours: 'No hours set',
        staffPill: '{first} {last} ({role})',
        addStaffButton: '+ Staff',
        noSections: 'No sections.',

        meetingTo: 'to',
        removeMeeting: 'Remove this meeting time',
        noMeetings: "No meeting times set yet - the section won't show up on students' calendars until you add at least one.",
        addMeeting: '+ Add meeting time',

        addStaffTitle: 'Add Staff',
        editTitle: 'Edit Section — {courseName}',
        saveChanges: 'Save Changes',

        confirmDelete: 'Delete this section?',
        createFailed: 'Could not create section: {reason}',
        deleteFailed: 'Could not delete section: {reason}',
        saveFailed: 'Could not save section: {reason}',
        addStaffFailed: 'Could not add staff: {reason}',
        removeStaffFailed: 'Could not remove staff: {reason}',
    },
    az: {
        title: 'Seksiyaların idarə edilməsi',
        subtitle: 'Fənn seksiyaları və müəllim heyəti.',
        addSection: '+ Seksiya əlavə et',
        loadFailed: 'Seksiyalar yüklənə bilmədi: {reason}',

        sectionCode: 'Seksiya kodu',
        selectCourse: 'Fənn seçin...',
        selectSemester: 'Semestr seçin...',
        capacity: 'Tutum',

        'role.Instructor': 'Müəllim',
        'role.TeachingAssistant': 'Köməkçi müəllim',
        selectInstructor: 'Müəllim seçin...',
        selectStudent: 'Tələbə seçin...',
        noMatches: 'Uyğun nəticə tapılmadı',

        'col.course': 'Fənn',
        'col.section': 'Seksiya',
        'col.semester': 'Semestr',
        'col.staff': 'Heyət',
        meetingHours: 'Dərs saatları',
        noHours: 'Saat təyin edilməyib',
        staffPill: '{first} {last} ({role})',
        addStaffButton: '+ Heyət',
        noSections: 'Seksiya yoxdur.',

        meetingTo: 'dək',
        removeMeeting: 'Bu dərs vaxtını sil',
        noMeetings: 'Hələ dərs vaxtı təyin edilməyib - ən azı bir dərs vaxtı əlavə edilənə qədər seksiya tələbələrin təqvimində görünməyəcək.',
        addMeeting: '+ Dərs vaxtı əlavə et',

        addStaffTitle: 'Heyət əlavə et',
        editTitle: 'Seksiyanı redaktə et — {courseName}',
        saveChanges: 'Dəyişiklikləri yadda saxla',

        confirmDelete: 'Bu seksiya silinsin?',
        createFailed: 'Seksiya yaradıla bilmədi: {reason}',
        deleteFailed: 'Seksiya silinə bilmədi: {reason}',
        saveFailed: 'Seksiya yadda saxlanıla bilmədi: {reason}',
        addStaffFailed: 'Heyət əlavə edilə bilmədi: {reason}',
        removeStaffFailed: 'Heyət çıxarıla bilmədi: {reason}',
    },
};
