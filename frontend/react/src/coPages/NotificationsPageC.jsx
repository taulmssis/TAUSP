import React from 'react';
import StaffNotificationsPage from '../components/StaffNotificationsPage';

// Coordinator Notifications - the feed, unread tracking and modal all live in the
// shared StaffNotificationsPage (also used by NotificationsPageT).
export default function NotificationsPageC() {
  return (
    <StaffNotificationsPage subtitle="View your latest announcements and updates." />
  );
}
