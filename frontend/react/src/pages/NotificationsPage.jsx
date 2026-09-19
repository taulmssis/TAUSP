import React from 'react';
import StaffNotificationsPage from '../components/StaffNotificationsPage';

// Student Notifications - the feed, All/Unread tabs, unread tracking and modal all live in
// the shared StaffNotificationsPage (also used by the instructor and coordinator pages).
// Students still see who posted an announcement, including "Administration".
export default function NotificationsPage() {
    return (
        <StaffNotificationsPage
            subtitle="Stay updated with your latest academic announcements and alerts."
            hideAdminAuthor={false}
        />
    );
}
