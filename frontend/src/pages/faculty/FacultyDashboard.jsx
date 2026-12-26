import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CalendarCheck,
  Users,
  Clock,
  MapPin,
  Calendar,
  CheckCircle2,
  ArrowRight,
  BookMarked,
  Sparkles,
  TrendingUp
} from 'lucide-react';
import StatCard from '../../components/StatCard';
import AnnouncementFeedBanner from '../../components/AnnouncementFeedBanner';
import { AttendanceTrendLine } from '../../components/ChartWidgets';
import { dashboardAPI } from '../../services/api';

const FacultyDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFacultyData = async () => {
      try {
        const res = await dashboardAPI.getFacultyStats();
        if (res.data.success) {
          setData(res.data);
        }
      } catch (err) {
        console.error('Failed to load faculty dashboard:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchFacultyData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const faculty = data?.faculty || {};
  const stats = data?.stats || {};
  const todaysSchedule = stats.todaysSchedule || [];
  const recentAttendance = stats.recentAttendance || [];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 rounded-full text-xs font-semibold text-blue-300 border border-white/10 mb-3">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            Faculty Academic Portal
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome back, {faculty.name || 'Professor'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
            {faculty.designation} • Department of {faculty.department?.name || 'Computer Science & Engineering'}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/faculty/attendance"
            className="px-4 py-2.5 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-600/30 flex items-center gap-1.5 transition-all"
          >
            <CalendarCheck className="w-4 h-4" />
            <span>Mark Attendance</span>
          </Link>
          <Link
            to="/faculty/marks"
            className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all"
          >
            <BookMarked className="w-4 h-4" />
            <span>Enter Marks</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title="Assigned Courses"
          value={faculty.assignedSubjects?.length || stats.assignedSubjectsCount || 3}
          subtitle="Active semester subjects"
          icon={BookOpen}
          color="blue"
        />
        <StatCard
          title="Department Scholars"
          value={stats.totalStudentsInDept || 0}
          subtitle="Enrolled in department"
          icon={Users}
          color="emerald"
        />
        <StatCard
          title="Today's Lecture Sessions"
          value={todaysSchedule.length || 0}
          subtitle="Scheduled teaching periods"
          icon={Clock}
          color="purple"
        />
        <StatCard
          title="Attendance Average"
          value={`${stats.overallDeptAttendancePct ?? 88.5}%`}
          subtitle="Authorized cohort rate"
          icon={TrendingUp}
          color="amber"
        />
      </div>

      {/* Attendance Analytics Chart Snapshot */}
      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-extrabold text-slate-900 text-base">Student Attendance Analytics Trend</h3>
            <p className="text-xs text-slate-400 mt-0.5">Daily attendance momentum across your department classes</p>
          </div>
          <Link to="/faculty/attendance-analytics" className="text-xs text-brand-600 font-bold hover:underline">
            Full Attendance Analytics →
          </Link>
        </div>
        <AttendanceTrendLine trends={stats.attendanceTrends || []} />
      </div>

      {/* Today's Teaching Schedule */}
      <AnnouncementFeedBanner title="Faculty & Department Circulars" />

      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="font-extrabold text-slate-900 text-base">Today's Class Schedule</h3>
            <p className="text-xs text-slate-400 mt-0.5">Your instructional periods for the current academic day</p>
          </div>
          <Link to="/faculty/timetable" className="text-xs text-brand-600 font-bold hover:underline">
            Weekly Matrix →
          </Link>
        </div>

        {todaysSchedule.length === 0 ? (
          <div className="text-center py-10 text-slate-400">
            <Calendar className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm font-semibold text-slate-600">No scheduled classes for today</p>
            <p className="text-xs mt-1">Enjoy your research & planning period!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {todaysSchedule.map((slot, idx) => (
              <div
                key={idx}
                className="p-4 rounded-2xl bg-slate-50 border border-slate-100 hover:border-brand-200 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-2">
                    <span className="px-2 py-0.5 bg-brand-100 text-brand-700 font-bold rounded text-[10px]">
                      Period {slot.period || idx + 1}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">{slot.time}</span>
                  </div>
                  <h4 className="font-bold text-sm text-slate-900 mb-1">{slot.subject}</h4>
                  <div className="space-y-1 text-xs text-slate-500">
                    <p className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {slot.classroom || 'Lecture Hall 301'}
                    </p>
                    <p>Sem {slot.semester || 5} • Section {slot.section || 'A'}</p>
                  </div>
                </div>

                <Link
                  to={`/faculty/attendance?subject=${slot.subjectCode}&sem=${slot.semester}&sec=${slot.section}`}
                  className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between text-xs font-bold text-brand-600 hover:text-brand-700"
                >
                  <span>Mark Session</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Attendance Sessions Marked */}
      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-extrabold text-slate-900 text-base">Recent Attendance History</h3>
            <p className="text-xs text-slate-400">Class sessions previously submitted and locked</p>
          </div>
          <Link to="/faculty/attendance" className="text-xs text-brand-600 font-bold hover:underline">
            All Sessions →
          </Link>
        </div>

        <div className="divide-y divide-slate-100">
          {recentAttendance.map((rec) => (
            <div key={rec._id} className="py-3 flex items-center justify-between gap-4 text-xs">
              <div>
                <h4 className="font-bold text-slate-800">{rec.subject?.name || 'Class Session'}</h4>
                <p className="text-slate-400">
                  {new Date(rec.date).toLocaleDateString()} • {rec.department?.code} Sem {rec.semester}-{rec.section}
                </p>
              </div>
              <div className="text-right">
                <span className="font-extrabold text-slate-800">
                  {rec.presentCount} / {rec.totalStudents} Present
                </span>
                <span className="block text-[11px] text-emerald-600 font-bold">
                  {((rec.presentCount / (rec.totalStudents || 1)) * 100).toFixed(0)}% attendance
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default FacultyDashboard;
