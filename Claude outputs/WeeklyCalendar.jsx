import React, { useMemo, useState } from 'react';
import './WeeklyCalendar.css';

// Weekly timetable for the instructor/coordinator Home pages: days across the top,
// hours down the side, each class (and each timed exam) a block sized to its duration.
// Header shows the month, the visible week's date range and prev / next / this-week.
//
// Fed by the same /api/instructors/me/calendar events the rest of Home already uses:
//   { type: 'SectionMeeting' | 'Assessment' | 'AssignmentDeadline', title, courseCode, start, end }
// Assignment deadlines are single-instant (no duration) so they are NOT drawn here - they
// live in the "Upcoming Deadlines" list next to the calendar.

const HOUR_HEIGHT = 56; // px per hour row
const MIN_START_HOUR = 8; // grid always covers at least 08:00 ...
const MIN_END_HOUR = 18; // ... to 18:00, growing if a class/exam falls outside
const DEFAULT_EVENT_MINUTES = 50;

const CLASS_COLORS = ['#645067', '#2563eb', '#0d9488', '#b45309', '#be185d', '#4f46e5', '#0e7490', '#15803d'];
const EXAM_COLOR = '#ba122b';

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function startOfDay(d) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function addDays(d, n) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

function isSameDay(a, b) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function minutesOfDay(d) {
    return d.getHours() * 60 + d.getMinutes();
}

