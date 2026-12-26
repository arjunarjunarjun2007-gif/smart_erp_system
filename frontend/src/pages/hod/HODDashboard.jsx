import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Users,
  GraduationCap,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  BookOpen,
  ArrowRight,
  TrendingUp,
  Bus,
  Home,
  ShieldCheck,
  Mail,
  Phone,
  Bot,
  Send,
  Lightbulb
} from 'lucide-react';
import StatCard from '../../components/StatCard';
import AnnouncementFeedBanner from '../../components/AnnouncementFeedBanner';
import { dashboardAPI, chatbotAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const HODDashboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [aiInsights, setAiInsights] = useState(null);
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiReply, setAiReply] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    const fetchHODData = async () => {
      try {
        const [res, insRes] = await Promise.all([
          dashboardAPI.getHODStats(),
          chatbotAPI.getInsights().catch(() => ({ data: { success: false } }))
        ]);
        if (res.data.success) {
          setData(res.data);
        }
        if (insRes.data?.success) {
          setAiInsights(insRes.data.data);
        }
      } catch (err) {
        console.error('Failed to load HOD dashboard:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchHODData();
  }, []);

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
      setAiReply('Unable to fetch department AI insight right now.');
    } finally {
      setAiLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const dept = data?.department || {};
  const stats = data?.stats || {};
  const facultyList = stats.facultyList || [];
  const atRiskStudents = stats.atRiskStudents || [];
  const quota = stats.quotaBreakdown || { GQ: 0, MQ: 0, '7.5': 0 };
  const accommodation = stats.accommodationBreakdown || { dayScholars: 0, hostellers: 0 };

  return (
    <div className="space-y-8 animate-fade-in max-w-7xl mx-auto">
      {/* HOD Header Banner */}
      <div className="bg-gradient-to-r from-navy-950 via-slate-900 to-indigo-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="relative z-10 space-y-2">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 rounded-full text-xs font-bold">
              <Building2 className="w-3.5 h-3.5 text-indigo-300" />
              Departmental Command Center
            </span>
            <span className="px-2.5 py-0.5 bg-white/10 text-brand-300 rounded-full text-xs font-mono font-bold">
              {dept.code || 'CSE'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Department of {dept.name || 'Computer Science & Engineering'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300">
            Welcome, <strong>{user?.name || 'Head of Department'}</strong> • Departmental oversight of Faculty, Students, Attendance & AI Performance
          </p>
        </div>

        <div className="flex items-center gap-2.5 relative z-10 shrink-0 self-start md:self-auto flex-wrap">
          <Link
            to="/hod/profile"
            className="px-4 py-2.5 bg-indigo-600/60 hover:bg-indigo-600 border border-indigo-500/40 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all min-h-[40px]"
          >
            <ShieldCheck className="w-4 h-4 text-indigo-300" />
            <span>HOD Profile</span>
          </Link>
          <Link
            to="/hod/students"
            className="px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold rounded-xl shadow-md flex items-center gap-1.5 transition-all min-h-[40px]"
          >
            <Users className="w-4 h-4" />
            <span>Students ({stats.totalStudents || 0})</span>
          </Link>
          <Link
            to="/hod/faculty"
            className="px-4 py-2.5 bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all min-h-[40px]"
          >
            <GraduationCap className="w-4 h-4" />
            <span>Faculty ({stats.totalFaculty || 0})</span>
          </Link>
          <Link
            to="/hod/timetable"
            className="px-4 py-2.5 bg-emerald-600/80 hover:bg-emerald-600 text-white text-xs font-bold rounded-xl shadow-md flex items-center gap-1.5 transition-all min-h-[40px]"
          >
            <Calendar className="w-4 h-4" />
            <span>Timetable</span>
          </Link>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatCard
          title="Department Students"
          value={stats.totalStudents || 0}
          subtitle="Enrolled active scholars"
          icon={Users}
          color="blue"
        />
        <StatCard
          title="Department Faculty"
          value={stats.totalFaculty || 0}
          subtitle="Professors & Lecturers"
          icon={GraduationCap}
          color="purple"
        />
        <StatCard
          title="Average Attendance"
          value={`${stats.avgAttendance || 88.5}%`}
          subtitle="Department aggregate"
          icon={TrendingUp}
          color="emerald"
        />
        <StatCard
          title="Average CGPA"
          value={`${stats.avgCgpa || 8.25} / 10`}
          subtitle="Academic benchmark"
          icon={CheckCircle2}
          color="amber"
        />
      </div>

      {/* AI Department Academic Assistant & Summary */}
      <AnnouncementFeedBanner title="Department & Campus Announcements" />

      <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-brand-950 rounded-3xl p-6 text-white shadow-lg border border-indigo-800/40 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-500/20 border border-indigo-400/30 rounded-2xl">
              <Bot className="w-6 h-6 text-indigo-300" />
            </div>
            <div>
              <h3 className="font-extrabold text-base flex items-center gap-2">
                AI Department Academic Assistant & Insights
                <Sparkles className="w-4 h-4 text-amber-300" />
              </h3>
              <p className="text-xs text-slate-300">
                {aiInsights?.summary || `Live authorized performance summary for ${dept.name || 'your department'}`}
              </p>
            </div>
          </div>
          <Link
            to="/hod/ai-assistant"
            className="px-3.5 py-2 bg-white/10 hover:bg-white/20 border border-white/15 rounded-xl text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto"
          >
            <span>Open Full AI Assistant</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {aiInsights?.insights?.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {aiInsights.insights.map((ins, i) => (
              <div key={i} className="p-3 rounded-2xl bg-white/10 border border-white/10 text-xs text-slate-100 flex items-start gap-2">
                <Lightbulb className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                <span>{ins}</span>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {(aiInsights?.suggestedPrompts || [
            'Generate department performance summary',
            'Show department low attendance insights',
            'How is department placement performance?',
            'What is department pending fee status?'
          ]).map((p, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleAskAI(p)}
              className="px-3 py-1.5 rounded-full bg-indigo-500/20 hover:bg-indigo-500/40 border border-indigo-400/30 text-[11px] font-semibold text-indigo-100 transition-colors"
            >
              {p}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => { e.preventDefault(); handleAskAI(); }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={aiQuestion}
            onChange={(e) => setAiQuestion(e.target.value)}
            placeholder="Ask AI about authorized department CGPA, low attendance students, fees, or placements..."
            className="flex-1 px-4 py-2.5 bg-white/10 border border-white/15 rounded-2xl text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-indigo-400"
          />
          <button
            type="submit"
            disabled={aiLoading || !aiQuestion.trim()}
            className="px-4 py-2.5 bg-indigo-500 hover:bg-indigo-400 disabled:opacity-40 text-white rounded-2xl text-xs font-bold flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{aiLoading ? 'Analyzing...' : 'Ask AI'}</span>
          </button>
        </form>

        {aiReply && (
          <div className="p-4 rounded-2xl bg-slate-950/70 border border-indigo-500/30 text-xs text-slate-100 whitespace-pre-wrap leading-relaxed">
            {aiReply}
          </div>
        )}
      </div>

      {/* Quota & Accommodation Overview Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Admission Quotas in Department */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-slate-900 text-sm">Department Admission Quota Distribution</h3>
            <span className="text-xs text-slate-400 font-medium">Total: {stats.totalStudents || 0}</span>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="p-3.5 rounded-2xl bg-blue-50/80 border border-blue-100 text-center">
              <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider block">Govt Quota (GQ)</span>
              <span className="text-xl font-extrabold text-blue-900 mt-1 block">{quota.GQ || 0}</span>
              <span className="text-[10px] text-blue-600 font-medium">Subsidized Rate</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-purple-50/80 border border-purple-100 text-center">
              <span className="text-[10px] font-bold text-purple-700 uppercase tracking-wider block">Management (MQ)</span>
              <span className="text-xl font-extrabold text-purple-900 mt-1 block">{quota.MQ || 0}</span>
              <span className="text-[10px] text-purple-600 font-medium">Standard Rate</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-emerald-50/80 border border-emerald-200 text-center">
              <span className="text-[10px] font-extrabold text-emerald-800 uppercase tracking-wider block">✨ 7.5 Reservation</span>
              <span className="text-xl font-black text-emerald-900 mt-1 block">{quota['7.5'] || 0}</span>
              <span className="text-[10px] text-emerald-700 font-bold">100% Free (₹0)</span>
            </div>
          </div>
        </div>

        {/* Accommodation in Department */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-slate-900 text-sm">Accommodation Classification</h3>
            <span className="text-xs text-slate-400 font-medium">Campus Logistics</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Bus className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block">Day Scholars</span>
                <span className="text-xl font-extrabold text-amber-900">{accommodation.dayScholars || 0} Students</span>
                <span className="block text-[10px] text-amber-700">Tuition + Bus + Placement + Exam</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-cyan-50/80 border border-cyan-200 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-cyan-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Home className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-cyan-800 uppercase tracking-wider block">Hostellers</span>
                <span className="text-xl font-extrabold text-cyan-900">{accommodation.hostellers || 0} Students</span>
                <span className="block text-[10px] text-cyan-700">Tuition + Hostel + Placement + Exam</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Two Column Section: Department Faculty & At-Risk Students */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Department Faculty Members */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">Department Faculty Members</h3>
              <p className="text-xs text-slate-400">Teaching workload and course allocations</p>
            </div>
            <Link to="/hod/faculty" className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center gap-1">
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-3">
            {facultyList.map((f) => (
              <div
                key={f._id}
                className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                    {f.name?.[0] || 'F'}
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-sm text-slate-900 truncate">{f.name}</h4>
                    <p className="text-xs text-slate-500 truncate">{f.designation} • {f.qualification}</p>
                    <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                      {f.assignedSubjects?.map((sub) => (
                        <span key={sub._id} className="px-1.5 py-0.2 bg-white border border-slate-200 rounded text-[9px] font-mono text-slate-600">
                          {sub.code}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-700">
                    {f.assignedSubjects?.length || 0} Courses
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* At-Risk Students Alert List */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-500" />
                <span>At-Risk Department Scholars</span>
              </h3>
              <p className="text-xs text-slate-400">Attendance &lt;75% or active academic arrears requiring intervention</p>
            </div>
            <Link to="/hod/students" className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center gap-1">
              <span>View Roster</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {atRiskStudents.length === 0 ? (
            <div className="p-8 text-center bg-emerald-50/50 rounded-2xl border border-emerald-100">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              <h4 className="font-bold text-xs text-emerald-900">All Department Students On Track</h4>
              <p className="text-[11px] text-emerald-700 mt-0.5">No students below 75% attendance or with backlogs.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {atRiskStudents.map((s) => (
                <div
                  key={s._id}
                  className="p-4 rounded-2xl bg-rose-50/60 border border-rose-100 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-sm text-slate-900">{s.name}</h4>
                      <span className="text-[11px] text-slate-400 font-mono">({s.studentId})</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Year {s.year} • Sem {s.semester} ({s.section}) • {s.residenceType}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 text-right">
                    <div>
                      <span className="px-2 py-0.5 rounded text-xs font-black bg-rose-100 text-rose-700 block">
                        {s.overallAttendance}% Att
                      </span>
                      {s.arrears > 0 && (
                        <span className="block text-[10px] text-rose-600 font-bold mt-0.5">
                          {s.arrears} Arrear(s)
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default HODDashboard;
