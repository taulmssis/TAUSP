import React, { useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { getUserRoleFromToken } from './utils/jwt';
import { useAuth } from './context/AuthContext';

import Login from './pages/Login';
import ForgotPass from './pages/ForgotPass';

import { getHomeRouteForRole } from './routes/ProtectedRoute';
import { useHandleSetActivePage } from './routes/useHandleSetActivePage';
import PortalLayout from './layouts/PortalLayout';

import getStudentRoutes from './routes/studentRoutes';
import getTeacherRoutes from './routes/teacherRoutes';
import getCoordinatorRoutes from './routes/coordinatorRoutes';
import getAdminRoutes from './routes/adminRoutes';

export default function App() {
  const { loading: authLoading, currentUser } = useAuth();

  // Initialize role from verified JWT claim (fallback to localStorage)
  const [userRole, setUserRole] = useState(
    () => (getUserRoleFromToken() || localStorage.getItem('userRole') || 'student').toLowerCase()
  );

  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [courseSection, setCourseSection] = useState('submissionsC');
  const [teacherCourseSection, setTeacherCourseSection] = useState('submissions');

  const handleSetUserRole = (role) => {
    const normalizedRole = role.toLowerCase();
    setUserRole(normalizedRole);
    localStorage.setItem('userRole', normalizedRole);
  };

  const handleSetActivePage = useHandleSetActivePage();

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
          ) : authLoading ? (
            // Wait for AuthContext's own session check to resolve before rendering
            // any protected page - otherwise a stale/invalid token in localStorage
            // renders the dashboard for a moment before this fetch fails and kicks
            // the user back to /login (the "opens dashboard, then throws to login"
            // bug).
            <div style={{ padding: '3rem', textAlign: 'center' }}>Loading...</div>
          ) : !currentUser && userRole !== 'admin' ? (
            // Admin has no self-service "/me" endpoint (see ME_ENDPOINT_BY_ROLE in
            // AuthContext), so currentUser is expected to stay null for that role -
            // don't treat that as a failed session. For every other role, a null
            // currentUser after loading means the session couldn't be resolved.
            <Navigate to="/login" replace />
          ) : (
            <PortalLayout
              userRole={userRole}
              handleSetActivePage={handleSetActivePage}
              courseSection={courseSection}
              setCourseSection={setCourseSection}
              teacherCourseSection={teacherCourseSection}
              setTeacherCourseSection={setTeacherCourseSection}
            >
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

                {getStudentRoutes({ userRole, handleSetActivePage })}
                {getTeacherRoutes({ userRole, handleSetActivePage, selectedCourse, setSelectedCourse, teacherCourseSection, setTeacherCourseSection })}
                {getCoordinatorRoutes({ userRole, handleSetActivePage, selectedCourse, setSelectedCourse, courseSection })}
                {getAdminRoutes({ userRole, handleSetActivePage })}

                {/* Wildcard Fallback */}
                <Route path="*" element={<Navigate to="/login" replace />} />
              </Routes>
            </PortalLayout>
          )
        }
      />
    </Routes>
  );
}
