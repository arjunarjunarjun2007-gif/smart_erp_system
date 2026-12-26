import React, { useState, useEffect } from 'react';
import AttendanceAnalyticsView from '../../components/AttendanceAnalyticsView';
import { dashboardAPI } from '../../services/api';

const FacultyAttendanceAnalytics = () => {
  const [deptId, setDeptId] = useState('');

  useEffect(() => {
    dashboardAPI.getFacultyStats().then((res) => {
      if (res.data?.success && res.data.faculty?.department?._id) {
        setDeptId(res.data.faculty.department._id);
      }
    }).catch(() => {});
  }, []);

  return (
    <div className="space-y-6 animate-fade-in max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Faculty Student Attendance & Analytics</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          View daily, weekly, monthly, subject-wise & overall student attendance % with trend charts and date/student/class/subject filters
        </p>
      </div>

      <AttendanceAnalyticsView
        departmentId={deptId}
        allowClassFilters={true}
        showSubjectWise={true}
        showCharts={true}
        title="Department Class & Subject Attendance Analytics"
      />
    </div>
  );
};

export default FacultyAttendanceAnalytics;
