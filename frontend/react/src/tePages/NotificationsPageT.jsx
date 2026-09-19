import React from 'react';
import StaffNotificationsPage from '../components/StaffNotificationsPage';

// Instructor Notifications - the feed, unread tracking and modal all live in the
// shared StaffNotificationsPage (also used by NotificationsPageC).
export default function NotificationsPageT() {
  return (
    <StaffNotificationsPage subtitle="Stay updated with the latest announcements and course information." />
  );
}
