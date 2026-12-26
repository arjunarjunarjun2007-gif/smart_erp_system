import React, { useState, useEffect } from 'react';
import { Building2, Users, Award, Briefcase, GraduationCap, Filter } from 'lucide-react';
import { placementAPI, departmentAPI } from '../services/api';
import { PlacementComparisonBar } from './ChartWidgets';

const PlacementOverviewSection = ({ lockedDepartment = '', waitForDepartment = false }) => {
  const [overview, setOverview] = useState({ departmentStats: [], companyStats: [], placedStudents: [] });
  const [departments, setDepartments] = useState([]);
  const [selectedDept, setSelectedDept] = useState(lockedDepartment);
  const [activeTab, setActiveTab] = useState('departments');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setSelectedDept(lockedDepartment || '');
  }, [lockedDepartment]);

  useEffect(() => {
    if (!lockedDepartment) {
      departmentAPI.getAll().then((res) => {
        if (res.data.success) setDepartments(res.data.data);
      }).catch(() => {});
    }
  }, [lockedDepartment]);

  useEffect(() => {
    if (waitForDepartment && !lockedDepartment) {
      return;
    }
    const fetchOverview = async () => {
      setLoading(true);
      try {
        const res = await placementAPI.getOverview({
          department: lockedDepartment || selectedDept || undefined
        });
        if (res.data.success) {
          setOverview({
            departmentStats: res.data.departmentStats || [],
            companyStats: res.data.companyStats || [],
            placedStudents: res.data.placedStudents || []
          });
        }
      } catch (err) {
        console.error('Failed to load placement overview:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchOverview();
  }, [lockedDepartment, selectedDept, waitForDepartment]);

  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-extrabold text-slate-900 text-base">
            Department-Wise & Company-Wise Placement Intelligence
          </h3>
          <p className="text-xs text-slate-500">
            Department CGPA benchmarks, placement statistics, and company-wise placed scholars
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!lockedDepartment && (
            <div className="flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
              >
                <option value="">All Departments</option>
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>{d.name} ({d.code})</option>
                ))}
              </select>
            </div>
          )}

          <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-bold">
            {[
              { id: 'departments', label: 'Dept Stats & CGPA' },
              { id: 'companies', label: 'Company-Wise' },
              { id: 'students', label: `Placed Students (${overview.placedStudents.length})` }
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  activeTab === t.id ? 'bg-white text-brand-700 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <div className="w-7 h-7 border-3 border-brand-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : activeTab === 'departments' ? (
        <div className="space-y-5">
          {overview.departmentStats.length > 0 && (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                Department-Wise Placed Students Comparison
              </p>
              <PlacementComparisonBar
                items={overview.departmentStats}
                labelKey="code"
                valueKey="placedCount"
                datasetLabel="Placed Students"
                color="#4f46e5"
              />
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {overview.departmentStats.map((d) => (
            <div key={d.departmentId} className="p-5 rounded-2xl bg-slate-50 border border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-full bg-brand-100 text-brand-700 font-mono text-[11px] font-bold">
                  {d.code}
                </span>
                <span className="text-xs font-extrabold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                  {d.placementRate}% Placed
                </span>
              </div>
              <h4 className="font-bold text-slate-900 text-sm">{d.name}</h4>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 bg-white rounded-xl border border-slate-100">
                  <span className="text-slate-400 block text-[10px]">Avg CGPA</span>
                  <strong className="text-slate-900 font-extrabold">{d.avgCgpa || '—'} / 10</strong>
                </div>
                <div className="p-2.5 bg-white rounded-xl border border-slate-100">
                  <span className="text-slate-400 block text-[10px]">Placed / Total</span>
                  <strong className="text-slate-900 font-extrabold">{d.placedCount} / {d.totalStudents}</strong>
                </div>
                <div className="p-2.5 bg-white rounded-xl border border-slate-100">
                  <span className="text-slate-400 block text-[10px]">Avg CTC</span>
                  <strong className="text-emerald-600 font-extrabold">{d.avgPackage ? `${d.avgPackage} LPA` : '—'}</strong>
                </div>
                <div className="p-2.5 bg-white rounded-xl border border-slate-100">
                  <span className="text-slate-400 block text-[10px]">Highest CTC</span>
                  <strong className="text-purple-600 font-extrabold">{d.maxPackage ? `${d.maxPackage} LPA` : '—'}</strong>
                </div>
              </div>
            </div>
          ))}
          {overview.departmentStats.length === 0 && (
            <p className="text-xs text-slate-400 col-span-full text-center py-6">No department placement statistics available.</p>
          )}
          </div>
        </div>
      ) : activeTab === 'companies' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {overview.companyStats.map((c) => (
            <div key={c.companyId} className="p-5 rounded-2xl bg-slate-50 border border-slate-100 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-brand-600" />
                    {c.name}
                  </h4>
                  <p className="text-[11px] text-slate-500">{c.industry} • {c.tier} • {c.totalDrives} drive(s)</p>
                </div>
                <span className="px-2.5 py-1 rounded-xl bg-emerald-100 text-emerald-700 text-xs font-extrabold">
                  {c.placedCount} Placed
                </span>
              </div>
              <div className="flex items-center gap-4 text-xs text-slate-600">
                <span>Avg Package: <strong className="text-slate-900">{c.avgPackage} LPA</strong></span>
                <span>Max Package: <strong className="text-emerald-700">{c.maxPackage} LPA</strong></span>
              </div>
              {c.placedStudents.length > 0 ? (
                <div className="space-y-1.5 pt-2 border-t border-slate-200/70">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Placed Scholars</p>
                  {c.placedStudents.map((st) => (
                    <div key={`${c.companyId}-${st._id}`} className="flex items-center justify-between text-xs bg-white px-3 py-2 rounded-xl border border-slate-100">
                      <div>
                        <span className="font-bold text-slate-800">{st.name}</span>
                        <span className="text-slate-400 font-mono ml-1.5 text-[11px]">({st.studentId})</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded text-[10px] font-bold">{st.departmentCode}</span>
                        <span className="text-slate-500 text-[11px]">CGPA {st.cgpa}</span>
                        <span className="font-extrabold text-emerald-600">{st.packageLpa} LPA</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-slate-400 italic">No selected candidates recorded yet for this filter.</p>
              )}
            </div>
          ))}
          {overview.companyStats.length === 0 && (
            <p className="text-xs text-slate-400 col-span-full text-center py-6">No company placement data available.</p>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] uppercase text-slate-400">
                <th className="py-2.5 px-3">Student</th>
                <th className="py-2.5 px-3">Department</th>
                <th className="py-2.5 px-3">CGPA</th>
                <th className="py-2.5 px-3">Company</th>
                <th className="py-2.5 px-3">Role</th>
                <th className="py-2.5 px-3">Package</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {overview.placedStudents.map((st, i) => (
                <tr key={`${st._id}-${i}`} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3">
                    <span className="font-bold text-slate-900">{st.name}</span>
                    <span className="block text-[10px] text-slate-400 font-mono">{st.studentId}</span>
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="font-semibold text-slate-800 block">{st.departmentName || 'Department'}</span>
                    <span className="px-2 py-0.5 bg-brand-50 text-brand-700 rounded font-bold text-[10px]">{st.departmentCode}</span>
                  </td>
                  <td className="py-2.5 px-3 font-bold text-slate-800">{st.cgpa}</td>
                  <td className="py-2.5 px-3 font-bold text-slate-900">{st.companyName}</td>
                  <td className="py-2.5 px-3 text-slate-600">{st.jobRole}</td>
                  <td className="py-2.5 px-3 font-extrabold text-emerald-600">{st.packageLpa} LPA</td>
                </tr>
              ))}
              {overview.placedStudents.length === 0 && (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-slate-400">No placed students recorded for this filter.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default PlacementOverviewSection;
