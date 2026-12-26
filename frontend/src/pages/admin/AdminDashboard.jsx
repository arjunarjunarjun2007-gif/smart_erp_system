import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  GraduationCap,
  Building2,
  CalendarCheck,
  CreditCard,
  Briefcase,
  AlertTriangle,
  Sparkles,
  TrendingUp,
  ArrowRight,
  Plus,
  Bot
} from 'lucide-react';
import StatCard from '../../components/StatCard';
import {
  AttendanceDoughnut,
  DepartmentBar,
  AttendanceTrendLine,
  PerformanceDistributionChart
} from '../../components/ChartWidgets';
import { dashboardAPI } from '../../services/api';
import AnnouncementFeedBanner from '../../components/AnnouncementFeedBanner';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAdminStats = async () => {
      try {
        const res = await dashboardAPI.getAdminStats();
        if (res.data.success) {
          setStats(res.data.stats);
        }
      } catch (err) {
        console.error('Failed to load admin stats:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAdminStats();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const s = stats || {};

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-navy-900 via-brand-900 to-indigo-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 rounded-full text-xs font-semibold text-brand-300 border border-white/10 mb-3">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            AI-Powered Institutional Governance
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">University Central Administration</h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
            Live overview of student admissions, academic faculties, daily attendance matrices, fee collections, and on-campus recruitments.
          </p>
        </div>

        <div className="flex items-center gap-3 relative z-10 shrink-0 flex-wrap">
          <Link
            to="/admin/profile"
            className="px-4 py-2.5 bg-purple-600/60 hover:bg-purple-600 text-white border border-purple-400/30 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm"
          >
            <Users className="w-4 h-4 text-purple-200" />
            <span>Admin Profile</span>
          </Link>
          <Link
            to="/admin/students"
            className="px-4 py-2.5 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-600/30 flex items-center gap-1.5 transition-all"
          >
            <Users className="w-4 h-4" />
            <span>Manage Students</span>
          </Link>
          <Link
            to="/admin/ai-analytics"
            className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all"
          >
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>AI Analytics</span>
          </Link>
          <Link
            to="/admin/ai-assistant"
            className="px-4 py-2.5 bg-indigo-500/30 hover:bg-indigo-500/50 text-white border border-indigo-400/40 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all"
          >
            <Bot className="w-4 h-4 text-emerald-300" />
            <span>Admin AI Assistant</span>
          </Link>
        </div>
      </div>

      {/* Primary KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatCard
          title="Total Students"
          value={s.totalStudents || 55}
          subtitle="Enrolled active scholars"
          icon={Users}
          color="blue"
          trend={6.4}
          trendText="this semester"
        />
        <StatCard
          title="Faculty Members"
          value={s.totalFaculty || 12}
          subtitle="Across 5 departments"
          icon={GraduationCap}
          color="emerald"
        />
        <StatCard
          title="Today's Attendance"
          value={`${s.todayAttendancePct || 88.5}%`}
          subtitle="Campus wide aggregate"
          icon={CalendarCheck}
          color={s.todayAttendancePct < 75 ? 'rose' : 'indigo'}
          trend={2.1}
          trendText="vs yesterday"
        />
        <StatCard
          title="Pending / Outstanding Fees"
          value={`₹${((s.feeStats?.totalPending || 245000) / 100000).toFixed(1)}L`}
          subtitle={`Collected ₹${((s.feeStats?.totalPaid || 1250000) / 100000).toFixed(1)}L • ${s.feeStats?.paidStudentsCount || 0} Paid / ${s.feeStats?.unpaidStudentsCount || 0} Unpaid`}
          icon={CreditCard}
          color="amber"
        />
      </div>

      {/* AI Risk Alert Banner if Low Attendance */}
      {s.lowAttendanceCount > 0 && (
        <div className="p-4 bg-amber-500/10 border border-amber-300/50 rounded-2xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-500 text-white rounded-xl">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-amber-950">AI Attendance Anomaly Alert</h4>
              <p className="text-xs text-amber-800">
                <strong>{s.lowAttendanceCount} students</strong> have attendance below 75%. Automated advisory notices are active.
              </p>
            </div>
          </div>
          <Link
            to="/admin/ai-analytics"
            className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-all shrink-0"
          >
            View AI Report
          </Link>
        </div>
      )}

      {/* Charts Grid Row 1: Attendance Doughnut & 7-Day Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-extrabold text-slate-800 text-base">Today's Attendance Rate</h3>
            <p className="text-xs text-slate-400 mt-0.5">Live student classroom check-in stats</p>
          </div>
          <div className="my-4">
            <AttendanceDoughnut percentage={Number(s.todayAttendancePct || 88.5)} />
          </div>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Status: <strong className="text-emerald-600">Optimal</strong></span>
            <Link to="/admin/attendance" className="text-brand-600 font-semibold hover:underline">Full Log →</Link>
          </div>
        </div>

        <div className="lg:col-span-8 bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-extrabold text-slate-800 text-base">7-Day Attendance Trend Analysis</h3>
              <p className="text-xs text-slate-400 mt-0.5">Time-series student classroom presence trajectory</p>
            </div>
            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100">
              Avg 89.2%
            </span>
          </div>
          <AttendanceTrendLine trends={s.attendanceTrends || []} />
        </div>
      </div>

      {/* Charts Grid Row 2: Department Intake & CGPA Grade Range */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-extrabold text-slate-800 text-base">Department Student Distribution</h3>
              <p className="text-xs text-slate-400 mt-0.5">Enrolled student counts by engineering discipline</p>
            </div>
            <Link to="/admin/departments" className="text-xs text-brand-600 font-semibold hover:underline">
              View All 5
            </Link>
          </div>
          <DepartmentBar departments={s.deptDistribution || []} />
        </div>

        <div className="lg:col-span-6 bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-extrabold text-slate-800 text-base">Student Academic Performance Ranges</h3>
              <p className="text-xs text-slate-400 mt-0.5">CGPA distribution across all academic years</p>
            </div>
            <span className="text-xs font-bold text-brand-600 bg-brand-50 px-2.5 py-1 rounded-full">
              Median: 8.2 CGPA
            </span>
          </div>
          <PerformanceDistributionChart ranges={s.performanceRanges || []} />
        </div>
      </div>

      {/* Placements & Announcements Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Placement Top Offers */}
        <div className="lg:col-span-6 bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                <Briefcase className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-800 text-base">Campus Placement Highlights</h3>
                <p className="text-xs text-slate-400">Dream tier packages & upcoming on-campus drives</p>
              </div>
            </div>
            <Link to="/admin/placements" className="text-xs text-brand-600 font-bold hover:underline">
              Portal →
            </Link>
          </div>

          <div className="space-y-3">
            {s.placementStats?.topPackages?.map((item) => (
              <div
                key={item._id}
                className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between"
              >
                <div>
                  <h4 className="font-bold text-xs text-slate-900">{item.company?.name}</h4>
                  <p className="text-[11px] text-slate-500">{item.jobRole}</p>
                </div>
                <div className="text-right">
                  <span className="text-sm font-extrabold text-emerald-600">{item.salaryPackage} LPA</span>
                  <span className="text-[10px] text-slate-400 block">{item.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Interactive Open / Close Announcements Broadcasts */}
        <div className="lg:col-span-6">
          <AnnouncementFeedBanner title="Latest Announcements" maxItems={4} />
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
