import React, { useEffect, useState } from 'react';
import { apiFetch } from '../utils/api';
import { useAnnouncements } from '../utils/useAnnouncements';

export default function MyCoursesT({
  setActivePage,
  setSelectedCourse
}) {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const { announcements, error: announcementsError, reload: reloadAnnouncements } = useAnnouncements();
  const [isPosting, setIsPosting] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [postError, setPostError] = useState(null);
  const [posting, setPosting] = useState(false);

  const handlePostAnnouncement = async (e) => {
    e.preventDefault();
    setPosting(true);
    setPostError(null);
    try {
      const res = await apiFetch('/api/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle,
          content: newContent,
          audienceScope: 'All',
          sectionID: null,
          departmentID: null
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.message || `Status: ${res.status}`);
      }

      setNewTitle('');
      setNewContent('');
      setIsPosting(false);
      reloadAnnouncements();
    } catch (err) {
      setPostError(err.message || 'Failed to post announcement');
    } finally {
      setPosting(false);
    }
  };

  useEffect(() => {
    const fetchMySections = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await apiFetch('/api/instructors/me/my-courses');

        if (response.status === 401) {
          setError('Your session has expired. Please log in again.');
          return;
        }

        if (response.status === 403) {
          setError('You are not authorized to access your sections.');
          return;
        }

        if (!response.ok) {
          const errData = await response.json().catch(() => null);
          throw new Error(errData?.message || `Request failed with status ${response.status}`);
        }

        const data = await response.json();
        // Support array response or envelope pattern { data: [...] }
        const courseList = Array.isArray(data) ? data : (data?.data || []);
        setCourses(courseList);
      } catch (err) {
        console.error('Error loading sections:', err);
        setError(err.message || 'Could not load your courses.');
      } finally {
        setLoading(false);
      }
    };

    fetchMySections();
  }, []);

  const handleCourseClick = (course) => {
    setSelectedCourse(course);
    setActivePage('CourseDetailsT');
  };

  return (
    <>
      <main className="main-content">
        <div className="greeting">
          <h2>Welcome back!</h2>
        </div>

        <section className="courses-container">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '16px'
            }}
          >
            <h3 style={{ margin: 0 }}>Course Overview</h3>

            <span
              style={{
                fontSize: '0.85rem',
                color: 'var(--text-muted)'
              }}
            >
              Active Semester: Fall 2026
            </span>
          </div>

          {loading && <p>Loading your courses...</p>}

          {!loading && error && (
            <p style={{ color: 'red' }}>{error}</p>
          )}

          {!loading && !error && courses.length === 0 && (
            <p>You are not assigned to any sections.</p>
          )}

          {!loading && !error && courses.length > 0 && (
            <div className="course-grid">
              {courses.map((course, index) => {
                const sectionId = course.sectionId || course.id;
                const courseCode = course.courseCode || course.code || 'N/A';
                const courseName = course.courseName || course.title || 'Untitled Course';
                const sectionCode = course.sectionCode || course.sectionNumber || '1';
                const semesterName = course.semesterName || course.semester || 'Fall 2026';
                const studentCount = course.enrolledStudentCount ?? course.studentCount ?? 0;

                return (
                  <div
                    key={sectionId || index}
                    className="course-card"
                    onClick={() => handleCourseClick(course)}
                    style={{
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      height: '100%'
                    }}
                  >
                    <div
                      className={`card-banner banner-${
                        ['purple', 'teal', 'blue'][index % 3]
                      }`}
                    />

                    <div
                      className="card-body"
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        flex: 1
                      }}
                    >
                      <span
                        className="course-title"
                        style={{
                          fontWeight: '700',
                          fontSize: '0.9rem'
                        }}
                      >
                        {courseCode}: {courseName}
                      </span>

                      <span className="course-dept">
                        Section {sectionCode}
                      </span>

                      <div
                        style={{
                          marginTop: 'auto',
                          paddingTop: '12px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '0.75rem',
                          color: '#666'
                        }}
                      >
                        <span>{semesterName}</span>

                        <span>
                          <strong>{studentCount}</strong> Students
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <aside className="right-sidebar">
        <div className="widget-box">
          <h4>Announcements</h4>

          <div className="widget-content">
            {announcementsError && (
              <p style={{ color: 'red' }}>Couldn't load announcements.</p>
            )}
            {!announcementsError && announcements.length === 0 && (
              <p className="muted-text">No announcements yet.</p>
            )}
            {!announcementsError &&
              announcements.slice(0, 3).map((a) => (
                <p key={a.id}>
                  <strong>{a.title}</strong>
                  <br />
                  {a.content}
                </p>
              ))}

            {isPosting ? (
              <form
                onSubmit={handlePostAnnouncement}
                style={{
                  marginTop: '10px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px'
                }}
              >
                {postError && (
                  <p style={{ color: 'red', fontSize: '0.8rem' }}>{postError}</p>
                )}
                <input
                  type="text"
                  placeholder="Title"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  required
                  style={{
                    padding: '6px',
                    fontSize: '0.85rem',
                    borderRadius: '4px',
                    border: '1px solid #ccc'
                  }}
                />
                <textarea
                  placeholder="Content"
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  required
                  rows={3}
                  style={{
                    padding: '6px',
                    fontSize: '0.85rem',
                    borderRadius: '4px',
                    border: '1px solid #ccc'
                  }}
                />
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={posting}
                    style={{
                      padding: '8px',
                      fontSize: '0.8rem',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      border: 'none'
                    }}
                  >
                    {posting ? 'Posting...' : 'Post'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPosting(false)}
                    style={{
                      padding: '8px',
                      fontSize: '0.8rem',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      border: '1px solid #ccc',
                      background: '#fff'
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div>
                <button
                  className="btn-primary"
                  style={{
                    padding: '8px',
                    fontSize: '0.8rem',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    border: 'none'
                  }}
                  onClick={() => setIsPosting(true)}
                >
                  Post Announcement
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
