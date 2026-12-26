import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Users, CheckCircle2, XCircle, Clock, Briefcase, Award, ArrowRight } from 'lucide-react';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import { placementAPI } from '../../services/api';

const stages = ['Applied', 'Shortlisted', 'Aptitude Cleared', 'Technical Interview', 'HR Interview', 'Selected', 'Rejected'];

const EligibleCandidates = () => {
  const [searchParams] = useSearchParams();
  const driveIdParam = searchParams.get('driveId');
  const [drives, setDrives] = useState([]);
  const [selectedDriveId, setSelectedDriveId] = useState(driveIdParam || '');
  const [driveDetail, setDriveDetail] = useState(null);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  // Status update modal
  const [selectedApp, setSelectedApp] = useState(null);
  const [newStatus, setNewStatus] = useState('Shortlisted');
  const [feedback, setFeedback] = useState('');
  const [offeredPackage, setOfferedPackage] = useState(12.0);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchDrives = async () => {
    try {
      const res = await placementAPI.getDrives({});
      if (res.data.success) {
        setDrives(res.data.data);
        if (!selectedDriveId && res.data.data.length > 0) {
          setSelectedDriveId(res.data.data[0]._id);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchApplications = async () => {
    if (!selectedDriveId) return;
    setLoading(true);
    try {
      const res = await placementAPI.getDriveById(selectedDriveId);
      if (res.data.success) {
        setDriveDetail(res.data.data);
        setApplications(res.data.applications || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDrives();
  }, []);

  useEffect(() => {
    fetchApplications();
  }, [selectedDriveId]);

  const handleOpenStatusModal = (app) => {
    setSelectedApp(app);
    setNewStatus(app.status || 'Shortlisted');
    setFeedback(app.interviewFeedback || '');
    setOfferedPackage(app.offeredPackage || driveDetail?.salaryPackage || 12.0);
    setIsModalOpen(true);
  };

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    try {
      await placementAPI.updateApplication(selectedApp._id, {
        status: newStatus,
        interviewFeedback: feedback,
        offeredPackage: newStatus === 'Selected' ? Number(offeredPackage) : undefined
      });
      setIsModalOpen(false);
      fetchApplications();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update application');
    }
  };

  const columns = [
    {
      header: 'Candidate Student',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-brand-600 text-white font-bold text-xs flex items-center justify-center">
            {row.student?.name?.[0]}
          </div>
          <div>
            <h4 className="font-bold text-slate-900">{row.student?.name}</h4>
            <span className="text-[11px] text-slate-400 font-mono">
              {row.student?.studentId} • {row.student?.department?.code}
            </span>
          </div>
        </div>
      )
    },
    {
      header: 'Academic Standing',
      render: (row) => (
        <div className="text-xs text-slate-700">
          <span className="font-bold">CGPA: {row.student?.academicProfile?.cgpa} / 10</span>
          <span className="block text-[11px] text-slate-400">
            Attendance: {row.student?.academicProfile?.overallAttendance}%
          </span>
        </div>
      )
    },
    {
      header: 'Application Status',
      render: (row) => (
        <span className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
          row.status === 'Selected' ? 'bg-emerald-100 text-emerald-700' :
          row.status === 'Rejected' ? 'bg-rose-100 text-rose-700' :
          row.status === 'Technical Interview' ? 'bg-indigo-100 text-indigo-700' :
          'bg-amber-100 text-amber-700'
        }`}>
          {row.status}
        </span>
      )
    },
    {
      header: 'Interview Notes',
      render: (row) => (
        <span className="text-xs text-slate-500 line-clamp-1">
          {row.interviewFeedback || 'Awaiting stage evaluation'}
        </span>
      )
    },
    {
      header: 'Action',
      className: 'text-right',
      cellClassName: 'text-right',
      render: (row) => (
        <button
          onClick={() => handleOpenStatusModal(row)}
          className="px-3 py-1.5 bg-brand-50 text-brand-700 hover:bg-brand-100 rounded-xl text-xs font-bold transition-colors"
        >
          Update Stage
        </button>
      )
    }
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Applicant Pipeline & Round Progression</h1>
          <p className="text-xs text-slate-500 mt-0.5">Evaluate registered student candidates and transition applicants across recruitment stages</p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-700">Select Drive:</span>
          <select
            value={selectedDriveId}
            onChange={(e) => setSelectedDriveId(e.target.value)}
            className="px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800"
          >
            {drives.map((d) => (
              <option key={d._id} value={d._id}>{d.company?.name} ({d.jobRole})</option>
            ))}
          </select>
        </div>
      </div>

      {/* Drive Summary Header */}
      {driveDetail && (
        <div className="p-5 bg-white rounded-3xl border border-slate-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-extrabold text-slate-900 text-lg">{driveDetail.company?.name} — {driveDetail.jobRole}</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Salary: <strong className="text-emerald-600 font-extrabold">{driveDetail.salaryPackage} LPA</strong> • Min CGPA: {driveDetail.eligibilityCriteria?.minCgpa}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-center px-4 py-2 bg-slate-50 rounded-2xl border border-slate-100">
              <span className="text-[10px] text-slate-400 uppercase font-bold block">Applicants</span>
              <strong className="text-slate-800 font-extrabold">{applications.length}</strong>
            </div>
            <div className="text-center px-4 py-2 bg-emerald-50 rounded-2xl border border-emerald-100">
              <span className="text-[10px] text-emerald-600 uppercase font-bold block">Selected</span>
              <strong className="text-emerald-700 font-extrabold">
                {applications.filter(a => a.status === 'Selected').length}
              </strong>
            </div>
          </div>
        </div>
      )}

      <DataTable
        columns={columns}
        data={applications}
        loading={loading}
        emptyMessage="No applications submitted for this recruitment drive yet"
      />

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={`Update Candidate: ${selectedApp?.student?.name}`}
      >
        <form onSubmit={handleUpdateStatus} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Recruitment Stage</label>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
            >
              {stages.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </div>

          {newStatus === 'Selected' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Offered Package (LPA)</label>
              <input
                type="number"
                step="0.5"
                value={offeredPackage}
                onChange={(e) => setOfferedPackage(e.target.value)}
                required
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-extrabold text-emerald-600"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Interviewer Feedback Notes</label>
            <textarea
              rows="3"
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="e.g. Cleared technical coding round with optimal time complexity."
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            ></textarea>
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
              Confirm Stage Update
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default EligibleCandidates;
