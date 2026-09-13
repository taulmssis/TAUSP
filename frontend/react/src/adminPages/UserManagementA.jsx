import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiFetch } from '../utils/api';

const ADMIN_ROLE_ID = 5;

export default function UserManagementA() {
    const [searchParams] = useSearchParams();
    const highlightedUserId = searchParams.get('userId');
    const highlightedRowRef = useRef(null);

    const [users, setUsers] = useState([]);
    const [lockedIds, setLockedIds] = useState(new Set());
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [roleFilter, setRoleFilter] = useState('ALL');

    const [showAdd, setShowAdd] = useState(false);
    const [saving, setSaving] = useState(false);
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
    const [newUniversityEmail, setNewUniversityEmail] = useState('');

    async function loadUsers() {
        try {
            const [usersRes, lockedRes] = await Promise.all([
                apiFetch('/api/users', { method: 'GET' }),
                apiFetch('/api/users/locked', { method: 'GET' }),
            ]);
            if (!usersRes.ok) throw new Error(`Status: ${usersRes.status}`);
            if (!lockedRes.ok) throw new Error(`Status: ${lockedRes.status}`);
            const usersData = await usersRes.json();
            const lockedData = await lockedRes.json();
            setUsers(usersData);
            setLockedIds(new Set(lockedData.map((l) => l.id)));
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => { loadUsers(); }, []);

    function resetAddForm() {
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
        setNewUniversityEmail('');
    }

    const handleAddUser = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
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
            const personId = personData.personId;

            // Step 2: create the User record as Admin
            const userRes = await apiFetch('/api/users', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    personID: personId,
                    roleID: ADMIN_ROLE_ID,
                    universityEmail: newUniversityEmail.trim(),
                }),
            });
            if (!userRes.ok) throw new Error(`Person was created, but user creation failed (Status: ${userRes.status})`);
            const userData = await userRes.json();

            alert(
                `Admin user created.\nUsername: ${userData.username}\nTemporary password: ${userData.temporaryPassword}\n\nShare these with the user — they should change the password on first login.`
            );

            resetAddForm();
            setShowAdd(false);
            await loadUsers();
        } catch (err) {
            alert(err.message);
        } finally {
            setSaving(false);
        }
    };

    const handleToggleActive = async (user) => {
        try {
            const res = await apiFetch(`/api/users/${user.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ isActive: !user.isActive }),
            });
            if (!res.ok) throw new Error(`Status: ${res.status}`);
            setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, isActive: !u.isActive } : u)));
        } catch (err) {
            alert(`Could not update user: ${err.message}`);
        }
    };

    const handleUnlock = async (id) => {
        try {
            const res = await apiFetch(`/api/users/${id}/unlock`, { method: 'PUT' });
            if (!res.ok) throw new Error(`Status: ${res.status}`);
            setLockedIds((prev) => {
                const next = new Set(prev);
                next.delete(id);
                return next;
            });
        } catch (err) {
            alert(`Could not unlock user: ${err.message}`);
        }
    };

    const handleResetPassword = async (id) => {
        if (!window.confirm("Reset this user's password?")) return;
        try {
            const res = await apiFetch(`/api/users/${id}/reset-password`, { method: 'PUT' });
            if (!res.ok) throw new Error(`Status: ${res.status}`);
            const data = await res.json();
            alert(`Password reset for ${data.username}. Temporary password: ${data.temporaryPassword}`);
            setLockedIds((prev) => {
                const next = new Set(prev);
                next.delete(id);
                return next;
            });
        } catch (err) {
            alert(`Could not reset password: ${err.message}`);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this user account?')) return;
        try {
            const res = await apiFetch(`/api/users/${id}`, { method: 'DELETE' });
            if (!res.ok) throw new Error(`Status: ${res.status}`);
            setUsers((prev) => prev.filter((u) => u.id !== id));
        } catch (err) {
            alert(`Could not delete user: ${err.message}`);
        }
    };

    const filteredUsers = users.filter((u) => {
        const matchesSearch = u.username.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesRole = roleFilter === 'ALL' || u.roleName === roleFilter;
        return matchesSearch && matchesRole;
    });

    useEffect(() => {
        if (highlightedUserId && highlightedRowRef.current) {
            highlightedRowRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }, [highlightedUserId, users]);

    if (loading) return <div style={{ padding: '24px' }}>Loading...</div>;
    if (error) return <div style={{ padding: '24px', color: 'red' }}>Couldn't load users: {error}</div>;

    return (
        <div style={{ padding: '24px', flex: 1 }}>
            <style>{`
        .db-table { width: 100%; border-collapse: collapse; text-align: left; font-size: 0.88rem; }
        .db-table th, .db-table td { padding: 10px 14px; border-bottom: 1px solid #e9ecef; }
        .db-table th { background: #f1f3f5; color: #495057; font-weight: 600; text-transform: uppercase; font-size: 0.75rem; }
        .db-input { padding: 8px 12px; border: 1px solid #ced4da; border-radius: 4px; font-size: 0.88rem; outline: none; }
        .db-btn { padding: 6px 12px; border: none; border-radius: 4px; cursor: pointer; font-size: 0.82rem; }
        .db-row-highlighted { background: #fff3cd; }
      `}</style>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                <h2 style={{ margin: 0, fontSize: '1.3rem', color: '#212529' }}>User Management</h2>
                <button className="db-btn" style={{ background: '#645067', color: '#fff' }} onClick={() => setShowAdd(!showAdd)}>
                    {showAdd ? 'Cancel' : '+ Add Admin'}
                </button>
            </div>
            <p style={{ margin: '0 0 16px', fontSize: '0.85rem', color: '#6c757d' }}>
                All user accounts across the portal.
            </p>

            {showAdd && (
                <form
                    onSubmit={handleAddUser}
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
                    <p style={{ width: '100%', margin: '0 0 4px', fontSize: '0.8rem', color: '#6c757d' }}>
                        Creates a new Admin account. Students and Instructors are created from their own pages.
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

                    <input type="email" placeholder="University email" value={newUniversityEmail} onChange={(e) => setNewUniversityEmail(e.target.value)} className="db-input" required style={{ width: '220px' }} />

                    <button type="submit" className="db-btn" style={{ background: '#2b8a3e', color: '#fff' }} disabled={saving}>
                        {saving ? 'Creating...' : 'Create Admin'}
                    </button>
                </form>
            )}

            <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
                <input
                    type="text"
                    placeholder="Search by username..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="db-input"
                    style={{ width: '280px' }}
                />
                <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="db-input">
                    <option value="ALL">All Roles</option>
                    <option value="Student">Student</option>
                    <option value="Instructor">Instructor</option>
                    <option value="DepartmentHead">DepartmentHead</option>
                    <option value="Admin">Admin</option>
                </select>
            </div>

            <div style={{ background: '#fff', border: '1px solid #dee2e6', borderRadius: '6px', overflow: 'hidden' }}>
                <table className="db-table">
                    <thead>
                        <tr>
                            <th>Username</th>
                            <th>Role</th>
                            <th>Email</th>
                            <th>Status</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredUsers.map((u) => {
                            const isLocked = lockedIds.has(u.id);
                            const isHighlighted = highlightedUserId && String(u.id) === highlightedUserId;
                            return (
                                <tr
                                    key={u.id}
                                    ref={isHighlighted ? highlightedRowRef : null}
                                    className={isHighlighted ? 'db-row-highlighted' : ''}
                                >
                                    <td>{u.username}</td>
                                    <td>{u.roleName}</td>
                                    <td>{u.universityEmail}</td>
                                    <td>
                                        {isLocked ? (
                                            <span style={{ color: '#d9534f', fontWeight: 600 }}>Locked</span>
                                        ) : (
                                            <span style={{ color: u.isActive ? '#2b8a3e' : '#d9534f', fontWeight: 600 }}>
                                                {u.isActive ? 'Active' : 'Inactive'}
                                            </span>
                                        )}
                                    </td>
                                    <td style={{ display: 'flex', gap: '6px' }}>
                                        {isLocked ? (
                                            <button className="db-btn" style={{ background: '#e0a800', color: '#fff' }} onClick={() => handleUnlock(u.id)}>
                                                Unlock
                                            </button>
                                        ) : (
                                            <button className="db-btn" style={{ background: '#645067', color: '#fff' }} onClick={() => handleToggleActive(u)}>
                                                {u.isActive ? 'Deactivate' : 'Activate'}
                                            </button>
                                        )}
                                        <button className="db-btn" style={{ background: '#0275d8', color: '#fff' }} onClick={() => handleResetPassword(u.id)}>
                                            Reset Password
                                        </button>
                                        <button className="db-btn" style={{ background: '#d9534f', color: '#fff' }} onClick={() => handleDelete(u.id)}>
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}
                        {filteredUsers.length === 0 && (
                            <tr><td colSpan="5" style={{ textAlign: 'center', color: '#6c757d', padding: '20px' }}>No users matched your query.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}