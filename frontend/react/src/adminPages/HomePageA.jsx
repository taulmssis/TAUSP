import React, { useState, useEffect, useMemo, useRef } from 'react';
import { apiFetch } from '../utils/api';
import { useLanguage } from '../i18n/LanguageContext';
import { useApiError } from '../i18n/apiError';
import './HomePageA.css';

// Muted shades in the portal's plum/mauve family (plus a few soft slate/sage/taupe tones) so departments
// stay distinguishable without the page looking like a rainbow. Kept 7-digit hex: the year matrix
// appends an alpha suffix to build its badge backgrounds. All are dark enough for white chip text.
const DEPT_COLORS = ['#7a5a86', '#9a6a9e', '#4f6280', '#a3607a', '#5a7f7d', '#7b6cae', '#8a6f5c', '#3f3a58', '#6f8964', '#7c7a45'];

const DAY_NAME_BY_JS_INDEX = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// The academic-year buckets shown as columns/filters.
const YEAR_BUCKETS = [1, 2, 3, 4];

// Weekday header cells (Monday-first). The values are only lookup keys for the localized header text.
const WEEKDAY_HEADS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

function parseTimeToMinutes(timeStr) {
    if (!timeStr) return 0;
    const [h, m] = timeStr.split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
}

// Parses a "YYYY-MM-DD" DateOnly string as a local-midnight date, not UTC.
function parseDateOnly(str) {
    if (!str) return null;
    const [y, m, d] = str.split('-').map(Number);
    if (!y || !m || !d) return null;
    return new Date(y, m - 1, d);
}

function isSameLocalDay(a, b) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

// No stored "year of study" exists, so it's derived from whole years since admission, capped at 4.
function academicYearOf(admissionDateStr, referenceDate) {
    const admission = parseDateOnly(admissionDateStr);
    if (!admission) return null;
    let years = referenceDate.getFullYear() - admission.getFullYear();
    const beforeAnniversary =
        referenceDate.getMonth() < admission.getMonth() ||
        (referenceDate.getMonth() === admission.getMonth() && referenceDate.getDate() < admission.getDate());
    if (beforeAnniversary) years -= 1;
    const bucket = Math.max(1, years + 1);
    return bucket >= 4 ? 4 : bucket;
}

