import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ErrorBoundary from './components/ErrorBoundary';

// Layout
import AppLayout from './layouts/AppLayout';

// Auth Pages
import Login from './pages/auth/Login';
import RoleLogin from './pages/auth/RoleLogin';
import DashboardRouter from './pages/dashboard/DashboardRouter';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminProfile from './pages/admin/AdminProfile';
import StudentManagement from './pages/admin/StudentManagement';
import StudentDetail from './pages/admin/StudentDetail';
import FacultyManagement from './pages/admin/FacultyManagement';
import HODManagement from './pages/admin/HODManagement';
import ClassInchargeManagement from './pages/admin/ClassInchargeManagement';
import DepartmentManagement from './pages/admin/DepartmentManagement';
import SubjectManagement from './pages/admin/SubjectManagement';
import AttendanceManagement from './pages/admin/AttendanceManagement';
import FeeManagement from './pages/admin/FeeManagement';
import FeeDetail from './pages/admin/FeeDetail';
import TimetableManagement from './pages/admin/TimetableManagement';
import PlacementManagement from './pages/admin/PlacementManagement';
import AnnouncementManagement from './pages/admin/AnnouncementManagement';
import AIAnalyticsDashboard from './pages/admin/AIAnalyticsDashboard';
import AdminAcademics from './pages/admin/AdminAcademics';

// HOD Pages
import HODDashboard from './pages/hod/HODDashboard';
import HODProfile from './pages/hod/HODProfile';
import HODStudents from './pages/hod/HODStudents';
import HODFaculty from './pages/hod/HODFaculty';
import HODTimetable from './pages/hod/HODTimetable';
import HODFees from './pages/hod/HODFees';
import HODAcademics from './pages/hod/HODAcademics';
import HODPlacements from './pages/hod/HODPlacements';

// Class Incharge Pages
import InchargeDashboard from './pages/incharge/InchargeDashboard';
import InchargeClassStudents from './pages/incharge/InchargeClassStudents';
import InchargeAttendance from './pages/incharge/InchargeAttendance';
import InchargeAcademics from './pages/incharge/InchargeAcademics';
import InchargeLeaveRequests from './pages/incharge/InchargeLeaveRequests';

// Faculty Pages
import FacultyDashboard from './pages/faculty/FacultyDashboard';
import FacultyProfile from './pages/faculty/FacultyProfile';
import FacultySubjects from './pages/faculty/FacultySubjects';
import MarkAttendance from './pages/faculty/MarkAttendance';
import EnterMarks from './pages/faculty/EnterMarks';
import FacultyTimetable from './pages/faculty/FacultyTimetable';
import FacultyAttendanceAnalytics from './pages/faculty/FacultyAttendanceAnalytics';

// Student Pages
import StudentDashboard from './pages/student/StudentDashboard';
import StudentProfile from './pages/student/StudentProfile';
import StudentAttendance from './pages/student/StudentAttendance';
import StudentMarks from './pages/student/StudentMarks';
import StudentTimetable from './pages/student/StudentTimetable';
import StudentFees from './pages/student/StudentFees';
import StudentPlacements from './pages/student/StudentPlacements';
import StudentAIChat from './pages/student/StudentAIChat';

// Placement Officer Pages
import PlacementDashboard from './pages/placement/PlacementDashboard';
import CompanyDirectory from './pages/placement/CompanyDirectory';
import PlacementDrives from './pages/placement/PlacementDrives';
import EligibleCandidates from './pages/placement/EligibleCandidates';
import PlacementAnalytics from './pages/placement/PlacementAnalytics';
import PlacementRecords from './pages/placement/PlacementRecords';

