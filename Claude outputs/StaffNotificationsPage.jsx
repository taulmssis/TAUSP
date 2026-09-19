import React, { useState } from 'react';
import { useAnnouncementsContext } from '../context/AnnouncementsContext';
import { formatRelativeTime } from '../utils/time';
import AnnouncementModal from './AnnouncementModal';
import '../pages/NotificationsPage.css';
import './StaffNotificationsPage.css';

// Full Notifications page shared by the instructor and coordinator portals
// (NotificationsPageT / NotificationsPageC are thin wrappers around it), in place of
// the two near-identical copies each carrying their own fetch + relative-time helper.
//
// The bell only shows UNREAD announcements; this page is where everything stays -
// read and unread alike - so opening something from the bell never loses it.
export default function StaffNotificationsPage({ subtitle }) {
    const { announcements, unreadCount, loading, error, markAsRead, markAllAsRead } = useAnnouncementsContext();
    const [filter, setFilter] = useState('all'); // 'all' | 'unread'
    const [openItem, setOpenItem] = useState(null);

    const visible = filter === 'unread' ? announcements.filter((a) => !a.isRead) : announcements;

    const handleOpen = (item) => {
        if (!item.isRead) markAsRead(item.id);
        setOpenItem({ ...item, isRead: true });
    };

    return (
        <main className="content full-width np-page">
            <div className="page-header snp-header">
                <div>
                    <h1>Notifications</h1>
                    <p>{subtitle}</p>
                </div>

                {unreadCount > 0 && (
                    <button type="button" className="snp-mark-all" onClick={markAllAsRead}>
                        <i className="fa-solid fa-check-double"></i> Mark all as read
                    </button>
                )}
            </div>

            {loading && <p>Loading notifications...</p>}
            {error && <p style={{ color: 'red' }}>Couldn't load notifications: {error}</p>}

            {!loading && !error && (
                <>
                    {announcements.length > 0 && (
                        <div className="np-counts-row">
                            <div className="snp-tabs" role="tablist" aria-label="Filter notifications">
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={filter === 'all'}
                                    className={`snp-tab ${filter === 'all' ? 'active' : ''}`}
                                    onClick={() => setFilter('all')}
                                >
                                    All
                                </button>
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={filter === 'unread'}
                                    className={`snp-tab ${filter === 'unread' ? 'active' : ''}`}
                                    onClick={() => setFilter('unread')}
                                >
                                    Unread{unreadCount > 0 ? ` (${unreadCount})` : ''}
                                </button>
                            </div>
                            <span className="np-total-count">
                                {announcements.length} notification{announcements.length === 1 ? '' : 's'}
                            </span>
                        </div>
                    )}

                    <div className="np-list">
                        {announcements.length === 0 && <p>No notifications yet.</p>}

                        {announcements.length > 0 && visible.length === 0 && (
                            <p className="snp-empty">
                                <i className="fa-solid fa-circle-check"></i> You're all caught up - nothing unread.
                            </p>
                        )}

                        {visible.map((item) => {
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
                                    {item.scopeLabel && <span className="snp-scope">{item.scopeLabel}</span>}
                                </button>
                            );
                        })}
                    </div>
                </>
            )}

            <AnnouncementModal item={openItem} onClose={() => setOpenItem(null)} />
        </main>
    );
}
