import React, { useState } from 'react';
import Topbar from './components/Topbar';
import Sidebar from './components/Sidebar';
import Login from './pages/Login';

//STUDENT
import HomePage from './pages/HomePage';
import DashboardPage from './pages/DashboardPage';
import ProfilePage from './pages/ProfilePage';
import SupportPage from './pages/SupportPage';
import PersonalInfo from './pages/PersonalInfoPage';
import AdvisorPage from './pages/AdvisorPage';
import EnrollmentPage from './pages/EnrollmentPage';
import ChangePasswordPage from './pages/ChangePasswordPage';
import MyCoursesPage from './pages/MyCoursesPage';
import CalendarPage from './pages/CalendarPage';
import AcademicRecordPage from './pages/AcademicRecordPage';

//TEACHER
import HomePageT from './pages/HomePageT';


export default function App() {
  const [activePage, setActivePage] = useState('login');
  const [userRole, setUserRole] = useState('student');

  if (activePage === 'login') {
    return <Login setActivePage={setActivePage} setUserRole={setUserRole}/>;
  }

  return (
    <div className="app-container">
      <Topbar setActivePage={setActivePage} userRole={userRole} />

      {activePage === 'dashboard' && (
        <div className="dashboard-header">
          <h1>Dashboard</h1>
        </div>
      )}

      <div className={activePage === 'dashboard' ? 'dashboard-layout' : 'layout'}>
        <Sidebar activePage={activePage} setActivePage={setActivePage} />
        
        {activePage === 'home' && <HomePage />}
        {activePage === 'dashboard' && <DashboardPage />}
        
        {activePage === 'profile' && (
          <ProfilePage setActivePage={setActivePage} />
        )}

        {activePage === 'ChangePassword' && (
          <ChangePasswordPage setActivePage={setActivePage} />
        )}

        {activePage === 'support' && <SupportPage/>}
        {activePage === 'PersonalInfo' && <PersonalInfo />}
        {activePage === 'advisor' && <AdvisorPage/>}
        {activePage === 'enrollment' && <EnrollmentPage/>}
        {activePage === 'MyCourses' && <MyCoursesPage/>}
        {activePage === 'Calendar' && <CalendarPage/>}
        {activePage === 'AcademicRecord' && <AcademicRecordPage/>}
      </div>
    </div>
  );
}
