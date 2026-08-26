import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { getUserRoleFromToken } from '../utils/jwt';

// STUDENT PAGES
import HomePage from '../pages/HomePage';
import DashboardPage from '../pages/DashboardPage';
import ProfilePage from '../pages/ProfilePage';
import PersonalInfo from '../pages/PersonalInfoPage';
import AdvisorPage from '../pages/AdvisorPage';
import ChangePasswordPage from '../pages/ChangePasswordPage';
import MyCoursesPage from '../pages/MyCoursesPage';
import CalendarPage from '../pages/CalendarPage';
import AcademicRecordPage from '../pages/AcademicRecordPage';
import NotificationsPage from '../pages/NotificationsPage';
import Example1Page from '../pages/Example1Page';
import AssignmentDetailsPage from '../pages/AssignmentDetailsPage';

// INSTRUCTOR PAGES
import MyCoursesT from '../tePages/MyCoursesT';
import NotificationsPageT from '../tePages/NotificationsPageT';
import ProfilePageT from '../tePages/ProfilePageT';
import ChangePasswordT from '../tePages/ChangePasswordT';
import CourseDetailsT from '../tePages/CourseDetailsT';

// COORDINATOR PAGES
import ChangePasswordPageC from '../coPages/ChangePasswordPageC';
import CourseDetailsC from '../coPages/CourseDetailsC';
import MyCoursesC from '../coPages/MyCoursesC';
import NotificationsPageC from '../coPages/NotificationsPageC';
import ProfilePageC from '../coPages/ProfilePageC';
import SectionManagementC from '../coPages/SectionManagementC';
import StudentManagementC from '../coPages/StudentManagementC';

// ADMIN PAGES
import UserManagementA from '../adminPages/UserManagementA';
import ProfilePageA from '../adminPages/ProfilePageA';
import ChangePasswordPageA from '../adminPages/ChangePasswordPageA';
import FacultyManagementA from '../adminPages/FacultyManagementA';
import DepartmentManagementA from '../adminPages/DepartmentManagementA';
import CourseManagementA from '../adminPages/CourseManagementA';
import SectionManagementA from '../adminPages/SectionManagementA';
import InstructorManagementA from '../adminPages/InstructorManagementA';
import StudentManagementA from '../adminPages/StudentManagementA';

export function getHomeRouteForRole(role) {
  const normalized = (role || 'student').toLowerCase();
  if (normalized === 'teacher' || normalized === 'instructor') return '/teacher/my-courses';
  if (normalized === 'coordinator' || normalized === 'departmenthead') return '/coordinator/my-courses';
  if (normalized === 'admin') return '/admin/users';
  return '/dashboard';
}

function ProtectedRoute({ allowedRoles, userRole, children }) {
  const token = localStorage.getItem('accessToken') || localStorage.getItem('token');

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  const decodedRole = getUserRoleFromToken();
  const savedRole = localStorage.getItem('userRole');
  const activeRole = (decodedRole || userRole || savedRole || 'student').toLowerCase();
  
  const isTeacherRole = activeRole === 'teacher' || activeRole === 'instructor';
  const isCoordinatorRole = activeRole === 'coordinator' || activeRole === 'departmenthead';

  const hasAccess = allowedRoles.some((role) => {
    const targetRole = role.toLowerCase();
    if (targetRole === 'teacher' && isTeacherRole) return true;
    if (targetRole === 'coordinator' && isCoordinatorRole) return true;
    return targetRole === activeRole;
  });

  if (!hasAccess) {
    return <Navigate to={getHomeRouteForRole(activeRole)} replace />;
  }

  return children;
}

