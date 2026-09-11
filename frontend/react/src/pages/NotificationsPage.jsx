import React, { useState } from 'react';
import { useAnnouncementsContext } from '../context/AnnouncementsContext';
import { formatRelativeTime } from '../utils/time';
import './NotificationsPage.css';

export default function NotificationsPage() {
    const { announcements, loading, error, markAsRead } = useAnnouncementsContext();
    const [openItem, setOpenItem] = useState(null);

    const unreadCount = announcements.filter((a) => !a.isRead).length;

    const handleOpen = (item) => {
        setOpenItem(item);
        if (!item.isRead) {
            markAsRead(item.id);
        }
    };

    return (
        <main className="content full-width np-page">
            <div className="page-header" style={{ marginBottom: '24px' }}>
                <h1>Notifications</h1>
                <p>Stay updated with your latest academic announcements and alerts.</p>
            </div>

            {loading && <p>Loading notifications...</p>}
            {error && <p style={{ color: 'red' }}>Couldn't load notifications: {error}</p>}

            {!loading && !error && (
                <>
                    {announcements.length > 0 && (
                        <div className="np-counts-row">
                            <span className="np-unread-count">{unreadCount} unread</span>
                            <span className="np-total-count">
                                {announcements.length} notification{announcements.length === 1 ? '' : 's'}
                            </span>
                        </div>
                    )}

                    <div className="np-list">
                        {announcements.length === 0 ? (
                            <p>No notifications yet.</p>
                        ) : (
                            announcements.map((item) => {
                                const unread = !item.isRead;
                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => handleOpen(item)}
                                        className={`np-item ${unread ? 'np-item-unread' : 'np-item-read'}`}
                                    >
                                        <div className="np-item-top">
                                            <h3 className="np-item-title">
                                                {item.title}
                                                {unread && <span className="np-unread-dot" aria-label="Unread" />}
                                            </h3>
                                            <span className="np-item-time">{formatRelativeTime(item.createdAt)}</span>
                                        </div>
                                        <p className="np-item-content">{item.content}</p>
                                    </button>
                                );
                            })
                        )}
                    </div>
                </>
            )}

            {openItem && (
                <div className="np-modal-overlay" onClick={() => setOpenItem(null)}>
                    <div className="np-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="np-modal-header">
                            <h2 className="np-modal-title">{openItem.title}</h2>
                            <button
                                type="button"
                                onClick={() => setOpenItem(null)}
                                aria-label="Close"
                                className="np-modal-close"
                            >
                                <i className="fa-solid fa-xmark"></i>
                            </button>
                        </div>

                        <div className="np-modal-meta">
                            <span className="np-modal-meta-item">
                                <i className="fa-solid fa-user"></i> {openItem.authorName || 'Unknown'}
                            </span>
                            <span className="np-modal-meta-item">
                                <i className="fa-solid fa-bullhorn"></i> {openItem.scopeLabel || '—'}
                            </span>
                            <span className="np-modal-meta-item">
                                <i className="fa-solid fa-clock"></i> {formatRelativeTime(openItem.createdAt)}
                            </span>
                        </div>

                        <hr className="np-modal-divider" />

                        <p className="np-modal-content">{openItem.content}</p>
                    </div>
                </div>
            )}
        </main>
    );
}
