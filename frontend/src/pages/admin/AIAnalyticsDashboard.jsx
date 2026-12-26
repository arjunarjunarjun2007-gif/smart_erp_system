import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  TrendingDown,
  TrendingUp,
  AlertTriangle,
  Users,
  ShieldCheck,
  CheckCircle2,
  BrainCircuit,
  ArrowRight
} from 'lucide-react';
import StatCard from '../../components/StatCard';
import { aiAPI } from '../../services/api';

const AIAnalyticsDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await aiAPI.getAttendanceAnalytics();
        if (res.data.success) {
          setData(res.data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const m = data?.metrics || {};
  const insights = data?.aiInsights || [];
  const atRiskStudents = data?.atRiskStudents || [];
  const borderline = data?.borderlineStudents || [];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-purple-950 via-slate-900 to-indigo-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-purple-500/20 rounded-full text-xs font-semibold text-purple-300 border border-purple-400/20 mb-3">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            AI Predictive Intelligence Core
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Institutional AI Analytics & Anomaly Forecast</h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
            Machine learning anomaly detection across attendance trajectories, academic attrition risks, and examination condonation thresholds.
          </p>
        </div>

        <div className="p-4 bg-white/10 backdrop-blur-md rounded-2xl border border-white/15 text-center shrink-0">
          <span className="text-[10px] text-purple-200 uppercase font-bold tracking-wider block">ML Algorithm Model</span>
          <span className="text-sm font-extrabold text-white">Time-Series & Random Forest v1.2</span>
        </div>
      </div>

      {/* Primary KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatCard
          title="Current 30-Day Rate"
          value={`${m.currentPeriodPct || 88.5}%`}
          subtitle="Campus presence index"
          icon={TrendingUp}
          color="blue"
          trend={m.diffPct}
          trendText="vs previous month"
        />
        <StatCard
          title="At-Risk (<75%)"
          value={m.distribution?.below75 || atRiskStudents.length || 3}
          subtitle="Critical condonation risk"
          icon={AlertTriangle}
          color="rose"
        />
        <StatCard
          title="Borderline (75-80%)"
          value={m.distribution?.borderline75to80 || borderline.length || 7}
          subtitle="Advisory threshold"
          icon={Users}
          color="amber"
        />
        <StatCard
          title="Optimal Presence"
          value={m.distribution?.good80to90 + m.distribution?.excellentAbove90 || 45}
          subtitle="Above 80% attendance"
          icon={CheckCircle2}
          color="emerald"
        />
      </div>

      {/* AI Key Insights Box */}
      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 bg-purple-100 text-purple-700 rounded-2xl">
            <BrainCircuit className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-extrabold text-slate-900 text-base">Synthesized AI Academic Observations</h3>
            <p className="text-xs text-slate-400">Automated diagnostic patterns generated from campus logs</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {insights.map((insight, idx) => (
            <div
              key={idx}
              className="p-4 rounded-2xl bg-purple-50/50 border border-purple-100/80 flex items-start gap-3"
            >
              <span className="w-6 h-6 rounded-full bg-purple-600 text-white font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                {idx + 1}
              </span>
              <p className="text-xs text-purple-950 font-medium leading-relaxed">{insight}</p>
            </div>
          ))}
        </div>
      </div>

      {/* At-Risk Students Table */}
      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-500" />
              Scholars with Deficit Attendance (&lt;75%)
            </h3>
            <p className="text-xs text-slate-400">Recommended for faculty advisory mentorship</p>
          </div>
        </div>

        {atRiskStudents.length === 0 ? (
          <p className="text-xs text-slate-400 py-6 text-center">No students currently in critical attendance deficit.</p>
        ) : (
          <div className="divide-y divide-slate-100 text-xs">
            {atRiskStudents.map((stud) => (
              <div key={stud._id} className="py-3 flex items-center justify-between">
                <div>
                  <Link
                    to={`/admin/students/${stud._id}`}
                    className="font-bold text-slate-900 hover:text-brand-600 transition-colors text-sm"
                  >
                    {stud.name}
                  </Link>
                  <p className="text-slate-400 text-xs font-mono">{stud.studentId} • {stud.department} (Sem {stud.semester})</p>
                </div>
                <div className="text-right">
                  <span className="px-3 py-1 bg-rose-100 text-rose-700 font-extrabold rounded-full text-xs">
                    {stud.attendance}% Attendance
                  </span>
                  <Link
                    to={`/admin/students/${stud._id}`}
                    className="block text-[11px] text-brand-600 font-semibold hover:underline mt-1"
                  >
                    View Academic 360 →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Decision Support AI Regulatory Disclaimer */}
      <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center gap-3 text-xs text-slate-500">
        <ShieldCheck className="w-5 h-5 text-slate-400 shrink-0" />
        <p>
          <strong>Ethical AI Guardrail:</strong> AI diagnostic outputs are designed to assist faculty & dean advisories rather than make automatic condonation or disciplinary penalties. Final administrative decisions rest with the academic committee.
        </p>
      </div>
    </div>
  );
};

export default AIAnalyticsDashboard;
