import React, { useState } from 'react';
import Topbar from './components/Topbar';
import Sidebar from './components/Sidebar';
import HomePage from './pages/HomePage';
import DashboardPage from './pages/DashboardPage';
import ProfilePage from './pages/ProfilePage';
import EnrollmentPage from './pages/EnrollmentPage';
import AcademicRecordPage from './pages/AcademicRecordPage';
import Login from './pages/Login';
import SupportPage from './pages/SupportPage';
import ChangePasswordPage from './pages/ChangePasswordPage';
import AdvisorPage from './pages/AdvisorPage';
import MyCoursesPage from './pages/MyCoursesPage';

export default function App() {
  const [activePage, setActivePage] = useState('dashboard');

  if (activePage === 'login') {
    return <Login setActivePage={setActivePage} />;
  }

  return (
    <div className="app-container">
      <Topbar setActivePage={setActivePage} />

      {activePage === 'dashboard' && (
        <div className="dashboard-header">
          <h1>Dashboard</h1>
        </div>
      )}

      <div className={activePage === 'dashboard' ? 'dashboard-layout' : 'layout'}>
        <Sidebar activePage={activePage} setActivePage={setActivePage} />
        
        {activePage === 'home' && <HomePage />}
        {activePage === 'dashboard' && <DashboardPage />}
        {activePage === 'profile' && <ProfilePage setActivePage={setActivePage} />}
        {activePage === 'enrollment' && <EnrollmentPage />}
        {activePage === 'advisor' && <AdvisorPage />}
        {activePage === 'change-password' && <ChangePasswordPage setActivePage={setActivePage} />}
        {activePage === 'academic-record' && <AcademicRecordPage />}
        {activePage === 'my-courses' && <MyCoursesPage />}
        {activePage === 'support' && <SupportPage />}
      </div>
    </div>
  );
}