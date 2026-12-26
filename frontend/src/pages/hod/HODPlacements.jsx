import React, { useState, useEffect } from 'react';
import { Briefcase, Calendar, CheckCircle2, Award, GraduationCap } from 'lucide-react';
import StatCard from '../../components/StatCard';
import PlacementOverviewSection from '../../components/PlacementOverviewSection';
import { dashboardAPI, placementAPI } from '../../services/api';

const HODPlacements = () => {
  const [deptId, setDeptId] = useState('');
  const [drives, setDrives] = useState([]);
  const [overview, setOverview] = useState(null);

  useEffect(() => {
    dashboardAPI.getHODStats().then((res) => {
      if (res.data.success && res.data.department?._id) {
        const id = res.data.department._id;
        setDeptId(id);
        placementAPI.getOverview({ department: id }).then((oRes) => {
          if (oRes.data.success) setOverview(oRes.data);
        }).catch(() => {});
      }
    }).catch(() => {});

    placementAPI.getDrives().then((res) => {
      if (res.data.success) setDrives(res.data.data || []);
    }).catch(() => {});
  }, []);

  const deptStat = overview?.departmentStats?.[0] || {};
  const placedCount = deptStat.placedCount || 0;
  const placementRate = deptStat.placementRate || 0;
  const maxCtc = deptStat.maxPackage || 0;
  const avgCgpa = deptStat.avgCgpa || 0;

  return (
    <div className="space-y-6 animate-fade-in max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Department Placement Details & Company Statistics</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Authorized department placed students, company-wise recruitment breakdown, and placement analytics
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Placed Scholars" value={placedCount} subtitle={`${deptStat.totalStudents || 0} department students`} icon={CheckCircle2} color="emerald" />
        <StatCard title="Placement Rate" value={`${placementRate}%`} subtitle="Verified selected rate" icon={Briefcase} color="brand" />
        <StatCard title="Department Avg CGPA" value={`${avgCgpa || 0} / 10`} subtitle="Eligibility readiness" icon={GraduationCap} color="indigo" />
        <StatCard title="Highest Dept CTC" value={`${maxCtc || 0} LPA`} subtitle={`Avg: ${deptStat.avgPackage || 0} LPA`} icon={Award} color="amber" />
      </div>

      <PlacementOverviewSection lockedDepartment={deptId} waitForDepartment={true} />

      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4">
        <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
          <Briefcase className="w-5 h-5 text-brand-600" />
          Active & Upcoming Placement Drives
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {drives.map((d) => (
            <div key={d._id} className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-slate-900 text-sm">{d.company?.name || 'Company'}</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                  {d.salaryPackage} LPA
                </span>
              </div>
              <p className="text-xs font-semibold text-brand-600">{d.jobRole}</p>
              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                <span>Min CGPA: <strong>{d.eligibilityCriteria?.minCgpa}</strong></span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {new Date(d.driveDate).toLocaleDateString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default HODPlacements;
