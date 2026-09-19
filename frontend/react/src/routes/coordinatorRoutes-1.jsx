import React from 'react';
import { Route } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';

import ChangePasswordPageC from '../coPages/ChangePasswordPageC';
import CourseDetailsC from '../coPages/CourseDetailsC';
import HomePageC from '../coPages/HomePageC';
import MyCoursesC from '../coPages/MyCoursesC';
import NotificationsPageC from '../coPages/NotificationsPageC';
import ProfilePageC from '../coPages/ProfilePageC';
import SectionManagementC from '../coPages/SectionManagementC';
import StudentManagementC from '../coPages/StudentManagementC';
import RegistrationApprovalC from '../components/CoCourses/RegistrationApprovalC';

// Coordinator portal routes, extracted from App.jsx so the root router file doesn't
// have to carry every role's route table inline. Called as a plain function
// (not rendered as a component) so React Router's <Routes> sees a flat array
// of <Route> elements, exactly as if they were written inline.
export default function getCoordinatorRoutes({ userRole, handleSetActivePage, selectedCourse, setSelectedCourse, courseSection }) {
  return [
    <Route key="coordinator/home"
                        path="coordinator/home"
                        element={
                          <ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}>
                            <HomePageC />
                          </ProtectedRoute>
                        }
                      />,
    <Route key="coordinator/my-courses"
                        path="coordinator/my-courses"
                        element={
                          <ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}>
                            <MyCoursesC
                              setActivePage={handleSetActivePage}
                              setSelectedCourse={setSelectedCourse}
                            />
                          </ProtectedRoute>
                        }
                      />,
    <Route key="coordinator/profile"
                        path="coordinator/profile"
                        element={
                          <ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}>
                            <ProfilePageC setActivePage={handleSetActivePage} />
                          </ProtectedRoute>
                        }
                      />,
    <Route key="coordinator/change-password"
                        path="coordinator/change-password"
                        element={
                          <ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}>
                            <ChangePasswordPageC setActivePage={handleSetActivePage} />
                          </ProtectedRoute>
                        }
                      />,
    <Route key="coordinator/course-details"
                        path="coordinator/course-details/:sectionId"
                        element={
                          <ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}>
                            <CourseDetailsC
                              onBack={() => handleSetActivePage('MyCoursesC')}
                              activeSection={courseSection}
                            />
                          </ProtectedRoute>
                        }
                      />,
    <Route key="coordinator/notifications"
                        path="coordinator/notifications"
                        element={
                          <ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}>
                            <NotificationsPageC />
                          </ProtectedRoute>
                        }
                      />,
    <Route key="coordinator/section-management"
                        path="coordinator/section-management"
                        element={
                          <ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}>
                            <SectionManagementC />
                          </ProtectedRoute>
                        }
                      />,
    <Route key="coordinator/student-management"
                        path="coordinator/student-management"
                        element={
                          <ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}>
                            <StudentManagementC />
                          </ProtectedRoute>
                        }
                      />,
    <Route key="coordinator/registration-approval"
                        path="coordinator/registration-approval"
                        element={
                          <ProtectedRoute allowedRoles={['coordinator']} userRole={userRole}>
                            <RegistrationApprovalC />
                          </ProtectedRoute>
                        }
                      />
  ];
}
