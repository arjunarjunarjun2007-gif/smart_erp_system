import React, { useState, useEffect } from 'react';
import { CheckCircle2, XCircle, Clock, Calendar, Search, MessageSquare, ShieldCheck } from 'lucide-react';
import { leaveAPI } from '../../services/api';
import Modal from '../../components/Modal';

const InchargeLeaveRequests = () => {
  const [leaves, setLeaves] = useState([]);
  const [summary, setSummary] = useState({ total: 0, pending: 0, approved: 0, rejected: 0 });
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [feedback, setFeedback] = useState('');
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewRemarks, setReviewRemarks] = useState('');
  const [reviewStatus, setReviewStatus] = useState('Approved');
  const [saving, setSaving] = useState(false);

  const fetchLeaves = async () => {
    setLoading(true);
    try {
      const res = await leaveAPI.getAll({ status: filterStatus || undefined });
      if (res.data?.success) {
        setLeaves(res.data.data || []);
        setSummary(res.data.summary || { total: 0, pending: 0, approved: 0, rejected: 0 });
      }
    } catch (err) {
      console.error('Failed to load leave requests:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, [filterStatus]);

  const handleQuickAction = async (id, status, remarks = '') => {
    setSaving(true);
    try {
      const res = await leaveAPI.updateStatus(id, { status, reviewRemarks: remarks });
      if (res.data?.success) {
        setFeedback(res.data.message);
        setReviewTarget(null);
        setReviewRemarks('');
        fetchLeaves();
        setTimeout(() => setFeedback(''), 4000);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Unable to update leave status.');
    } finally {
      setSaving(false);
    }
  };

  const filtered = leaves.filter((l) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      l.student?.name?.toLowerCase().includes(q) ||
      l.student?.studentId?.toLowerCase().includes(q) ||
      l.leaveType?.toLowerCase().includes(q) ||
      l.reason?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Assigned Class Leave Requests</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Review, approve, or reject leave & OD applications submitted by students in your assigned class
          </p>
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
          {feedback}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-100 shadow-xs">
          <span className="text-xs text-slate-400 font-bold uppercase">Total Requests</span>
          <p className="text-2xl font-black text-slate-900 mt-1">{summary.total || 0}</p>
        </div>
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200">
          <span className="text-xs text-amber-700 font-bold uppercase">Pending Action</span>
          <p className="text-2xl font-black text-amber-800 mt-1">{summary.pending || 0}</p>
        </div>
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
          <span className="text-xs text-emerald-700 font-bold uppercase">Approved</span>
          <p className="text-2xl font-black text-emerald-800 mt-1">{summary.approved || 0}</p>
        </div>
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200">
          <span className="text-xs text-rose-700 font-bold uppercase">Rejected</span>
          <p className="text-2xl font-black text-rose-800 mt-1">{summary.rejected || 0}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-xs flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by student name, roll number, leave type..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
          />
        </div>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
        >
          <option value="">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Approved">Approved</option>
          <option value="Rejected">Rejected</option>
        </select>
      </div>

      {/* Leave List */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-12 text-center text-xs text-slate-400">Loading class leave requests...</div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">No leave requests match your filter.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((l) => (
              <div key={l._id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/70">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-slate-900 text-sm">{l.student?.name}</h3>
                    <span className="font-mono text-[11px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                      {l.student?.studentId}
                    </span>
                    <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded text-[10px] font-bold">
                      {l.leaveType}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                        l.status === 'Approved'
                          ? 'bg-emerald-100 text-emerald-700'
                          : l.status === 'Rejected'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {l.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{l.reason}</p>
                  <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>
                      {new Date(l.startDate).toLocaleDateString()} – {new Date(l.endDate).toLocaleDateString()} ({l.totalDays} day{l.totalDays > 1 ? 's' : ''})
                    </span>
                    {l.reviewRemarks && <span className="text-slate-500">• Note: {l.reviewRemarks}</span>}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {l.status === 'Pending' ? (
                    <>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleQuickAction(l._id, 'Approved', 'Approved by Class Incharge')}
                        className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => {
                          setReviewTarget(l);
                          setReviewStatus('Rejected');
                          setReviewRemarks('');
                        }}
                        className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setReviewTarget(l);
                        setReviewStatus(l.status);
                        setReviewRemarks(l.reviewRemarks || '');
                      }}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Update</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal
        isOpen={!!reviewTarget}
        onClose={() => setReviewTarget(null)}
        title={`Review Leave Request — ${reviewTarget?.student?.name || ''}`}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Decision</label>
            <select
              value={reviewStatus}
              onChange={(e) => setReviewStatus(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
            >
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
              <option value="Pending">Pending</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Class Incharge Remarks</label>
            <textarea
              rows="3"
              value={reviewRemarks}
              onChange={(e) => setReviewRemarks(e.target.value)}
              placeholder="Optional remarks for the student..."
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReviewTarget(null)} className="px-4 py-2 text-xs text-slate-500">
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleQuickAction(reviewTarget._id, reviewStatus, reviewRemarks)}
              className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold"
            >
              Save Decision
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default InchargeLeaveRequests;
