import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { formatRelativeTime } from '../utils/time';
import '../pages/NotificationsPage.css';

// Author labels the backend uses for admin-authored posts. The staff-facing pages
// intentionally don't credit an author on those (the scope chip already says
// "University-wide"), same as the previous NotificationsPageT/C behaviour. The student
// pages do show it, so they pass hideAdminAuthor={false}.
const HIDDEN_AUTHORS = new Set(['Admin', 'Administration']);

// Full-content announcement window, shared by the bell, the Notifications pages
// and anywhere else a staff announcement needs opening. Reuses the np-modal styles
// the student Notifications page already defines.
export default function AnnouncementModal({ item, onClose, hideAdminAuthor = true }) {
    useEffect(() => {
        if (!item) return undefined;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [item, onClose]);

    if (!item) return null;

    const showAuthor = item.authorName && !(hideAdminAuthor && HIDDEN_AUTHORS.has(item.authorName));

    // Portalled to <body>: the bell renders this from inside the sticky topbar, whose
    // own stacking context would otherwise cap the overlay's z-index.
    return createPortal(
        <div className="np-modal-overlay" onClick={onClose}>
            <div
                className="np-modal"
                role="dialog"
                aria-modal="true"
                aria-label={item.title}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="np-modal-header">
                    <h2 className="np-modal-title">{item.title}</h2>
                    <button type="button" onClick={onClose} aria-label="Close" className="np-modal-close">
                        <i className="fa-solid fa-xmark"></i>
                    </button>
                </div>

                <div className="np-modal-meta">
                    {showAuthor && (
                        <span className="np-modal-meta-item">
                            <i className="fa-solid fa-user"></i> {item.authorName}
                        </span>
                    )}
                    <span className="np-modal-meta-item">
                        <i className="fa-solid fa-bullhorn"></i> {item.scopeLabel || '—'}
                    </span>
                    <span className="np-modal-meta-item">
                        <i className="fa-solid fa-clock"></i> {formatRelativeTime(item.createdAt)}
                    </span>
                </div>

                <hr className="np-modal-divider" />

                <p className="np-modal-content">{item.content}</p>
            </div>
        </div>,
        document.body
    );
}
