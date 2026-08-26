import { useEffect, useState } from 'react';
import { apiFetch } from './api';

// Next few calendar events (deadlines/exams/classes) for "Upcoming events" widgets.
export function useUpcomingEvents(limit = 3) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        // Fetch directly using the self-endpoint
        const calRes = await apiFetch('/api/students/me/profile/calendar', {
          method: 'GET',
        });
        if (!calRes.ok) throw new Error(`Status: ${calRes.status}`);
        const data = await calRes.json();
        if (cancelled) return;

        const eventsList = Array.isArray(data) ? data : data.events || [];
        const now = Date.now();
        const upcoming = eventsList
          .filter((e) => new Date(e.start).getTime() >= now)
          .sort((a, b) => new Date(a.start) - new Date(b.start))
          .slice(0, limit);

        setEvents(upcoming);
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
  }, [limit]);

  return { events, loading, error };
}
