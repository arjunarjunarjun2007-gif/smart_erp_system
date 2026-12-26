import React, { useState } from 'react';
import { Sparkles, TrendingUp, CheckCircle, AlertCircle, RefreshCw, BookOpen, ShieldCheck } from 'lucide-react';
import { aiAPI } from '../services/api';

const categoryBadges = {
  Excellent: { bg: 'bg-emerald-500 text-white', ring: 'border-emerald-200 bg-emerald-50 text-emerald-800' },
  Good: { bg: 'bg-blue-500 text-white', ring: 'border-blue-200 bg-blue-50 text-blue-800' },
  Average: { bg: 'bg-amber-500 text-white', ring: 'border-amber-200 bg-amber-50 text-amber-800' },
  'Needs Improvement': { bg: 'bg-rose-500 text-white', ring: 'border-rose-200 bg-rose-50 text-rose-800' },
};

const PerformancePredictionCard = ({ studentId, initialData }) => {
  const [prediction, setPrediction] = useState(initialData || null);
  const [loading, setLoading] = useState(false);

  const fetchPrediction = async () => {
    if (!studentId) return;
    setLoading(true);
    try {
      const res = await aiAPI.predictPerformance(studentId);
      if (res.data.success) {
        setPrediction(res.data.data.result);
      }
    } catch (err) {
      console.error('Failed to run AI prediction:', err);
    } finally {
      setLoading(false);
    }
  };

  const pred = prediction || {
    predictedCategory: 'Good',
    score: 82,
    confidenceScore: 0.88,
    riskLevel: 'Low',
    summary: 'Projected to maintain solid academic standing in upcoming semester examinations.',
    strongAreas: ['Design & Analysis of Algorithms', 'Database Systems'],
    improvementAreas: ['Operating Systems (Theory Revision)', 'Tutorial Submissions'],
    recommendations: [
      'Maintain 85%+ attendance across all theory lectures.',
      'Solve previous 5-year question papers for Operating Systems.',
      'Participate in department coding contest next weekend.'
    ]
  };

  const badgeTheme = categoryBadges[pred.predictedCategory] || categoryBadges.Good;

  return (
    <div className="bg-gradient-to-br from-white to-slate-50 rounded-3xl p-6 border border-slate-200/80 shadow-sm relative overflow-hidden">
      {/* Glow highlight */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-brand-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-5">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-brand-600 text-white rounded-2xl shadow-md shadow-brand-600/20">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-slate-900 text-lg">AI Performance Predictor</h3>
              <span className="px-2 py-0.5 bg-brand-50 text-brand-700 border border-brand-200 rounded-md text-[10px] font-bold uppercase tracking-wider">
                ML Model v1.2
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">Continuous assessment & attendance trend analysis</p>
          </div>
        </div>

        <button
          onClick={fetchPrediction}
          disabled={loading}
          className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-all disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{loading ? 'Analyzing...' : 'Re-evaluate'}</span>
        </button>
      </div>

      {/* Result Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className={`p-4 rounded-2xl border ${badgeTheme.ring}`}>
          <span className="text-[11px] font-bold uppercase tracking-wider opacity-80">Predicted Category</span>
          <h4 className="text-xl font-extrabold mt-1">{pred.predictedCategory}</h4>
          <p className="text-[11px] mt-1 opacity-90">Confidence: {(pred.confidenceScore * 100).toFixed(0)}%</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/70 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Academic Score Index</span>
          <div className="flex items-baseline gap-1 mt-1">
            <h4 className="text-2xl font-extrabold text-slate-900">{pred.score}</h4>
            <span className="text-xs text-slate-400 font-medium">/ 100</span>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full mt-2 overflow-hidden">
            <div className="bg-brand-500 h-full rounded-full" style={{ width: `${pred.score}%` }}></div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/70 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Academic Risk Level</span>
          <div className="flex items-center gap-2 mt-1">
            <span className={`w-2.5 h-2.5 rounded-full ${pred.riskLevel === 'Low' ? 'bg-emerald-500' : pred.riskLevel === 'Moderate' ? 'bg-amber-500' : 'bg-rose-500'}`}></span>
            <h4 className="text-lg font-bold text-slate-800">{pred.riskLevel} Risk</h4>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Attendance & backlog impact</p>
        </div>
      </div>

      {/* Breakdown Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs mb-5">
        {/* Strong Areas */}
        <div className="p-4 bg-emerald-50/50 border border-emerald-100 rounded-2xl">
          <h5 className="font-bold text-emerald-900 flex items-center gap-1.5 mb-2 text-xs">
            <CheckCircle className="w-4 h-4 text-emerald-600" />
            Strong Subjects & Competencies
          </h5>
          <ul className="space-y-1 text-emerald-800">
            {pred.strongAreas?.map((item, idx) => (
              <li key={idx} className="flex items-center gap-1.5">
                <span className="w-1 h-1 bg-emerald-500 rounded-full"></span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        {/* Areas Needing Attention */}
        <div className="p-4 bg-amber-50/50 border border-amber-100 rounded-2xl">
          <h5 className="font-bold text-amber-900 flex items-center gap-1.5 mb-2 text-xs">
            <AlertCircle className="w-4 h-4 text-amber-600" />
            Areas Requiring Focus
          </h5>
          <ul className="space-y-1 text-amber-800">
            {pred.improvementAreas?.map((item, idx) => (
              <li key={idx} className="flex items-center gap-1.5">
                <span className="w-1 h-1 bg-amber-500 rounded-full"></span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Actionable Recommendations */}
      <div className="p-4 bg-brand-50/40 border border-brand-100 rounded-2xl text-xs mb-4">
        <h5 className="font-bold text-brand-900 flex items-center gap-1.5 mb-2">
          <BookOpen className="w-4 h-4 text-brand-600" />
          Recommended Action Roadmap
        </h5>
        <div className="space-y-1.5 text-brand-950">
          {pred.recommendations?.map((rec, idx) => (
            <p key={idx} className="flex items-start gap-2">
              <span className="font-bold text-brand-600 shrink-0">{idx + 1}.</span>
              <span>{rec}</span>
            </p>
          ))}
        </div>
      </div>

      {/* Mandatory Regulatory AI Disclaimer */}
      <div className="flex items-center gap-2 text-[11px] text-slate-400 border-t border-slate-100 pt-3">
        <ShieldCheck className="w-4 h-4 text-slate-400 shrink-0" />
        <p><strong>Note:</strong> Predictions are AI-generated statistical estimates for academic counseling, not guaranteed outcomes.</p>
      </div>
    </div>
  );
};

export default PerformancePredictionCard;
