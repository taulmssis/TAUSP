import React, { useState } from 'react';
import { Routes, Route, useNavigate, Navigate } from 'react-router-dom';
import { getUserRoleFromToken } from './utils/jwt';

import Topbar from './components/Topbar';
import TopbarT from './components/TopbarT';
import Sidebar from './components/Sidebar';
import SidebarT from './components/SidebarT';
import Login from './pages/Login';

// STUDENT PAGES
import HomePage from './pages/HomePage';import React, { useState } from 'react';
import { Routes, Route, useNavigate, Navigate } from 'react-router-dom';
import { getUserRoleFromToken } from './utils/jwt';

import Topbar from './components/Topbar';
import TopbarT from './components/TopbarT';
import Sidebar from './components/Sidebar';
import SidebarT from './components/SidebarT';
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
import NotificationsPageC from './coPages/NotificationsPageC';
import ProfilePageC from './coPages/ProfilePageC';
import SectionManagementC from './coPages/SectionManagementC';
import StudentManagementC from './coPages/StudentManagementC';

// Route Guard Component
function ProtectedRoute({ allowedRoles, userRole, children }) {
  const token = localStorage.getItem('accessToken') || localStorage.getItem('token');

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  const activeRole = (getUserRoleFromToken() || userRole || 'student').toLowerCase();
  const isTeacherRole = activeRole === 'teacher' || activeRole === 'instructor' || activeRole === 'coordinator';
  
  const hasAccess = allowedRoles.some((role) => {
    if (role === 'teacher' && (activeRole === 'teacher' || activeRole === 'instructor')) return true;
    return role.toLowerCase() === activeRole;
  });

  if (!hasAccess) {
    return <Navigate to={isTeacherRole ? '/teacher/my-courses' : '/dashboard'} replace />;
  }

  return children;
}

