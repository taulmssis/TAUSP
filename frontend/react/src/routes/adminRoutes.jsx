import React from 'react';
import { Route } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';

import HomePageA from '../adminPages/HomePageA';
import UserManagementA from '../adminPages/UserManagementA';
import ProfilePageA from '../adminPages/ProfilePageA';
import ChangePasswordPageA from '../adminPages/ChangePasswordPageA';
import FacultyManagementA from '../adminPages/FacultyManagementA';
import DepartmentManagementA from '../adminPages/DepartmentManagementA';
import CourseManagementA from '../adminPages/CourseManagementA';
import SectionManagementA from '../adminPages/SectionManagementA';
import InstructorManagementA from '../adminPages/InstructorManagementA';
import StudentManagementA from '../adminPages/StudentManagementA';
import SemesterManagementA from '../adminPages/SemesterManagementA';
import RegistrationWindowManagementA from '../adminPages/RegistrationWindowManagementA';
import UniversityManagementA from '../adminPages/UniversityManagementA';
import GpaPolicyManagementA from '../adminPages/GpaPolicyManagementA';
import AuditLogViewerA from '../adminPages/AuditLogViewerA';
import AnnouncementsPageA from '../adminPages/AnnouncementsPageA';
export default function getAdminRoutes({ userRole, handleSetActivePage }) {
    return [
        <Route key="admin/home"
            path="admin/home"
            element={
                <ProtectedRoute allowedRoles={['admin']} userRole={userRole}>
                    <HomePageA />
                </ProtectedRoute>
            }
        />,
        <Route key="admin/users"
            path="admin/users"
            element={
                <ProtectedRoute allowedRoles={['admin']} userRole={userRole}>
                    <UserManagementA />
                </ProtectedRoute>
            }
        />,
        <Route key="admin/profile"
            path="admin/profile"
            element={
                <ProtectedRoute allowedRoles={['admin']} userRole={userRole}>
                    <ProfilePageA setActivePage={handleSetActivePage} />
                </ProtectedRoute>
            }
        />,
        <Route key="admin/change-password"
            path="admin/change-password"
            element={
                <ProtectedRoute allowedRoles={['admin']} userRole={userRole}>
                    <ChangePasswordPageA setActivePage={handleSetActivePage} />
                </ProtectedRoute>
            }
        />,
        <Route key="admin/faculties"
            path="admin/faculties"
            element={
                <ProtectedRoute allowedRoles={['admin']} userRole={userRole}>
                    <FacultyManagementA />
                </ProtectedRoute>
            }
        />,
        <Route key="admin/departments"
            path="admin/departments"
            element={
                <ProtectedRoute allowedRoles={['admin']} userRole={userRole}>
                    <DepartmentManagementA />
                </ProtectedRoute>
            }
        />,
        <Route key="admin/courses"
            path="admin/courses"
            element={
                <ProtectedRoute allowedRoles={['admin']} userRole={userRole}>
                    <CourseManagementA />
                </ProtectedRoute>
            }
        />,
        <Route key="admin/sections"
            path="admin/sections"
            element={
                <ProtectedRoute allowedRoles={['admin']} userRole={userRole}>
                    <SectionManagementA />
                </ProtectedRoute>
            }
        />,
        <Route key="admin/instructors"
            path="admin/instructors"
            element={
                <ProtectedRoute allowedRoles={['admin']} userRole={userRole}>
                    <InstructorManagementA />
                </ProtectedRoute>
            }
        />,
        <Route key="admin/students"
            path="admin/students"
            element={
                <ProtectedRoute allowedRoles={['admin']} userRole={userRole}>
                    <StudentManagementA />
                </ProtectedRoute>
            }
        />,
        <Route key="admin/semesters"
            path="admin/semesters"
            element={
                <ProtectedRoute allowedRoles={['admin']} userRole={userRole}>
                    <SemesterManagementA />
                </ProtectedRoute>
            }
        />,
        <Route key="admin/registration-window"
            path="admin/registration-window"
            element={
                <ProtectedRoute allowedRoles={['admin']} userRole={userRole}>
                    <RegistrationWindowManagementA />
                </ProtectedRoute>
            }
        />,
        <Route key="admin/universities"
            path="admin/universities"
            element={
                <ProtectedRoute allowedRoles={['admin']} userRole={userRole}>
                    <UniversityManagementA />
                </ProtectedRoute>
            }
        />,
        <Route key="admin/gpa-policies"
            path="admin/gpa-policies"
            element={
                <ProtectedRoute allowedRoles={['admin']} userRole={userRole}>
                    <GpaPolicyManagementA />
                </ProtectedRoute>
            }
        />,
        <Route key="admin/audit-log"
            path="admin/audit-log"
            element={
                <ProtectedRoute allowedRoles={['admin']} userRole={userRole}>
                    <AuditLogViewerA />
                </ProtectedRoute>
            }
        />,
        <Route key="admin/announcements"
            path="admin/announcements"
            element={
                <ProtectedRoute allowedRoles={['admin']} userRole={userRole}>
                    <AnnouncementsPageA />
                </ProtectedRoute>
            }
        />
    ];
}
