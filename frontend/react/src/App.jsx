import React, { useState } from 'react';
import { Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { getUserRoleFromToken } from './utils/jwt';

import Topbar from './components/Topbar';
import TopbarT from './components/TopbarT';
import TopbarC from './components/TopbarC';
import Sidebar from './components/Sidebar';
import SidebarT from './components/SidebarT';
import SidebarC from './components/SidebarC';
import SidebarMainC from './components/SidebarMainC';
import TopbarA from './components/TopbarA';
import SidebarMainA from './components/SidebarMainA';
import Login from './pages/Login';

// STUDENT PAGES
import HomePage from './pages/HomePage';
import DashboardPage from './pages/DashboardPage';
import ProfilePage from './pages/ProfilePage';
import PersonalInfo from './pages/PersonalInfoPage';
import AdvisorPage from './pages/AdvisorPage';
import ChangePasswordPage from './pages/ChangePasswordPage';
import MyCoursesPage from './pages/MyCoursesPage';
import CalendarPage from './pages/CalendarPage';
import AcademicRecordPage from './pages/AcademicRecordPage';
import NotificationsPage from './pages/NotificationsPage';
import ForgotPass from './pages/ForgotPass';
import Example1Page from './pages/Example1Page';
import AssignmentDetailsPage from './pages/AssignmentDetailsPage';  

// INSTRUCTOR PAGES
import MyCoursesT from './tePages/MyCoursesT';
import NotificationsPageT from './tePages/NotificationsPageT';
import ProfilePageT from './tePages/ProfilePageT';
import ChangePasswordT from './tePages/ChangePasswordT';
import CourseDetailsT from './tePages/CourseDetailsT';

// COORDINATOR PAGES
import ChangePasswordPageC from './coPages/ChangePasswordPageC';
import CourseDetailsC from './coPages/CourseDetailsC';
import MyCoursesC from './coPages/MyCoursesC';
import NotificationsPageC from './coPages/NotificationsPageC';
import ProfilePageC from './coPages/ProfilePageC';
import SectionManagementC from './coPages/SectionManagementC';
import StudentManagementC from './coPages/StudentManagementC';

// ADMIN PAGES
import UserManagementA from './adminPages/UserManagementA';
import ProfilePageA from './adminPages/ProfilePageA';
import ChangePasswordPageA from './adminPages/ChangePasswordPageA';
import FacultyManagementA from './adminPages/FacultyManagementA';
import DepartmentManagementA from './adminPages/DepartmentManagementA';
import CourseManagementA from './adminPages/CourseManagementA';
import SectionManagementA from './adminPages/SectionManagementA';
import InstructorManagementA from './adminPages/InstructorManagementA';
import StudentManagementA from './adminPages/StudentManagementA';

// Returns the default landing route for a given role
function getHomeRouteForRole(role) {
  const normalized = (role || 'student').toLowerCase();
  if (normalized === 'teacher' || normalized === 'instructor') return '/teacher/my-courses';
  if (normalized === 'coordinator' || normalized === 'departmenthead') return '/coordinator/my-courses';
  if (normalized === 'admin') return '/admin/users';
  return '/dashboard';
}

// Route Guard Component
function ProtectedRoute({ allowedRoles, userRole, children }) {
  const token = localStorage.getItem('accessToken') || localStorage.getItem('token');

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // Fall back to userRole prop or localStorage if JWT parsing returns null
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

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();

  // Initialize role from verified JWT claim (fallback to localStorage)
  const [userRole, setUserRole] = useState(
    () => (getUserRoleFromToken() || localStorage.getItem('userRole') || 'student').toLowerCase()
  );

  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [courseSection, setCourseSection] = useState('submissionsC');

  const handleSetUserRole = (role) => {
    const normalizedRole = role.toLowerCase();
    setUserRole(normalizedRole);
    localStorage.setItem('userRole', normalizedRole);
  };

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
      case 'example1': navigate('/example1'); break;
      
      // Dynamic Assignment Details route handling
      case 'assignment-details':
        if (params.enrollmentId && params.assignmentId) {
          navigate(`/courses/${params.enrollmentId}/assignments/${params.assignmentId}`);
        } else {
          navigate('/my-courses');
        }
        break;
      
      // Teacher Pages
      case 'MyCoursesT': navigate('/teacher/my-courses'); break;
      case 'ProfilePageT': navigate('/teacher/profile'); break;
      case 'CourseDetailsT': navigate('/teacher/course-details'); break;
      case 'ChangePasswordT': navigate('/teacher/change-password'); break;

      // Coordinator Pages
      case 'ChangePasswordPageC': navigate('/coordinator/change-password'); break;
      case 'CourseDetailsC': navigate('/coordinator/course-details'); break;
      case 'MyCoursesC': navigate('/coordinator/my-courses'); break;
      case 'NotificationsPageC': navigate('/coordinator/notifications'); break;
      case 'ProfilePageC': navigate('/coordinator/profile'); break;
      case 'SectionManagementC': navigate('/coordinator/section-management'); break;
      case 'StudentManagementC': navigate('/coordinator/student-management'); break;

      // Admin Pages
      case 'UserManagementA': navigate('/admin/users'); break;
      case 'ProfilePageA': navigate('/admin/profile'); break;
      case 'ChangePasswordPageA': navigate('/admin/change-password'); break;
      case 'FacultyManagementA': navigate('/admin/faculties'); break;
      case 'DepartmentManagementA': navigate('/admin/departments'); break;
      case 'CourseManagementA': navigate('/admin/courses'); break;
      case 'SectionManagementA': navigate('/admin/sections'); break;
      case 'InstructorManagementA': navigate('/admin/instructors'); break;
      case 'StudentManagementA': navigate('/admin/students'); break;

      default: navigate('/dashboard'); break;
    }
  };

  const isTeacher = userRole === 'teacher' || userRole === 'instructor';
  const isCoordinator = userRole === 'coordinator' || userRole === 'departmenthead';
  const isAdmin = userRole === 'admin';
  const isCourseDetailC = location.pathname === '/coordinator/course-details';
  const isCourseDetailT = location.pathname === '/teacher/course-details';

  const coordinatorActivePage = location.pathname.startsWith('/coordinator/my-courses')
    ? 'MyCoursesC'
    : location.pathname.startsWith('/coordinator/section-management')
    ? 'SectionManagementC'
    : location.pathname.startsWith('/coordinator/student-management')
    ? 'StudentManagementC'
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
    : '';

  return (
    <Routes>
      {/* Standalone Unprotected Pages */}
      <Route
        path="/login"
        element={
          <Login
            setActivePage={handleSetActivePage}
            setUserRole={handleSetUserRole}
          />
        }
      />
      <Route
        path="/forgot-password"
        element={<ForgotPass setActivePage={handleSetActivePage} />}
      />

      {/* Main Portal App Layout */}
      <Route
        path="/*"
        element={
          !(localStorage.getItem('accessToken') || localStorage.getItem('token')) ? (
            <Navigate to="/login" replace />
          ) : (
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
                isCourseDetailT && <SidebarT setActivePage={handleSetActivePage} />
              ) : isCoordinator ? (
                isCourseDetailC ? (
                  <SidebarC activeSection={courseSection} setActiveSection={setCourseSection} />
                ) : (
                  <SidebarMainC activePage={coordinatorActivePage} setActivePage={handleSetActivePage} />
                )
              ) : isAdmin ? (
                <SidebarMainA activePage={adminActivePage} setActivePage={handleSetActivePage} />
              ) : (
                <Sidebar setActivePage={handleSetActivePage} />
              )}

                <Routes>
                  {/* Fallback Redirect inside Layout */}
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
                  <Route
                    path="home"
                    element={
                      <ProtectedRoute allowedRoles={['student']} userRole={userRole}>
                        <HomePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="dashboard"
                    element={
                      <ProtectedRoute allowedRoles={['student']} userRole={userRole}>
                        <DashboardPage setActivePage={handleSetActivePage} />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="my-courses"
                    element={
                      <ProtectedRoute allowedRoles={['student']} userRole={userRole}>
                        <MyCoursesPage setActivePage={handleSetActivePage} />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="profile"
                    element={
                      <ProtectedRoute allowedRoles={['student']} userRole={userRole}>
                        <ProfilePage setActivePage={handleSetActivePage} />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="personal-info"
                    element={
                      <ProtectedRoute allowedRoles={['student']} userRole={userRole}>
                        <PersonalInfo />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="change-password"
                    element={
                      <ProtectedRoute allowedRoles={['student']} userRole={userRole}>
                        <ChangePasswordPage setActivePage={handleSetActivePage} />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="advisor"
                    element={
                      <ProtectedRoute allowedRoles={['student']} userRole={userRole}>
                        <AdvisorPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="academic-record"
                    element={
                      <ProtectedRoute allowedRoles={['student']} userRole={userRole}>
                        <AcademicRecordPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="notifications"
                    element={
                      <ProtectedRoute allowedRoles={['student']} userRole={userRole}>
                        <NotificationsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="calendar"
                    element={
                      <ProtectedRoute allowedRoles={['student']} userRole={userRole}>
                        <CalendarPage setActivePage={handleSetActivePage} />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="example1"
                    element={
                      <ProtectedRoute allowedRoles={['student']} userRole={userRole}>
                        <Example1Page
                          setActivePage={handleSetActivePage}
                          setSelectedAssignment={setSelectedAssignment}
                        />
                      </ProtectedRoute>
                    }
                  />

                  {/* Dynamic Frontend Route for Assignment Details */}
                  <Route
                    path="courses/:enrollmentId/assignments/:assignmentId"
                    element={
                      <ProtectedRoute allowedRoles={['student']} userRole={userRole}>
                        <AssignmentDetailsPage
                          setActivePage={handleSetActivePage}
                        />
                      </ProtectedRoute>
                    }
                  />

                  {/* Protected Teacher Routes */}
                  <Route
                    path="teacher/my-courses"
                    element={
                      <ProtectedRoute allowedRoles={['teacher']} userRole={userRole}>
                        <MyCoursesT
                          setActivePage={handleSetActivePage}
                          setSelectedCourse={setSelectedCourse}
                        />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="teacher/profile"
                    element={
                      <ProtectedRoute allowedRoles={['teacher']} userRole={userRole}>
                        <ProfilePageT setActivePage={handleSetActivePage} />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="teacher/change-password"
                    element={
                      <ProtectedRoute allowedRoles={['teacher']} userRole={userRole}>
                        <ChangePasswordT setActivePage={handleSetActivePage} />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="teacher/course-details"
                    element={
                      <ProtectedRoute allowedRoles={['teacher']} userRole={userRole}>
                        <CourseDetailsT
                          courseData={selectedCourse}
                          onBack={() => handleSetActivePage('MyCoursesT')}
                        />
                      </ProtectedRoute>
                    }
                  />

                  {/* Protected Coordinator Routes */}
                  <Route
                    path="coordinator/my-courses"
                    element={
                      <ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}>
                        <MyCoursesC
                          setActivePage={handleSetActivePage}
                          setSelectedCourse={setSelectedCourse}
                        />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="coordinator/profile"
                    element={
                      <ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}>
                        <ProfilePageC setActivePage={handleSetActivePage} />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="coordinator/change-password"
                    element={
                      <ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}>
                        <ChangePasswordPageC setActivePage={handleSetActivePage} />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="coordinator/course-details"
                    element={
                      <ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}>
                        <CourseDetailsC
                          courseData={selectedCourse}
                          onBack={() => handleSetActivePage('MyCoursesC')}
                          activeSection={courseSection}
                        />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="coordinator/notifications"
                    element={
                      <ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}>
                        <NotificationsPageC />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="coordinator/section-management"
                    element={
                      <ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}>
                        <SectionManagementC />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="coordinator/student-management"
                    element={
                      <ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}>
                        <StudentManagementC />
                      </ProtectedRoute>
                    }
                  />

                  {/* Protected Admin Routes */}
                  <Route
                    path="admin/users"
                    element={
                      <ProtectedRoute allowedRoles={['admin']} userRole={userRole}>
                        <UserManagementA />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="admin/profile"
                    element={
                      <ProtectedRoute allowedRoles={['admin']} userRole={userRole}>
                        <ProfilePageA setActivePage={handleSetActivePage} />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="admin/change-password"
                    element={
                      <ProtectedRoute allowedRoles={['admin']} userRole={userRole}>
                        <ChangePasswordPageA setActivePage={handleSetActivePage} />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="admin/faculties"
                    element={
                      <ProtectedRoute allowedRoles={['admin']} userRole={userRole}>
                        <FacultyManagementA />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="admin/departments"
                    element={
                      <ProtectedRoute allowedRoles={['admin']} userRole={userRole}>
                        <DepartmentManagementA />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="admin/courses"
                    element={
                      <ProtectedRoute allowedRoles={['admin']} userRole={userRole}>
                        <CourseManagementA />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="admin/sections"
                    element={
                      <ProtectedRoute allowedRoles={['admin']} userRole={userRole}>
                        <SectionManagementA />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="admin/instructors"
                    element={
                      <ProtectedRoute allowedRoles={['admin']} userRole={userRole}>
                        <InstructorManagementA />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="admin/students"
                    element={
                      <ProtectedRoute allowedRoles={['admin']} userRole={userRole}>
                        <StudentManagementA />
                      </ProtectedRoute>
                    }
                  />

                  {/* Wildcard Fallback */}
                  <Route path="*" element={<Navigate to="/login" replace />} />
                </Routes>
              </div>
            </div>
          )
        }
      />
    </Routes>
  );
}
