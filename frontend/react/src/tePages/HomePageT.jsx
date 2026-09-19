import React from 'react';
import StaffHomePage from '../components/StaffHomePage';

// Instructor Home - hero, stat cards, weekly timetable, announcements and upcoming
// deadlines all live in the shared StaffHomePage (also used by HomePageC).
export default function HomePageT({ setActivePage }) {
    return <StaffHomePage role="instructor" setActivePage={setActivePage} />;
}
