import { useEffect, useState } from 'react';
import { apiFetch } from './api';

// Instructor/coordinator equivalent of useCalendarEvents.js - same shape, same
// sort-ascending-by-start contract, just pointed at the new self-scoped
// /api/instructors/me/calendar endpoint instead of the student one. Kept as a
// separate hook (rather than parameterizing useCalendarEvents) since the two
// endpoints live on entirely different controllers/roles and this file is the
// natural place to note that difference if it ever needs to diverge further.
export function useInstructorCalendarEvents() {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        let cancelled = false;

        async function load() {
            try {
                const res = await apiFetch('/api/instructors/me/calendar', { method: 'GET' });
                if (!res.ok) throw new Error(`Status: ${res.status}`);
                const data = await res.json();
                if (cancelled) return;

                const list = Array.isArray(data) ? data : data.events || [];
                setEvents([...list].sort((a, b) => new Date(a.start) - new Date(b.start)));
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

    return { events, loading, error };
}
