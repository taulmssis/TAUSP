import React, { useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { getUserRoleFromToken } from './utils/jwt';
import { useAppNavigation } from './hooks/useAppNavigation';

import PortalLayout from './layouts/PortalLayout';
import AppRoutes from './routes/AppRoutes';

import Login from './pages/Login';
import ForgotPass from './pages/ForgotPass';

export default function App() {
  const handleSetActivePage = useAppNavigation();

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
            <PortalLayout
              userRole={userRole}
              handleSetActivePage={handleSetActivePage}
              courseSection={courseSection}
              setCourseSection={setCourseSection}
            >
              <AppRoutes
                userRole={userRole}
                handleSetActivePage={handleSetActivePage}
                selectedCourse={selectedCourse}
                setSelectedCourse={setSelectedCourse}
                setSelectedAssignment={setSelectedAssignment}
                courseSection={courseSection}
              />
            </PortalLayout>
          )
        }
      />
    </Routes>
  );
}
