import React, { useState } from 'react';

const MOCK_USERS = [
  { id: 1, username: 'u20230101', role: 'Student', active: true },
  { id: 2, username: 't10928374', role: 'Instructor', active: true },
  { id: 3, username: 'c55512345', role: 'DepartmentHead', active: true },
  { id: 4, username: 'a00000001', role: 'Admin', active: true },
  { id: 5, username: 'u20220305', role: 'Student', active: false },
];

export default function UserManagementA() {
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');

  const filteredUsers = MOCK_USERS.filter((u) => {
    const matchesSearch = u.username.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = roleFilter === 'ALL' || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  return (
    <div style={{ padding: '24px', flex: 1 }}>
      <style>{`
        .db-table { width: 100%; border-collapse: collapse; text-align: left; font-size: 0.88rem; }
        .db-table th, .db-table td { padding: 10px 14px; border-bottom: 1px solid #e9ecef; }
        .db-table th { background: #f1f3f5; color: #495057; font-weight: 600; text-transform: uppercase; font-size: 0.75rem; }
        .db-input { padding: 8px 12px; border: 1px solid #ced4da; border-radius: 4px; font-size: 0.88rem; outline: none; }
      `}</style>

      <h2 style={{ margin: '0 0 4px', fontSize: '1.3rem', color: '#212529' }}>User Management</h2>
      <p style={{ margin: '0 0 16px', fontSize: '0.85rem', color: '#6c757d' }}>
        All user accounts across the portal.
      </p>

      <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
        <input
          type="text"
          placeholder="Search by username..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="db-input"
          style={{ width: '280px' }}
        />
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="db-input"
        >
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
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map((u) => (
              <tr key={u.id}>
                <td>{u.username}</td>
                <td>{u.role}</td>
                <td>
                  <span style={{ color: u.active ? '#2b8a3e' : '#d9534f', fontWeight: 600 }}>
                    {u.active ? 'Active' : 'Inactive'}
                  </span>
                </td>
              </tr>
            ))}
            {filteredUsers.length === 0 && (
              <tr>
                <td colSpan="3" style={{ textAlign: 'center', color: '#6c757d', padding: '20px' }}>
                  No users matched your query.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
