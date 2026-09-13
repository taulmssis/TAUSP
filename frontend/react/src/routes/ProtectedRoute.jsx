import React from 'react';
import { Navigate } from 'react-router-dom';
import { getUserRoleFromToken } from '../utils/jwt';

// Returns the default landing route for a given role
export function getHomeRouteForRole(role) {
    const normalized = (role || 'student').toLowerCase();
    if (normalized === 'teacher' || normalized === 'instructor') return '/teacher/home';
    if (normalized === 'coordinator' || normalized === 'departmenthead') return '/coordinator/home';
    if (normalized === 'admin') return '/admin/home';
    return '/dashboard';
}

// Route Guard Component
export function ProtectedRoute({ allowedRoles, userRole, children }) {
    const token = localStorage.getItem('accessToken') || localStorage.getItem('token');

    if (!token) {
        return <Navigate to="/login" replace />;
    }

    // Fall back to userRole prop or localStorage if JWT parsing returns null
    const decodedRole = getUserRoleFromToken();
    const savedRole = localStorage.getItem('userRole');
    const activeRole = (decodedRole || userRole || savedRole || 'student').toLowerCase();

    const isTeacherRole = activeRole === 'teacher' || activeRole === 'instructor';
    const isCoordinatorRole = activeRole === 'coordinator' || activeRole === 'departmenthead';

    const hasAccess = allowedRoles.some((role) => {
        const targetRole = role.toLowerCase();
        if (targetRole === 'teacher' && isTeacherRole) return true;
        if (targetRole === 'coordinator' && isCoordinatorRole) return true;
        return targetRole === activeRole;
    });

    if (!hasAccess) {
        return <Navigate to={getHomeRouteForRole(activeRole)} replace />;
    }

    return children;
}
