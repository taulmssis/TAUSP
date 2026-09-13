import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiFetch } from '../utils/api';

const STUDENT_ROLE_ID = 8;
const YEAR_OPTIONS = [1, 2, 3, 4];

export default function StudentManagementA() {
    const [searchParams] = useSearchParams();
    const autoOpenedRef = useRef(false);

    const [students, setStudents] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [people, setPeople] = useState([]);
    const [existingUserPersonIds, setExistingUserPersonIds] = useState(new Set());
    const [existingInstructorPersonIds, setExistingInstructorPersonIds] = useState(new Set());
    const [emailToUsername, setEmailToUsername] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');

    const [showAdd, setShowAdd] = useState(false);
    const [saving, setSaving] = useState(false);
    const [personMode, setPersonMode] = useState('new'); // 'new' | 'existing'

    const [existingPersonId, setExistingPersonId] = useState('');

    const [newFirstName, setNewFirstName] = useState('');
    const [newLastName, setNewLastName] = useState('');
    const [newFatherName, setNewFatherName] = useState('');
    const [newBirthDate, setNewBirthDate] = useState('');
    const [newGender, setNewGender] = useState('');
    const [newPhone, setNewPhone] = useState('');
    const [newPersonalEmail, setNewPersonalEmail] = useState('');
    const [newNationality, setNewNationality] = useState('Azerbaijani');
    const [newCountry, setNewCountry] = useState('Azerbaijan');
    const [newCity, setNewCity] = useState('');
    const [newAddress, setNewAddress] = useState('');

    const [newDepartmentId, setNewDepartmentId] = useState('');
    const [newAdmissionDate, setNewAdmissionDate] = useState('');
    const [newCGPA, setNewCGPA] = useState('');
    const [newYearOfStudy, setNewYearOfStudy] = useState('1');

    const [newUniversityEmail, setNewUniversityEmail] = useState('');

    // Edit modal state - StudentUpdateDto covers admission date, department,
    // CGPA, year of study, and graduated status (not name/person info, which
    // lives on Person).
    const [editingStudent, setEditingStudent] = useState(null);
    const [editAdmissionDate, setEditAdmissionDate] = useState('');
    const [editDepartmentId, setEditDepartmentId] = useState('');
    const [editCGPA, setEditCGPA] = useState('');
    const [editYearOfStudy, setEditYearOfStudy] = useState('1');
    const [editIsGraduated, setEditIsGraduated] = useState(false);
    const [savingEdit, setSavingEdit] = useState(false);

    // Row-click detail window: last-term GPA, currently enrolled courses, and
    // a count of not-passed courses, pulled from the existing admin-accessible
    // transcript and by-student enrollment endpoints (no new backend needed).
    const [viewStudent, setViewStudent] = useState(null);
    const [viewLoading, setViewLoading] = useState(false);
    const [viewError, setViewError] = useState(null);
    const [viewData, setViewData] = useState(null);

    async function loadAll() {
        try {
            const [studRes, deptRes, peopleRes, usersRes, instrRes] = await Promise.all([
                apiFetch('/api/students', { method: 'GET' }),
                apiFetch('/api/departments', { method: 'GET' }),
                apiFetch('/api/people?pageSize=500', { method: 'GET' }),
                apiFetch('/api/users', { method: 'GET' }),
                apiFetch('/api/instructors', { method: 'GET' }),
            ]);
            if (!studRes.ok) throw new Error(`Status: ${studRes.status}`);
            if (!deptRes.ok) throw new Error(`Status: ${deptRes.status}`);
            if (!peopleRes.ok) throw new Error(`Status: ${peopleRes.status}`);
            if (!usersRes.ok) throw new Error(`Status: ${usersRes.status}`);
            if (!instrRes.ok) throw new Error(`Status: ${instrRes.status}`);
            setStudents(await studRes.json());
            setDepartments(await deptRes.json());
            setPeople(await peopleRes.json());
            const usersData = await usersRes.json();
            setExistingUserPersonIds(new Set(usersData.map((u) => u.personID)));
            const instructorsData = await instrRes.json();
            setExistingInstructorPersonIds(new Set(instructorsData.map((i) => i.personID)));
            const emailMap = {};
            usersData.forEach((u) => {
                if (u.universityEmail) emailMap[u.universityEmail.toLowerCase()] = u.username;
            });
            setEmailToUsername(emailMap);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => { loadAll(); }, []);

    function resetAddForm() {
        setPersonMode('new');
        setExistingPersonId('');
        setNewFirstName('');
        setNewLastName('');
        setNewFatherName('');
        setNewBirthDate('');
        setNewGender('');
        setNewPhone('');
        setNewPersonalEmail('');
        setNewNationality('Azerbaijani');
        setNewCountry('Azerbaijan');
        setNewCity('');
        setNewAddress('');
        setNewDepartmentId('');
        setNewAdmissionDate('');
        setNewCGPA('');
        setNewYearOfStudy('1');
        setNewUniversityEmail('');
    }

    // Search first, then sort by year of study (ascending), then by username
    // (ascending) - students without a username (no user account yet) sort
    // last within their year. Graduated students sort after year 4 (treated
    // as year 5 for ordering purposes only - YearOfStudy itself stays 1-4).
    const visibleStudents = students
        .filter(
            (st) =>
                `${st.firstName} ${st.lastName}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
                st.studentNumber.includes(searchQuery)
        )
        .slice()
        .sort((a, b) => {
            const yearA = a.isGraduated ? 5 : a.yearOfStudy;
            const yearB = b.isGraduated ? 5 : b.yearOfStudy;
            if (yearA !== yearB) return yearA - yearB;

            const usernameA = (a.universityEmail && emailToUsername[a.universityEmail.toLowerCase()]) || '';
            const usernameB = (b.universityEmail && emailToUsername[b.universityEmail.toLowerCase()]) || '';
            if (!usernameA && usernameB) return 1;
            if (usernameA && !usernameB) return -1;
            return usernameA.localeCompare(usernameB);
        });

    const handleAdd = async (e) => {
        e.preventDefault();
        setSaving(true);

        let personId = null;
        let studentId = null;
        let personWasCreatedHere = false;

        try {
            if (personMode === 'existing') {
                personId = Number(existingPersonId);
            } else {
                // Step 1: create the Person record
                const personRes = await apiFetch('/api/people', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        firstName: newFirstName.trim(),
                        lastName: newLastName.trim(),
                        fatherName: newFatherName.trim(),
                        birthDate: newBirthDate,
                        phone: newPhone.trim() || null,
                        gender: newGender,
                        personalEmail: newPersonalEmail.trim() || null,
                        nationality: newNationality.trim() || null,
                        country: newCountry.trim() || null,
                        city: newCity.trim() || null,
                        address: newAddress.trim() || null,
                    }),
                });
                if (!personRes.ok) throw new Error(`Could not create person (Status: ${personRes.status})`);
                const personData = await personRes.json();
                personId = personData.personId;
                personWasCreatedHere = true;
            }

            // Step 2: create the Student record for that Person
            try {
                const studentRes = await apiFetch('/api/students', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        personId: personId,
                        departmentId: Number(newDepartmentId),
                        admissionDate: newAdmissionDate,
                        currentCGPA: newCGPA === '' ? null : Number(newCGPA),
                        yearOfStudy: Number(newYearOfStudy),
                    }),
                });
                if (!studentRes.ok) throw new Error(`Status: ${studentRes.status}`);
                const studentData = await studentRes.json();
                studentId = studentData.id;
            } catch (studentErr) {
                if (personWasCreatedHere) await rollbackPerson(personId);
                throw new Error(`Could not create student record (${studentErr.message}).${personWasCreatedHere ? ' Rolled back — no partial record left behind.' : ''}`);
            }

            // Step 3: create the User record with Student role
            try {
                const userRes = await apiFetch('/api/users', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        personID: personId,
                        roleID: STUDENT_ROLE_ID,
                        universityEmail: newUniversityEmail.trim(),
                    }),
                });
                if (!userRes.ok) throw new Error(`Status: ${userRes.status}`);
                const userData = await userRes.json();

                alert(
                    `Student created.\nUsername: ${userData.username}\nTemporary password: ${userData.temporaryPassword}\n\nShare these with the student — they should change the password on first login.`
                );
            } catch (userErr) {
                await rollbackStudent(studentId);
                if (personWasCreatedHere) await rollbackPerson(personId);
                throw new Error(`Could not create user account (${userErr.message}).${personWasCreatedHere ? ' Rolled back — no partial record left behind.' : ' Student record was rolled back; the existing person is untouched.'}`);
            }

            resetAddForm();
            setShowAdd(false);
            await loadAll();
        } catch (err) {
            alert(err.message);
        } finally {
            setSaving(false);
        }
    };

    async function rollbackStudent(id) {
        if (!id) return;
        try {
            const res = await apiFetch(`/api/students/${id}`, { method: 'DELETE' });
            if (!res.ok) console.error(`Rollback warning: failed to delete orphaned student ${id} (Status: ${res.status})`);
        } catch (err) {
            console.error(`Rollback warning: failed to delete orphaned student ${id}`, err);
        }
    }

    async function rollbackPerson(id) {
        if (!id) return;
        try {
            const res = await apiFetch(`/api/people/${id}`, { method: 'DELETE' });
            if (!res.ok) console.error(`Rollback warning: failed to delete orphaned person ${id} (Status: ${res.status})`);
        } catch (err) {
            console.error(`Rollback warning: failed to delete orphaned person ${id}`, err);
        }
    }

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this student?')) return;
        try {
            const res = await apiFetch(`/api/students/${id}`, { method: 'DELETE' });
            if (!res.ok) throw new Error(`Status: ${res.status}`);
            await loadAll();
        } catch (err) {
            alert(`Could not delete student: ${err.message}`);
        }
    };

    const openEdit = (student) => {
        const dept = departments.find((d) => d.departmentName === student.departmentName);
        setEditingStudent(student);
        setEditAdmissionDate(student.admissionDate ? student.admissionDate.slice(0, 10) : '');
        setEditDepartmentId(dept ? String(dept.departmentId) : '');
        setEditCGPA(student.currentCGPA ?? '');
        setEditYearOfStudy(String(student.yearOfStudy ?? 1));
        setEditIsGraduated(!!student.isGraduated);
    };

    const handleEditSave = async (e) => {
        e.preventDefault();
        setSavingEdit(true);
        try {
            const res = await apiFetch(`/api/students/${editingStudent.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    admissionDate: editAdmissionDate || null,
                    departmentID: editDepartmentId === '' ? null : Number(editDepartmentId),
                    currentCGPA: editCGPA === '' ? null : Number(editCGPA),
                    yearOfStudy: editYearOfStudy === '' ? null : Number(editYearOfStudy),
                    isGraduated: editIsGraduated,
                }),
            });
            if (!res.ok) {
                const data = await res.json().catch(() => null);
                throw new Error(data?.message || `Status: ${res.status}`);
            }
            setEditingStudent(null);
            await loadAll();
        } catch (err) {
            alert(`Could not save student: ${err.message}`);
        } finally {
            setSavingEdit(false);
        }
    };

    // Row click (anywhere except the Edit/Delete buttons) opens the detail
    // window: last-term GPA and not-passed count come from the transcript
    // endpoint, currently enrolled courses from the by-student enrollment list.
    // Both endpoints already allow Admin callers - no new backend work needed.
    const openView = async (student) => {
        setViewStudent(student);
        setViewData(null);
        setViewError(null);
        setViewLoading(true);
        try {
            const [transcriptRes, enrollmentsRes] = await Promise.all([
                apiFetch(`/api/students/${student.id}/transcript`, { method: 'GET' }),
                apiFetch(`/api/enrollments/by-student/${student.id}`, { method: 'GET' }),
            ]);
            if (!transcriptRes.ok) throw new Error(`Status: ${transcriptRes.status}`);
            if (!enrollmentsRes.ok) throw new Error(`Status: ${enrollmentsRes.status}`);

            const transcript = await transcriptRes.json();
            const enrollments = await enrollmentsRes.json();

            const semesters = transcript.semesters || [];
            const lastTerm = semesters.length > 0 ? semesters[semesters.length - 1] : null;

            // Every grading system in GradeConverter maps its failing letter
            // grades (FF / F1 / F2 / F3) to a grade point of exactly 0 - so a
            // gradePoint of 0 (and not null, which means an unmapped/legacy
            // grade rather than a fail) reliably means "not passed" regardless
            // of which department/system graded the course.
            const notPassedCourses = semesters
                .flatMap((sem) => sem.courses.map((c) => ({ ...c, semesterName: sem.semesterName })))
                .filter((c) => c.gradePoint === 0);

            const enrolledCourses = enrollments.filter((e) => e.status === 'Enrolled');

            setViewData({
                lastTermName: lastTerm ? lastTerm.semesterName : null,
                lastTermGpa: lastTerm ? lastTerm.semesterGPA : null,
                enrolledCourses,
                notPassedCourses,
            });
        } catch (err) {
            setViewError(err.message);
        } finally {
            setViewLoading(false);
        }
    };

    useEffect(() => {
        if (autoOpenedRef.current) return;
        const studentId = searchParams.get('studentId');
        if (!studentId || students.length === 0) return;
        const match = students.find((st) => String(st.id) === studentId);
        if (match) {
            autoOpenedRef.current = true;
            openView(match);
        }
    }, [students, searchParams]);

    if (loading) return <div style={{ padding: '24px' }}>Loading...</div>;
    if (error) return <div style={{ padding: '24px', color: 'red' }}>Couldn't load students: {error}</div>;

    return (
        <div style={{ padding: '24px', flex: 1 }}>
            <style>{`
        .db-table { width: 100%; border-collapse: collapse; text-align: left; font-size: 0.88rem; }
        .db-table th, .db-table td { padding: 10px 14px; border-bottom: 1px solid #e9ecef; }
        .db-table th { background: #f1f3f5; color: #495057; font-weight: 600; text-transform: uppercase; font-size: 0.75rem; }
        .db-input { padding: 8px 12px; border: 1px solid #ced4da; border-radius: 4px; font-size: 0.88rem; outline: none; }
        .db-btn { padding: 6px 12px; border: none; border-radius: 4px; cursor: pointer; font-size: 0.82rem; }
        .mode-tab { padding: 6px 14px; border: 1px solid #ced4da; background: #fff; cursor: pointer; font-size: 0.82rem; border-radius: 4px; }
        .mode-tab.active { background: #645067; color: #fff; border-color: #645067; }
        .db-row-clickable { cursor: pointer; }
        .db-row-clickable:hover { background: #f6f2f8; }
      `}</style>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                <h2 style={{ margin: 0, fontSize: '1.3rem', color: '#212529' }}>Student Management</h2>
                <button className="db-btn" style={{ background: '#645067', color: '#fff' }} onClick={() => setShowAdd(!showAdd)}>
                    {showAdd ? 'Cancel' : '+ Add Student'}
                </button>
            </div>
            <p style={{ margin: '0 0 16px', fontSize: '0.85rem', color: '#6c757d' }}>
                University-wide student roster and accounts. Click a row to see grades and enrollment.
            </p>

            {showAdd && (
                <form
                    onSubmit={handleAdd}
                    style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '10px',
                        marginBottom: '16px',
                        padding: '16px',
                        background: '#fff',
                        border: '1px solid #dee2e6',
                        borderRadius: '6px',
                    }}
                >
                    <div style={{ width: '100%', display: 'flex', gap: '8px', marginBottom: '4px' }}>
                        <button type="button" className={`mode-tab ${personMode === 'new' ? 'active' : ''}`} onClick={() => setPersonMode('new')}>
                            New Person
                        </button>
                        <button type="button" className={`mode-tab ${personMode === 'existing' ? 'active' : ''}`} onClick={() => setPersonMode('existing')}>
                            Existing Person
                        </button>
                    </div>

                    {personMode === 'existing' ? (
                        <select value={existingPersonId} onChange={(e) => setExistingPersonId(e.target.value)} className="db-input" required style={{ flex: 1, minWidth: '200px' }}>
                            <option value="">Select person...</option>
                            {people
                                .filter((p) => !existingUserPersonIds.has(p.personId) && !existingInstructorPersonIds.has(p.personId))
                                .map((p) => (
                                    <option key={p.personId} value={p.personId}>{p.firstName} {p.lastName}</option>
                                ))}
                        </select>
                    ) : (
                        <>
                            <p style={{ width: '100%', margin: '0 0 4px', fontSize: '0.8rem', color: '#6c757d' }}>
                                Creates a new Person, Student record, and User account together.
                            </p>

                            <input type="text" placeholder="First name" value={newFirstName} onChange={(e) => setNewFirstName(e.target.value)} className="db-input" required minLength={3} maxLength={20} style={{ width: '150px' }} />
                            <input type="text" placeholder="Last name" value={newLastName} onChange={(e) => setNewLastName(e.target.value)} className="db-input" required minLength={3} maxLength={20} style={{ width: '150px' }} />
                            <input type="text" placeholder="Father name" value={newFatherName} onChange={(e) => setNewFatherName(e.target.value)} className="db-input" required minLength={3} maxLength={20} style={{ width: '150px' }} />

                            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', color: '#495057' }}>
                                Birth date
                                <input type="date" value={newBirthDate} onChange={(e) => setNewBirthDate(e.target.value)} className="db-input" required />
                            </label>

                            <select value={newGender} onChange={(e) => setNewGender(e.target.value)} className="db-input" required>
                                <option value="" disabled>Select gender</option>
                                <option value="Male">Male</option>
                                <option value="Female">Female</option>
                            </select>

                            <input type="text" placeholder="Phone (optional)" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} className="db-input" style={{ width: '150px' }} />
                            <input type="email" placeholder="Personal email (optional)" value={newPersonalEmail} onChange={(e) => setNewPersonalEmail(e.target.value)} className="db-input" style={{ width: '200px' }} />
                            <input type="text" placeholder="Nationality (optional)" value={newNationality} onChange={(e) => setNewNationality(e.target.value)} className="db-input" style={{ width: '150px' }} />
                            <input type="text" placeholder="Country (optional)" value={newCountry} onChange={(e) => setNewCountry(e.target.value)} className="db-input" style={{ width: '130px' }} />
                            <input type="text" placeholder="City (optional)" value={newCity} onChange={(e) => setNewCity(e.target.value)} className="db-input" style={{ width: '130px' }} />
                            <input type="text" placeholder="Address (optional)" value={newAddress} onChange={(e) => setNewAddress(e.target.value)} className="db-input" style={{ width: '220px' }} />
                        </>
                    )}

                    <select value={newDepartmentId} onChange={(e) => setNewDepartmentId(e.target.value)} className="db-input" required style={{ width: '200px' }}>
                        <option value="">Select department...</option>
                        {departments.map((d) => (
                            <option key={d.departmentId} value={d.departmentId}>{d.departmentName}</option>
                        ))}
                    </select>

                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', color: '#495057' }}>
                        Admission date
                        <input type="date" value={newAdmissionDate} onChange={(e) => setNewAdmissionDate(e.target.value)} className="db-input" required />
                    </label>

                    <input type="number" step="0.01" placeholder="CGPA (optional)" value={newCGPA} onChange={(e) => setNewCGPA(e.target.value)} className="db-input" style={{ width: '120px' }} />

                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', color: '#495057' }}>
                        Year of study
                        <select value={newYearOfStudy} onChange={(e) => setNewYearOfStudy(e.target.value)} className="db-input">
                            {YEAR_OPTIONS.map((y) => <option key={y} value={y}>{y}</option>)}
                        </select>
                    </label>

                    <input type="email" placeholder="University email" value={newUniversityEmail} onChange={(e) => setNewUniversityEmail(e.target.value)} className="db-input" required style={{ width: '220px' }} />

                    <button type="submit" className="db-btn" style={{ background: '#2b8a3e', color: '#fff' }} disabled={saving}>
                        {saving ? 'Creating...' : 'Create Student'}
                    </button>
                </form>
            )}

            <input
                type="text"
                placeholder="Search by name or ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="db-input"
                style={{ width: '280px', marginBottom: '16px' }}
            />

            <div style={{ background: '#fff', border: '1px solid #dee2e6', borderRadius: '6px', overflow: 'hidden' }}>
                <table className="db-table">
                    <thead>
                        <tr>
                            <th>Student ID</th>
                            <th>Name</th>
                            <th>Department</th>
                            <th>Year of Study</th>
                            <th>CGPA</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        {visibleStudents.map((st) => (
                            <tr key={st.id} className="db-row-clickable" onClick={() => openView(st)}>
                                <td>{st.studentNumber}</td>
                                <td>{st.firstName} {st.lastName}</td>
                                <td>{st.departmentName}</td>
                                <td>{st.isGraduated ? <span style={{ color: '#2b8a3e', fontWeight: 600 }}>Graduated</span> : st.yearOfStudy}</td>
                                <td>{st.currentCGPA ?? '—'}</td>
                                <td style={{ whiteSpace: 'nowrap' }} onClick={(e) => e.stopPropagation()}>
                                    <button className="db-btn" style={{ background: '#3b7ddd', color: '#fff', marginRight: '6px' }} onClick={() => openEdit(st)}>
                                        Edit
                                    </button>
                                    <button className="db-btn" style={{ background: '#d9534f', color: '#fff' }} onClick={() => handleDelete(st.id)}>
                                        Delete
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {visibleStudents.length === 0 && (
                            <tr><td colSpan="6" style={{ textAlign: 'center', color: '#6c757d', padding: '20px' }}>No students matched your query.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>

            {editingStudent && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
                    <form onSubmit={handleEditSave} style={{ background: '#fff', padding: '20px', borderRadius: '6px', width: '380px' }}>
                        <h3 style={{ marginTop: 0 }}>
                            Edit Student — {editingStudent.firstName} {editingStudent.lastName}
                        </h3>
                        <div style={{ marginBottom: '12px' }}>
                            <label style={{ display: 'block', fontSize: '0.8rem', color: '#495057', marginBottom: '4px' }}>Department</label>
                            <select
                                value={editDepartmentId}
                                onChange={(e) => setEditDepartmentId(e.target.value)}
                                className="db-input"
                                style={{ width: '100%', boxSizing: 'border-box' }}
                                required
                            >
                                <option value="">Select department...</option>
                                {departments.map((d) => (
                                    <option key={d.departmentId} value={d.departmentId}>{d.departmentName}</option>
                                ))}
                            </select>
                        </div>
                        <div style={{ marginBottom: '12px' }}>
                            <label style={{ display: 'block', fontSize: '0.8rem', color: '#495057', marginBottom: '4px' }}>Admission date</label>
                            <input
                                type="date"
                                className="db-input"
                                value={editAdmissionDate}
                                onChange={(e) => setEditAdmissionDate(e.target.value)}
                                style={{ width: '100%', boxSizing: 'border-box' }}
                                required
                            />
                        </div>
                        <div style={{ marginBottom: '12px' }}>
                            <label style={{ display: 'block', fontSize: '0.8rem', color: '#495057', marginBottom: '4px' }}>CGPA</label>
                            <input
                                type="number"
                                step="0.01"
                                min="0"
                                max="4"
                                className="db-input"
                                value={editCGPA}
                                onChange={(e) => setEditCGPA(e.target.value)}
                                style={{ width: '100%', boxSizing: 'border-box' }}
                            />
                        </div>
                        <div style={{ marginBottom: '12px' }}>
                            <label style={{ display: 'block', fontSize: '0.8rem', color: '#495057', marginBottom: '4px' }}>Year of study</label>
                            <select
                                value={editYearOfStudy}
                                onChange={(e) => setEditYearOfStudy(e.target.value)}
                                className="db-input"
                                style={{ width: '100%', boxSizing: 'border-box' }}
                                disabled={editIsGraduated}
                            >
                                {YEAR_OPTIONS.map((y) => <option key={y} value={y}>{y}</option>)}
                            </select>
                            <p style={{ fontSize: '0.75rem', color: '#6c757d', margin: '4px 0 0' }}>
                                Normally advanced automatically at the start of each Fall semester - edit here only to correct it.
                            </p>
                        </div>
                        <div style={{ marginBottom: '16px' }}>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', color: '#495057' }}>
                                <input
                                    type="checkbox"
                                    checked={editIsGraduated}
                                    onChange={(e) => setEditIsGraduated(e.target.checked)}
                                />
                                Graduated
                            </label>
                        </div>
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                            <button type="button" className="db-btn" onClick={() => setEditingStudent(null)}>Cancel</button>
                            <button type="submit" className="db-btn" style={{ background: '#2b8a3e', color: '#fff' }} disabled={savingEdit}>
                                {savingEdit ? 'Saving...' : 'Save Changes'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {viewStudent && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
                    <div style={{ background: '#fff', padding: '20px', borderRadius: '8px', width: '460px', maxHeight: '80vh', overflowY: 'auto' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '4px' }}>
                            <div>
                                <h3 style={{ margin: 0 }}>{viewStudent.firstName} {viewStudent.lastName}</h3>
                                <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: '#6c757d' }}>
                                    {viewStudent.studentNumber} · {viewStudent.departmentName}
                                </p>
                            </div>
                            <button
                                onClick={() => setViewStudent(null)}
                                style={{ background: 'none', border: 'none', fontSize: '1.2rem', cursor: 'pointer', color: '#6c757d', lineHeight: 1 }}
                            >
                                ×
                            </button>
                        </div>

                        {viewLoading && <p style={{ color: '#6c757d', fontSize: '0.85rem', marginTop: '14px' }}>Loading...</p>}
                        {viewError && <p style={{ color: '#d9534f', fontSize: '0.85rem', marginTop: '14px' }}>Couldn't load student details: {viewError}</p>}

                        {!viewLoading && !viewError && viewData && (
                            <>
                                <div style={{ display: 'flex', gap: '10px', marginTop: '14px', marginBottom: '14px' }}>
                                    <div style={{ flex: 1, background: '#f8f9fa', border: '1px solid #e9ecef', borderRadius: '6px', padding: '10px 12px' }}>
                                        <div style={{ fontSize: '0.72rem', color: '#6c757d', textTransform: 'uppercase', letterSpacing: '0.03em' }}>Last Term GPA</div>
                                        <div style={{ fontSize: '1.15rem', fontWeight: 700, color: '#212529' }}>
                                            {viewData.lastTermGpa !== null ? viewData.lastTermGpa.toFixed(2) : '—'}
                                        </div>
                                        {viewData.lastTermName && (
                                            <div style={{ fontSize: '0.72rem', color: '#6c757d' }}>{viewData.lastTermName}</div>
                                        )}
                                    </div>
                                    <div style={{ flex: 1, background: '#f8f9fa', border: '1px solid #e9ecef', borderRadius: '6px', padding: '10px 12px' }}>
                                        <div style={{ fontSize: '0.72rem', color: '#6c757d', textTransform: 'uppercase', letterSpacing: '0.03em' }}>Not Passed</div>
                                        <div style={{ fontSize: '1.15rem', fontWeight: 700, color: viewData.notPassedCourses.length > 0 ? '#d9534f' : '#212529' }}>
                                            {viewData.notPassedCourses.length}
                                        </div>
                                        <div style={{ fontSize: '0.72rem', color: '#6c757d' }}>course{viewData.notPassedCourses.length === 1 ? '' : 's'}</div>
                                    </div>
                                </div>

                                <h4 style={{ margin: '0 0 8px', fontSize: '0.85rem', color: '#495057', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                                    Enrolled Courses
                                </h4>
                                {viewData.enrolledCourses.length === 0 && (
                                    <p style={{ color: '#6c757d', fontSize: '0.85rem', margin: '0 0 14px' }}>Not currently enrolled in anything.</p>
                                )}
                                {viewData.enrolledCourses.map((e) => (
                                    <div
                                        key={e.enrollmentId}
                                        style={{ border: '1px solid #e9ecef', borderRadius: '6px', padding: '8px 12px', marginBottom: '6px', background: '#f8f9fa' }}
                                    >
                                        <div style={{ fontWeight: 600, fontSize: '0.88rem', color: '#212529' }}>
                                            {e.courseCode ? `${e.courseCode} — ${e.courseName}` : e.courseName}
                                        </div>
                                        <div style={{ fontSize: '0.76rem', color: '#6c757d' }}>
                                            Section {e.sectionCode}{e.instructor ? ` · ${e.instructor}` : ''}
                                        </div>
                                    </div>
                                ))}

                                {viewData.notPassedCourses.length > 0 && (
                                    <>
                                        <h4 style={{ margin: '16px 0 8px', fontSize: '0.85rem', color: '#495057', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                                            Not Passed
                                        </h4>
                                        {viewData.notPassedCourses.map((c, i) => (
                                            <div
                                                key={i}
                                                style={{ border: '1px solid #f5c6cb', borderRadius: '6px', padding: '8px 12px', marginBottom: '6px', background: '#fdf3f4' }}
                                            >
                                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                    <span style={{ fontWeight: 600, fontSize: '0.85rem', color: '#212529' }}>
                                                        {c.courseCode} — {c.courseName}
                                                    </span>
                                                    <span style={{ fontSize: '0.8rem', color: '#d9534f', fontWeight: 600 }}>{c.letterGrade}</span>
                                                </div>
                                                <div style={{ fontSize: '0.72rem', color: '#6c757d' }}>{c.semesterName}</div>
                                            </div>
                                        ))}
                                    </>
                                )}
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}