export default function HomePageA() {
    const { t, fmt } = useLanguage();
    const errorText = useApiError();
    // The load effect runs once; keep the latest errorText reachable without re-fetching on language change.
    const errorTextRef = useRef(errorText);
    errorTextRef.current = errorText;

    const yearLabel = (n) => t('home.year', { n });
    // 'Unassigned' is also the grouping key for students without a department: only the label is translated.
    const deptLabel = (name) => (name === 'Unassigned' ? t('common.unassigned') : name);
    const scopeLabel = (scope) => {
        if (scope === 'All') return t('home.scope.All');
        if (scope === 'Department') return t('home.scope.Department');
        if (scope === 'Section') return t('home.scope.Section');
        return scope;
    };

    const [semesters, setSemesters] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [students, setStudents] = useState([]);
    const [sections, setSections] = useState([]);
    const [announcements, setAnnouncements] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [activeDeptId, setActiveDeptId] = useState('all');
    const [activeYear, setActiveYear] = useState('all');
    const [viewMonth, setViewMonth] = useState(() => {
        const d = new Date();
        return new Date(d.getFullYear(), d.getMonth(), 1);
    });
    const [selectedDate, setSelectedDate] = useState(null);

    useEffect(() => {
        let cancelled = false;

        async function loadAll() {
            setLoading(true);
            setError(null);
            try {
                const [semRes, deptRes, stuRes, secRes, annRes] = await Promise.all([
                    apiFetch('/api/semesters', { method: 'GET' }),
                    apiFetch('/api/departments', { method: 'GET' }),
                    apiFetch('/api/students', { method: 'GET' }),
                    apiFetch('/api/sections', { method: 'GET' }),
                    apiFetch('/api/announcements', { method: 'GET' }),
                ]);

                for (const res of [semRes, deptRes, stuRes, secRes, annRes]) {
                    if (!res.ok) throw new Error(await errorTextRef.current(res));
                }

                const [semData, deptData, stuData, secData, annData] = await Promise.all([
                    semRes.json(), deptRes.json(), stuRes.json(), secRes.json(), annRes.json(),
                ]);

                if (cancelled) return;
                setSemesters(semData);
                setDepartments(deptData);
                setStudents(stuData);
                setSections(secData);
                setAnnouncements(annData);
            } catch (err) {
                if (!cancelled) setError(err.message);
            } finally {
                if (!cancelled) setLoading(false);
            }
        }

        loadAll();
        return () => { cancelled = true; };
    }, []);

    const activeSemester = useMemo(
        () => semesters.find((s) => s.isActive) || semesters[0] || null,
        [semesters]
    );

    const semesterRange = useMemo(() => {
        if (!activeSemester) return null;
        const start = parseDateOnly(activeSemester.startDate);
        const end = parseDateOnly(activeSemester.endDate);
        if (!start || !end) return null;
        return { start, end };
    }, [activeSemester]);

    // Anchors the year-since-admission math to the semester's own start date.
    const yearRefDate = useMemo(() => semesterRange?.start || new Date(), [semesterRange]);

    const deptColorMap = useMemo(() => {
        const map = {};
        departments.forEach((d, i) => { map[d.departmentId] = DEPT_COLORS[i % DEPT_COLORS.length]; });
        return map;
    }, [departments]);

    const deptColorByName = useMemo(() => {
        const map = {};
        departments.forEach((d) => { map[d.departmentName] = deptColorMap[d.departmentId]; });
        return map;
    }, [departments, deptColorMap]);

    const studentsByDept = useMemo(() => {
        const counts = {};
        students.forEach((s) => {
            const key = s.departmentName || 'Unassigned';
            counts[key] = (counts[key] || 0) + 1;
        });
        return Object.entries(counts).sort((a, b) => b[1] - a[1]);
    }, [students]);

    // Department x academic-year headcount matrix.
    const yearDeptMatrix = useMemo(() => {
        const rows = {};
        departments.forEach((d) => {
            rows[d.departmentName] = { total: 0 };
            YEAR_BUCKETS.forEach((y) => { rows[d.departmentName][y] = 0; });
        });
        students.forEach((s) => {
            const dept = s.departmentName || 'Unassigned';
            if (!rows[dept]) {
                rows[dept] = { total: 0 };
                YEAR_BUCKETS.forEach((y) => { rows[dept][y] = 0; });
            }
            const yr = academicYearOf(s.admissionDate, yearRefDate);
            if (yr) {
                rows[dept][yr] += 1;
                rows[dept].total += 1;
            }
        });
        return Object.entries(rows).sort((a, b) => b[1].total - a[1].total);
    }, [students, departments, yearRefDate]);

    // Academic-year bucket(s) represented in each section, from its enrolled students.
    const sectionYears = useMemo(() => {
        const map = new Map();
        students.forEach((s) => {
            const yr = academicYearOf(s.admissionDate, yearRefDate);
            if (!yr) return;
            (s.enrolledSections || []).forEach((es) => {
                if (!map.has(es.sectionID)) map.set(es.sectionID, new Set());
                map.get(es.sectionID).add(yr);
            });
        });
        return map;
    }, [students, yearRefDate]);

    const sectionsInActiveSemester = useMemo(
        () => (activeSemester ? sections.filter((s) => s.semesterID === activeSemester.id) : []),
        [sections, activeSemester]
    );

    const visibleSections = useMemo(() => {
        return sectionsInActiveSemester.filter((s) => {
            if (activeDeptId !== 'all' && s.departmentID !== activeDeptId) return false;
            if (activeYear !== 'all') {
                const years = sectionYears.get(s.id);
                if (!years || !years.has(activeYear)) return false;
            }
            return true;
        });
    }, [sectionsInActiveSemester, activeDeptId, activeYear, sectionYears]);

    // Calendar month grid: Monday-first weeks, real dates, null padding cells.
    const monthGrid = useMemo(() => {
        const year = viewMonth.getFullYear();
        const month = viewMonth.getMonth();
        const firstDayIndex = (new Date(year, month, 1).getDay() + 6) % 7;
        const totalDays = new Date(year, month + 1, 0).getDate();

        const cells = [];
        for (let i = 0; i < firstDayIndex; i++) cells.push(null);
        for (let d = 1; d <= totalDays; d++) cells.push(new Date(year, month, d));
        while (cells.length % 7 !== 0) cells.push(null);
        return cells;
    }, [viewMonth]);

    const eventsForDate = useMemo(() => {
        const cache = new Map();
        return (date) => {
            if (!date) return [];
            const key = date.toDateString();
            if (cache.has(key)) return cache.get(key);

            const inSemester = !semesterRange || (date >= semesterRange.start && date <= semesterRange.end);
            let dayEvents = [];
            if (inSemester) {
                const dayName = DAY_NAME_BY_JS_INDEX[date.getDay()];
                visibleSections.forEach((section) => {
                    section.meetings
                        .filter((m) => m.dayOfWeek === dayName)
                        .forEach((m) => {
                            dayEvents.push({
                                sectionId: section.id,
                                courseName: section.courseName,
                                sectionCode: section.sectionCode,
                                departmentName: section.departmentName,
                                color: deptColorMap[section.departmentID] || '#645067',
                                startTime: m.startTime,
                                endTime: m.endTime,
                            });
                        });
                });
                dayEvents.sort((a, b) => parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime));
            }
            cache.set(key, dayEvents);
            return dayEvents;
        };
    }, [semesterRange, visibleSections, deptColorMap]);

    const today = useMemo(() => new Date(), []);
    const monthLabel = fmt.monthYear(viewMonth);

    const handlePrevMonth = () => {
        setViewMonth((v) => new Date(v.getFullYear(), v.getMonth() - 1, 1));
        setSelectedDate(null);
    };
    const handleNextMonth = () => {
        setViewMonth((v) => new Date(v.getFullYear(), v.getMonth() + 1, 1));
        setSelectedDate(null);
    };
    const handleThisMonth = () => {
        const d = new Date();
        setViewMonth(new Date(d.getFullYear(), d.getMonth(), 1));
        setSelectedDate(d);
    };

    const selectedDateEvents = selectedDate ? eventsForDate(selectedDate) : [];

    const recentAnnouncements = useMemo(
        () => announcements
            .slice()
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .slice(0, 6),
        [announcements]
    );

    if (loading) return <main className="content ha-page"><p>{t('common.loading')}</p></main>;
    if (error) return <main className="content ha-page"><p style={{ color: 'red' }}>{t('home.loadFailed', { error })}</p></main>;

    return (
        <main className="content ha-page">
            <div className="ha-hero">
                <img src="/assets/home.png" alt="" className="ha-hero-img" />
                <div className="ha-hero-overlay">
                    <span className="ha-hero-eyebrow">{t('home.eyebrow')}</span>
                    <h1 className="ha-hero-title">{t('home.title')}</h1>
                    <p className="ha-hero-sub">{t('home.subtitle')}</p>
                </div>
            </div>

            <div className="ha-stats-row">
                <div className="ha-widget-box ha-stat-card">
                    <div className="ha-stat-icon ha-icon-indigo"><i className="fa-solid fa-graduation-cap" /></div>
                    <div className="ha-stat-body">
                        <div className="ha-widget-title">{t('home.activeSemester')}</div>
                        {activeSemester ? (
                            <>
                                <div className="ha-stat-value">{activeSemester.name}</div>
                                <div className="ha-stat-hint">{activeSemester.startDate} – {activeSemester.endDate}</div>
                                {(activeSemester.registrationOpenDate || activeSemester.registrationCloseDate) && (
                                    <div className="ha-stat-hint">
                                        {t('home.registration', {
                                            open: activeSemester.registrationOpenDate ? fmt.dateTime(activeSemester.registrationOpenDate) : t('home.registrationOpen'),
                                            close: activeSemester.registrationCloseDate ? fmt.dateTime(activeSemester.registrationCloseDate) : t('home.registrationNoClose'),
                                        })}
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className="ha-stat-hint">{t('home.noActiveSemester')}</div>
                        )}
                    </div>
                </div>

                <div className="ha-widget-box ha-stat-card">
                    <div className="ha-stat-icon ha-icon-teal"><i className="fa-solid fa-users" /></div>
                    <div className="ha-stat-body">
                        <div className="ha-widget-title">{t('home.studentsUniversityWide')}</div>
                        <div className="ha-stat-value">{students.length}</div>
                        <div className="ha-stat-hint">{t('home.acrossDepartments', { count: departments.length })}</div>
                    </div>
                </div>

                <div className="ha-widget-box ha-dept-breakdown">
                    <div className="ha-widget-title"><i className="fa-solid fa-chart-simple" style={{ color: '#645067', marginRight: 6 }} />{t('home.studentsByDepartment')}</div>
                    <div className="ha-dept-list">
                        {studentsByDept.map(([name, count]) => (
                            <div className="ha-dept-row" key={name}>
                                <span><span className="ha-filter-dot" style={{ background: deptColorByName[name] || '#868e96' }} /> {deptLabel(name)}</span>
                                <span className="ha-dept-count">{count}</span>
                            </div>
                        ))}
                        {studentsByDept.length === 0 && <div className="ha-stat-hint">{t('home.noStudents')}</div>}
                    </div>
                </div>
            </div>

            <section className="ha-widget-box ha-year-matrix-section">
                <h3 className="ha-section-title"><i className="fa-solid fa-layer-group" style={{ color: '#645067', marginRight: 8 }} />{t('home.studentsByYearDepartment')}</h3>
                <div className="ha-year-matrix-scroll">
                    <table className="ha-year-matrix">
                        <colgroup>
                            <col className="ha-ym-dept-col" />
                            {YEAR_BUCKETS.map((y) => <col key={y} />)}
                            <col className="ha-ym-total-col" />
                        </colgroup>
                        <thead>
                            <tr>
                                <th className="ha-ym-dept-head ha-ym-dept-col">{t('home.department')}</th>
                                {YEAR_BUCKETS.map((y) => <th key={y}>{yearLabel(y)}</th>)}
                                <th className="ha-ym-total-head">{t('home.total')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {yearDeptMatrix.map(([deptName, counts]) => (
                                <tr key={deptName}>
                                    <td className="ha-ym-dept-cell ha-ym-dept-col" style={{ borderLeftColor: deptColorByName[deptName] || '#868e96' }}>
                                        {deptLabel(deptName)}
                                    </td>
                                    {YEAR_BUCKETS.map((y) => (
                                        <td key={y}>
                                            {counts[y] > 0 ? (
                                                <span
                                                    className="ha-ym-badge"
                                                    style={{
                                                        background: `${deptColorByName[deptName] || '#868e96'}1f`,
                                                        color: deptColorByName[deptName] || '#495057',
                                                    }}
                                                >
                                                    {counts[y]}
                                                </span>
                                            ) : (
                                                <span className="ha-ym-zero">–</span>
                                            )}
                                        </td>
                                    ))}
                                    <td className="ha-ym-total">{counts.total}</td>
                                </tr>
                            ))}
                            {yearDeptMatrix.length === 0 && (
                                <tr><td colSpan={YEAR_BUCKETS.length + 2} className="ha-stat-hint">{t('home.noStudents')}</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>

            <section className="ha-widget-box ha-calendar-section">
                <div className="ha-cal-topline">
                    <div className="ha-cal-heading">
                        <i className="fa-solid fa-calendar-days" />
                        <h3 className="ha-section-title">{monthLabel}</h3>
                    </div>
                    <div className="ha-cal-nav">
                        <button type="button" className="ha-nav-btn" onClick={handlePrevMonth} aria-label={t('home.previousMonth')}>
                            <i className="fa-solid fa-chevron-left" />
                        </button>
                        <button type="button" className="ha-nav-btn ha-nav-today" onClick={handleThisMonth}>
                            {t('home.thisMonth')}
                        </button>
                        <button type="button" className="ha-nav-btn" onClick={handleNextMonth} aria-label={t('home.nextMonth')}>
                            <i className="fa-solid fa-chevron-right" />
                        </button>
                    </div>
                </div>

                <div className="ha-filter-group-label">{t('home.department')}</div>
                <div className="ha-dept-filters">
                    <button
                        className={`ha-filter-btn ${activeDeptId === 'all' ? 'active' : ''}`}
                        style={activeDeptId === 'all' ? { background: '#645067', borderColor: '#645067' } : {}}
                        onClick={() => setActiveDeptId('all')}
                    >
                        {t('home.allDepartments')}
                    </button>
                    {departments.map((d) => (
                        <button
                            key={d.departmentId}
                            className={`ha-filter-btn ${activeDeptId === d.departmentId ? 'active' : ''}`}
                            style={activeDeptId === d.departmentId
                                ? { background: deptColorMap[d.departmentId], borderColor: deptColorMap[d.departmentId] }
                                : { borderColor: deptColorMap[d.departmentId], color: deptColorMap[d.departmentId] }}
                            onClick={() => setActiveDeptId(d.departmentId)}
                        >
                            <span className="ha-filter-dot" style={{ background: deptColorMap[d.departmentId] }} />
                            {d.departmentName}
                        </button>
                    ))}
                </div>

                <div className="ha-filter-group-label">{t('home.studentYear')}</div>
                <div className="ha-year-filters">
                    <button
                        className={`ha-year-btn ${activeYear === 'all' ? 'active' : ''}`}
                        onClick={() => setActiveYear('all')}
                    >
                        {t('home.allYears')}
                    </button>
                    {YEAR_BUCKETS.map((y) => (
                        <button
                            key={y}
                            className={`ha-year-btn ${activeYear === y ? 'active' : ''}`}
                            onClick={() => setActiveYear(y)}
                        >
                            {yearLabel(y)}
                        </button>
                    ))}
                </div>

                <div className="ha-month-grid">
                    {WEEKDAY_HEADS.map((d) => (
                        <div className="ha-month-day-head" key={d}>{t(`home.weekday.${d}`)}</div>
                    ))}

                    {monthGrid.map((date, idx) => {
                        if (!date) return <div className="ha-month-cell ha-month-cell-empty" key={`pad-${idx}`} />;
                        const dayEvents = eventsForDate(date);
                        const isToday = isSameLocalDay(date, today);
                        const isSelected = selectedDate && isSameLocalDay(date, selectedDate);
                        const shown = dayEvents.slice(0, 3);
                        const extra = dayEvents.length - shown.length;

                        return (
                            <div
                                key={date.toDateString()}
                                className={`ha-month-cell ${isToday ? 'is-today' : ''} ${isSelected ? 'is-selected' : ''} ${dayEvents.length ? 'has-events' : ''}`}
                                onClick={() => setSelectedDate(date)}
                            >
                                <span className="ha-month-daynum">{date.getDate()}</span>
                                <div className="ha-month-chips">
                                    {shown.map((evt, i) => (
                                        <div
                                            key={`${evt.sectionId}-${i}`}
                                            className="ha-month-chip"
                                            style={{ background: evt.color }}
                                            title={`${evt.courseName} (${evt.sectionCode}) — ${evt.departmentName} · ${evt.startTime}–${evt.endTime}`}
                                        >
                                            {evt.courseName}
                                        </div>
                                    ))}
                                    {extra > 0 && <div className="ha-month-more">{t('home.more', { n: extra })}</div>}
                                </div>
                            </div>
                        );
                    })}
                </div>

                {selectedDate && (
                    <div className="ha-day-drawer">
                        <h4 className="ha-day-drawer-title">
                            {t('home.eventsOn', { date: fmt.date(selectedDate, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) })}
                        </h4>
                        {selectedDateEvents.length === 0 ? (
                            <p className="ha-stat-hint" style={{ margin: 0 }}>{t('home.noClasses')}</p>
                        ) : (
                            <div className="ha-day-drawer-list">
                                {selectedDateEvents.map((evt, i) => (
                                    <div className="ha-day-drawer-item" key={`${evt.sectionId}-${i}`} style={{ borderLeftColor: evt.color }}>
                                        <div>
                                            <strong>{evt.courseName}</strong>
                                            <span className="ha-stat-hint" style={{ display: 'block' }}>
                                                {t('home.sectionTime', { code: evt.sectionCode ?? '', start: evt.startTime ?? '', end: evt.endTime ?? '' })}
                                            </span>
                                        </div>
                                        <span className="ha-day-drawer-badge" style={{ background: evt.color }}>{evt.departmentName}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </section>

            <section className="ha-widget-box">
                <h3 className="ha-section-title"><i className="fa-solid fa-bullhorn" style={{ color: '#645067', marginRight: 8 }} />{t('home.recentAnnouncements')}</h3>
                <div className="ha-announcement-list">
                    {recentAnnouncements.length === 0 ? (
                        <p className="ha-stat-hint">{t('home.noAnnouncements')}</p>
                    ) : (
                        recentAnnouncements.map((a) => (
                            <div className="ha-announcement-item" key={a.id}>
                                <strong>{a.title}</strong>
                                <span className="ha-stat-hint">
                                    {scopeLabel(a.audienceScope)} · {fmt.relativeTime(a.createdAt)}
                                </span>
                            </div>
                        ))
                    )}
                </div>
            </section>
        </main>
    );
}
