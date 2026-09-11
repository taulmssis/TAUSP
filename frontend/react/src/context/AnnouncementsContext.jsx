import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { apiFetch } from '../utils/api';

const AnnouncementsContext = createContext(null);

export function AnnouncementsProvider({ children }) {
    const [announcements, setAnnouncements] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const mountedRef = useRef(true);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await apiFetch('/api/students/me/announcements', { method: 'GET' });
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

    const markAsRead = useCallback(async (id) => {
        setAnnouncements((prev) =>
            prev.map((a) => (a.id === id ? { ...a, isRead: true } : a))
        );

        try {
            const res = await apiFetch(`/api/students/me/announcements/${id}/read`, { method: 'PUT' });
            if (!res.ok) throw new Error(`Status: ${res.status}`);
        } catch (err) {
            console.error('Failed to mark announcement as read:', err);
        }
    }, []);

    return (
        <AnnouncementsContext.Provider value={{ announcements, loading, error, reload: load, markAsRead }}>
            {children}
        </AnnouncementsContext.Provider>
    );
}

export const useAnnouncementsContext = () => useContext(AnnouncementsContext);
