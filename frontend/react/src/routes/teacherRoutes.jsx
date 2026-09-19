import React from 'react';
import { Route } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';

import HomePageT from '../tePages/HomePageT';
import MyCoursesT from '../tePages/MyCoursesT';
import NotificationsPageT from '../tePages/NotificationsPageT';
import ProfilePageT from '../tePages/ProfilePageT';
import ChangePasswordT from '../tePages/ChangePasswordT';
import CourseDetailsT from '../tePages/CourseDetailsT';

// Teacher portal routes, extracted from App.jsx so the root router file doesn't
// have to carry every role's route table inline. Called as a plain function
// (not rendered as a component) so React Router's <Routes> sees a flat array
// of <Route> elements, exactly as if they were written inline.
export default function getTeacherRoutes({ userRole, handleSetActivePage, selectedCourse, setSelectedCourse, teacherCourseSection }) {
  return [
    <Route key="teacher/home"
                        path="teacher/home"
                        element={
                          <ProtectedRoute allowedRoles={['teacher']} userRole={userRole}>
                            <HomePageT setActivePage={handleSetActivePage} />
                          </ProtectedRoute>
                        }
                      />,
    <Route key="teacher/my-courses"
                        path="teacher/my-courses"
                        element={
                          <ProtectedRoute allowedRoles={['teacher']} userRole={userRole}>
                            <MyCoursesT
                              setActivePage={handleSetActivePage}
                              setSelectedCourse={setSelectedCourse}
                            />
                          </ProtectedRoute>
                        }
                      />,
    <Route key="teacher/profile"
                        path="teacher/profile"
                        element={
                          <ProtectedRoute allowedRoles={['teacher']} userRole={userRole}>
                            <ProfilePageT setActivePage={handleSetActivePage} />
                          </ProtectedRoute>
                        }
                      />,
    <Route key="teacher/change-password"
                        path="teacher/change-password"
                        element={
                          <ProtectedRoute allowedRoles={['teacher']} userRole={userRole}>
                            <ChangePasswordT setActivePage={handleSetActivePage} />
                          </ProtectedRoute>
                        }
                      />,
    <Route key="teacher/course-details"
                        path="teacher/course-details/:sectionId"
                        element={
                          <ProtectedRoute allowedRoles={['teacher']} userRole={userRole}>
                            <CourseDetailsT
                              onBack={() => handleSetActivePage('MyCoursesT')}
                              activeSection={teacherCourseSection}
                            />
                          </ProtectedRoute>
                        }
                      />,
    <Route key="teacher/notifications"
                        path="teacher/notifications"
                        element={
                          <ProtectedRoute allowedRoles={['teacher']} userRole={userRole}>
                            <NotificationsPageT />
                          </ProtectedRoute>
                        }
                      />
  ];
}
