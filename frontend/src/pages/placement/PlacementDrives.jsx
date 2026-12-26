import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Plus, Calendar, Edit2, ArrowRight, MapPin, Megaphone } from 'lucide-react';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import { placementAPI, companyAPI } from '../../services/api';

const getInitialForm = (companyId = '') => ({
  company: companyId,
  title: '',
  jobRole: '',
  jobDescription: 'Full-time engineering & technology graduate role.',
  salaryPackage: 10.0,
  eligibilityCriteria: { minCgpa: 7.5, maxArrears: 0, minAttendance: 75 },
  driveDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 14).toISOString().split('T')[0],
  visitDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 14).toISOString().split('T')[0],
  reportingTime: '09:30 AM',
  visitType: 'On-Campus',
  venue: 'Campus Placement Auditorium',
  visitDetails: 'Pre-placement talk followed by written aptitude and technical interviews.',
  applicationDeadline: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString().split('T')[0],
  status: 'Upcoming',
  announceNotification: true,
});

const PlacementDrives = () => {
  const [drives, setDrives] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDrive, setEditingDrive] = useState(null);
  const [formData, setFormData] = useState(getInitialForm());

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

  const fetchCompanies = async () => {
    try {
      const res = await companyAPI.getAll();
      if (res.data.success) {
        setCompanies(res.data.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchCompanies();
  }, []);

  useEffect(() => {
    fetchDrives();
  }, [searchTerm]);

  const handleOpenAdd = () => {
    setEditingDrive(null);
    const defaultComp = companies[0];
    const next = getInitialForm(defaultComp?._id || '');
    if (defaultComp) next.title = `${defaultComp.name} Campus Drive 2026`;
    setFormData(next);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (drive) => {
    setEditingDrive(drive);
    const fmt = (d) => (d ? new Date(d).toISOString().split('T')[0] : '');
    setFormData({
      company: drive.company?._id || drive.company || '',
      title: drive.title || '',
      jobRole: drive.jobRole || '',
      jobDescription: drive.jobDescription || '',
      salaryPackage: drive.salaryPackage || 10,
      eligibilityCriteria: {
        minCgpa: drive.eligibilityCriteria?.minCgpa ?? 7.0,
        maxArrears: drive.eligibilityCriteria?.maxArrears ?? 0,
        minAttendance: drive.eligibilityCriteria?.minAttendance ?? 75,
      },
      driveDate: fmt(drive.driveDate),
      visitDate: fmt(drive.visitDate || drive.driveDate),
      reportingTime: drive.reportingTime || '09:30 AM',
      visitType: drive.visitType || 'On-Campus',
      venue: drive.venue || 'Campus Placement Auditorium',
      visitDetails: drive.visitDetails || '',
      applicationDeadline: fmt(drive.applicationDeadline),
      status: drive.status || 'Upcoming',
      announceNotification: false,
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editingDrive) {
        await placementAPI.updateDrive(editingDrive._id, formData);
      } else {
        await placementAPI.createDrive(formData);
      }
      setIsModalOpen(false);
      fetchDrives();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save drive');
    }
  };

  const columns = [
    {
      header: 'Company & Drive',
      render: (row) => (
        <div>
          <h4 className="font-bold text-slate-900">{row.company?.name}</h4>
          <span className="text-xs text-brand-600 font-semibold block">{row.title}</span>
          <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
            row.status === 'Ongoing' ? 'bg-emerald-100 text-emerald-700' :
            row.status === 'Upcoming' ? 'bg-amber-100 text-amber-700' :
            'bg-slate-100 text-slate-600'
          }`}>
            {row.status}
          </span>
        </div>
      ),
    },
    {
      header: 'Role & CTC',
      render: (row) => (
        <div>
          <span className="font-semibold text-slate-800 block">{row.jobRole}</span>
          <span className="font-extrabold text-emerald-600 text-xs">{row.salaryPackage} LPA</span>
        </div>
      ),
    },
    {
      header: 'Eligibility & Deadline',
      render: (row) => (
        <div className="text-xs text-slate-600">
          <span>CGPA ≥ {row.eligibilityCriteria?.minCgpa} • {row.eligibilityCriteria?.maxArrears ?? 0} Arrears</span>
          <span className="block text-[11px] text-rose-600 font-semibold mt-0.5">
            Deadline: {row.applicationDeadline ? new Date(row.applicationDeadline).toLocaleDateString() : 'TBD'}
          </span>
        </div>
      ),
    },
    {
      header: 'Company Visit Details',
      render: (row) => (
        <div className="text-xs text-slate-600 space-y-0.5">
          <span className="font-bold text-slate-800 flex items-center gap-1">
            <Calendar className="w-3 h-3 text-brand-600" />
            {new Date(row.visitDate || row.driveDate).toLocaleDateString()} ({row.reportingTime || '09:30 AM'})
          </span>
          <span className="text-[11px] flex items-center gap-1 text-slate-500">
            <MapPin className="w-3 h-3" /> {row.visitType || 'On-Campus'} • {row.venue || 'Placement Hall'}
          </span>
        </div>
      ),
    },
    {
      header: 'Actions',
      className: 'text-right',
      cellClassName: 'text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => handleOpenEdit(row)}
            className="p-2 text-slate-400 hover:text-blue-600 hover:bg-slate-100 rounded-xl"
            title="Edit Drive & Visit Schedule"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <Link
            to={`/placement/candidates?driveId=${row._id}`}
            className="px-3 py-1.5 bg-amber-50 text-amber-700 hover:bg-amber-100 rounded-xl text-xs font-bold inline-flex items-center gap-1 transition-colors"
          >
            <span>{row.totalApplicants || 0} Candidates</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Recruitment Drives & Company Visits</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Publish recruitment announcements, manage company visit schedules, eligibility cutoffs, and deadlines
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-amber-600/20 transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Drive & Announcement</span>
        </button>
      </div>

      <DataTable
        columns={columns}
        data={drives}
        loading={loading}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Search drives by company or job role..."
      />

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingDrive ? `Edit Drive: ${editingDrive.company?.name}` : 'Schedule Drive & Company Visit'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Company</label>
              <select
                value={formData.company}
                onChange={(e) => {
                  const comp = companies.find((c) => c._id === e.target.value);
                  setFormData({
                    ...formData,
                    company: e.target.value,
                    title: comp ? `${comp.name} Campus Drive 2026` : formData.title,
                  });
                }}
                required
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                {companies.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Drive Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                <option value="Upcoming">Upcoming</option>
                <option value="Ongoing">Ongoing</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Job Role</label>
              <input
                type="text"
                value={formData.jobRole}
                onChange={(e) => setFormData({ ...formData, jobRole: e.target.value })}
                required
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Package (LPA)</label>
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Min CGPA</label>
              <input
                type="number"
                step="0.1"
                value={formData.eligibilityCriteria.minCgpa}
                onChange={(e) => setFormData({
                  ...formData,
                  eligibilityCriteria: { ...formData.eligibilityCriteria, minCgpa: Number(e.target.value) },
                })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Max Backlogs</label>
              <input
                type="number"
                value={formData.eligibilityCriteria.maxArrears}
                onChange={(e) => setFormData({
                  ...formData,
                  eligibilityCriteria: { ...formData.eligibilityCriteria, maxArrears: Number(e.target.value) },
                })}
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

          {/* Company Visit Schedule */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <p className="text-xs font-extrabold text-slate-800">Company Visit Details</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Visit / Drive Date</label>
                <input
                  type="date"
                  value={formData.visitDate}
                  onChange={(e) => setFormData({ ...formData, visitDate: e.target.value, driveDate: e.target.value })}
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Reporting Time</label>
                <input
                  type="text"
                  value={formData.reportingTime}
                  onChange={(e) => setFormData({ ...formData, reportingTime: e.target.value })}
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Visit Mode</label>
                <select
                  value={formData.visitType}
                  onChange={(e) => setFormData({ ...formData, visitType: e.target.value })}
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs"
                >
                  <option value="On-Campus">On-Campus</option>
                  <option value="Virtual">Virtual</option>
                  <option value="Hybrid">Hybrid</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Venue / Link</label>
                <input
                  type="text"
                  value={formData.venue}
                  onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Visit Notes & Itinerary</label>
                <input
                  type="text"
                  value={formData.visitDetails}
                  onChange={(e) => setFormData({ ...formData, visitDetails: e.target.value })}
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs"
                />
              </div>
            </div>
          </div>

          {!editingDrive && (
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.announceNotification}
                onChange={(e) => setFormData({ ...formData, announceNotification: e.target.checked })}
                className="rounded text-amber-600"
              />
              <Megaphone className="w-3.5 h-3.5 text-amber-600" />
              <span>Automatically broadcast Recruitment Announcement to eligible students & HODs</span>
            </label>
          )}

          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-slate-500 text-xs font-semibold">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow-md">
              {editingDrive ? 'Update Drive' : 'Announce Drive'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default PlacementDrives;
