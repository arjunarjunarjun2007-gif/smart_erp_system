import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import AdminDashboard from '../admin/AdminDashboard';
import HODDashboard from '../hod/HODDashboard';
import InchargeDashboard from '../incharge/InchargeDashboard';
import FacultyDashboard from '../faculty/FacultyDashboard';
import StudentDashboard from '../student/StudentDashboard';
import PlacementDashboard from '../placement/PlacementDashboard';

const DashboardRouter = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  if (user.role === 'admin') return <AdminDashboard />;
  if (user.role === 'hod') return <HODDashboard />;
  if (user.role === 'class_incharge') return <InchargeDashboard />;
  if (user.role === 'faculty') return <FacultyDashboard />;
  if (user.role === 'placement_officer') return <PlacementDashboard />;
  if (user.role === 'fee_manager') return <Navigate to="/fees/dashboard" replace />;
  return <StudentDashboard />;
};

export default DashboardRouter;
