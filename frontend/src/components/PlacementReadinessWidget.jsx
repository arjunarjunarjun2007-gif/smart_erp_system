import React, { useState } from 'react';
import { Briefcase, Target, Award, CheckCircle2, ChevronRight, RefreshCw, ShieldAlert } from 'lucide-react';
import { aiAPI } from '../services/api';

const readinessBadges = {
  'High readiness': { bg: 'bg-emerald-500 text-white', border: 'border-emerald-200 bg-emerald-50/70 text-emerald-800' },
  'Moderate readiness': { bg: 'bg-indigo-500 text-white', border: 'border-indigo-200 bg-indigo-50/70 text-indigo-800' },
  'Needs preparation': { bg: 'bg-amber-500 text-white', border: 'border-amber-200 bg-amber-50/70 text-amber-800' },
};

const PlacementReadinessWidget = ({ studentId, initialData }) => {
  const [prediction, setPrediction] = useState(initialData || null);
  const [loading, setLoading] = useState(false);

  const fetchReadiness = async () => {
    if (!studentId) return;
    setLoading(true);
    try {
      const res = await aiAPI.predictPlacement(studentId);
      if (res.data.success) {
        setPrediction(res.data.data.result);
      }
    } catch (err) {
      console.error('Failed to run placement prediction:', err);
    } finally {
      setLoading(false);
    }
  };

  const pred = prediction || {
    predictedCategory: 'Moderate readiness',
    score: 76,
    confidenceScore: 0.89,
    summary: 'Strong academic fundamentals with potential for Tier-1/Tier-2 product roles after completing 1 cloud certification.',
    strongAreas: ['Solid Academic Foundation (CGPA 8.75)', '3 Completed Full-Stack Projects', 'Effective Communication Skills'],
    improvementAreas: ['Timed Quantitative Aptitude Speed', 'Cloud Deployment & CI/CD Pipelines'],
    recommendations: [
      'Take 2 timed quantitative aptitude mock tests weekly.',
      'Deploy full-stack projects to AWS/Vercel with CI/CD GitHub Actions.',
      'Prepare system design fundamentals (caching, load balancing, databases).'
    ]
  };

  const badgeTheme = readinessBadges[pred.predictedCategory] || readinessBadges['Moderate readiness'];

  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm relative overflow-hidden">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-5">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-indigo-600 text-white rounded-2xl shadow-md shadow-indigo-600/20">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-slate-900 text-lg">AI Placement Readiness Index</h3>
              <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-md text-[10px] font-bold uppercase tracking-wider">
                Employability AI
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">Multi-factor corporate hiring benchmark analysis</p>
          </div>
        </div>

        <button
          onClick={fetchReadiness}
          disabled={loading}
          className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-all disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{loading ? 'Evaluating...' : 'Recalculate'}</span>
        </button>
      </div>

      {/* Main Readiness Gauge Bar */}
      <div className={`p-5 rounded-2xl border ${badgeTheme.border} mb-6`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider opacity-80">Readiness Category</span>
            <h4 className="text-2xl font-extrabold mt-0.5">{pred.predictedCategory}</h4>
          </div>
          <div className="text-left sm:text-right">
            <span className="text-3xl font-black">{pred.score}%</span>
            <span className="text-xs block opacity-80">Readiness Score</span>
          </div>
        </div>

        <div className="w-full bg-black/10 h-2 rounded-full mt-4 overflow-hidden">
          <div className="bg-indigo-600 h-full rounded-full transition-all duration-500" style={{ width: `${pred.score}%` }}></div>
        </div>
      </div>

      {/* Skill Strengths & Gap Insights */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs mb-5">
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
          <h5 className="font-bold text-slate-800 flex items-center gap-1.5 mb-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Profile Highlights
          </h5>
          <ul className="space-y-1.5 text-slate-600">
            {pred.strongAreas?.map((item, idx) => (
              <li key={idx} className="flex items-start gap-1.5">
                <span className="text-emerald-500 font-bold">✓</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
          <h5 className="font-bold text-slate-800 flex items-center gap-1.5 mb-2">
            <Target className="w-4 h-4 text-amber-600" />
            Preparation Roadmap
          </h5>
          <ul className="space-y-1.5 text-slate-600">
            {pred.recommendations?.map((item, idx) => (
              <li key={idx} className="flex items-start gap-1.5">
                <span className="text-indigo-600 font-bold">→</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="flex items-center gap-2 text-[11px] text-slate-400 border-t border-slate-100 pt-3">
        <ShieldAlert className="w-4 h-4 text-slate-400 shrink-0" />
        <p><strong>Disclaimer:</strong> Readiness score is an AI-assisted preparation estimate and does not represent a guarantee of employment.</p>
      </div>
    </div>
  );
};

export default PlacementReadinessWidget;