function formatClock(d) {
    return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

// Monday of the week that is `offset` weeks away from the current one.
function weekStartFor(offset) {
    const today = startOfDay(new Date());
    const daysSinceMonday = (today.getDay() + 6) % 7;
    return addDays(today, -daysSinceMonday + offset * 7);
}

// Side-by-side lanes for events that overlap in time within one day column.
function layoutDay(items) {
    const sorted = [...items].sort((a, b) => a.startMin - b.startMin || b.endMin - a.endMin);
    const placed = [];
    let cluster = [];
    let clusterEnd = -1;

    const flush = () => {
        if (cluster.length === 0) return;
        const laneEnds = [];
        cluster.forEach((item) => {
            let lane = laneEnds.findIndex((end) => end <= item.startMin);
            if (lane === -1) {
                lane = laneEnds.length;
                laneEnds.push(item.endMin);
            } else {
                laneEnds[lane] = item.endMin;
            }
            item.lane = lane;
        });
        cluster.forEach((item) => {
            item.lanes = laneEnds.length;
        });
        placed.push(...cluster);
        cluster = [];
        clusterEnd = -1;
    };

    sorted.forEach((item) => {
        if (cluster.length > 0 && item.startMin >= clusterEnd) flush();
        cluster.push(item);
        clusterEnd = Math.max(clusterEnd, item.endMin);
    });
    flush();

    return placed;
}

export default function WeeklyCalendar({ events, loading, error, courseNames = {}, onEventClick }) {
    const [weekOffset, setWeekOffset] = useState(0);

    // Only timed things belong on the grid: class meetings and exams/quizzes.
    const timedEvents = useMemo(
        () =>
            (events || [])
                .filter((e) => e.type === 'SectionMeeting' || e.type === 'Assessment')
                .map((e) => {
                    const start = new Date(e.start);
                    let end = new Date(e.end);
                    if (Number.isNaN(start.getTime())) return null;
                    if (Number.isNaN(end.getTime()) || end <= start) {
                        end = new Date(start.getTime() + DEFAULT_EVENT_MINUTES * 60000);
                    }
                    return { ...e, startDate: start, endDate: end };
                })
                .filter(Boolean),
        [events]
    );

    // One stable colour per course, so a course keeps its colour week to week.
    const colorByCourse = useMemo(() => {
        const codes = [...new Set(timedEvents.map((e) => e.courseCode).filter(Boolean))].sort();
        const map = {};
        codes.forEach((code, i) => {
            map[code] = CLASS_COLORS[i % CLASS_COLORS.length];
        });
        return map;
    }, [timedEvents]);

    const weekStart = useMemo(() => weekStartFor(weekOffset), [weekOffset]);
    const weekEnd = addDays(weekStart, 6);

    const weekEvents = useMemo(
        () =>
            timedEvents.filter((e) => {
                const day = startOfDay(e.startDate);
                return day >= weekStart && day <= weekEnd;
            }),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [timedEvents, weekStart]
    );

    // Full Mon-Sun week, weekends included, so the timetable always shows the whole week.
    const dayCount = 7;

    // Hour range: class meetings repeat weekly, so size the grid to ALL of them (it then
    // doesn't resize every time you change week), then widen for this week's exams.
    const { rangeStartHour, rangeEndHour } = useMemo(() => {
        let first = MIN_START_HOUR;
        let last = MIN_END_HOUR;
        timedEvents.forEach((e) => {
            if (e.type === 'SectionMeeting' || weekEvents.includes(e)) {
                first = Math.min(first, e.startDate.getHours());
                last = Math.max(last, Math.ceil(minutesOfDay(e.endDate) / 60));
            }
        });
        return { rangeStartHour: first, rangeEndHour: Math.min(last, 24) };
    }, [timedEvents, weekEvents]);

    const hours = useMemo(
        () => Array.from({ length: rangeEndHour - rangeStartHour }, (_, i) => rangeStartHour + i),
        [rangeStartHour, rangeEndHour]
    );

    const days = useMemo(
        () => Array.from({ length: dayCount }, (_, i) => addDays(weekStart, i)),
        [weekStart, dayCount]
    );

    const columns = useMemo(
        () =>
            days.map((day) => {
                const items = weekEvents
                    .filter((e) => isSameDay(e.startDate, day))
                    .map((e) => ({
                        evt: e,
                        startMin: Math.max(minutesOfDay(e.startDate), rangeStartHour * 60),
                        endMin: Math.min(
                            isSameDay(e.startDate, e.endDate) ? minutesOfDay(e.endDate) : rangeEndHour * 60,
                            rangeEndHour * 60
                        ),
                    }))
                    .filter((it) => it.endMin > it.startMin);
                return layoutDay(items);
            }),
        [days, weekEvents, rangeStartHour, rangeEndHour]
    );

    const today = new Date();
    const isCurrentWeek = weekOffset === 0;
    const nowMinutes = minutesOfDay(today);
    const showNowLine = isCurrentWeek && nowMinutes >= rangeStartHour * 60 && nowMinutes < rangeEndHour * 60;

    const sameMonth = weekStart.getMonth() === weekEnd.getMonth();
    const monShort = (d) => d.toLocaleDateString('en-GB', { month: 'short' });

    // "September 2026" normally; "Sep – Oct 2026" for a week that straddles two months.
    const monthLabel = sameMonth
        ? weekStart.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
        : `${monShort(weekStart)} – ${weekEnd.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}`;

    // "21 – 27 Sep" / "28 Sep – 4 Oct"
    const rangeLabel = sameMonth
        ? `${weekStart.getDate()} – ${weekEnd.getDate()} ${monShort(weekEnd)}`
        : `${weekStart.getDate()} ${monShort(weekStart)} – ${weekEnd.getDate()} ${monShort(weekEnd)}`;

    const gridHeight = hours.length * HOUR_HEIGHT;

    return (
        <section className="home-widget-box wc-box">
            <div className="wc-topline">
                <div className="wc-heading">
                    <i className="fa-solid fa-calendar-days"></i>
                    <div>
                        <h3 className="wc-month">{monthLabel}</h3>
                        <span className="wc-range">{rangeLabel}</span>
                    </div>
                </div>

                <div className="wc-nav">
                    <button type="button" className="wc-nav-btn" onClick={() => setWeekOffset((w) => w - 1)} aria-label="Previous week">
                        <i className="fa-solid fa-chevron-left"></i>
                    </button>
                    <button
                        type="button"
                        className="wc-nav-btn wc-nav-today"
                        onClick={() => setWeekOffset(0)}
                        disabled={isCurrentWeek}
                    >
                        This week
                    </button>
                    <button type="button" className="wc-nav-btn" onClick={() => setWeekOffset((w) => w + 1)} aria-label="Next week">
                        <i className="fa-solid fa-chevron-right"></i>
                    </button>
                </div>
            </div>

            {loading && <p className="home-empty-row">Loading your schedule...</p>}
            {error && <p className="home-error-text">Couldn't load your schedule.</p>}

            {!loading && !error && (
                <>
                    {weekEvents.length === 0 && (
                        <p className="wc-empty">Nothing scheduled this week.</p>
                    )}

                    <div className="wc-scroll">
                        <div className="wc-grid" style={{ gridTemplateColumns: `52px repeat(${dayCount}, minmax(84px, 1fr))` }}>
                            {/* Header row: corner + one cell per day */}
                            <div className="wc-corner" />
                            {days.map((day, i) => (
                                <div
                                    key={day.toDateString()}
                                    className={`wc-day-head ${isSameDay(day, today) ? 'is-today' : ''} ${i >= 5 ? 'is-weekend' : ''}`}
                                >
                                    <span className="wc-day-name">{DAY_LABELS[i]}</span>
                                    <span className="wc-day-num">{day.getDate()}</span>
                                </div>
                            ))}

                            {/* Hour labels */}
                            <div className="wc-hours" style={{ height: gridHeight }}>
                                {hours.map((h) => (
                                    <div key={h} className="wc-hour-label" style={{ height: HOUR_HEIGHT }}>
                                        <span>{String(h).padStart(2, '0')}:00</span>
                                    </div>
                                ))}
                            </div>

                            {/* One column per day */}
                            {days.map((day, colIdx) => (
                                <div
                                    key={day.toDateString()}
                                    className={`wc-col ${isSameDay(day, today) ? 'is-today' : ''} ${colIdx >= 5 ? 'is-weekend' : ''}`}
                                    style={{
                                        height: gridHeight,
                                        backgroundSize: `100% ${HOUR_HEIGHT}px`,
                                    }}
                                >
                                    {columns[colIdx].map((it, i) => {
                                        const e = it.evt;
                                        const isExam = e.type === 'Assessment';
                                        const color = isExam ? EXAM_COLOR : colorByCourse[e.courseCode] || CLASS_COLORS[0];
                                        const top = ((it.startMin - rangeStartHour * 60) / 60) * HOUR_HEIGHT;
                                        const height = Math.max(((it.endMin - it.startMin) / 60) * HOUR_HEIGHT - 2, 18);
                                        const name = courseNames[e.courseCode];
                                        const roomy = height >= 62;
                                        const clickable = typeof onEventClick === 'function';
                                        const Tag = clickable ? 'button' : 'div';

                                        return (
                                            <Tag
                                                key={`${e.type}-${e.courseCode}-${e.start}-${i}`}
                                                {...(clickable ? { type: 'button', onClick: () => onEventClick(e) } : {})}
                                                className={`wc-event ${isExam ? 'is-exam' : ''} ${clickable ? 'is-clickable' : ''}`}
                                                style={{
                                                    top,
                                                    height,
                                                    left: `calc(${(it.lane / it.lanes) * 100}% + 2px)`,
                                                    width: `calc(${100 / it.lanes}% - 4px)`,
                                                    background: color,
                                                }}
                                                title={`${e.title}${name ? ` - ${name}` : ''}\n${formatClock(e.startDate)} - ${formatClock(e.endDate)}`}
                                            >
                                                <span className="wc-event-title">
                                                    {isExam ? e.title : e.courseCode}
                                                </span>
                                                <span className="wc-event-time">
                                                    {formatClock(e.startDate)}–{formatClock(e.endDate)}
                                                </span>
                                                {isExam && <span className="wc-event-sub">{e.courseCode}</span>}
                                                {!isExam && roomy && name && <span className="wc-event-sub">{name}</span>}
                                            </Tag>
                                        );
                                    })}

                                    {showNowLine && isSameDay(day, today) && (
                                        <div
                                            className="wc-now-line"
                                            style={{ top: ((nowMinutes - rangeStartHour * 60) / 60) * HOUR_HEIGHT }}
                                        />
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </>
            )}
        </section>
    );
}
