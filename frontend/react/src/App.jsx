import React, { useState } from 'react';
import Topbar from './components/Topbar';
import Sidebar from './components/Sidebar';
import HomePage from './pages/HomePage';
import DashboardPage from './pages/DashboardPage';
import ProfilePage from './pages/ProfilePage';
import Login from './pages/Login';
import EnrollmentPage from './pages/EnrollmentPage';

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
        {activePage === 'profile' && <ProfilePage />}
        {/* ADD THIS LINE BELOW */}
        {activePage === 'enrollment' && <EnrollmentPage />}
      </div>
    </div>
  );
}