export default function App() {
  const navigate = useNavigate();
  
  const [userRole, setUserRole] = useState(
    () => (getUserRoleFromToken() || localStorage.getItem('userRole') || 'student').toLowerCase()
  );
  
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [selectedCourse, setSelectedCourse] = useState(null);

  const handleSetUserRole = (role) => {
    const normalizedRole = role.toLowerCase();
    setUserRole(normalizedRole);
    localStorage.setItem('userRole', normalizedRole);
  };

  const handleSetActivePage = (pageName) => {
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
      case 'assignment-details': navigate('/assignment-details'); break;
      
      // Teacher Pages
      case 'MyCoursesT': navigate('/teacher/my-courses'); break;
      case 'ProfilePageT': navigate('/teacher/profile'); break;
      case 'CourseDetailsT': navigate('/teacher/course-details'); break;
      case 'ChangePasswordT': navigate('/teacher/change-password'); break;
      case 'NotificationsPageT': navigate('/teacher/notifications'); break;

      // Coordinator Pages
      case 'MyCoursesC': navigate('/coordinator/my-courses'); break;
      case 'ChangePasswordPageC': navigate('/coordinator/change-password'); break;
      case 'CourseDetailsC': navigate('/coordinator/course-details'); break;
      case 'NotificationsPageC': navigate('/coordinator/notifications'); break;
      case 'ProfilePageC': navigate('/coordinator/profile'); break;
      case 'SectionManagementC': navigate('/coordinator/section-management'); break;
      case 'StudentManagementC': navigate('/coordinator/student-management'); break;

      default: navigate('/dashboard');
    }
  };

  const isTeacher = userRole === 'teacher' || userRole === 'instructor' || userRole === 'coordinator';

  return (
    <Routes>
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

      <Route
        path="/*"
        element={
          <div className="app-container">
            {isTeacher ? (
              <TopbarT setActivePage={handleSetActivePage} userRole={userRole} />
            ) : (
              <Topbar setActivePage={handleSetActivePage} userRole={userRole} />
            )}

            <div className="layout">
              {isTeacher ? (
                <SidebarT setActivePage={handleSetActivePage} />
              ) : (
                <Sidebar setActivePage={handleSetActivePage} />
              )}

              <Routes>
                <Route
                  path="/"
                  element={
                    <Navigate
                      to={isTeacher ? '/teacher/my-courses' : '/dashboard'}
                      replace
                    />
                  }
                />

                {/* Protected Student Routes */}
                <Route path="home" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><HomePage /></ProtectedRoute>} />
                <Route path="dashboard" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><DashboardPage setActivePage={handleSetActivePage} setSelectedCourse={setSelectedCourse} /></ProtectedRoute>} />
                <Route path="my-courses" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><MyCoursesPage setActivePage={handleSetActivePage} setSelectedCourse={setSelectedCourse} /></ProtectedRoute>} />
                <Route path="profile" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><ProfilePage setActivePage={handleSetActivePage} /></ProtectedRoute>} />
                <Route path="personal-info" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><PersonalInfo /></ProtectedRoute>} />
                <Route path="change-password" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><ChangePasswordPage setActivePage={handleSetActivePage} /></ProtectedRoute>} />
                <Route path="advisor" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><AdvisorPage /></ProtectedRoute>} />
                <Route path="academic-record" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><AcademicRecordPage /></ProtectedRoute>} />
                <Route path="notifications" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><NotificationsPage /></ProtectedRoute>} />
                <Route path="calendar" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><CalendarPage setActivePage={handleSetActivePage} /></ProtectedRoute>} />
                <Route path="example1" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><Example1Page setActivePage={handleSetActivePage} setSelectedAssignment={setSelectedAssignment} selectedCourse={selectedCourse} /></ProtectedRoute>} />
                <Route path="assignment-details" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><AssignmentDetailsPage assignment={selectedAssignment} setActivePage={handleSetActivePage} /></ProtectedRoute>} />

                {/* Protected Teacher Routes */}
                <Route
                  path="teacher/my-courses"
                  element={
                    <ProtectedRoute allowedRoles={['teacher', 'instructor']} userRole={userRole}>
                      <MyCoursesT
                        setActivePage={handleSetActivePage}
                        setSelectedCourse={setSelectedCourse}
                        isCoordinator={false}
                      />
                    </ProtectedRoute>
                  }
                />
                <Route path="teacher/profile" element={<ProtectedRoute allowedRoles={['teacher', 'instructor']} userRole={userRole}><ProfilePageT setActivePage={handleSetActivePage} /></ProtectedRoute>} />
                <Route path="teacher/change-password" element={<ProtectedRoute allowedRoles={['teacher', 'instructor']} userRole={userRole}><ChangePasswordT setActivePage={handleSetActivePage} /></ProtectedRoute>} />
                <Route path="teacher/course-details" element={<ProtectedRoute allowedRoles={['teacher', 'instructor']} userRole={userRole}><CourseDetailsT courseData={selectedCourse} onBack={() => handleSetActivePage('MyCoursesT')} /></ProtectedRoute>} />
                <Route path="teacher/notifications" element={<ProtectedRoute allowedRoles={['teacher', 'instructor']} userRole={userRole}><NotificationsPageT /></ProtectedRoute>} />

                {/* Protected Coordinator Routes */}
                <Route
                  path="coordinator/my-courses"
                  element={
                    <ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}>
                      <MyCoursesT
                        setActivePage={handleSetActivePage}
                        setSelectedCourse={setSelectedCourse}
                        isCoordinator={true}
                      />
                    </ProtectedRoute>
                  }
                />
                <Route path="coordinator/profile" element={<ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}><ProfilePageC setActivePage={handleSetActivePage} /></ProtectedRoute>} />
                <Route path="coordinator/change-password" element={<ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}><ChangePasswordPageC setActivePage={handleSetActivePage} /></ProtectedRoute>} />
                <Route path="coordinator/course-details" element={<ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}><CourseDetailsC courseData={selectedCourse} onBack={() => handleSetActivePage('MyCoursesC')} /></ProtectedRoute>} />
                <Route path="coordinator/notifications" element={<ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}><NotificationsPageC /></ProtectedRoute>} />
                <Route path="coordinator/section-management" element={<ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}><SectionManagementC /></ProtectedRoute>} />
                <Route path="coordinator/student-management" element={<ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}><StudentManagementC /></ProtectedRoute>} />

                <Route path="*" element={<Navigate to="/login" replace />} />
              </Routes>
            </div>
          </div>
        }
      />
    </Routes>
  );
}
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
import NotificationsPageC from './coPages/NotificationsPageC';
import ProfilePageC from './coPages/ProfilePageC';
import SectionManagementC from './coPages/SectionManagementC';
import StudentManagementC from './coPages/StudentManagementC';

