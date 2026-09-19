import React from 'react';
import { useLocation } from 'react-router-dom';

import Topbar from '../components/Topbar';
import TopbarT from '../components/TopbarT';
import TopbarC from '../components/TopbarC';
import TopbarA from '../components/TopbarA';
import Sidebar from '../components/Sidebar';
import SidebarT from '../components/SidebarT';
import SidebarMainT from '../components/SidebarMainT';
import SidebarC from '../components/SidebarC';
import SidebarMainC from '../components/SidebarMainC';
import SidebarMainA from '../components/SidebarMainA';
import { AnnouncementsProvider } from '../context/AnnouncementsContext';
import { LanguageProvider } from '../i18n/LanguageContext';

export default function PortalLayout({
    userRole,
    handleSetActivePage,
    courseSection,
    setCourseSection,
    teacherCourseSection,
    setTeacherCourseSection,
    children,
}) {
    const location = useLocation();

    const isTeacher = userRole === 'teacher' || userRole === 'instructor';
    const isCoordinator = userRole === 'coordinator' || userRole === 'departmenthead';
    const isAdmin = userRole === 'admin';
    const isStudent = !isTeacher && !isCoordinator && !isAdmin;
    const isCourseDetailC = location.pathname.startsWith('/coordinator/course-details');
    const isCourseDetailT = location.pathname.startsWith('/teacher/course-details');

    const coordinatorActivePage = location.pathname.startsWith('/coordinator/home')
        ? 'HomePageC'
        : location.pathname.startsWith('/coordinator/my-courses')
            ? 'MyCoursesC'
            : location.pathname.startsWith('/coordinator/section-management')
                ? 'SectionManagementC'
                : location.pathname.startsWith('/coordinator/student-management')
                    ? 'StudentManagementC'
                    : '';

    const teacherActivePage = location.pathname.startsWith('/teacher/home')
        ? 'HomePageT'
        : location.pathname.startsWith('/teacher/my-courses')
            ? 'MyCoursesT'
            : '';

    const studentActivePage = location.pathname.startsWith('/home')
        ? 'home'
        : location.pathname.startsWith('/dashboard')
            ? 'dashboard'
            : location.pathname.startsWith('/my-courses')
                ? 'my-courses'
                : '';

    const adminActivePage = location.pathname.startsWith('/admin/users')
        ? 'UserManagementA'
        : location.pathname.startsWith('/admin/profile')
            ? 'ProfilePageA'
            : location.pathname.startsWith('/admin/faculties')
                ? 'FacultyManagementA'
                : location.pathname.startsWith('/admin/departments')
                    ? 'DepartmentManagementA'
                    : location.pathname.startsWith('/admin/courses')
                        ? 'CourseManagementA'
                        : location.pathname.startsWith('/admin/sections')
                            ? 'SectionManagementA'
                            : location.pathname.startsWith('/admin/instructors')
                                ? 'InstructorManagementA'
                                : location.pathname.startsWith('/admin/students')
                                    ? 'StudentManagementA'
                                    : location.pathname.startsWith('/admin/semesters')
                                        ? 'SemesterManagementA'
                                        : location.pathname.startsWith('/admin/universities')
                                            ? 'UniversityManagementA'
                                            : location.pathname.startsWith('/admin/gpa-policies')
                                                ? 'GpaPolicyManagementA'
                                                : location.pathname.startsWith('/admin/audit-log')
                                                    ? 'AuditLogViewerA'
                                                    : location.pathname.startsWith('/admin/announcements')
                                                        ? 'AnnouncementsPageA'
                                                        : '';

    const content = (
        <div className="app-container">
            {isTeacher ? (
                <TopbarT setActivePage={handleSetActivePage} userRole={userRole} />
            ) : isCoordinator ? (
                <TopbarC setActivePage={handleSetActivePage} />
            ) : isAdmin ? (
                <TopbarA setActivePage={handleSetActivePage} />
            ) : (
                <Topbar setActivePage={handleSetActivePage} userRole={userRole} />
            )}

            <div className="layout">
                {isTeacher ? (
                    isCourseDetailT ? (
                        <SidebarT activeSection={teacherCourseSection} setActiveSection={setTeacherCourseSection} />
                    ) : (
                        <SidebarMainT activePage={teacherActivePage} setActivePage={handleSetActivePage} />
                    )
                ) : isCoordinator ? (
                    isCourseDetailC ? (
                        <SidebarC activeSection={courseSection} setActiveSection={setCourseSection} />
                    ) : (
                        <SidebarMainC activePage={coordinatorActivePage} setActivePage={handleSetActivePage} />
                    )
                ) : isAdmin ? (
                    <SidebarMainA activePage={adminActivePage} setActivePage={handleSetActivePage} />
                ) : (
                    <Sidebar setActivePage={handleSetActivePage} activePage={studentActivePage} />
                )}

                {children}
            </div>
        </div>
    );

    // Students and staff (instructor / coordinator) each get their own self-scoped
    // announcements feed with server-side read tracking, mounted once here so the
    // bell, the Notifications page and the Home widgets all share the same state.
    // Admin has no notification feed (its topbar has no bell), so it gets no announcements
    // provider - it gets the EN/AZ language provider instead (persisted in localStorage,
    // keeps <html lang> in sync). Other roles are untouched and stay English.
    if (isAdmin) return <LanguageProvider>{content}</LanguageProvider>;

    return (
        <AnnouncementsProvider audience={isStudent ? 'student' : 'staff'}>
            {content}
        </AnnouncementsProvider>
    );
}
