import React, { useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';
import './DashboardPage.css';

const Icon = {
    Cap: (p) => (
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
            <path d="M12 3 2 8l10 5 10-5-10-5Z" strokeLinejoin="round" />
            <path d="M6 10.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-5.5" strokeLinejoin="round" />
            <path d="M22 8v6" strokeLinecap="round" />
        </svg>
    ),
    ChalkboardUser: (p) => (
        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
            <circle cx="12" cy="8" r="3.2" />
            <path d="M5.5 20c1.2-3.5 3.7-5.3 6.5-5.3s5.3 1.8 6.5 5.3" strokeLinecap="round" />
        </svg>
    ),
    Hash: (p) => (
        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
            <path d="M9 3.5 7 20.5M17 3.5l-2 17M4 8.5h16M3.3 15.5h16" strokeLinecap="round" />
        </svg>
    ),
    Clock: (p) => (
        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" {...p}>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7.5V12l3 2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    ),
    CalendarOff: (p) => (
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.6" {...p}>
            <rect x="3" y="5" width="18" height="16" rx="2" />
            <path d="M3 10h18M8 3v4M16 3v4" strokeLinecap="round" />
            <path d="m9 14 6 6m0-6-6 6" strokeLinecap="round" />
        </svg>
    ),
};

const ACCENTS = ['purple', 'teal', 'blue', 'yellow', 'cyan', 'rose', 'indigo'];

function CourseCard({ course, index, onClick }) {
    const courseNameVal = course.courseName || course.title;
    const codeVal = course.courseCode || course.sectionCode || course.code;

    return (
        <button
            type="button"
            className={`dash-card dash-accent-${ACCENTS[index % ACCENTS.length]}`}
            onClick={onClick}
        >
            <div className="dash-card-banner">
                <span className="dash-card-code">{codeVal}</span>
                {course.sectionCode && course.courseCode && (
                    <span className="dash-card-section">Sec {course.sectionCode}</span>
                )}
            </div>
            <div className="dash-card-body">
                <h5 className="dash-card-name">{courseNameVal}</h5>
                <div className="dash-card-meta">
                    {course.instructor && (
                        <span><Icon.ChalkboardUser /> {course.instructor}</span>
                    )}
                    {course.credits != null && (
                        <span><Icon.Hash /> {course.credits} cr</span>
                    )}
                </div>
                {course.schedule && (
                    <div className="dash-card-schedule"><Icon.Clock /> {course.schedule}</div>
                )}
            </div>
        </button>
    );
}

export default function MyCoursesPage({ setActivePage }) {
    const [courses, setCourses] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        let cancelled = false;

        const fetchCourses = async () => {
            try {
                const res = await apiFetch('/api/students/me/dashboard/courses', { method: 'GET' });
                if (!res.ok) throw new Error(`Status: ${res.status}`);
                const data = await res.json();

                if (!cancelled) {
                    const courseList = Array.isArray(data) ? data : data.courses || [];
                    setCourses(courseList);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(err.message);
                }
            } finally {
                if (!cancelled) {
                    setIsLoading(false);
                }
            }
        };

        fetchCourses();
        return () => {
            cancelled = true;
        };
    }, []);

    return (
        <main className="main-content dash-page">
            <header className="dash-header">
                <h2 className="dash-title"><Icon.Cap className="dash-title-icon" /> My Courses</h2>
                <p className="dash-subtitle">Everything you're currently enrolled in this semester.</p>
            </header>

            <section className="dash-widget-box dash-section">
                <div className="dash-section-head">
                    <h3 className="dash-section-title">
                        <Icon.Cap className="dash-section-icon" /> Enrolled Courses
                        <span className="dash-count-pill">{courses.length}</span>
                    </h3>
                </div>

                {isLoading && <p className="dash-muted-text">Loading courses...</p>}
                {error && <p className="dash-error-text">Error loading courses: {error}</p>}

                {!isLoading && !error && (
                    courses.length === 0 ? (
                        <div className="dash-empty-state">
                            <div className="dash-empty-icon"><Icon.CalendarOff /></div>
                            <p className="dash-empty-title">No enrolled courses found.</p>
                            <p className="dash-empty-hint">Head to Enrollment to register for this semester's courses.</p>
                        </div>
                    ) : (
                        <div className="dash-card-grid">
                            {courses.map((course, index) => (
                                <CourseCard
                                    key={course.enrollmentId || index}
                                    course={course}
                                    index={index}
                                    onClick={() => {
                                        if (setActivePage) {
                                            setActivePage('course-detail', { enrollmentId: course.enrollmentId });
                                        }
                                    }}
                                />
                            ))}
                        </div>
                    )
                )}
            </section>
        </main>
    );
}
