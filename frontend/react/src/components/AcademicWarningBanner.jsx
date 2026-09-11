import React, { useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';

const GPA_WARNING_THRESHOLD = 1.8;

export default function AcademicWarningBanner() {
    const [warning, setWarning] = useState(null);

    useEffect(() => {
        let cancelled = false;

        async function check() {
            try {
                const res = await apiFetch('/api/students/me/transcript', { method: 'GET' });
                if (!res.ok) return;
                const data = await res.json();
                const semesters = data.semesters || [];
                if (semesters.length === 0) return;

                const lastTerm = semesters[semesters.length - 1];
                if (lastTerm.semesterGPA < GPA_WARNING_THRESHOLD && !cancelled) {
                    setWarning({ semesterName: lastTerm.semesterName, gpa: lastTerm.semesterGPA });
                }
            } catch {
                // Silent - a failed background check shouldn't block the dashboard,
                // and there's nothing actionable for the student to do about it.
            }
        }

        check();
        return () => { cancelled = true; };
    }, []);

    if (!warning) return null;

    return (
        <div
            style={{
                background: '#fff3cd',
                border: '1px solid #ffe69c',
                borderRadius: '6px',
                color: '#664d03',
                padding: '10px 16px',
                marginBottom: '16px',
                fontSize: '0.86rem',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
            }}
        >
            <i className="fa-solid fa-triangle-exclamation" style={{ color: '#997404' }}></i>
            <span>
                <strong>Academic standing warning:</strong> your GPA for {warning.semesterName} was{' '}
                {warning.gpa.toFixed(2)}, below the 1.8 minimum. A second consecutive semester below 1.8 will
                hold you back a year at the start of the next Fall semester.
            </span>
        </div>
    );
}