// Fees Management Officer Pages
import FeesStudentDetails from './pages/fees/FeesStudentDetails';
import FeesOfficerProfile from './pages/fees/FeesOfficerProfile';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-900">
        <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
          {/* Public Login Routes: Central Portal Hub & Dedicated Role Login Pages */}
          <Route path="/login" element={<Login />} />
          <Route path="/login/:role" element={<RoleLogin />} />

          {/* Root Redirect */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />

          {/* Protected Routes Layout */}
          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            {/* Dynamic Role Router */}
            <Route path="/dashboard" element={<DashboardRouter />} />

            {/* Admin Routes (Strict Admin Only) */}
            <Route element={<ProtectedRoute allowedRoles={['admin']}><Outlet /></ProtectedRoute>}>
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              <Route path="/admin/profile" element={<AdminProfile />} />
              <Route path="/admin/students" element={<StudentManagement />} />
              <Route path="/admin/students/:id" element={<StudentDetail />} />
              <Route path="/admin/faculty" element={<FacultyManagement />} />
              <Route path="/admin/hods" element={<HODManagement />} />
              <Route path="/admin/class-incharges" element={<ClassInchargeManagement />} />
              <Route path="/admin/departments" element={<DepartmentManagement />} />
              <Route path="/admin/subjects" element={<SubjectManagement />} />
              <Route path="/admin/attendance" element={<AttendanceManagement />} />
              <Route path="/admin/fees" element={<FeeManagement />} />
              <Route path="/admin/fees/:id" element={<FeeDetail />} />
              <Route path="/admin/timetable" element={<TimetableManagement />} />
              <Route path="/admin/placements" element={<PlacementManagement />} />
              <Route path="/admin/announcements" element={<AnnouncementManagement />} />
              <Route path="/admin/academics" element={<AdminAcademics />} />
              <Route path="/admin/ai-analytics" element={<AIAnalyticsDashboard />} />
              <Route path="/admin/ai-assistant" element={<StudentAIChat />} />
            </Route>

            {/* HOD Routes */}
            <Route element={<ProtectedRoute allowedRoles={['hod', 'admin']}><Outlet /></ProtectedRoute>}>
              <Route path="/hod/dashboard" element={<HODDashboard />} />
              <Route path="/hod/profile" element={<HODProfile />} />
              <Route path="/hod/students" element={<HODStudents />} />
              <Route path="/hod/faculty" element={<HODFaculty />} />
              <Route path="/hod/timetable" element={<HODTimetable />} />
              <Route path="/hod/fees" element={<HODFees />} />
              <Route path="/hod/academics" element={<HODAcademics />} />
              <Route path="/hod/placements" element={<HODPlacements />} />
              <Route path="/hod/announcements" element={<AnnouncementManagement />} />
              <Route path="/hod/ai-assistant" element={<StudentAIChat />} />
            </Route>

            {/* Class Incharge Routes */}
            <Route element={<ProtectedRoute allowedRoles={['class_incharge', 'hod', 'admin']}><Outlet /></ProtectedRoute>}>
              <Route path="/incharge/dashboard" element={<InchargeDashboard />} />
              <Route path="/incharge/students" element={<InchargeClassStudents />} />
              <Route path="/incharge/fees" element={<HODFees />} />
              <Route path="/incharge/leaves" element={<InchargeLeaveRequests />} />
              <Route path="/incharge/attendance" element={<InchargeAttendance />} />
              <Route path="/incharge/academics" element={<InchargeAcademics />} />
              <Route path="/incharge/placements" element={<HODPlacements />} />
              <Route path="/incharge/announcements" element={<AnnouncementManagement />} />
              <Route path="/incharge/ai-assistant" element={<StudentAIChat />} />
            </Route>

            {/* Faculty Routes (also shared by Class Incharge & HOD teaching duties) */}
            <Route element={<ProtectedRoute allowedRoles={['faculty', 'class_incharge', 'hod', 'admin']}><Outlet /></ProtectedRoute>}>
              <Route path="/faculty/dashboard" element={<FacultyDashboard />} />
              <Route path="/faculty/profile" element={<FacultyProfile />} />
              <Route path="/faculty/subjects" element={<FacultySubjects />} />
              <Route path="/faculty/attendance" element={<MarkAttendance />} />
              <Route path="/faculty/attendance-analytics" element={<FacultyAttendanceAnalytics />} />
              <Route path="/faculty/marks" element={<EnterMarks />} />
              <Route path="/faculty/timetable" element={<FacultyTimetable />} />
              <Route path="/faculty/announcements" element={<AnnouncementManagement />} />
            </Route>

            {/* Student Portal Routes */}
            <Route element={<ProtectedRoute allowedRoles={['student', 'admin']}><Outlet /></ProtectedRoute>}>
              <Route path="/student/dashboard" element={<StudentDashboard />} />
              <Route path="/student/profile" element={<StudentProfile />} />
              <Route path="/student/attendance" element={<StudentAttendance />} />
              <Route path="/student/marks" element={<StudentMarks />} />
              <Route path="/student/timetable" element={<StudentTimetable />} />
              <Route path="/student/fees" element={<StudentFees />} />
              <Route path="/student/placements" element={<StudentPlacements />} />
              <Route path="/student/announcements" element={<AnnouncementManagement />} />
              <Route path="/student/chatbot" element={<StudentAIChat />} />
            </Route>

            {/* Placement Officer Routes */}
            <Route element={<ProtectedRoute allowedRoles={['placement_officer', 'admin']}><Outlet /></ProtectedRoute>}>
              <Route path="/placement/dashboard" element={<PlacementDashboard />} />
              <Route path="/placement/companies" element={<CompanyDirectory />} />
              <Route path="/placement/drives" element={<PlacementDrives />} />
              <Route path="/placement/candidates" element={<EligibleCandidates />} />
              <Route path="/placement/analytics" element={<PlacementAnalytics />} />
              <Route path="/placement/records" element={<PlacementRecords />} />
              <Route path="/placement/announcements" element={<AnnouncementManagement />} />
              <Route path="/placement/ai-assistant" element={<StudentAIChat />} />
            </Route>

            {/* Fees Management Officer Routes (Separate Fees Portal) */}
            <Route element={<ProtectedRoute allowedRoles={['fee_manager', 'admin']}><Outlet /></ProtectedRoute>}>
              <Route path="/fees/dashboard" element={<FeeManagement />} />
              <Route path="/fees/students" element={<FeesStudentDetails />} />
              <Route path="/fees/profile" element={<FeesOfficerProfile />} />
              <Route path="/fees/invoices/:id" element={<FeeDetail />} />
              <Route path="/fees/announcements" element={<AnnouncementManagement />} />
              <Route path="/fees/ai-assistant" element={<StudentAIChat />} />
            </Route>
          </Route>

          {/* Catch-all 404 */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
