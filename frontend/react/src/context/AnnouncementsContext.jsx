import React, { createContext, useContext, useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { apiFetch } from '../utils/api';

const AnnouncementsContext = createContext(null);

// Students and staff (Instructor / DepartmentHead) each have their own self-scoped
// feed with server-side read tracking. Admins have neither, so the provider is not
// mounted for them (see PortalLayout).
//   student -> /api/students/me/announcements
//   staff   -> /api/instructors/me/announcements
const ENDPOINTS = {
    student: {
        feed: '/api/students/me/announcements',
        read: (id) => `/api/students/me/announcements/${id}/read`,
        readAll: null, // no bulk endpoint on the student side - handled client-side below
    },
    staff: {
        feed: '/api/instructors/me/announcements',
        read: (id) => `/api/instructors/me/announcements/${id}/read`,
        readAll: '/api/instructors/me/announcements/read-all',
    },
};

const sortNewestFirst = (list) =>
    [...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

export function AnnouncementsProvider({ children, audience = 'student' }) {
    const endpoints = ENDPOINTS[audience] || ENDPOINTS.student;

    const [announcements, setAnnouncements] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const mountedRef = useRef(true);
    // Only the most recent request may write state, so a slow older response
    // (e.g. the initial load) can never overwrite a newer one.
    const requestSeqRef = useRef(0);

    // `silent` refreshes in the background (no loading flash, no error banner) -
    // used for the refresh-on-focus below.
    const load = useCallback(async ({ silent = false } = {}) => {
        const seq = ++requestSeqRef.current;
        if (!silent) {
            setLoading(true);
            setError(null);
        }
        try {
            const res = await apiFetch(endpoints.feed, { method: 'GET' });
            if (!res.ok) throw new Error(`Status: ${res.status}`);
            const data = await res.json();
            if (!mountedRef.current || seq !== requestSeqRef.current) return;
            setAnnouncements(sortNewestFirst(data));
            if (silent) setError(null);
        } catch (err) {
            if (!silent && mountedRef.current && seq === requestSeqRef.current) setError(err.message);
        } finally {
            if (!silent && mountedRef.current && seq === requestSeqRef.current) setLoading(false);
        }
    }, [endpoints.feed]);

    useEffect(() => {
        mountedRef.current = true;
        load();
        return () => {
            mountedRef.current = false;
        };
    }, [load]);

    // Staff don't get a page reload between announcements the way a student flow
    // does, so a bell that only ever loads once would never show anything new.
    // Pick up new announcements whenever the tab regains focus. (Students keep the
    // existing load-once behaviour.)
    useEffect(() => {
        if (audience !== 'staff') return undefined;

        const refresh = () => {
            if (document.visibilityState === 'visible') load({ silent: true });
        };
        window.addEventListener('focus', refresh);
        document.addEventListener('visibilitychange', refresh);
        return () => {
            window.removeEventListener('focus', refresh);
            document.removeEventListener('visibilitychange', refresh);
        };
    }, [audience, load]);

    const setReadFlags = useCallback((ids, isRead) => {
        const idSet = new Set(ids);
        setAnnouncements((prev) =>
            prev.map((a) => (idSet.has(a.id) ? { ...a, isRead } : a))
        );
    }, []);

    const markAsRead = useCallback(async (id) => {
        setReadFlags([id], true);

        try {
            const res = await apiFetch(endpoints.read(id), { method: 'PUT' });
            if (!res.ok) throw new Error(`Status: ${res.status}`);
        } catch (err) {
            console.error('Failed to mark announcement as read:', err);
            // Put it back so the badge/bell don't claim it was read when the server
            // never recorded it (it would otherwise pop back as unread on next load).
            setReadFlags([id], false);
        }
    }, [endpoints, setReadFlags]);

    const announcementsRef = useRef(announcements);
    announcementsRef.current = announcements;

    const markAllAsRead = useCallback(async () => {
        const unreadIds = announcementsRef.current.filter((a) => !a.isRead).map((a) => a.id);
        if (unreadIds.length === 0) return;

        setReadFlags(unreadIds, true);

        try {
            if (endpoints.readAll) {
                const res = await apiFetch(endpoints.readAll, { method: 'PUT' });
                if (!res.ok) throw new Error(`Status: ${res.status}`);
            } else {
                const results = await Promise.all(
                    unreadIds.map((id) => apiFetch(endpoints.read(id), { method: 'PUT' }))
                );
                if (results.some((r) => !r.ok)) throw new Error('Some announcements could not be marked as read');
            }
        } catch (err) {
            console.error('Failed to mark all announcements as read:', err);
            // Re-sync with what the server actually recorded instead of guessing.
            load({ silent: true });
        }
    }, [endpoints, setReadFlags, load]);

    const unreadAnnouncements = useMemo(
        () => announcements.filter((a) => !a.isRead),
        [announcements]
    );

    const value = useMemo(
        () => ({
            announcements,
            unreadAnnouncements,
            unreadCount: unreadAnnouncements.length,
            loading,
            error,
            reload: load,
            markAsRead,
            markAllAsRead,
        }),
        [announcements, unreadAnnouncements, loading, error, load, markAsRead, markAllAsRead]
    );

    return (
        <AnnouncementsContext.Provider value={value}>
            {children}
        </AnnouncementsContext.Provider>
    );
}

export const useAnnouncementsContext = () => useContext(AnnouncementsContext);
