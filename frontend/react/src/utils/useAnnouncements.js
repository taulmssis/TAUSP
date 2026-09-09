import { useEffect, useState, useCallback, useRef } from 'react';
import { apiFetch } from './api';
import { getUserRoleFromToken } from './jwt';

// Shared announcements fetch, newest first. Used by all topbars + notification pages.
export function useAnnouncements() {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const mountedRef = useRef(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const role = (getUserRoleFromToken() || '').toLowerCase();
      const endpoint = role === 'student' ? '/api/students/me/announcements' : '/api/announcements';
      const res = await apiFetch(endpoint, { method: 'GET' });
      if (!res.ok) throw new Error(`Status: ${res.status}`);
      const data = await res.json();
      if (!mountedRef.current) return;
      setAnnouncements(
        [...data].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      );
    } catch (err) {
      if (mountedRef.current) setError(err.message);
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    load();
    return () => {
      mountedRef.current = false;
    };
  }, [load]);

  return { announcements, loading, error, reload: load };
}
