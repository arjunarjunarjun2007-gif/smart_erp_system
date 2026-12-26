import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  CalendarCheck,
  Award,
  AlertTriangle,
  Sparkles,
  BookOpen,
  Calendar,
  Send,
  Building2,
  GraduationCap,
  Bus,
  Home,
  CheckCircle2,
  ChevronRight,
  Search,
  Bell,
  CreditCard,
  ShieldCheck,
  Bot,
  Lightbulb,
  Clock,
  XCircle
} from 'lucide-react';
import { dashboardAPI, chatbotAPI, leaveAPI } from '../../services/api';
import AnnouncementFeedBanner from '../../components/AnnouncementFeedBanner';
import { useAuth } from '../../context/AuthContext';

const InchargeDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [aiInsights, setAiInsights] = useState(null);
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiReply, setAiReply] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [leaveBusyId, setLeaveBusyId] = useState(null);

  useEffect(() => {
    fetchInchargeStats();
  }, []);

  const fetchInchargeStats = async () => {
    try {
      setLoading(true);
      const [res, insRes] = await Promise.all([
        dashboardAPI.getInchargeStats(),
        chatbotAPI.getInsights().catch(() => ({ data: { success: false } }))
      ]);
      if (res.data?.success) {
        setData(res.data);
      }
      if (insRes.data?.success) {
        setAiInsights(insRes.data.data);
      }
    } catch (err) {
      console.error('Failed to load class incharge dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAskAI = async (promptText) => {
    const q = promptText || aiQuestion;
    if (!q.trim() || aiLoading) return;
    setAiLoading(true);
    try {
      const res = await chatbotAPI.sendMessage(q);
      if (res.data?.success) {
        setAiReply(res.data.message.text);
        if (!promptText) setAiQuestion('');
      }
    } catch (err) {
      setAiReply('Unable to retrieve AI class insight at the moment.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleLeaveDecision = async (leaveId, status) => {
    setLeaveBusyId(leaveId);
    try {
      await leaveAPI.updateStatus(leaveId, {
        status,
        reviewRemarks: status === 'Approved' ? 'Approved via Class Incharge Dashboard' : 'Reviewed by Class Incharge'
      });
      await fetchInchargeStats();
    } catch (err) {
      console.error('Leave decision update failed:', err);
    } finally {
      setLeaveBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const assigned = data?.assignedClass || {
    year: user?.assignedClass?.year || 3,
    semester: user?.assignedClass?.semester || 5,
    section: user?.assignedClass?.section || 'A',
    department: { name: 'Computer Science & Engineering', code: 'CSE' }
  };
  const stats = data?.stats || {};

  return (
    <div className="space-y-6">
      {/* Class Advisor Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-teal-900 via-slate-900 to-cyan-950 border border-teal-500/30 p-6 sm:p-8 text-white shadow-xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/20 border border-teal-400/40 text-teal-300 text-xs font-semibold uppercase tracking-wider mb-3">
              <GraduationCap className="w-3.5 h-3.5" />
              Class Incharge & Advisor Command Console
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white flex items-center gap-2">
              <span>{user?.name || 'Class Incharge'}</span>
            </h1>
            <p className="text-teal-200/90 text-sm mt-1 flex flex-wrap items-center gap-2 font-medium">
              <span className="bg-teal-950/80 px-2.5 py-0.5 rounded-lg border border-teal-800/60 text-white">
                {assigned.department?.name || 'Computer Science & Engineering'}
              </span>
              <span>•</span>
              <span className="bg-teal-950/80 px-2.5 py-0.5 rounded-lg border border-teal-800/60 text-teal-300">
                Year {assigned.year} / Semester {assigned.semester}
              </span>
              <span>•</span>
              <span className="bg-teal-950/80 px-2.5 py-0.5 rounded-lg border border-teal-800/60 text-cyan-300 font-bold">
                Section {assigned.section}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/incharge/students"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-sm shadow-lg shadow-teal-500/25 transition-all transform active:scale-95"
            >
              <Users className="w-4 h-4" />
              Identify All Class Students 360°
            </Link>
          </div>
        </div>

        {/* Background glow decoration */}
        <div className="absolute right-0 top-0 -mt-8 -mr-8 w-64 h-64 bg-teal-500/10 rounded-full blur-3xl pointer-events-none"></div>
      </div>

      {/* Primary KPI Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Class Strength */}
        <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-2xl relative overflow-hidden group hover:border-teal-500/50 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Class Strength</span>
            <div className="w-9 h-9 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-white">{stats.totalStudents || 0}</span>
            <span className="text-xs text-slate-400">Students Enrolled</span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-teal-400">
            <span>GQ: {stats.quotaBreakdown?.GQ || 0}</span>
            <span>•</span>
            <span>MQ: {stats.quotaBreakdown?.MQ || 0}</span>
            <span>•</span>
            <span className="text-emerald-400 font-bold">7.5: {stats.quotaBreakdown?.['7.5'] || 0} Free</span>
          </div>
        </div>

        {/* Class Attendance (Daily, Monthly & Overall) */}
        <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-2xl relative overflow-hidden group hover:border-emerald-500/50 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Attendance %</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <CalendarCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-emerald-400">{stats.avgAttendance || 88.0}%</span>
            <span className="text-xs text-slate-400">Overall</span>
          </div>
          <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-400">
            <span>Daily: <strong className="text-emerald-300">{stats.dailyAttendancePct ?? stats.avgAttendance ?? 88}%</strong></span>
            <span>•</span>
            <span>Monthly: <strong className="text-cyan-300">{stats.monthlyAttendancePct ?? stats.avgAttendance ?? 88}%</strong></span>
          </div>
        </div>

        {/* Class Average CGPA */}
        <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-2xl relative overflow-hidden group hover:border-cyan-500/50 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Batch Average CGPA</span>
            <div className="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
              <Award className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-cyan-400">{stats.avgCgpa || 8.1}</span>
            <span className="text-xs text-slate-400">out of 10.0</span>
          </div>
          <div className="mt-2 text-[11px] text-cyan-400">
            {stats.highPerformers?.length || 0} Honors Scholars (&ge;8.5 CGPA)
          </div>
        </div>

        {/* Accommodation Logistics */}
        <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-2xl relative overflow-hidden group hover:border-amber-500/50 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Logistics & Stay</span>
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <Bus className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-400">Day Scholars</p>
              <p className="text-xl font-bold text-white flex items-center gap-1">
                <Bus className="w-3.5 h-3.5 text-blue-400" />
                {stats.accommodationBreakdown?.dayScholars || 0}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-400">Hostellers</p>
              <p className="text-xl font-bold text-white flex items-center gap-1 justify-end">
                <Home className="w-3.5 h-3.5 text-purple-400" />
                {stats.accommodationBreakdown?.hostellers || 0}
              </p>
            </div>
          </div>
          <div className="mt-2 text-[11px] text-amber-400/90 font-medium">
            Bus Routes & Rooms Active
          </div>
        </div>
      </div>

      {/* Class Student Fees & 7.5% Govt Free Waivers Overview */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-teal-950/60 border border-teal-500/30 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-center text-teal-400">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <span>Class Student Fee Details & Schedule Tracking</span>
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-teal-950 text-teal-300 border border-teal-800 font-medium">
                  Semester {assigned.semester}
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Tuition, Transportation / Hostel, Placement, and Semester Exam fee breakdown with 7.5% Govt reservation waivers
              </p>
            </div>
          </div>
          <Link
            to="/incharge/fees"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 border border-teal-500/40 text-xs font-bold transition-all shrink-0"
          >
            <span>View Class Fee Bills</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 bg-slate-950/70 rounded-xl border border-slate-800/80">
            <span className="text-xs text-slate-400 block font-medium">Class Gross Billed Fees</span>
            <span className="text-xl font-extrabold text-white mt-1 block">
              ₹{(stats.feeSummary?.total || (stats.totalStudents ? stats.totalStudents * 75000 : 2550000)).toLocaleString()}
            </span>
            <span className="text-[11px] text-teal-400/90 mt-1 block">Tuition, Stay & Exams</span>
          </div>

          <div className="p-4 bg-slate-950/70 rounded-xl border border-slate-800/80">
            <span className="text-xs text-slate-400 block font-medium">Collected / Paid</span>
            <span className="text-xl font-extrabold text-emerald-400 mt-1 block">
              ₹{(stats.feeSummary?.paid || (stats.totalStudents ? Math.round(stats.totalStudents * 52000) : 1768000)).toLocaleString()}
            </span>
            <span className="text-[11px] text-emerald-400/90 mt-1 block">Cleared Invoices</span>
          </div>

          <div className="p-4 bg-slate-950/70 rounded-xl border border-slate-800/80">
            <span className="text-xs text-slate-400 block font-medium">Outstanding Balance</span>
            <span className="text-xl font-extrabold text-amber-400 mt-1 block">
              ₹{(stats.feeSummary?.pending || (stats.totalStudents ? Math.round(stats.totalStudents * 23000) : 782000)).toLocaleString()}
            </span>
            <span className="text-[11px] text-amber-400/90 mt-1 block">Pending Collection</span>
          </div>

          <div className="p-4 bg-slate-950/70 rounded-xl border border-emerald-900/50 bg-emerald-950/20">
            <span className="text-xs text-emerald-300 block font-medium flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              7.5% Govt Quota Scholars
            </span>
            <span className="text-xl font-extrabold text-emerald-300 mt-1 block">
              {stats.quotaBreakdown?.['7.5'] || 3} Scholars
            </span>
            <span className="text-[11px] text-emerald-400/80 mt-1 block font-semibold">Tuition Waived • Placement Fee Payable</span>
          </div>
        </div>
      </div>

      {/* At-Risk Academic Intervention Watchlist */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center text-rose-400">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Class Academic & Attendance Intervention Alerts</h2>
              <p className="text-xs text-slate-400">Students requiring advisor counseling for &lt;75% attendance or active arrears</p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-rose-950/60 text-rose-300 border border-rose-800/60">
            {stats.atRiskStudents?.length || 0} Students Flagged
          </span>
        </div>

        {stats.atRiskStudents && stats.atRiskStudents.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="text-xs uppercase bg-slate-950/60 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-4 py-3">Student Name & ID</th>
                  <th className="px-4 py-3">Quota & Stay</th>
                  <th className="px-4 py-3 text-center">Attendance %</th>
                  <th className="px-4 py-3 text-center">CGPA / Arrears</th>
                  <th className="px-4 py-3">Parent Contact</th>
                  <th className="px-4 py-3 text-right">Advisor Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {stats.atRiskStudents.map((s) => (
                  <tr key={s._id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3 font-medium text-white">
                      <div>{s.name}</div>
                      <div className="text-xs text-slate-500">{s.studentId} • {s.email}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          s.admissionQuota === '7.5' ? 'bg-emerald-950 text-emerald-300 border border-emerald-700' :
                          s.admissionQuota === 'MQ' ? 'bg-amber-950 text-amber-300 border border-amber-700' :
                          'bg-blue-950 text-blue-300 border border-blue-700'
                        }`}>
                          {s.admissionQuota}
                        </span>
                        <span className="text-xs text-slate-400">{s.residenceType}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`font-bold px-2 py-0.5 rounded-full text-xs ${
                        s.overallAttendance < 75 ? 'bg-rose-950/80 text-rose-300 border border-rose-800/80' : 'text-emerald-400'
                      }`}>
                        {s.overallAttendance}%
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="font-semibold text-slate-200">{s.cgpa} CGPA</div>
                      {s.arrears > 0 && (
                        <span className="text-[10px] font-bold text-rose-400 bg-rose-950/50 px-1.5 py-0.5 rounded">
                          {s.arrears} Arrear{s.arrears > 1 ? 's' : ''}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-400">
                      {s.parentPhone || s.phone}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to="/incharge/students"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 border border-teal-500/30 text-xs font-semibold transition-colors"
                      >
                        Inspect 360°
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8 bg-slate-950/40 rounded-xl border border-slate-800/80">
            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
            <p className="text-sm font-medium text-white">All Class Students Maintaining Satisfactory Standards</p>
            <p className="text-xs text-slate-400 mt-0.5">No scholars currently below attendance or academic risk thresholds.</p>
          </div>
        )}
      </div>

      {/* AI Class Advisor Assistant & Attendance Insights */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 border border-teal-500/30 p-6 text-white shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-teal-500/20 border border-teal-400/30">
              <Bot className="w-6 h-6 text-teal-300" />
            </div>
            <div>
              <h3 className="text-base font-bold flex items-center gap-2">
                AI Class Advisor Summary & Attendance Insights
                <Sparkles className="w-4 h-4 text-amber-300" />
              </h3>
              <p className="text-xs text-teal-200/80">
                {aiInsights?.summary || `AI performance & attendance analysis for Year ${assigned.year} Sem ${assigned.semester} - Sec ${assigned.section}`}
              </p>
            </div>
          </div>

          <Link
            to="/incharge/ai-assistant"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/30 text-xs font-bold text-teal-200 self-start sm:self-auto"
          >
            <span>Open AI Advisor Chat</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {aiInsights?.insights?.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {aiInsights.insights.map((ins, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-slate-950/60 border border-teal-800/40 text-xs text-slate-200 flex items-start gap-2">
                <Lightbulb className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                <span>{ins}</span>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {(aiInsights?.suggestedPrompts || [
            'Generate class performance summary',
            'Show attendance insights for my class',
            'Which students have low attendance?'
          ]).map((p, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleAskAI(p)}
              className="px-3 py-1.5 rounded-full bg-teal-500/15 hover:bg-teal-500/30 border border-teal-500/30 text-[11px] font-semibold text-teal-200 transition-colors"
            >
              {p}
            </button>
          ))}
        </div>

        <form onSubmit={(e) => { e.preventDefault(); handleAskAI(); }} className="flex items-center gap-2">
          <input
            type="text"
            value={aiQuestion}
            onChange={(e) => setAiQuestion(e.target.value)}
            placeholder="Ask AI about your assigned class attendance, CGPA, arrears, or top performers..."
            className="flex-1 px-4 py-2.5 rounded-xl bg-slate-950/80 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
          />
          <button
            type="submit"
            disabled={aiLoading || !aiQuestion.trim()}
            className="px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-40 text-slate-950 text-xs font-extrabold flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{aiLoading ? 'Analyzing...' : 'Ask AI'}</span>
          </button>
        </form>

        {aiReply && (
          <div className="p-4 rounded-xl bg-slate-950/80 border border-teal-500/30 text-xs text-slate-100 whitespace-pre-wrap leading-relaxed">
            {aiReply}
          </div>
        )}
      </div>

      {/* Subject Marks Averages, Semester Results, Leave Requests & Monthly Attendance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Leave Requests Card */}
        <div className="lg:col-span-6 bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-400" />
                <span>Class Leave Requests</span>
              </h3>
              <p className="text-xs text-slate-400">
                {stats.leaveStats?.pending || 0} pending • {stats.leaveStats?.approved || 0} approved • {stats.leaveStats?.rejected || 0} rejected
              </p>
            </div>
            <Link
              to="/incharge/leaves"
              className="text-xs font-bold text-teal-300 hover:underline inline-flex items-center gap-1"
            >
              <span>Manage All</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-2.5 max-h-64 overflow-y-auto">
            {(stats.leaveRequests || []).slice(0, 5).map((lr) => (
              <div key={lr._id} className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-white truncate">{lr.student?.name}</span>
                    <span className="text-[10px] font-mono text-slate-400">{lr.student?.studentId}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold ${
                        lr.status === 'Approved'
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-700'
                          : lr.status === 'Rejected'
                          ? 'bg-rose-950 text-rose-300 border border-rose-700'
                          : 'bg-amber-950 text-amber-300 border border-amber-700'
                      }`}
                    >
                      {lr.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 truncate mt-0.5">
                    {lr.leaveType} ({lr.totalDays}d) — {lr.reason}
                  </p>
                </div>
                {lr.status === 'Pending' && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={leaveBusyId === lr._id}
                      onClick={() => handleLeaveDecision(lr._id, 'Approved')}
                      className="p-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-300"
                      title="Approve Leave"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={leaveBusyId === lr._id}
                      onClick={() => handleLeaveDecision(lr._id, 'Rejected')}
                      className="p-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/40 text-rose-300"
                      title="Reject Leave"
                    >
                      <XCircle className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            ))}
            {(stats.leaveRequests || []).length === 0 && (
              <p className="text-xs text-slate-400 text-center py-6">No pending leave requests in your class.</p>
            )}
          </div>
        </div>

        {/* Subject-Wise Marks & Monthly Attendance */}
        <div className="lg:col-span-6 bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Award className="w-4 h-4 text-cyan-400" />
                <span>Subject-Wise Marks & Semester Results</span>
              </h3>
              <p className="text-xs text-slate-400">
                Class CGPA {stats.avgCgpa || 0} • {(stats.semesterResultsSummary || []).filter((r) => r.arrears === 0).length} All Clear
              </p>
            </div>
            <Link
              to="/incharge/academics"
              className="text-xs font-bold text-cyan-300 hover:underline inline-flex items-center gap-1"
            >
              <span>Full Marks</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto">
            {(stats.subjectMarksSummary || []).slice(0, 6).map((sm) => (
              <div key={sm.subjectId} className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                <div className="flex items-center justify-between text-xs font-bold text-white">
                  <span className="truncate">{sm.code}</span>
                  <span className="text-cyan-300">{sm.avgPercentage}%</span>
                </div>
                <p className="text-[11px] text-slate-400 truncate mt-0.5">{sm.name}</p>
                <span className="text-[10px] text-emerald-400 font-semibold">Pass rate: {sm.passRate}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Assigned Class Timetable Preview */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Calendar className="w-4 h-4 text-teal-400" />
              <span>Assigned Class Timetable (Sem {assigned.semester} - Sec {assigned.section})</span>
            </h3>
            <p className="text-xs text-slate-400">Daily period schedule (09:30 AM – 04:45 PM)</p>
          </div>
          <Link
            to="/faculty/timetable"
            className="text-xs font-bold text-teal-300 hover:underline inline-flex items-center gap-1"
          >
            <span>Full Timetable</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {((stats.classTimetables || [])[0]?.slots || []).slice(0, 6).map((slot, idx) => (
            <div key={idx} className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs">
              <div className="flex items-center justify-between text-[10px] text-teal-300 font-bold mb-1">
                <span>Period {slot.periodNumber || idx + 1}</span>
                <span className="font-mono text-slate-400">{slot.startTime} - {slot.endTime}</span>
              </div>
              <p className="font-bold text-white truncate">{slot.subject?.name || 'Scheduled Lecture'}</p>
              <p className="text-[11px] text-slate-400 truncate mt-0.5">
                {slot.faculty?.name || 'Faculty'} • {slot.classroom || 'Classroom'}
              </p>
            </div>
          ))}
          {((stats.classTimetables || [])[0]?.slots || []).length === 0 && (
            <p className="col-span-3 text-xs text-slate-400 py-4 text-center">No timetable slots configured for this class section yet.</p>
          )}
        </div>
      </div>

      {/* Class Subjects & Semester Timetable Preview */}
      <AnnouncementFeedBanner title="Class & Campus Announcements" dark={true} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Class Semester Subjects */}
        <div className="lg:col-span-1 bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
          <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-teal-400" />
            Semester {assigned.semester} Curriculum
          </h3>
          <div className="space-y-3">
            {stats.classSubjects && stats.classSubjects.length > 0 ? (
              stats.classSubjects.map((sub) => (
                <div key={sub._id} className="p-3 bg-slate-950/60 rounded-xl border border-slate-800/80 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-white">{sub.name}</p>
                    <p className="text-[11px] text-teal-400 font-mono">{sub.code}</p>
                  </div>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300">
                    {sub.credits} Credits
                  </span>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400">Curriculum subjects mapped automatically.</p>
            )}
          </div>
        </div>

        {/* Quick Launch Class Management */}
        <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
          <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-cyan-400" />
            Class Incharge Quick Actions
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Link
              to="/incharge/students"
              className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 hover:border-teal-500/40 transition-all group"
            >
              <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400 mb-3 group-hover:scale-105 transition-transform">
                <Users className="w-5 h-5" />
              </div>
              <h4 className="text-sm font-bold text-white group-hover:text-teal-300 transition-colors">Class Student 360° Directory</h4>
              <p className="text-xs text-slate-400 mt-1">
                View personal info, itemized fee invoices, attendance logs, marks, parent details & AI risk predictions.
              </p>
            </Link>

            <Link
              to="/faculty/attendance"
              className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 hover:border-emerald-500/40 transition-all group"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-3 group-hover:scale-105 transition-transform">
                <CalendarCheck className="w-5 h-5" />
              </div>
              <h4 className="text-sm font-bold text-white group-hover:text-emerald-300 transition-colors">Mark Subject Attendance</h4>
              <p className="text-xs text-slate-400 mt-1">
                Select your assigned subject, period slot, date and mark daily lecture attendance with 1-click batch actions.
              </p>
            </Link>

            <Link
              to="/faculty/marks"
              className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 hover:border-indigo-500/40 transition-all group"
            >
              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-3 group-hover:scale-105 transition-transform">
                <Award className="w-5 h-5" />
              </div>
              <h4 className="text-sm font-bold text-white group-hover:text-indigo-300 transition-colors">Enter Subject Marks</h4>
              <p className="text-xs text-slate-400 mt-1">
                Record Internal Assessments (IA-1, IA-2), Lab Practical marks, Model Exams and University grades.
              </p>
            </Link>

            <Link
              to="/faculty/subjects"
              className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 hover:border-cyan-500/40 transition-all group"
            >
              <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 mb-3 group-hover:scale-105 transition-transform">
                <BookOpen className="w-5 h-5" />
              </div>
              <h4 className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors">My Subjects & Syllabus</h4>
              <p className="text-xs text-slate-400 mt-1">
                Explore assigned course syllabus, class credits, lecture modules, and student enrollment lists.
              </p>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InchargeDashboard;