// Route Guard Component
function ProtectedRoute({ allowedRoles, userRole, children }) {
  const token = localStorage.getItem('accessToken') || localStorage.getItem('token');

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  const activeRole = (getUserRoleFromToken() || userRole || 'student').toLowerCase();
  const isTeacherRole = activeRole === 'teacher' || activeRole === 'instructor' || activeRole === 'coordinator';
  
  const hasAccess = allowedRoles.some((role) => {
    if (role === 'teacher' && (activeRole === 'teacher' || activeRole === 'instructor')) return true;
    return role.toLowerCase() === activeRole;
  });

  if (!hasAccess) {
    return <Navigate to={isTeacherRole ? '/teacher/my-courses' : '/dashboard'} replace />;
  }

  return children;
}

export default function App() {
  const navigate = useNavigate();
  
  const [userRole, setUserRole] = useState(
    () => (getUserRoleFromToken() || localStorage.getItem('userRole') || 'student').toLowerCase()
  );
  
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [selectedCourse, setSelectedCourse] = useState(null);

  const handleSetUserRole = (role) => {
    const normalizedRole = role.toLowerCase();
    setUserRole(normalizedRole);
    localStorage.setItem('userRole', normalizedRole);
  };

  const handleSetActivePage = (pageName) => {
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
      case 'assignment-details': navigate('/assignment-details'); break;
      
      // Teacher Pages
      case 'MyCoursesT': navigate('/teacher/my-courses'); break;
      case 'ProfilePageT': navigate('/teacher/profile'); break;
      case 'CourseDetailsT': navigate('/teacher/course-details'); break;
      case 'ChangePasswordT': navigate('/teacher/change-password'); break;
      case 'NotificationsPageT': navigate('/teacher/notifications'); break;

      // Coordinator Pages
      case 'MyCoursesC': navigate('/coordinator/my-courses'); break;
      case 'ChangePasswordPageC': navigate('/coordinator/change-password'); break;
      case 'CourseDetailsC': navigate('/coordinator/course-details'); break;
      case 'NotificationsPageC': navigate('/coordinator/notifications'); break;
      case 'ProfilePageC': navigate('/coordinator/profile'); break;
      case 'SectionManagementC': navigate('/coordinator/section-management'); break;
      case 'StudentManagementC': navigate('/coordinator/student-management'); break;

      default: navigate('/dashboard');
    }
  };

  const isTeacher = userRole === 'teacher' || userRole === 'instructor' || userRole === 'coordinator';

  return (
    <Routes>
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

      <Route
        path="/*"
        element={
          <div className="app-container">
            {isTeacher ? (
              <TopbarT setActivePage={handleSetActivePage} userRole={userRole} />
            ) : (
              <Topbar setActivePage={handleSetActivePage} userRole={userRole} />
            )}

            <div className="layout">
              {isTeacher ? (
                <SidebarT setActivePage={handleSetActivePage} />
              ) : (
                <Sidebar setActivePage={handleSetActivePage} />
              )}

              <Routes>
                <Route
                  path="/"
                  element={
                    <Navigate
                      to={isTeacher ? '/teacher/my-courses' : '/dashboard'}
                      replace
                    />
                  }
                />

                {/* Protected Student Routes */}
                <Route path="home" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><HomePage /></ProtectedRoute>} />
                <Route path="dashboard" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><DashboardPage setActivePage={handleSetActivePage} setSelectedCourse={setSelectedCourse} /></ProtectedRoute>} />
                <Route path="my-courses" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><MyCoursesPage setActivePage={handleSetActivePage} setSelectedCourse={setSelectedCourse} /></ProtectedRoute>} />
                <Route path="profile" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><ProfilePage setActivePage={handleSetActivePage} /></ProtectedRoute>} />
                <Route path="personal-info" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><PersonalInfo /></ProtectedRoute>} />
                <Route path="change-password" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><ChangePasswordPage setActivePage={handleSetActivePage} /></ProtectedRoute>} />
                <Route path="advisor" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><AdvisorPage /></ProtectedRoute>} />
                <Route path="academic-record" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><AcademicRecordPage /></ProtectedRoute>} />
                <Route path="notifications" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><NotificationsPage /></ProtectedRoute>} />
                <Route path="calendar" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><CalendarPage setActivePage={handleSetActivePage} /></ProtectedRoute>} />
                <Route path="example1" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><Example1Page setActivePage={handleSetActivePage} setSelectedAssignment={setSelectedAssignment} selectedCourse={selectedCourse} /></ProtectedRoute>} />
                <Route path="assignment-details" element={<ProtectedRoute allowedRoles={['student']} userRole={userRole}><AssignmentDetailsPage assignment={selectedAssignment} setActivePage={handleSetActivePage} /></ProtectedRoute>} />

                {/* Protected Teacher Routes */}
                <Route
                  path="teacher/my-courses"
                  element={
                    <ProtectedRoute allowedRoles={['teacher', 'instructor']} userRole={userRole}>
                      <MyCoursesT
                        setActivePage={handleSetActivePage}
                        setSelectedCourse={setSelectedCourse}
                        isCoordinator={false}
                      />
                    </ProtectedRoute>
                  }
                />
                <Route path="teacher/profile" element={<ProtectedRoute allowedRoles={['teacher', 'instructor']} userRole={userRole}><ProfilePageT setActivePage={handleSetActivePage} /></ProtectedRoute>} />
                <Route path="teacher/change-password" element={<ProtectedRoute allowedRoles={['teacher', 'instructor']} userRole={userRole}><ChangePasswordT setActivePage={handleSetActivePage} /></ProtectedRoute>} />
                <Route path="teacher/course-details" element={<ProtectedRoute allowedRoles={['teacher', 'instructor']} userRole={userRole}><CourseDetailsT courseData={selectedCourse} onBack={() => handleSetActivePage('MyCoursesT')} /></ProtectedRoute>} />
                <Route path="teacher/notifications" element={<ProtectedRoute allowedRoles={['teacher', 'instructor']} userRole={userRole}><NotificationsPageT /></ProtectedRoute>} />

                {/* Protected Coordinator Routes */}
                <Route
                  path="coordinator/my-courses"
                  element={
                    <ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}>
                      <MyCoursesT
                        setActivePage={handleSetActivePage}
                        setSelectedCourse={setSelectedCourse}
                        isCoordinator={true}
                      />
                    </ProtectedRoute>
                  }
                />
                <Route path="coordinator/profile" element={<ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}><ProfilePageC setActivePage={handleSetActivePage} /></ProtectedRoute>} />
                <Route path="coordinator/change-password" element={<ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}><ChangePasswordPageC setActivePage={handleSetActivePage} /></ProtectedRoute>} />
                <Route path="coordinator/course-details" element={<ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}><CourseDetailsC courseData={selectedCourse} onBack={() => handleSetActivePage('MyCoursesC')} /></ProtectedRoute>} />
                <Route path="coordinator/notifications" element={<ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}><NotificationsPageC /></ProtectedRoute>} />
                <Route path="coordinator/section-management" element={<ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}><SectionManagementC /></ProtectedRoute>} />
                <Route path="coordinator/student-management" element={<ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}><StudentManagementC /></ProtectedRoute>} />

                <Route path="*" element={<Navigate to="/login" replace />} />
              </Routes>
            </div>
          </div>
        }
      />
    </Routes>
  );
}
