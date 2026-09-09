import React, { useState, useEffect, useMemo } from 'react';
import { apiFetch } from '../utils/api';
import { getUserRoleFromToken } from '../utils/jwt';

// Shared "post an announcement" form used by every role that can post one.
//
// AudienceScope on the backend is strict about who may use which scope
// (AnnouncementService.ValidateScopeAsync): Admin can post to All, Department
// or Section; a DepartmentHead can only post Department (their own
// department) or Section (a section they personally staff); an Instructor
// can only post Section (a section they personally staff). Every prior
// version of this form skipped the scope choice entirely and hardcoded
// 'All', which only Admin is allowed to send - so every non-admin post
// 403'd. This component builds the right scope options (and the matching
// department/section picker) for whichever role is actually posting.
export default function AnnouncementComposer({ onPosted, onCancel }) {
  const role = (getUserRoleFromToken() || '').toLowerCase();
  const isAdmin = role === 'admin';
  const isDepartmentHead = role === 'departmenthead';

  const scopeOptions = useMemo(() => {
    if (isAdmin) return ['All', 'Department', 'Section'];
    if (isDepartmentHead) return ['Department', 'Section'];
    return ['Section']; // Instructor
  }, [isAdmin, isDepartmentHead]);

  const [scope, setScope] = useState(scopeOptions[0]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  const [departments, setDepartments] = useState([]);
  const [departmentId, setDepartmentId] = useState('');
  const [myDepartment, setMyDepartment] = useState(null);

  const [sections, setSections] = useState([]);
  const [sectionId, setSectionId] = useState('');

  const [loadingOptions, setLoadingOptions] = useState(true);
  const [optionsError, setOptionsError] = useState('');
  const [posting, setPosting] = useState(false);
  const [postError, setPostError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadOptions() {
      setLoadingOptions(true);
      setOptionsError('');
      try {
        if (isAdmin) {
          const [deptRes, secRes] = await Promise.all([
            apiFetch('/api/departments', { method: 'GET' }),
            apiFetch('/api/sections', { method: 'GET' }),
          ]);
          if (!deptRes.ok) throw new Error(`Could not load departments (Status: ${deptRes.status})`);
          if (!secRes.ok) throw new Error(`Could not load sections (Status: ${secRes.status})`);
          const deptData = await deptRes.json();
          const secData = await secRes.json();
          if (cancelled) return;
          setDepartments(deptData);
          setSections(secData);
        } else if (isDepartmentHead) {
          const [profileRes, coursesRes] = await Promise.all([
            apiFetch('/api/instructors/me/profile', { method: 'GET' }),
            apiFetch('/api/instructors/me/my-courses', { method: 'GET' }),
          ]);
          if (!profileRes.ok) throw new Error(`Could not load your profile (Status: ${profileRes.status})`);
          if (!coursesRes.ok) throw new Error(`Could not load your sections (Status: ${coursesRes.status})`);
          const profileData = await profileRes.json();
          const coursesData = await coursesRes.json();
          if (cancelled) return;
          setMyDepartment({ id: profileData.departmentID, name: profileData.departmentName });
          setSections(Array.isArray(coursesData) ? coursesData : coursesData?.data || []);
        } else {
          const coursesRes = await apiFetch('/api/instructors/me/my-courses', { method: 'GET' });
          if (!coursesRes.ok) throw new Error(`Could not load your sections (Status: ${coursesRes.status})`);
          const coursesData = await coursesRes.json();
          if (cancelled) return;
          setSections(Array.isArray(coursesData) ? coursesData : coursesData?.data || []);
        }
      } catch (err) {
        if (!cancelled) setOptionsError(err.message || 'Could not load posting options.');
      } finally {
        if (!cancelled) setLoadingOptions(false);
      }
    }

    loadOptions();
    return () => {
      cancelled = true;
    };
  }, [isAdmin, isDepartmentHead]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setPostError('');

    if (scope === 'Department' && isAdmin && !departmentId) {
      setPostError('Choose a department.');
      return;
    }
    if (scope === 'Section' && !sectionId) {
      setPostError('Choose a section.');
      return;
    }

    const resolvedDepartmentId = scope === 'Department'
      ? (isAdmin ? Number(departmentId) : myDepartment?.id)
      : null;
    const resolvedSectionId = scope === 'Section' ? Number(sectionId) : null;

    setPosting(true);
    try {
      const res = await apiFetch('/api/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          content,
          audienceScope: scope,
          sectionID: resolvedSectionId,
          departmentID: resolvedDepartmentId,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.message || `Status: ${res.status}`);
      }

      setTitle('');
      setContent('');
      if (onPosted) onPosted();
    } catch (err) {
      setPostError(err.message || 'Failed to post announcement.');
    } finally {
      setPosting(false);
    }
  };

  const sectionLabel = (s) => {
    const code = s.courseCode || s.code;
    const secCode = s.sectionCode || s.sectionNumber || '';
    const name = s.courseName || s.title || '';
    return code ? `${code} - Section ${secCode} (${name})` : `${name} - Section ${secCode}`;
  };
  const sectionValue = (s) => s.sectionId || s.id;

  if (loadingOptions) return <p style={{ fontSize: '0.85rem', color: '#666' }}>Loading...</p>;
  if (optionsError) return <p style={{ fontSize: '0.85rem', color: 'red' }}>{optionsError}</p>;

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      {postError && <p style={{ color: 'red', fontSize: '0.8rem', margin: 0 }}>{postError}</p>}

      <input
        type="text"
        placeholder="Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        required
        style={{ padding: '6px', fontSize: '0.85rem', borderRadius: '4px', border: '1px solid #ccc' }}
      />
      <textarea
        placeholder="Content"
        value={content}
        onChange={(e) => setContent(e.target.value)}
        required
        rows={3}
        style={{ padding: '6px', fontSize: '0.85rem', borderRadius: '4px', border: '1px solid #ccc' }}
      />

      {scopeOptions.length > 1 && (
        <div>
          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px' }}>
            Audience
          </label>
          <select
            value={scope}
            onChange={(e) => setScope(e.target.value)}
            style={{ padding: '6px', fontSize: '0.85rem', borderRadius: '4px', border: '1px solid #ccc', width: '100%' }}
          >
            {scopeOptions.map((s) => (
              <option key={s} value={s}>
                {s === 'All'
                  ? 'Everyone (university-wide)'
                  : s === 'Department'
                  ? (isAdmin ? 'A specific department' : 'My department')
                  : (isAdmin ? 'A specific section' : 'A section I teach')}
              </option>
            ))}
          </select>
        </div>
      )}

      {scope === 'Department' && isAdmin && (
        <select
          value={departmentId}
          onChange={(e) => setDepartmentId(e.target.value)}
          required
          style={{ padding: '6px', fontSize: '0.85rem', borderRadius: '4px', border: '1px solid #ccc' }}
        >
          <option value="">Select department...</option>
          {departments.map((d) => (
            <option key={d.departmentId ?? d.id} value={d.departmentId ?? d.id}>
              {d.departmentName ?? d.name}
            </option>
          ))}
        </select>
      )}

      {scope === 'Department' && isDepartmentHead && (
        <p style={{ fontSize: '0.8rem', color: '#555', margin: 0 }}>
          Posting to: <strong>{myDepartment?.name || 'your department'}</strong>
        </p>
      )}

      {scope === 'Section' && (
        sections.length === 0 ? (
          <p style={{ fontSize: '0.8rem', color: '#888', margin: 0 }}>
            You aren't staffed on any sections yet.
          </p>
        ) : (
          <select
            value={sectionId}
            onChange={(e) => setSectionId(e.target.value)}
            required
            style={{ padding: '6px', fontSize: '0.85rem', borderRadius: '4px', border: '1px solid #ccc' }}
          >
            <option value="">Select section...</option>
            {sections.map((s) => (
              <option key={sectionValue(s)} value={sectionValue(s)}>
                {sectionLabel(s)}
              </option>
            ))}
          </select>
        )
      )}

      {scope === 'All' && isAdmin && (
        <p style={{ fontSize: '0.8rem', color: '#a01220', margin: 0 }}>
          This will be visible to every student, instructor, and department head.
        </p>
      )}

      <div style={{ display: 'flex', gap: '8px' }}>
        <button
          type="submit"
          className="btn-primary"
          disabled={posting}
          style={{ padding: '8px', fontSize: '0.8rem', borderRadius: '4px', cursor: 'pointer', border: 'none' }}
        >
          {posting ? 'Posting...' : 'Post'}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            style={{ padding: '8px', fontSize: '0.8rem', borderRadius: '4px', cursor: 'pointer', border: '1px solid #ccc', background: '#fff' }}
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
