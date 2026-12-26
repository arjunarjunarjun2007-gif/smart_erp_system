import React, { useState, useEffect } from 'react';
import { Award, Filter, Search, CheckCircle2, Briefcase, Building2, FileSpreadsheet } from 'lucide-react';
import StatCard from '../../components/StatCard';
import { placementAPI, departmentAPI, companyAPI } from '../../services/api';

const STATUS_OPTIONS = [
  'Selected',
  'Shortlisted',
  'Aptitude Test',
  'Technical Interview',
  'HR Interview',
  'Applied',
  'Rejected',
];

const PlacementRecords = () => {
  const [records, setRecords] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedDept, setSelectedDept] = useState('');
  const [selectedCompany, setSelectedCompany] = useState('');
  const [academicYear, setAcademicYear] = useState('');
  const [statusFilter, setStatusFilter] = useState('Selected');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    Promise.all([departmentAPI.getAll(), companyAPI.getAll()])
      .then(([dRes, cRes]) => {
        if (dRes.data.success) setDepartments(dRes.data.data || []);
        if (cRes.data.success) setCompanies(cRes.data.data || []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const fetchRecords = async () => {
      setLoading(true);
      try {
        const res = await placementAPI.getRecords({
          department: selectedDept || undefined,
          company: selectedCompany || undefined,
          academicYear: academicYear || undefined,
          status: statusFilter || undefined,
          search: searchTerm || undefined,
        });
        if (res.data.success) setRecords(res.data.data || []);
      } catch (err) {
        console.error('Failed to load placement records:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchRecords();
  }, [selectedDept, selectedCompany, academicYear, statusFilter, searchTerm]);

  const getStuName = (r) => r.studentName || r.student?.name || 'Student';
  const getStuId = (r) => r.studentId || r.student?.studentId || '';
  const getDeptName = (r) => r.departmentName || r.student?.departmentName || 'Department';
  const getDeptCode = (r) => r.departmentCode || r.student?.departmentCode || 'DEPT';
  const getCgpa = (r) => Number(r.cgpa ?? r.student?.cgpa ?? 0);
  const getCompanyName = (r) => r.companyName || r.company?.name || 'Company';
  const getCompanyTier = (r) => r.companyTier || r.company?.tier || '';
  const getJobRole = (r) => r.jobRole || r.drive?.jobRole || '—';
  const getCtc = (r) => Number(r.packageLpa ?? r.drive?.salaryPackage ?? 0);

  const handleExportCsv = () => {
    const headers = ['Student ID', 'Student Name', 'Department Name', 'Department Code', 'CGPA', 'Placed Company', 'Job Role', 'CTC (LPA)', 'Academic Year', 'Status'];
    const rows = records.map((r) => [
      getStuId(r),
      getStuName(r),
      getDeptName(r),
      getDeptCode(r),
      getCgpa(r).toFixed(2),
      getCompanyName(r),
      getJobRole(r),
      getCtc(r),
      r.academicYear || '2025-2026',
      r.status || '',
    ]);
    const csv = [headers.join(','), ...rows.map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'placement_records.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const uniqueCompanies = new Set(records.map((r) => r.companyId || r.company?._id || getCompanyName(r)).filter(Boolean)).size;
  const maxPkg = records.length > 0 ? Math.max(...records.map((r) => getCtc(r))) : 0;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Placed Students & Placement Records</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Student name, department name, CGPA, placed company name, job role & CTC details
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs self-start sm:self-auto"
        >
          <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
          <span>Export Records CSV</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard title="Matching Records" value={records.length} subtitle={`Status: ${statusFilter || 'All'}`} icon={CheckCircle2} color="emerald" />
        <StatCard title="Placed Companies" value={uniqueCompanies} subtitle="Represented in results" icon={Building2} color="brand" />
        <StatCard title="Peak CTC Package" value={`${maxPkg} LPA`} subtitle="Highest package in view" icon={Award} color="amber" />
      </div>

      {/* Filters */}
      <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-xs flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search student, department, company, or role..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d._id} value={d._id}>{d.name} ({d.code})</option>
            ))}
          </select>

          <select
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
          >
            <option value="">All Academic Years</option>
            <option value="2025-2026">2025-2026</option>
            <option value="2024-2025">2024-2025</option>
            <option value="2023-2024">2023-2024</option>
          </select>

          <select
            value={selectedCompany}
            onChange={(e) => setSelectedCompany(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
          >
            <option value="">All Companies</option>
            {companies.map((c) => (
              <option key={c._id} value={c._id}>{c.name}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-brand-700"
          >
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm overflow-x-auto">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] uppercase text-slate-400">
                <th className="py-3 px-3">Student Name</th>
                <th className="py-3 px-3">Department Name</th>
                <th className="py-3 px-3">CGPA</th>
                <th className="py-3 px-3">Company Name</th>
                <th className="py-3 px-3">Job Role</th>
                <th className="py-3 px-3">CTC (LPA)</th>
                <th className="py-3 px-3">Year & Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {records.map((r) => (
                <tr key={r._id} className="hover:bg-slate-50">
                  <td className="py-3 px-3">
                    <span className="font-bold text-slate-900">{getStuName(r)}</span>
                    <span className="block text-[10px] font-mono text-slate-400">{getStuId(r)}</span>
                  </td>
                  <td className="py-3 px-3">
                    <span className="font-semibold text-slate-800 block">{getDeptName(r)}</span>
                    <span className="inline-block mt-0.5 px-2 py-0.5 rounded bg-brand-50 text-brand-700 font-bold text-[10px]">
                      {getDeptCode(r)}
                    </span>
                  </td>
                  <td className="py-3 px-3 font-extrabold text-slate-900">{getCgpa(r).toFixed(2)}</td>
                  <td className="py-3 px-3">
                    <span className="font-bold text-slate-900 block">{getCompanyName(r)}</span>
                    {getCompanyTier(r) && (
                      <span className="text-[10px] text-slate-400">{getCompanyTier(r)}</span>
                    )}
                  </td>
                  <td className="py-3 px-3 font-semibold text-slate-700">{getJobRole(r)}</td>
                  <td className="py-3 px-3">
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-extrabold text-xs">
                      {getCtc(r)} LPA
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold inline-block ${
                      r.status === 'Selected' ? 'bg-emerald-100 text-emerald-700' :
                      r.status === 'Rejected' ? 'bg-rose-100 text-rose-700' :
                      'bg-indigo-100 text-indigo-700'
                    }`}>
                      {r.status}
                    </span>
                    <span className="block text-[10px] text-slate-400 mt-0.5">{r.academicYear || '2025-2026'}</span>
                  </td>
                </tr>
              ))}
              {records.length === 0 && (
                <tr>
                  <td colSpan="7" className="py-10 text-center text-slate-400">
                    <Briefcase className="w-6 h-6 mx-auto mb-2 opacity-40" />
                    No placement records match the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default PlacementRecords;
