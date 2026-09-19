import React, { useMemo } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { enumLabel } from '../i18n/enumLabel';
import './EntityInfoModal.css';

function getInitials(first, last) {
    return `${(first || '?')[0] || ''}${(last || '')[0] || ''}`.toUpperCase();
}

// Whole years since admission relative to today, capped at 4 - same rule the admin homepage uses.
function academicYearOf(admissionDateStr) {
    if (!admissionDateStr) return null;
    const [y, m, d] = admissionDateStr.split('-').map(Number);
    if (!y) return null;
    const admission = new Date(y, m - 1, d);
    const today = new Date();
    let years = today.getFullYear() - admission.getFullYear();
    const beforeAnniversary = today.getMonth() < admission.getMonth() ||
        (today.getMonth() === admission.getMonth() && today.getDate() < admission.getDate());
    if (beforeAnniversary) years -= 1;
    const bucket = Math.max(1, years + 1);
    return bucket >= 4 ? 4 : bucket;
}

function formatMeeting(m, t) {
    const shortDay = enumLabel(t, 'dayShort', m.dayOfWeek);
    const day = shortDay === (m.dayOfWeek || '') ? shortDay.slice(0, 3) : shortDay;
    const start = (m.startTime || '').slice(0, 5);
    const end = (m.endTime || '').slice(0, 5);
    return `${day} ${start}-${end}`;
}

function Field({ label, value }) {
    return (
        <div className="eim-field">
            <span className="eim-field-label">{label}</span>
            <span className="eim-field-value">{value || value === 0 ? value : '—'}</span>
        </div>
    );
}

function SectionsTable({ rows, columns }) {
    const { t } = useLanguage();
    if (rows.length === 0) return <p className="eim-empty">{t('entity.noneOnRecord')}</p>;
    return (
        <div className="eim-table-scroll">
            <table className="eim-table">
                <thead>
                    <tr>{columns.map((c) => <th key={c}>{c}</th>)}</tr>
                </thead>
                <tbody>{rows}</tbody>
            </table>
        </div>
    );
}