export default function AppRoutes({
  userRole,
  handleSetActivePage,
  selectedCourse,
  setSelectedCourse,
  setSelectedAssignment,
  courseSection
}) {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <Navigate
            to={getHomeRouteForRole(localStorage.getItem('userRole') || userRole)}
            replace
          />
        }
      />

      {/* Protected Student Routes */}
      <Route path="home" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><HomePage /></ProtectedRoute>} />
      <Route path="dashboard" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><DashboardPage setActivePage={handleSetActivePage} /></ProtectedRoute>} />
      <Route path="my-courses" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><MyCoursesPage setActivePage={handleSetActivePage} /></ProtectedRoute>} />
      <Route path="profile" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><ProfilePage setActivePage={handleSetActivePage} /></ProtectedRoute>} />
      <Route path="personal-info" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><PersonalInfo /></ProtectedRoute>} />
      <Route path="change-password" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><ChangePasswordPage setActivePage={handleSetActivePage} /></ProtectedRoute>} />
      <Route path="advisor" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><AdvisorPage /></ProtectedRoute>} />
      <Route path="academic-record" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><AcademicRecordPage /></ProtectedRoute>} />
      <Route path="notifications" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><NotificationsPage /></ProtectedRoute>} />
      <Route path="calendar" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><CalendarPage setActivePage={handleSetActivePage} /></ProtectedRoute>} />
      <Route path="example1" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><Example1Page setActivePage={handleSetActivePage} setSelectedAssignment={setSelectedAssignment} /></ProtectedRoute>} />
      <Route path="courses/:enrollmentId/assignments/:assignmentId" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><AssignmentDetailsPage setActivePage={handleSetActivePage} /></ProtectedRoute>} />

      {/* Protected Teacher Routes */}
      <Route path="teacher/my-courses" element={<ProtectedRoute allowedRoles={['teacher']} userRole={userRole}><MyCoursesT setActivePage={handleSetActivePage} setSelectedCourse={setSelectedCourse} /></ProtectedRoute>} />
      <Route path="teacher/profile" element={<ProtectedRoute allowedRoles={['teacher']} userRole={userRole}><ProfilePageT setActivePage={handleSetActivePage} /></ProtectedRoute>} />
      <Route path="teacher/change-password" element={<ProtectedRoute allowedRoles={['teacher']} userRole={userRole}><ChangePasswordT setActivePage={handleSetActivePage} /></ProtectedRoute>} />
      <Route path="teacher/course-details" element={<ProtectedRoute allowedRoles={['teacher']} userRole={userRole}><CourseDetailsT courseData={selectedCourse} onBack={() => handleSetActivePage('MyCoursesT')} /></ProtectedRoute>} />

      {/* Protected Coordinator Routes */}
      <Route path="coordinator/my-courses" element={<ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}><MyCoursesC setActivePage={handleSetActivePage} setSelectedCourse={setSelectedCourse} /></ProtectedRoute>} />
      <Route path="coordinator/profile" element={<ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}><ProfilePageC setActivePage={handleSetActivePage} /></ProtectedRoute>} />
      <Route path="coordinator/change-password" element={<ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}><ChangePasswordPageC setActivePage={handleSetActivePage} /></ProtectedRoute>} />
      <Route path="coordinator/course-details" element={<ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}><CourseDetailsC courseData={selectedCourse} onBack={() => handleSetActivePage('MyCoursesC')} activeSection={courseSection} /></ProtectedRoute>} />
      <Route path="coordinator/notifications" element={<ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}><NotificationsPageC /></ProtectedRoute>} />
      <Route path="coordinator/section-management" element={<ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}><SectionManagementC /></ProtectedRoute>} />
      <Route path="coordinator/student-management" element={<ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}><StudentManagementC /></ProtectedRoute>} />

      {/* Protected Admin Routes */}
      <Route path="admin/users" element={<ProtectedRoute allowedRoles={['admin']} userRole={userRole}><UserManagementA /></ProtectedRoute>} />
      <Route path="admin/profile" element={<ProtectedRoute allowedRoles={['admin']} userRole={userRole}><ProfilePageA setActivePage={handleSetActivePage} /></ProtectedRoute>} />
      <Route path="admin/change-password" element={<ProtectedRoute allowedRoles={['admin']} userRole={userRole}><ChangePasswordPageA setActivePage={handleSetActivePage} /></ProtectedRoute>} />
      <Route path="admin/faculties" element={<ProtectedRoute allowedRoles={['admin']} userRole={userRole}><FacultyManagementA /></ProtectedRoute>} />
      <Route path="admin/departments" element={<ProtectedRoute allowedRoles={['admin']} userRole={userRole}><DepartmentManagementA /></ProtectedRoute>} />
      <Route path="admin/courses" element={<ProtectedRoute allowedRoles={['admin']} userRole={userRole}><CourseManagementA /></ProtectedRoute>} />
      <Route path="admin/sections" element={<ProtectedRoute allowedRoles={['admin']} userRole={userRole}><SectionManagementA /></ProtectedRoute>} />
      <Route path="admin/instructors" element={<ProtectedRoute allowedRoles={['admin']} userRole={userRole}><InstructorManagementA /></ProtectedRoute>} />
      <Route path="admin/students" element={<ProtectedRoute allowedRoles={['admin']} userRole={userRole}><StudentManagementA /></ProtectedRoute>} />

      {/* Wildcard Fallback */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
