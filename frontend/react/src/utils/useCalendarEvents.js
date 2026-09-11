import { useEffect, useState } from 'react';
import { apiFetch } from './api';

// Raw calendar feed for the signed-in student - every SectionMeeting
// occurrence for the semester plus every AssignmentDeadline/Assessment,
// unfiltered and sorted ascending by start time. useUpcomingEvents already
// covers the "next few events, any type, future only" case; this hook exists
// for callers (the redesigned HomePage) that need to slice the same feed
// multiple different ways - today's class meetings, the single next class,
// and upcoming deadlines separately - without three separate network calls.
export function useCalendarEvents() {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        let cancelled = false;

        async function load() {
            try {
                const res = await apiFetch('/api/students/me/profile/calendar', { method: 'GET' });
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
