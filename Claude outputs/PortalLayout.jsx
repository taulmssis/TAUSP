import React from 'react';
import { useLocation } from 'react-router-dom';

import Topbar from '../components/Topbar';
import TopbarT from '../components/TopbarT';
import TopbarC from '../components/TopbarC';
import TopbarA from '../components/TopbarA';
import Sidebar from '../components/Sidebar';
import SidebarT from '../components/SidebarT';
import SidebarC from '../components/SidebarC';
import SidebarMainC from '../components/SidebarMainC';
import SidebarMainA from '../components/SidebarMainA';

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
    const isCourseDetailC = location.pathname === '/coordinator/course-details';
    const isCourseDetailT = location.pathname.startsWith('/teacher/course-details');

    const coordinatorActivePage = location.pathname.startsWith('/coordinator/my-courses')
        ? 'MyCoursesC'
        : location.pathname.startsWith('/coordinator/section-management')
            ? 'SectionManagementC'
            : location.pathname.startsWith('/coordinator/student-management')
                ? 'StudentManagementC'
                : '';

    // NEW: Sidebar has always accepted an `activePage` prop (it checks
    // activePage === 'home' / 'dashboard' / 'my-courses' to decide which nav
    // item gets the active highlight), but nothing here was ever passing it
    // in - so the student sidebar's "active page" state was permanently
    // empty and no nav item ever highlighted. Derived the same way
    // coordinatorActivePage/adminActivePage already are, from the route.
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

    return (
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
                    isCourseDetailT && (
                        <SidebarT activeSection={teacherCourseSection} setActiveSection={setTeacherCourseSection} />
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
}
