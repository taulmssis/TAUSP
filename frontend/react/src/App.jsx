import React, { useState } from 'react';
import Topbar from './components/Topbar';
import TopbarT from './components/TopbarT';
import Sidebar from './components/Sidebar';
import Login from './pages/Login';

//STUDENT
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

//<<<<<<< HEAD
//=======
//INSTRUCTOR
import MyCoursesT from './tePages/MyCoursesT';
import NotificationsPageT from './tePages/NotificationsPageT';
import ProfilePageT from './tePages/ProfilePageT';
import ChangePasswordT from './tePages/ChangePasswordT';
import CourseDetailsT from './tePages/CourseDetailsT';
//>>>>>>> dea53bbe83055833831138ed44fcd2a7b6d5977a


export default function App() {
  const [activePage, setActivePage] = useState('login');
  const [userRole, setUserRole] = useState('student');
  const [selectedAssignment, setSelectedAssignment] = useState(null);

  if (activePage === 'login') {
    return <Login setActivePage={setActivePage} setUserRole={setUserRole}/>;
  }

  if (activePage === 'ForgotPass') {
    return <ForgotPass setActivePage={setActivePage} />;
  }

  return (
    <div className="app-container">
      {userRole === 'teacher' ? (
        <TopbarT setActivePage={setActivePage} userRole={userRole} />
      ) : (
        <Topbar setActivePage={setActivePage} userRole={userRole} />
      )}

      <div className={activePage === 'dashboard' ? 'dashboard-layout' : 'layout'}>
        {userRole !== 'teacher' && (
          <Sidebar activePage={activePage} setActivePage={setActivePage} />
        )}

        {activePage === 'home' && <HomePage />}
        
        {activePage === 'profile' && (
          <ProfilePage setActivePage={setActivePage} />
        )}

        {activePage === 'ChangePassword' && (
          <ChangePasswordPage setActivePage={setActivePage} />
        )}


        {activePage === 'example1' && (
          <Example1Page 
            setActivePage={setActivePage} 
            setSelectedAssignment={setSelectedAssignment} 
          />
        )}

      {/* PASS setActivePage HERE */}
        {activePage === 'dashboard' && <DashboardPage setActivePage={setActivePage} />}
        {activePage === 'my-courses' && <MyCoursesPage setActivePage={setActivePage} />}
        
        {/* CALENDAR PAGE ROUTE */}
        {activePage === 'Calendar' && <CalendarPage setActivePage={setActivePage} />}


        {activePage === 'PersonalInfo' && <PersonalInfo />}
        {activePage === 'advisor' && <AdvisorPage/>}
        {activePage === 'AcademicRecord' && <AcademicRecordPage/>}
        {activePage === 'Notifications' && <NotificationsPage/>}
        {activePage === 'ForgotPass' && <ForgotPass setActivePage={setActivePage} />}

        {activePage === 'assignment-details' && (
          <AssignmentDetailsPage 
            assignment={selectedAssignment} 
            setActivePage={setActivePage} 
          />
        )}

        {/* TEACHER ROUTES */}
        {activePage === 'MyCoursesT' && <MyCoursesT setActivePage={setActivePage} />}
        {activePage === 'ProfilePageT' && <ProfilePageT setActivePage={setActivePage}/>}


      </div>
    </div>
  );
}
