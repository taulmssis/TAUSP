import React from 'react';
import StaffHomePage from '../components/StaffHomePage';

// Coordinator Home - hero, stat cards, weekly timetable, announcements and upcoming
// deadlines all live in the shared StaffHomePage (also used by HomePageT).
export default function HomePageC({ setActivePage }) {
    return <StaffHomePage role="coordinator" setActivePage={setActivePage} />;
}
