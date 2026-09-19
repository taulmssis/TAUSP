import React from 'react';
import { Route } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';

import HomePage from '../pages/HomePage';
import DashboardPage from '../pages/DashboardPage';
import ProfilePage from '../pages/ProfilePage';
import PersonalInfo from '../pages/PersonalInfoPage';
import AdvisorPage from '../pages/AdvisorPage';
import ChangePasswordPage from '../pages/ChangePasswordPage';
import MyCoursesPage from '../pages/MyCoursesPage';
import CalendarPage from '../pages/CalendarPage';
import AcademicRecordPage from '../pages/AcademicRecordPage';
import NotificationsPage from '../pages/NotificationsPage';
import CourseDetailPage from '../pages/CourseDetailPage';
import AssignmentDetailsPage from '../pages/AssignmentDetailsPage';

// Student portal routes, extracted from App.jsx so the root router file doesn't
// have to carry every role's route table inline. Called as a plain function
// (not rendered as a component) so React Router's <Routes> sees a flat array
// of <Route> elements, exactly as if they were written inline.
export default function getStudentRoutes({ userRole, handleSetActivePage }) {
  return [
    <Route key="home"
                        path="home"
                        element={
                          <ProtectedRoute allowedRoles={['student']} userRole={userRole}>
                            <HomePage setActivePage={handleSetActivePage} />
                          </ProtectedRoute>
                        }
                      />,
    <Route key="dashboard"
                        path="dashboard"
                        element={
                          <ProtectedRoute allowedRoles={['student']} userRole={userRole}>
                            <DashboardPage setActivePage={handleSetActivePage} />
                          </ProtectedRoute>
                        }
                      />,
    <Route key="my-courses"
                        path="my-courses"
                        element={
                          <ProtectedRoute allowedRoles={['student']} userRole={userRole}>
                            <MyCoursesPage setActivePage={handleSetActivePage} />
                          </ProtectedRoute>
                        }
                      />,
    <Route key="profile"
                        path="profile"
                        element={
                          <ProtectedRoute allowedRoles={['student']} userRole={userRole}>
                            <ProfilePage setActivePage={handleSetActivePage} />
                          </ProtectedRoute>
                        }
                      />,
    <Route key="personal-info"
                        path="personal-info"
                        element={
                          <ProtectedRoute allowedRoles={['student']} userRole={userRole}>
                            <PersonalInfo />
                          </ProtectedRoute>
                        }
                      />,
    <Route key="change-password"
                        path="change-password"
                        element={
                          <ProtectedRoute allowedRoles={['student']} userRole={userRole}>
                            <ChangePasswordPage setActivePage={handleSetActivePage} />
                          </ProtectedRoute>
                        }
                      />,
    <Route key="advisor"
                        path="advisor"
                        element={
                          <ProtectedRoute allowedRoles={['student']} userRole={userRole}>
                            <AdvisorPage />
                          </ProtectedRoute>
                        }
                      />,
    <Route key="academic-record"
                        path="academic-record"
                        element={
                          <ProtectedRoute allowedRoles={['student']} userRole={userRole}>
                            <AcademicRecordPage />
                          </ProtectedRoute>
                        }
                      />,
    <Route key="notifications"
                        path="notifications"
                        element={
                          <ProtectedRoute allowedRoles={['student']} userRole={userRole}>
                            <NotificationsPage />
                          </ProtectedRoute>
                        }
                      />,
    <Route key="calendar"
                        path="calendar"
                        element={
                          <ProtectedRoute allowedRoles={['student']} userRole={userRole}>
                            <CalendarPage setActivePage={handleSetActivePage} />
                          </ProtectedRoute>
                        }
                      />,
    <Route key="courses/:enrollmentId"
                        path="courses/:enrollmentId"
                        element={
                          <ProtectedRoute allowedRoles={['student']} userRole={userRole}>
                            <CourseDetailPage />
                          </ProtectedRoute>
                        }
                      />,
    <Route key="courses/:enrollmentId/assignments/:assignmentId"
                        path="courses/:enrollmentId/assignments/:assignmentId"
                        element={
                          <ProtectedRoute allowedRoles={['student']} userRole={userRole}>
                            <AssignmentDetailsPage
                              setActivePage={handleSetActivePage}
                            />
                          </ProtectedRoute>
                        }
                      />
  ];
}
