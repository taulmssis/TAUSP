import React from 'react';

const NAV_ITEMS = [
  { page: 'UserManagementA', label: 'Users' },
  { page: 'FacultyManagementA', label: 'Faculties' },
  { page: 'DepartmentManagementA', label: 'Departments' },
  { page: 'CourseManagementA', label: 'Courses' },
  { page: 'SectionManagementA', label: 'Sections' },
  { page: 'InstructorManagementA', label: 'Instructors' },
  { page: 'StudentManagementA', label: 'Students' },
  { page: 'SemesterManagementA', label: 'Semesters' },
  { page: 'UniversityManagementA', label: 'Universities' },
  { page: 'GpaPolicyManagementA', label: 'GPA Policies' },
  { page: 'AuditLogViewerA', label: 'Audit Log' },
  { page: 'AnnouncementsPageA', label: 'Announcements' },
];

export default function SidebarMainA({ activePage, setActivePage }) {
  return (
    <aside className="sidebar">
      <div className="widget-box">
        <span className="block-title">Admin Navigation</span>

        {NAV_ITEMS.map((item) => (
          <a
            key={item.page}
            href="#"
            className={`nav-item ${activePage === item.page ? 'active' : ''}`}
            onClick={(e) => { e.preventDefault(); setActivePage(item.page); }}
          >
            {item.label}
          </a>
        ))}
      </div>
    </aside>
  );
}