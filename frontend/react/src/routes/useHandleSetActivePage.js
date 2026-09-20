import { useNavigate } from 'react-router-dom';

export function useHandleSetActivePage() {
    const navigate = useNavigate();

    const handleSetActivePage = (pageName, params = {}) => {
        switch (pageName) {
            case 'login': navigate('/login'); break;
            case 'ForgotPass': navigate('/forgot-password'); break;
            case 'home': navigate('/home'); break;
            case 'dashboard': navigate('/dashboard'); break;
            case 'my-courses': navigate('/my-courses'); break;
            case 'profile': navigate('/profile'); break;
            case 'PersonalInfo': navigate('/personal-info'); break;
            case 'ChangePassword': navigate('/change-password'); break;
            case 'advisor': navigate('/advisor'); break;
            case 'AcademicRecord': navigate('/academic-record'); break;
            case 'Notifications': navigate('/notifications'); break;
            case 'Calendar': navigate('/calendar'); break;
            case 'course-detail':
                if (params.enrollmentId) {
                    navigate(`/courses/${params.enrollmentId}`);
                } else {
                    navigate('/my-courses');
                }
                break;
            case 'course-detail-grades':
                if (params.enrollmentId) {
                    navigate(`/courses/${params.enrollmentId}?tab=grades`);
                } else {
                    navigate('/my-courses');
                }
                break;

            // Dynamic Assignment Details route handling
            case 'assignment-details':
                if (params.enrollmentId && params.assignmentId) {
                    navigate(`/courses/${params.enrollmentId}/assignments/${params.assignmentId}`);
                } else {
                    navigate('/my-courses');
                }
                break;

            // Teacher Pages
            case 'HomePageT': navigate('/teacher/home'); break;
            case 'MyCoursesT': navigate('/teacher/my-courses'); break;
            case 'ProfilePageT': navigate('/teacher/profile'); break;
            case 'CourseDetailsT':
                if (params.sectionId) {
                    navigate(`/teacher/course-details/${params.sectionId}`);
                } else {
                    navigate('/teacher/my-courses');
                }
                break;
            case 'ChangePasswordT': navigate('/teacher/change-password'); break;
            case 'NotificationsT': navigate('/teacher/notifications'); break;

            // Coordinator Pages
            case 'HomePageC': navigate('/coordinator/home'); break;
            case 'ChangePasswordPageC': navigate('/coordinator/change-password'); break;
            case 'CourseDetailsC':
                if (params.sectionId) {
                    navigate(`/coordinator/course-details/${params.sectionId}`);
                } else {
                    navigate('/coordinator/my-courses');
                }
                break;
            case 'MyCoursesC': navigate('/coordinator/my-courses'); break;
            case 'NotificationsPageC': navigate('/coordinator/notifications'); break;
            case 'ProfilePageC': navigate('/coordinator/profile'); break;
            case 'SectionManagementC': navigate('/coordinator/section-management'); break;
            case 'StudentManagementC':
                // ?q= prefills the page's own search box (used by the topbar search).
                navigate(params.q ? `/coordinator/student-management?q=${encodeURIComponent(params.q)}` : '/coordinator/student-management');
                break;
            case 'RegistrationApprovalC': navigate('/coordinator/registration-approval'); break;

            // Admin Pages
            case 'HomePageA': navigate('/admin/home'); break;
            case 'UserManagementA':
                navigate(params.userId ? `/admin/users?userId=${params.userId}` : '/admin/users');
                break;
            case 'ProfilePageA': navigate('/admin/profile'); break;
            case 'ChangePasswordPageA': navigate('/admin/change-password'); break;
            case 'FacultyManagementA': navigate('/admin/faculties'); break;
            case 'DepartmentManagementA':
                navigate(params.departmentId ? `/admin/departments?departmentId=${params.departmentId}` : '/admin/departments');
                break;
            case 'CourseManagementA':
                navigate(params.courseId ? `/admin/courses?courseId=${params.courseId}` : '/admin/courses');
                break;
            case 'SectionManagementA':
                navigate(params.sectionId ? `/admin/sections?sectionId=${params.sectionId}` : '/admin/sections');
                break;
            case 'InstructorManagementA':
                navigate(params.instructorId ? `/admin/instructors?instructorId=${params.instructorId}` : '/admin/instructors');
                break;
            case 'StudentManagementA':
                navigate(params.studentId ? `/admin/students?studentId=${params.studentId}` : '/admin/students');
                break;
            case 'SemesterManagementA': navigate('/admin/semesters'); break;
            case 'RegistrationWindowManagementA': navigate('/admin/registration-window'); break;
            case 'UniversityManagementA': navigate('/admin/universities'); break;
            case 'GpaPolicyManagementA': navigate('/admin/gpa-policies'); break;
            case 'AuditLogViewerA': navigate('/admin/audit-log'); break;
            case 'AnnouncementsPageA': navigate('/admin/announcements'); break;

            default: navigate('/dashboard'); break;
        }
    };

    return handleSetActivePage;
}