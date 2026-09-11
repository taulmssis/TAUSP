import { useEffect, useState } from 'react';
import { apiFetch } from './api';

// Same "/api/students/me/dashboard/courses" fetch that DashboardPage,
// MyCoursesPage and Sidebar each already do inline - pulled out here just for
// HomePage's stats row (enrolled credit total + course count) so that logic
// isn't duplicated a fourth time. The other three components are left as-is
// rather than refactored to use this, to avoid touching already-working code
// for an unrelated page's sake.
export function useDashboardCourses() {
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        let cancelled = false;

        async function load() {
            try {
                const res = await apiFetch('/api/students/me/dashboard/courses', { method: 'GET' });
                if (!res.ok) throw new Error(`Status: ${res.status}`);
                const data = await res.json();
                if (cancelled) return;

                setCourses(Array.isArray(data) ? data : data.courses || []);
            } catch (err) {
                if (!cancelled) setError(err.message);
            } finally {
                if (!cancelled) setLoading(false);
            }
        }

        load();
        return () => {
            cancelled = true;
        };
    }, []);

    return { courses, loading, error };
}
