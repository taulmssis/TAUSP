import { useEffect, useState } from 'react';
import { apiFetch } from './api';
import { getUserRoleFromToken } from './jwt';

// Shared announcements fetch, newest first. Used by all topbars + notification pages.
export function useAnnouncements() {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

        async function load() {
        try {
          const role = (getUserRoleFromToken() || '').toLowerCase();
          const endpoint = role === 'student' ? '/api/students/me/announcements' : '/api/announcements';
          const res = await apiFetch(endpoint, { method: 'GET' });
        if (!res.ok) throw new Error(`Status: ${res.status}`);
        const data = await res.json();
        if (cancelled) return;
        setAnnouncements(
          [...data].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        );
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

  return { announcements, loading, error };
}
