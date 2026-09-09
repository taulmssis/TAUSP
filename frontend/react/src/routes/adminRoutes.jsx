import React from 'react';
import { Route } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';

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
import UniversityManagementA from '../adminPages/UniversityManagementA';
import GpaPolicyManagementA from '../adminPages/GpaPolicyManagementA';
import AuditLogViewerA from '../adminPages/AuditLogViewerA';
import AnnouncementsPageA from '../adminPages/AnnouncementsPageA';

// Admin portal routes, extracted from App.jsx so the root router file doesn't
// have to carry every role's route table inline. Called as a plain function
// (not rendered as a component) so React Router's <Routes> sees a flat array
// of <Route> elements, exactly as if they were written inline.
export default function getAdminRoutes({ userRole, handleSetActivePage }) {
  return [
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
