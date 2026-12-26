import React, { useState, useEffect } from 'react';
import { Briefcase, Plus, Building2, Users, CheckCircle2, Search, Filter, Calendar, Award } from 'lucide-react';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import StatCard from '../../components/StatCard';
import PlacementOverviewSection from '../../components/PlacementOverviewSection';
import { placementAPI, companyAPI, departmentAPI } from '../../services/api';

const PlacementManagement = () => {
  const [drives, setDrives] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [overviewStats, setOverviewStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Add Drive Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    company: '',
    title: '',
    jobRole: 'Software Engineer',
    jobDescription: 'Build enterprise scalable backend cloud systems.',
    salaryPackage: 12.0,
    jobLocation: 'Bengaluru / Hyderabad',
    eligibilityCriteria: {
      minCgpa: 7.5,
      maxArrears: 0,
      minAttendance: 75
    },
    driveDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 14).toISOString().split('T')[0],
    applicationDeadline: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString().split('T')[0],
    status: 'Upcoming'
  });

  const fetchDrives = async () => {
    setLoading(true);
    try {
      const res = await placementAPI.getDrives({ search: searchTerm });
      if (res.data.success) {
        setDrives(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchOptions = async () => {
    try {
      const [cRes, dRes, oRes] = await Promise.all([
        companyAPI.getAll(),
        departmentAPI.getAll(),
        placementAPI.getOverview().catch(() => ({ data: { success: false } }))
      ]);
      if (oRes.data?.success) setOverviewStats(oRes.data);
      if (cRes.data.success) {
        setCompanies(cRes.data.data);
        if (cRes.data.data.length > 0 && !formData.company) {
          setFormData((prev) => ({
            ...prev,
            company: cRes.data.data[0]._id,
            title: `${cRes.data.data[0].name} Campus Recruitment 2026`
          }));
        }
      }
      if (dRes.data.success) setDepartments(dRes.data.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchOptions();
  }, []);

  useEffect(() => {
    fetchDrives();
  }, [searchTerm]);

  const handleCreateDrive = async (e) => {
    e.preventDefault();
    try {
      await placementAPI.createDrive(formData);
      setIsModalOpen(false);
      fetchDrives();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to announce placement drive');
    }
  };

  const columns = [
    {
      header: 'Recruiter & Drive',
      render: (row) => (
        <div>
          <h4 className="font-bold text-slate-900">{row.company?.name}</h4>
          <span className="text-xs text-brand-600 font-semibold">{row.title}</span>
        </div>
      )
    },
    {
      header: 'Job Role & Package',
      render: (row) => (
        <div>
          <span className="font-semibold text-slate-800">{row.jobRole}</span>
          <span className="block text-xs font-extrabold text-emerald-600">
            {row.salaryPackage} LPA
          </span>
        </div>
      )
    },
    {
      header: 'Min Criteria',
      render: (row) => (
        <div className="text-xs text-slate-600 space-y-0.5">
          <p>CGPA: <strong>&ge; {row.eligibilityCriteria?.minCgpa}</strong></p>
          <p>Max Arrears: <strong>{row.eligibilityCriteria?.maxArrears}</strong></p>
        </div>
      )
    },
    {
      header: 'Schedule & Status',
      render: (row) => (
        <div>
          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
            row.status === 'Ongoing' ? 'bg-emerald-100 text-emerald-700' :
            row.status === 'Upcoming' ? 'bg-amber-100 text-amber-700' :
            'bg-slate-100 text-slate-700'
          }`}>
            {row.status}
          </span>
          <span className="block text-[10px] text-slate-400 mt-0.5">
            Drive: {new Date(row.driveDate).toLocaleDateString()}
          </span>
        </div>
      )
    },
    {
      header: 'Applicants',
      render: (row) => (
        <span className="text-xs font-bold text-slate-800">
          {row.totalApplicants || 0} applied
        </span>
      )
    }
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Placement Drives & Recruiter Operations</h1>
          <p className="text-xs text-slate-500 mt-0.5">Announce campus drives, configure cutoff criteria, and monitor hiring stages</p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-brand-600/20 transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Placement Drive</span>
        </button>
      </div>

      {/* Placement Statistics KPI Cards */}
      {(() => {
        const placedStudents = overviewStats?.placedStudents || [];
        const uniquePlaced = new Set(placedStudents.map((s) => s._id)).size;
        const maxCtc = Math.max(0, ...placedStudents.map((s) => Number(s.packageLpa || 0)), ...drives.map((d) => Number(d.salaryPackage || 0)));
        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Placed Scholars" value={uniquePlaced} subtitle={`${placedStudents.length} total offer(s)`} icon={CheckCircle2} color="emerald" />
            <StatCard title="Recruitment Drives" value={drives.length} subtitle="Active & completed drives" icon={Briefcase} color="brand" />
            <StatCard title="Partner Companies" value={companies.length} subtitle="Verified recruiters" icon={Building2} color="indigo" />
            <StatCard title="Highest Package" value={`${maxCtc || 0} LPA`} subtitle="Peak campus CTC" icon={Award} color="amber" />
          </div>
        );
      })()}

      <PlacementOverviewSection />

      <DataTable
        columns={columns}
        data={drives}
        loading={loading}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Search placement drives by role or company..."
      />

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Announce New Campus Recruitment Drive"
        size="lg"
      >
        <form onSubmit={handleCreateDrive} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Company</label>
            <select
              value={formData.company}
              onChange={(e) => {
                const comp = companies.find(c => c._id === e.target.value);
                setFormData({
                  ...formData,
                  company: e.target.value,
                  title: comp ? `${comp.name} Campus Recruitment 2026` : formData.title
                });
              }}
              required
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            >
              {companies.map((c) => (
                <option key={c._id} value={c._id}>{c.name} ({c.industry})</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Job Role Title</label>
              <input
                type="text"
                value={formData.jobRole}
                onChange={(e) => setFormData({ ...formData, jobRole: e.target.value })}
                required
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Salary Package (LPA)</label>
              <input
                type="number"
                step="0.5"
                value={formData.salaryPackage}
                onChange={(e) => setFormData({ ...formData, salaryPackage: Number(e.target.value) })}
                required
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Minimum Cutoff CGPA</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="10"
                value={formData.eligibilityCriteria.minCgpa}
                onChange={(e) => setFormData({
                  ...formData,
                  eligibilityCriteria: { ...formData.eligibilityCriteria, minCgpa: Number(e.target.value) }
                })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Max Allowed Arrears</label>
              <input
                type="number"
                min="0"
                value={formData.eligibilityCriteria.maxArrears}
                onChange={(e) => setFormData({
                  ...formData,
                  eligibilityCriteria: { ...formData.eligibilityCriteria, maxArrears: Number(e.target.value) }
                })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Drive Date</label>
              <input
                type="date"
                value={formData.driveDate}
                onChange={(e) => setFormData({ ...formData, driveDate: e.target.value })}
                required
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Application Deadline</label>
              <input
                type="date"
                value={formData.applicationDeadline}
                onChange={(e) => setFormData({ ...formData, applicationDeadline: e.target.value })}
                required
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-slate-500 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md"
            >
              Broadcast Drive
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default PlacementManagement;
