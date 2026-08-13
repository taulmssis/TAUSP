import React, { useState } from 'react';
import Login from './Login';
import ForgotPass from './ForgotPass'; 
import Topbar from './components/Topbar';
import Sidebar from './components/Sidebar';
import TopbarT from './components/TopbarT';

// STUDENT PAGES
import HomePage from './stPages/HomePage';
import DashboardPage from './stPages/DashboardPage';
import ProfilePage from './stPages/ProfilePage';
import SupportPage from './stPages/SupportPage';
import PersonalInfo from './stPages/PersonalInfoPage';
import AdvisorPage from './stPages/AdvisorPage';
import EnrollmentPage from './stPages/EnrollmentPage';
import ChangePasswordPage from './stPages/ChangePasswordPage';
import MyCoursesPage from './stPages/MyCoursesPage';
import CalendarPage from './stPages/CalendarPage';
import AcademicRecordPage from './stPages/AcademicRecordPage';
import NotificationsPage from './stPages/NotificationPage';

// TEACHER PAGES
import MyCoursesT from './tePages/MyCoursesT';

export default function App() {
  const [activePage, setActivePage] = useState('login');
  const [userRole, setUserRole] = useState('student');

  // Unauthenticated routes (Rendered without Topbar or Sidebar)
  if (activePage === 'login') {
    return <Login setActivePage={setActivePage} setUserRole={setUserRole}/>;
  }

  if (activePage === 'ForgotPass') {
    return <ForgotPass setActivePage={setActivePage} />;
  }

  // Authenticated Portal Layout
  return (
    <div className="app-container">
      {userRole === 'teacher' ? (
        <TopbarT setActivePage={setActivePage} />
      ) : (
        <Topbar setActivePage={setActivePage} userRole={userRole} />
      )}

      {activePage === 'dashboard' && (
        <div className="dashboard-header">
          <h1>Dashboard</h1>
        </div>
      )}

      <div className={activePage === 'dashboard' ? 'dashboard-layout' : 'layout'}>
        {userRole === 'student' && (
          <Sidebar activePage={activePage} setActivePage={setActivePage} />
        )}
        
        {/* STUDENT ROUTES */}
        {activePage === 'home' && <HomePage />}
        {activePage === 'dashboard' && <DashboardPage setActivePage={setActivePage}/>}
        {activePage === 'profile' && <ProfilePage setActivePage={setActivePage} />}
        {activePage === 'ChangePassword' && <ChangePasswordPage setActivePage={setActivePage} />}
        {activePage === 'support' && <SupportPage/>}
        {activePage === 'PersonalInfo' && <PersonalInfo />}
        {activePage === 'advisor' && <AdvisorPage/>}
        {activePage === 'enrollment' && <EnrollmentPage/>}
        {activePage === 'MyCourses' && <MyCoursesPage/>}
        {activePage === 'Calendar' && <CalendarPage/>}
        {activePage === 'AcademicRecord' && <AcademicRecordPage/>}
        {activePage === 'Notifications' && <NotificationsPage/>}

        {/* TEACHER ROUTES */}
        {activePage === 'MyCoursesT' && <MyCoursesT setActivePage={setActivePage} />}
      </div>
    </div>
  );
}