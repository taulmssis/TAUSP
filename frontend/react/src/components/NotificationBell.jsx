import React, { useState } from 'react';
import { useAnnouncementsContext } from '../context/AnnouncementsContext';
import { formatRelativeTime } from '../utils/time';
import AnnouncementModal from './AnnouncementModal';
import './NotificationBell.css';

// Notification bell shared by the student, instructor and coordinator topbars.
//
// Behaviour:
//   - the badge and the dropdown show UNREAD announcements only
//   - opening one (from the bell) marks it read, so it drops out of the bell
//   - nothing is deleted: every announcement, read or not, stays on the full
//     Notifications page
//
// Open/close state is owned by the topbar (so the bell and the profile menu stay
// mutually exclusive and share its click-outside handler); everything else lives here.
export default function NotificationBell({
    open,
    onToggle,
    onClose,
    setActivePage,
    notificationsPage,
    maxItems = 5,
    hideAdminAuthor = true, // students pass false so "Administration" stays visible
}) {
    const { unreadAnnouncements, unreadCount, error, markAsRead, markAllAsRead } = useAnnouncementsContext();
    const [openItem, setOpenItem] = useState(null);

    const shown = unreadAnnouncements.slice(0, maxItems);
    const hiddenCount = unreadCount - shown.length;

    const handleOpenItem = (item) => {
        markAsRead(item.id);
        setOpenItem({ ...item, isRead: true });
        onClose();
    };

    const goToNotifications = (e) => {
        e.preventDefault();
        onClose();
        setActivePage(notificationsPage);
    };

    return (
        <div className="dropdown notification-dropdown">
            <button
                type="button"
                className="nb-bell-btn"
                onClick={onToggle}
                aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
                aria-expanded={open}
            >
                <i className="fa-solid fa-bell not"></i>
            </button>

            {unreadCount > 0 && (
                <span className="notification-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
            )}

            {open && (
                <div className="custom-dropdown-menu notification-menu nb-menu">
                    <div className="nb-header">
                        <span className="nb-header-title">
                            Notifications
                            {unreadCount > 0 && <span className="nb-header-count">{unreadCount} new</span>}
                        </span>
                        {unreadCount > 0 && (
                            <button type="button" className="nb-mark-all" onClick={markAllAsRead}>
                                Mark all as read
                            </button>
                        )}
                    </div>

                    <div className="dropdown-divider" />

                    {error && <p className="nb-message nb-message-error">Couldn't load notifications.</p>}

                    {!error && shown.length === 0 && (
                        <div className="nb-empty">
                            <i className="fa-solid fa-circle-check"></i>
                            <span>You're all caught up.</span>
                        </div>
                    )}

                    {!error && shown.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            className="notification-item nb-item"
                            onClick={() => handleOpenItem(item)}
                        >
                            <div className="notification-title">
                                <span className="nb-unread-dot" aria-hidden="true" />
                                {item.title}
                            </div>
                            <div className="notification-text nb-item-text">{item.content}</div>
                            <span className="notification-time">
                                {item.scopeLabel ? `${item.scopeLabel} · ` : ''}
                                {formatRelativeTime(item.createdAt)}
                            </span>
                        </button>
                    ))}

                    {!error && hiddenCount > 0 && (
                        <p className="nb-message">+{hiddenCount} more unread</p>
                    )}

                    <div className="dropdown-divider" />

                    <a className="notification-item view-all nb-view-all" href="#" onClick={goToNotifications}>
                        View All Notifications
                    </a>
                </div>
            )}

            <AnnouncementModal item={openItem} onClose={() => setOpenItem(null)} hideAdminAuthor={hideAdminAuthor} />
        </div>
    );
}
