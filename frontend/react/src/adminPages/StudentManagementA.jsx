import React, { useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';

const STUDENT_ROLE_ID = 8;

export default function StudentManagementA() {
    const [students, setStudents] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [people, setPeople] = useState([]);
    const [existingUserPersonIds, setExistingUserPersonIds] = useState(new Set());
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

    const [newUniversityEmail, setNewUniversityEmail] = useState('');

    async function loadAll() {
        try {
            const [studRes, deptRes, peopleRes, usersRes] = await Promise.all([
                apiFetch('/api/students', { method: 'GET' }),
                apiFetch('/api/departments', { method: 'GET' }),
                apiFetch('/api/people?pageSize=500', { method: 'GET' }),
                apiFetch('/api/users', { method: 'GET' }),
            ]);
            if (!studRes.ok) throw new Error(`Status: ${studRes.status}`);
            if (!deptRes.ok) throw new Error(`Status: ${deptRes.status}`);
            if (!peopleRes.ok) throw new Error(`Status: ${peopleRes.status}`);
            if (!usersRes.ok) throw new Error(`Status: ${usersRes.status}`);
            setStudents(await studRes.json());
            setDepartments(await deptRes.json());
            setPeople(await peopleRes.json());
            const usersData = await usersRes.json();
            setExistingUserPersonIds(new Set(usersData.map((u) => u.personID)));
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
        setNewUniversityEmail('');
    }

    const filteredStudents = students.filter(
        (st) =>
            `${st.firstName} ${st.lastName}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
            st.studentNumber.includes(searchQuery)
    );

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
            const res = await apiFetch(`/api/students/${id}/delete`, { method: 'DELETE' });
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
            const res = await apiFetch(`/api/students/${id}/delete`, { method: 'DELETE' });
            if (!res.ok) throw new Error(`Status: ${res.status}`);
            await loadAll();
        } catch (err) {
            alert(`Could not delete student: ${err.message}`);
        }
    };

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
      `}</style>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                <h2 style={{ margin: 0, fontSize: '1.3rem', color: '#212529' }}>Student Management</h2>
                <button className="db-btn" style={{ background: '#645067', color: '#fff' }} onClick={() => setShowAdd(!showAdd)}>
                    {showAdd ? 'Cancel' : '+ Add Student'}
                </button>
            </div>
            <p style={{ margin: '0 0 16px', fontSize: '0.85rem', color: '#6c757d' }}>
                University-wide student roster and accounts.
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
                                .filter((p) => !existingUserPersonIds.has(p.personId))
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
                            <th>CGPA</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredStudents.map((st) => (
                            <tr key={st.id}>
                                <td>{st.studentNumber}</td>
                                <td>{st.firstName} {st.lastName}</td>
                                <td>{st.departmentName}</td>
                                <td>{st.currentCGPA ?? '—'}</td>
                                <td>
                                    <button className="db-btn" style={{ background: '#d9534f', color: '#fff' }} onClick={() => handleDelete(st.id)}>
                                        Delete
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {filteredStudents.length === 0 && (
                            <tr><td colSpan="5" style={{ textAlign: 'center', color: '#6c757d', padding: '20px' }}>No students matched your query.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}