export default function EntityInfoModal({ entity, onClose, students, instructors, users, courses, sections, departments }) {
    const { t, fmt } = useLanguage();
    const record = useMemo(() => {
        if (!entity) return null;
        if (entity.type === 'student') return students.find((s) => s.id === entity.id);
        if (entity.type === 'instructor') return instructors.find((i) => i.instructorId === entity.id);
        if (entity.type === 'user') return users.find((u) => u.id === entity.id);
        if (entity.type === 'course') return courses.find((c) => c.id === entity.id);
        return null;
    }, [entity, students, instructors, users, courses]);

    if (!entity || !record) return null;

    const stop = (e) => e.stopPropagation();

    let body = null;
    let title = '';
    let subtitle = '';
    let initials = '';

    if (entity.type === 'student') {
        const s = record;
        const enrolled = sections.filter((sec) => (s.enrolledSections || []).some((es) => es.sectionID === sec.id));
        title = `${s.firstName} ${s.lastName}`;
        subtitle = `${s.studentNumber} · ${s.departmentName}`;
        initials = getInitials(s.firstName, s.lastName);
        const yr = academicYearOf(s.admissionDate);
        body = (
            <>
                <div className="eim-grid">
                    <Field label={t('entity.fatherName')} value={s.fatherName} />
                    <Field label={t('entity.gender')} value={enumLabel(t, 'gender', s.gender)} />
                    <Field label={t('entity.birthDate')} value={s.birthDate} />
                    <Field label={t('entity.admissionDate')} value={s.admissionDate} />
                    <Field label={t('entity.academicYear')} value={yr ? t(`entity.year${yr}`) : null} />
                    <Field label={t('entity.currentCgpa')} value={s.currentCGPA != null ? fmt.fixed(s.currentCGPA) : null} />
                    <Field label={t('entity.currentSemester')} value={s.currentSemester} />
                    <Field label={t('entity.universityEmail')} value={s.universityEmail} />
                    <Field label={t('entity.personalEmail')} value={s.personalEmail} />
                    <Field label={t('common.phone')} value={s.phone} />
                    <Field label={t('entity.nationality')} value={s.nationality} />
                    <Field label={t('entity.countryCity')} value={[s.country, s.city].filter(Boolean).join(' / ')} />
                    <Field label={t('common.address')} value={s.address} />
                </div>
                <h4 className="eim-subhead">{t('entity.enrolledSections')}</h4>
                <SectionsTable
                    columns={[t('entity.col.course'), t('entity.col.section'), t('entity.col.semester'), t('entity.col.instructors'), t('entity.col.schedule')]}
                    rows={enrolled.map((sec) => (
                        <tr key={sec.id}>
                            <td>{sec.courseName}</td>
                            <td>{sec.sectionCode}</td>
                            <td>{sec.semesterName}</td>
                            <td>{sec.staff.filter((st) => st.role === 'Instructor').map((st) => `${st.firstName} ${st.lastName}`).join(', ') || '—'}</td>
                            <td>{sec.meetings.map((m) => formatMeeting(m, t)).join(', ') || '—'}</td>
                        </tr>
                    ))}
                />
            </>
        );
    } else if (entity.type === 'instructor') {
        const i = record;
        const taught = sections.filter((sec) => sec.staff.some((st) => st.personID === i.personID && st.role === 'Instructor'));
        title = `${i.firstName} ${i.lastName}`;
        subtitle = `${enumLabel(t, 'role', 'Instructor')} · ${i.departmentName}`;
        initials = getInitials(i.firstName, i.lastName);
        body = (
            <>
                <div className="eim-grid">
                    <Field label={t('entity.fatherName')} value={i.fatherName} />
                    <Field label={t('entity.birthDate')} value={i.birthDate} />
                    <Field label={t('entity.universityEmail')} value={i.universityEmail} />
                    <Field label={t('common.phone')} value={i.phone} />
                    <Field label={t('entity.department')} value={i.departmentName} />
                </div>
                <h4 className="eim-subhead">{t('entity.sectionsTeaching')}</h4>
                <SectionsTable
                    columns={[t('entity.col.course'), t('entity.col.section'), t('entity.col.semester'), t('entity.col.enrolled'), t('entity.col.schedule')]}
                    rows={taught.map((sec) => (
                        <tr key={sec.id}>
                            <td>{sec.courseName}</td>
                            <td>{sec.sectionCode}</td>
                            <td>{sec.semesterName}</td>
                            <td>{sec.enrolledCount}/{sec.capacity}</td>
                            <td>{sec.meetings.map((m) => formatMeeting(m, t)).join(', ') || '—'}</td>
                        </tr>
                    ))}
                />
            </>
        );
    } else if (entity.type === 'user') {
        const u = record;
        const linkedStudent = students.find((s) => s.personID === u.personID);
        const linkedInstructor = instructors.find((i) => i.personID === u.personID);
        title = u.username;
        subtitle = enumLabel(t, 'role', u.roleName);
        initials = getInitials(u.username, '');
        body = (
            <>
                <div className="eim-grid">
                    <Field label={t('entity.role')} value={enumLabel(t, 'role', u.roleName)} />
                    <Field label={t('entity.universityEmail')} value={u.universityEmail} />
                    <Field label={t('common.status')} value={u.isActive ? t('common.active') : t('common.inactive')} />
                    <Field label={t('entity.linkedPerson')} value={linkedStudent ? t('entity.personWithRole', { name: `${linkedStudent.firstName} ${linkedStudent.lastName}`, role: enumLabel(t, 'role', 'Student') }) : linkedInstructor ? t('entity.personWithRole', { name: `${linkedInstructor.firstName} ${linkedInstructor.lastName}`, role: enumLabel(t, 'role', 'Instructor') }) : t('entity.noLinkedPerson')} />
                    {(linkedStudent || linkedInstructor) && (
                        <Field label={t('entity.department')} value={(linkedStudent || linkedInstructor).departmentName} />
                    )}
                </div>
            </>
        );
    } else if (entity.type === 'course') {
        const c = record;
        const courseSections = sections.filter((sec) => sec.courseID === c.id);
        title = `${c.courseCode} — ${c.courseName}`;
        subtitle = c.departmentName;
        initials = c.courseCode.slice(0, 2).toUpperCase();
        const prereqs = c.prerequisites || [];
        const requiredFor = c.requiredFor || [];
        body = (
            <>
                <div className="eim-grid">
                    <Field label={t('entity.department')} value={c.departmentName} />
                    <Field label={t('entity.tauCredits')} value={c.tauCredits} />
                    <Field label={t('entity.ectsCredits')} value={c.ectsCredits} />
                </div>
                <h4 className="eim-subhead">{t('entity.prerequisites')}</h4>
                {prereqs.length === 0 ? (
                    <p className="eim-empty">{t('entity.noPrerequisites')}</p>
                ) : (
                    <div className="eim-chip-row">
                        {prereqs.map((p) => <span className="eim-chip" key={p.courseID}>{p.courseCode} · {p.courseName}</span>)}
                    </div>
                )}
                <h4 className="eim-subhead">{t('entity.requiredFor')}</h4>
                {requiredFor.length === 0 ? (
                    <p className="eim-empty">{t('entity.notPrerequisite')}</p>
                ) : (
                    <div className="eim-chip-row">
                        {requiredFor.map((p) => <span className="eim-chip eim-chip-alt" key={p.courseID}>{p.courseCode} · {p.courseName}</span>)}
                    </div>
                )}
                <h4 className="eim-subhead">{t('entity.sections')}</h4>
                <SectionsTable
                    columns={[t('entity.col.section'), t('entity.col.semester'), t('entity.col.instructors'), t('entity.col.enrolled'), t('entity.col.schedule')]}
                    rows={courseSections.map((sec) => (
                        <tr key={sec.id}>
                            <td>{sec.sectionCode}</td>
                            <td>{sec.semesterName}</td>
                            <td>{sec.staff.filter((st) => st.role === 'Instructor').map((st) => `${st.firstName} ${st.lastName}`).join(', ') || '—'}</td>
                            <td>{sec.enrolledCount}/{sec.capacity}</td>
                            <td>{sec.meetings.map((m) => formatMeeting(m, t)).join(', ') || '—'}</td>
                        </tr>
                    ))}
                />
            </>
        );
    }

    return (
        <div className="eim-overlay" onClick={onClose}>
            <div className="eim-modal" onClick={stop}>
                <button type="button" className="eim-close" onClick={onClose} aria-label={t('common.close')}>
                    <i className="fa-solid fa-xmark" />
                </button>
                <div className={`eim-header eim-header-${entity.type}`}>
                    <div className="eim-avatar">{initials}</div>
                    <div>
                        <h3 className="eim-title">{title}</h3>
                        <p className="eim-subtitle">{subtitle}</p>
                    </div>
                </div>
                <div className="eim-body">{body}</div>
            </div>
        </div>
    );
}
