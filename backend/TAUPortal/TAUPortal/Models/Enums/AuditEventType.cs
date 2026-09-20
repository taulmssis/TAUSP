namespace TAUPortal.Models.Enums
{
    public enum AuditEventType
    {
        // Authentication & Security
        LoginSucceeded,
        LoginFailed,

        Logout,
        LogoutFailed,

        PasswordChanged,
        PasswordChangeFailed,

        RefreshFailed,
        RefreshTokenIssued,
        RefreshTokenRevoked,
        RefreshTokenReuseDetected,

        RateLimitExceeded,
        AuthorizationDenied,
        ResourceAccessDenied,

        AccountLocked,
        AccountUnlocked,
        LoginBlockedAccountLocked,

        // User / Account Management
        UserCreated,
        UserUpdated,
        UserDeleted,
        UserRoleChanged,
        UserActivated,
        UserDeactivated,
        PasswordResetByAdmin,

        // Academic Structure

        UniversityCreated,
        UniversityUpdated,
        UniversityDeleted,

        GpaPolicyCreated,
        GpaPolicyUpdated,
        GpaPolicyDeleted,

        DepartmentCreated,
        DepartmentUpdated,
        DepartmentDeleted,

        FacultyCreated,
        FacultyUpdated,
        FacultyDeleted,

        CourseCreated,
        CourseUpdated,
        CourseDeleted,

        SemesterCreated,
        SemesterUpdated,
        SemesterDeleted,

        SectionCreated,
        SectionUpdated,
        SectionDeleted,
        SectionStaffAdded,
        SectionStaffRemoved,

        // Enrollment
        EnrollmentCreated,
        EnrollmentWithdrawn,

        // Assessment & Grades
        AssignmentCreated,
        AssignmentUpdated,
        AssignmentDeleted,

        AssignmentMaterialUploaded,
        AssignmentMaterialDeleted,

        CourseMaterialCreated,
        CourseMaterialDeleted,

        AssessmentCreated,
        AssessmentUpdated,
        AssessmentDeleted,

        AssessmentResultUpserted,
        SectionGradeSubmitted,

        // Submissions
        SubmissionCreated,
        SubmissionDeleted,

        // Announcements
        AnnouncementCreated,
        AnnouncementUpdated,
        AnnouncementDeleted,
        SectionRegistrationWindowUpdated,
        SemesterRegistrationWindowUpdated,
        EnrollmentRegistrationAccepted,
        EnrollmentRegistrationDeclined,
        EnrollmentAcceptanceCancelled,
        EnrollmentWithdrawalRequested,
        EnrollmentWithdrawalDeclined
    }
}