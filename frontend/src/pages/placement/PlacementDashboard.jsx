import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Users,
  Award,
  TrendingUp,
  Building2,
  CheckCircle2,
  Plus,
  ArrowRight,
  Bot,
  Sparkles,
  Send,
  Lightbulb
} from 'lucide-react';
import StatCard from '../../components/StatCard';
import AnnouncementFeedBanner from '../../components/AnnouncementFeedBanner';
import { dashboardAPI, chatbotAPI } from '../../services/api';

const PlacementDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [aiInsights, setAiInsights] = useState(null);
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiReply, setAiReply] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    const fetchPlacementStats = async () => {
      try {
        const [res, insRes] = await Promise.all([
          dashboardAPI.getPlacementStats(),
          chatbotAPI.getInsights().catch(() => ({ data: { success: false } }))
        ]);
        if (res.data.success) setData(res.data.stats);
        if (insRes.data?.success) setAiInsights(insRes.data.data);
      } catch (err) {
        console.error('Failed to load placement stats:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchPlacementStats();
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
      setAiReply('Unable to generate AI placement guidance right now.');
    } finally {
      setAiLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const s = data || {};
  const activeDrives = s.activeDrives || [];
  const statusCounts = s.applicationStatusCounts || [];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-amber-950 via-slate-900 to-indigo-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 rounded-full text-xs font-semibold text-amber-300 border border-white/10 mb-3">
            <Award className="w-3.5 h-3.5" />
            Corporate Relations & Placement Cell
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Campus Recruitment Command Hub</h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
            Manage company drives, candidate eligibility filters, interview rounds, and campus placement analytics.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/placement/drives"
            className="px-4 py-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold shadow-md shadow-amber-600/30 flex items-center gap-1.5 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Create Drive</span>
          </Link>
          <Link
            to="/placement/companies"
            className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all"
          >
            <Building2 className="w-4 h-4" />
            <span>Companies</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatCard
          title="Total Drives"
          value={s.totalDrives || 0}
          subtitle={`${s.upcomingDrives || 0} upcoming`}
          icon={Briefcase}
          color="amber"
        />
        <StatCard
          title="Candidate Applications"
          value={s.totalApplications || 0}
          subtitle="Processed across drives"
          icon={Users}
          color="blue"
        />
        <StatCard
          title="Placed Scholars"
          value={s.selectedCount || 0}
          subtitle="Full-time offers confirmed"
          icon={CheckCircle2}
          color="emerald"
        />
        <StatCard
          title="Average Package"
          value={`${s.avgPackage || 0} LPA`}
          subtitle={`Highest offer: ${s.maxPackage || 0} LPA`}
          icon={TrendingUp}
          color="purple"
        />
      </div>

      {/* AI Placement Assistant Panel */}
      <div className="bg-gradient-to-br from-slate-900 via-amber-950/90 to-indigo-950 rounded-3xl p-6 text-white shadow-lg border border-amber-500/20 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500/20 border border-amber-400/30 rounded-2xl">
              <Bot className="w-6 h-6 text-amber-300" />
            </div>
            <div>
              <h3 className="font-extrabold text-base flex items-center gap-2">
                AI Placement Officer Assistant
                <Sparkles className="w-4 h-4 text-amber-300" />
              </h3>
              <p className="text-xs text-slate-300">
                {aiInsights?.summary || 'AI resume guidance, interview prep frameworks, aptitude training plans & cohort eligibility'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <Link
              to="/placement/records"
              className="px-3.5 py-2 bg-white/10 hover:bg-white/20 border border-white/15 rounded-xl text-xs font-bold"
            >
              Placed Records
            </Link>
            <Link
              to="/placement/ai-assistant"
              className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-extrabold flex items-center gap-1"
            >
              <span>Full AI Copilot</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {aiInsights?.insights?.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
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
            'Give me AI resume guidance guidelines for students',
            'How should students prepare for technical and HR interviews?',
            'Provide an aptitude preparation plan',
            'What skill development roadmap is recommended?'
          ]).map((p, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleAskAI(p)}
              className="px-3 py-1.5 rounded-full bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/30 text-[11px] font-semibold text-amber-100 transition-colors"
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
            placeholder="Ask AI for resume checklists, interview prep, aptitude plan, skills roadmap, or cohort analytics..."
            className="flex-1 px-4 py-2.5 bg-white/10 border border-white/15 rounded-2xl text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-400"
          />
          <button
            type="submit"
            disabled={aiLoading || !aiQuestion.trim()}
            className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 rounded-2xl text-xs font-extrabold flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{aiLoading ? 'Generating...' : 'Ask AI'}</span>
          </button>
        </form>

        {aiReply && (
          <div className="p-4 rounded-2xl bg-slate-950/70 border border-amber-500/30 text-xs text-slate-100 whitespace-pre-wrap leading-relaxed">
            {aiReply}
          </div>
        )}
      </div>

      {/* Active Placement Drives */}
      <AnnouncementFeedBanner title="Placement Cell & Institutional Notices" />

      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="font-extrabold text-slate-900 text-base">Active On-Campus Recruitment Drives</h3>
            <p className="text-xs text-slate-400">Manage schedules, eligibility, and applicant rosters</p>
          </div>
          <Link to="/placement/drives" className="text-xs text-brand-600 font-bold hover:underline">
            All Drives →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeDrives.map((d) => (
            <div
              key={d._id}
              className="p-5 rounded-2xl bg-slate-50 border border-slate-100 hover:border-amber-200 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${d.status === 'Ongoing' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                    {d.status}
                  </span>
                  <span className="text-xs font-bold text-slate-500">{d.company?.tier || 'Tier 1'}</span>
                </div>
                <h4 className="font-bold text-slate-900 text-sm mb-0.5">{d.company?.name}</h4>
                <p className="text-xs text-slate-500 mb-3">{d.jobRole}</p>

                <div className="space-y-1 text-xs text-slate-600 py-2 border-t border-slate-200/60">
                  <div className="flex items-center justify-between">
                    <span>Package:</span>
                    <strong className="text-emerald-600 font-extrabold">{d.salaryPackage} LPA</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Min CGPA:</span>
                    <span>{d.eligibilityCriteria?.minCgpa} CGPA</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Drive Date:</span>
                    <span>{new Date(d.driveDate).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between text-xs">
                <span className="text-slate-400 font-medium">{d.totalApplicants || 0} applied</span>
                <Link
                  to={`/placement/candidates?driveId=${d._id}`}
                  className="font-bold text-amber-600 hover:text-amber-700 flex items-center gap-1"
                >
                  <span>Candidates</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PlacementDashboard;
