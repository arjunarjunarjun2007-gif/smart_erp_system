import React, { useState, useEffect } from 'react';
import { Award, TrendingUp, Briefcase, Sparkles, CheckCircle2 } from 'lucide-react';
import StatCard from '../../components/StatCard';
import { PlacementComparisonBar } from '../../components/ChartWidgets';
import PlacementOverviewSection from '../../components/PlacementOverviewSection';
import { dashboardAPI, placementAPI } from '../../services/api';

const PlacementAnalytics = () => {
  const [data, setData] = useState(null);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const [res, ovRes] = await Promise.all([
          dashboardAPI.getPlacementStats(),
          placementAPI.getOverview().catch(() => ({ data: { success: false } })),
        ]);
        if (res.data.success) setData(res.data.stats);
        if (ovRes.data?.success) setOverview(ovRes.data);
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

  const s = data || {};
  const deptPlacements = overview?.departmentStats || s.deptPlacements || [];
  const companyStats = overview?.companyStats || [];

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="bg-gradient-to-r from-amber-950 via-slate-900 to-indigo-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-500/20 rounded-full text-xs font-semibold text-amber-300 border border-amber-400/20 mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            AI Placement Intelligence
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Institutional Placement Analytics</h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
            Department-wise hiring distribution, department CGPA benchmarks, company-wise offers, and placed student telemetry.
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatCard
          title="Average CTC"
          value={`${s.avgPackage || 0} LPA`}
          subtitle="Campus wide benchmark"
          icon={TrendingUp}
          color="emerald"
        />
        <StatCard
          title="Highest Dream Offer"
          value={`${s.maxPackage || 0} LPA`}
          subtitle="Peak verified CTC"
          icon={Award}
          color="purple"
        />
        <StatCard
          title="Total Offers"
          value={s.selectedCount || 0}
          subtitle="Verified selections"
          icon={CheckCircle2}
          color="blue"
        />
        <StatCard
          title="Active Drives"
          value={s.totalDrives || 0}
          subtitle="Campus hiring cycles"
          icon={Briefcase}
          color="amber"
        />
      </div>

      {/* Visual Placement Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
          <h3 className="font-extrabold text-slate-900 text-base mb-1">Department-Wise Placed Students</h3>
          <p className="text-xs text-slate-400 mb-4">Selections secured per academic department</p>
          <PlacementComparisonBar
            items={deptPlacements}
            labelKey="code"
            valueKey="placedCount"
            datasetLabel="Placed Students"
            color="#4f46e5"
          />
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
          <h3 className="font-extrabold text-slate-900 text-base mb-1">Company-Wise Selection Volume</h3>
          <p className="text-xs text-slate-400 mb-4">Confirmed student offers per corporate recruiter</p>
          <PlacementComparisonBar
            items={companyStats}
            labelKey="name"
            valueKey="placedCount"
            datasetLabel="Selected Candidates"
            color="#10b981"
          />
        </div>
      </div>

      {/* Department & Company-Wise Placement Intelligence */}
      <PlacementOverviewSection />

      {/* Department Placed Distribution */}
      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-extrabold text-slate-900 text-base">Department-Wise Offer & CGPA Distribution</h3>
            <p className="text-xs text-slate-400">Verified job offers and average CGPA per department</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {deptPlacements.map((dp, idx) => (
            <div key={idx} className="p-5 rounded-2xl bg-slate-50 border border-slate-100 text-center">
              <span className="font-mono text-xs font-bold text-brand-600 block mb-1">{dp.code}</span>
              <h4 className="font-extrabold text-slate-900 text-sm mb-2 truncate">{dp.name}</h4>
              <strong className="text-2xl font-black text-emerald-600">{dp.placedCount}</strong>
              <span className="text-xs text-slate-400 block mt-0.5">Students Placed</span>
              {dp.avgCgpa !== undefined && (
                <span className="text-[11px] font-bold text-indigo-700 block mt-1">Avg CGPA: {dp.avgCgpa}</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PlacementAnalytics;
