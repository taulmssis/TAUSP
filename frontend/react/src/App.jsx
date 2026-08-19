import React, { useState } from 'react';
import { Routes, Route, useNavigate, Navigate } from 'react-router-dom';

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

export default function App() {
  const navigate = useNavigate();
  const [userRole, setUserRole] = useState(
    () => localStorage.getItem('userRole') || 'student'
  );
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [selectedCourse, setSelectedCourse] = useState(null);

  const handleSetUserRole = (role) => {
    setUserRole(role);
    localStorage.setItem('userRole', role);
  };

  // Helper function for backwards compatibility with legacy call sites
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
      default: navigate('/dashboard');

    }
  };

  return (
    <Routes>
      {/* Standalone Pages */}
      <Route path="/login" 
      element={
        <Login 
          setActivePage={handleSetActivePage} 
          setUserRole={handleSetUserRole} />} />
      <Route path="/forgot-password" element={<ForgotPass setActivePage={handleSetActivePage} />} />

      {/* Main Portal App Layout */}
      <Route
        path="/*"
        element={
          <div className="app-container">
            {userRole === 'teacher' ? (
              <TopbarT setActivePage={handleSetActivePage} userRole={userRole} />
            ) : (
              <Topbar setActivePage={handleSetActivePage} userRole={userRole} />
            )}

            <div className="layout">
              {userRole !== 'teacher' && (
                <Sidebar setActivePage={handleSetActivePage} />
              )}

              <Routes>
                {/* Fallback redirect */}
                <Route path="/" element={<Navigate to="/login" replace />} />

                {/* Student Routes */}
                <Route path="home" element={<HomePage />} />
                <Route path="dashboard" element={<DashboardPage setActivePage={handleSetActivePage} />} />
                <Route path="my-courses" element={<MyCoursesPage setActivePage={handleSetActivePage} />} />
                <Route path="profile" element={<ProfilePage setActivePage={handleSetActivePage} />} />
                <Route path="personal-info" element={<PersonalInfo />} />
                <Route path="change-password" element={<ChangePasswordPage setActivePage={handleSetActivePage} />} />
                <Route path="advisor" element={<AdvisorPage />} />
                <Route path="academic-record" element={<AcademicRecordPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="calendar" element={<CalendarPage setActivePage={handleSetActivePage} />} />
                <Route path="example1" element={<Example1Page setActivePage={handleSetActivePage} setSelectedAssignment={setSelectedAssignment} />} />
                <Route path="assignment-details" element={<AssignmentDetailsPage assignment={selectedAssignment} setActivePage={handleSetActivePage} />} />

                {/* Teacher Routes */}
                <Route 
                  path="teacher/my-courses" 
                  element={
                    <MyCoursesT  
                      setActivePage={handleSetActivePage} 
                      setSelectedCourse={setSelectedCourse} />} />
                <Route 
                  path="teacher/profile" 
                  element={
                    <ProfilePageT 
                      setActivePage={handleSetActivePage} />} />
                <Route 
                  path="teacher/change-password" 
                  element={
                    <ChangePasswordT 
                      setActivePage={handleSetActivePage} /> } />
                <Route 
                  path="teacher/course-details" 
                  element={
                    <CourseDetailsT 
                      courseData={selectedCourse} 
                      onBack={() => handleSetActivePage('MyCoursesT')} />} />

                {/* Wildcard Fallback to avoid blank screens */}
                <Route path="*" element={<Navigate to="/login" replace />} />
              </Routes>
            </div>
          </div>
        }
      />
    </Routes>
  );
}