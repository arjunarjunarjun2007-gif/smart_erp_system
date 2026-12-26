import React, { useState, useEffect } from 'react';
import {
  Plus, Edit2, Trash2, Calendar, CheckCircle2, Clock, Building2, Eye,
  Lock, Unlock, FileText, Globe, AlertCircle
} from 'lucide-react';
import Modal from '../../components/Modal';
import { notificationAPI, departmentAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const AUDIENCE_OPTIONS = [
  { id: 'student', label: 'Students' },
  { id: 'hod', label: 'HOD' },
  { id: 'faculty', label: 'Faculty' },
  { id: 'class_incharge', label: 'Class Incharge' },
  { id: 'placement_officer', label: 'Placement Dept' },
  { id: 'fee_manager', label: 'Fees Management' },
];

const STATUS_BADGE = {
  Active: { cls: 'bg-emerald-100 text-emerald-700', Icon: CheckCircle2 },
  Scheduled: { cls: 'bg-indigo-100 text-indigo-700', Icon: Clock },
  Draft: { cls: 'bg-slate-200 text-slate-700', Icon: FileText },
  Closed: { cls: 'bg-amber-100 text-amber-800', Icon: Lock },
  Expired: { cls: 'bg-rose-100 text-rose-700', Icon: AlertCircle },
  Archived: { cls: 'bg-slate-200 text-slate-600', Icon: Lock },
};

const getDefaultForm = () => ({
  title: '',
  message: '',
  category: 'general',
  targetRole: 'all',
  targetRoles: [],
  targetDepartment: '',
  announcementDate: new Date().toISOString().split('T')[0],
  startDate: '',
  expiryDate: '',
  status: 'Active',
  priority: 'Normal',
});

const AnnouncementManagement = () => {
  const { user } = useAuth();
  const isStudent = user?.role === 'student';
  const [notifications, setNotifications] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [viewingNote, setViewingNote] = useState(null);
  const [editingNote, setEditingNote] = useState(null);
  const [formData, setFormData] = useState(getDefaultForm());
  const [feedback, setFeedback] = useState('');

  const canManageNote = (note) => {
    if (!user || isStudent) return false;
    if (user.role === 'admin' || user.role === 'hod') return true;
    const creatorId = note.createdBy?._id || note.createdBy;
    const myId = user._id || user.id;
    return Boolean(creatorId && myId && creatorId.toString() === myId.toString());
  };

  const handleOpenDetails = async (note) => {
    setViewingNote(note);
    if (!note.isReadByMe) {
      try {
        await notificationAPI.markAsRead(note._id);
        setNotifications((prev) => prev.map((a) => (a._id === note._id ? { ...a, isReadByMe: true } : a)));
      } catch (err) {
        console.error(err);
      }
    }
  };

  const fetchAnnouncements = async () => {
    setLoading(true);
    try {
      const res = await notificationAPI.getAll({ status: statusFilter || undefined });
      if (res.data.success) {
        setNotifications(res.data.data || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    departmentAPI.getAll().then((res) => {
      if (res.data.success) setDepartments(res.data.data || []);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    fetchAnnouncements();
  }, [statusFilter]);

  const handleToggleAudience = (roleId) => {
    setFormData((prev) => {
      const exists = prev.targetRoles.includes(roleId);
      const next = exists ? prev.targetRoles.filter((r) => r !== roleId) : [...prev.targetRoles, roleId];
      return {
        ...prev,
        targetRoles: next,
        targetRole: next.length === 1 ? next[0] : 'all',
      };
    });
  };

  const handleOpenCreate = () => {
    setEditingNote(null);
    setFormData(getDefaultForm());
    setIsModalOpen(true);
  };

  const handleOpenEdit = (note) => {
    setEditingNote(note);
    const fmt = (d) => (d ? new Date(d).toISOString().split('T')[0] : '');
    setFormData({
      title: note.title || '',
      message: note.message || '',
      category: note.category || 'general',
      targetRole: note.targetRole || 'all',
      targetRoles: Array.isArray(note.targetRoles) ? note.targetRoles.filter((r) => r !== 'all') : [],
      targetDepartment: note.targetDepartment?._id || note.targetDepartment || '',
      announcementDate: fmt(note.announcementDate || note.createdAt),
      startDate: fmt(note.startDate),
      expiryDate: fmt(note.expiryDate),
      status: note.status || 'Active',
      priority: note.priority || 'Normal',
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e, overrideStatus) => {
    if (e) e.preventDefault();
    try {
      const statusToSave = overrideStatus || formData.status;
      const payload = {
        ...formData,
        status: statusToSave,
        targetDepartment: formData.targetDepartment || null,
        targetRoles: formData.targetRoles.length > 0 ? formData.targetRoles : ['all'],
        targetRole: formData.targetRoles.length === 1 ? formData.targetRoles[0] : 'all',
        startDate: formData.startDate || null,
        expiryDate: formData.expiryDate || null,
      };
      if (editingNote) {
        await notificationAPI.update(editingNote._id, payload);
        setFeedback(`Circular "${payload.title}" updated (${statusToSave}).`);
      } else {
        await notificationAPI.createAnnouncement(payload);
        setFeedback(`Circular "${payload.title}" created with status ${statusToSave}.`);
      }
      setIsModalOpen(false);
      fetchAnnouncements();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save announcement');
    }
  };

  const handleStatusChange = async (id, nextStatus, label) => {
    if (nextStatus === 'Closed' && !window.confirm('Close this announcement so recipients no longer see it actively?')) {
      return;
    }
    try {
      await notificationAPI.updateStatus(id, nextStatus);
      setFeedback(`Announcement status changed to ${label || nextStatus}.`);
      fetchAnnouncements();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update status');
    }
  };

  const handleDelete = async (id, title) => {
    if (window.confirm(`Permanently delete circular "${title}"?`)) {
      try {
        await notificationAPI.delete(id);
        setFeedback(`Announcement "${title}" deleted.`);
        fetchAnnouncements();
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to delete');
      }
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            {isStudent ? 'Campus & Department Announcements' : 'Centralized Announcement Management'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {isStudent
              ? 'Open, read, and review Open and Closed campus or department circulars'
              : 'Create, edit, publish, open/close, and schedule college or department announcements across all modules'}
          </p>
        </div>

        {!isStudent && (
          <button
            onClick={handleOpenCreate}
            className="px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-brand-600/20 transition-all self-start sm:self-auto min-h-[40px]"
          >
            <Plus className="w-4 h-4" />
            <span>Create Circular</span>
          </button>
        )}
      </div>

      {feedback && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-between">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback('')} className="text-emerald-700 hover:underline">Dismiss</button>
        </div>
      )}

      {/* Status Filter Pills */}
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-100 shadow-2xs">
        {(isStudent
          ? [
              { id: '', label: 'All Open Circulars' },
              { id: 'Active', label: 'Open (Active)' },
              { id: 'Closed', label: 'Closed' },
            ]
          : [
              { id: '', label: 'All Announcements' },
              { id: 'Active', label: 'Open (Active)' },
              { id: 'Closed', label: 'Closed' },
              { id: 'Scheduled', label: 'Scheduled' },
              { id: 'Draft', label: 'Draft' },
              { id: 'Expired', label: 'Expired' },
            ]
        ).map((st) => (
          <button
            key={st.id || 'all'}
            type="button"
            onClick={() => setStatusFilter(st.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all min-h-[34px] ${
              statusFilter === st.id ? 'bg-brand-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {st.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {notifications.map((n) => {
            const audienceText = n.targetRoles?.length
              ? n.targetRoles.map((r) => r.replace('_', ' ').toUpperCase()).join(', ')
              : (n.targetRole || 'all').replace('_', ' ').toUpperCase();
            const isDept = !!n.targetDepartment;
            const deptName = n.targetDepartment?.name
              ? `${n.targetDepartment.name} (${n.targetDepartment.code})`
              : 'All Campus Departments';
            const status = n.status || 'Active';
            const badgeCfg = STATUS_BADGE[status] || STATUS_BADGE.Active;
            const BadgeIcon = badgeCfg.Icon;

            return (
              <div
                key={n._id}
                className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        n.priority === 'Urgent' ? 'bg-rose-100 text-rose-700' :
                        n.priority === 'High' ? 'bg-amber-100 text-amber-700' :
                        'bg-slate-100 text-slate-700'
                      }`}>
                        {n.priority} • {n.category}
                      </span>
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${badgeCfg.cls}`}>
                        <BadgeIcon className="w-3 h-3" />
                        {status}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleOpenDetails(n)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700"
                        title="Open Full Announcement"
                      >
                        <Eye className="w-3 h-3" /> Open
                      </button>
                      {canManageNote(n) && (
                        <>
                          {status !== 'Active' ? (
                            <button
                              type="button"
                              onClick={() => handleStatusChange(n._id, 'Active', 'Open (Active)')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700"
                              title="Publish / Open Announcement"
                            >
                              <Unlock className="w-3 h-3" /> {status === 'Draft' ? 'Publish' : 'Re-Open'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleStatusChange(n._id, 'Closed', 'Closed')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800"
                              title="Close Announcement"
                            >
                              <Lock className="w-3 h-3" /> Close
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(n)}
                            className="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg"
                            title="Edit Circular"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(n._id, n.title)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                            title="Delete Circular"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <h3 className="font-extrabold text-slate-900 text-base mb-1">{n.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-wrap">{n.message}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-500">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>Audience: <strong className="text-slate-800">{audienceText}</strong></span>
                    <span className="inline-flex items-center gap-1 text-slate-600 font-semibold">
                      {isDept ? <Building2 className="w-3.5 h-3.5 text-indigo-500" /> : <Globe className="w-3.5 h-3.5 text-emerald-500" />}
                      {deptName}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      Start: {new Date(n.startDate || n.announcementDate || n.createdAt).toLocaleDateString()}
                      {n.expiryDate && ` • Expires: ${new Date(n.expiryDate).toLocaleDateString()}`}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
                      <Eye className="w-3 h-3" /> {n.readCount || 0} read
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
          {notifications.length === 0 && (
            <div className="col-span-full bg-white rounded-3xl p-12 text-center text-xs text-slate-400 border border-slate-100">
              No announcements match this status filter.
            </div>
          )}
        </div>
      )}

      {/* Open & Close Circular Reader Modal */}
      <Modal
        isOpen={!!viewingNote}
        onClose={() => setViewingNote(null)}
        title={viewingNote?.title || 'Circular Notice'}
      >
        {viewingNote && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
              <span className={`px-2.5 py-0.5 rounded-full ${viewingNote.status === 'Closed' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-700'}`}>
                {viewingNote.status === 'Closed' ? 'Closed' : 'Open (Active)'}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 uppercase">
                {viewingNote.category} • {viewingNote.priority || 'Normal'}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                {viewingNote.targetDepartment?.name || 'All Campus Departments'}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
              {viewingNote.message}
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
              {canManageNote(viewingNote) && (
                <button
                  type="button"
                  onClick={() => {
                    const nextSt = viewingNote.status === 'Closed' ? 'Active' : 'Closed';
                    setViewingNote(null);
                    handleStatusChange(viewingNote._id, nextSt, nextSt === 'Active' ? 'Open (Active)' : 'Closed');
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-bold text-white ${
                    viewingNote.status === 'Closed' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-amber-500 hover:bg-amber-600'
                  }`}
                >
                  {viewingNote.status === 'Closed' ? 'Re-Open Announcement' : 'Close Announcement'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setViewingNote(null)}
                className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold"
              >
                Close Window
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingNote ? `Edit Announcement: ${editingNote.title}` : 'Create / Schedule Campus Announcement'}
        size="lg"
      >
        <form onSubmit={(e) => handleSave(e)} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Announcement Title</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
              placeholder="e.g. Semester Examination Circular"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Target Audiences (leave unselected for All Campus Roles)
            </label>
            <div className="flex flex-wrap gap-2">
              {AUDIENCE_OPTIONS.map((aud) => {
                const selected = formData.targetRoles.includes(aud.id);
                return (
                  <button
                    key={aud.id}
                    type="button"
                    onClick={() => handleToggleAudience(aud.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                      selected
                        ? 'bg-brand-600 text-white border-brand-600 shadow-2xs'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {aud.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Department Scope</label>
              <select
                value={formData.targetDepartment}
                onChange={(e) => setFormData({ ...formData, targetDepartment: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                <option value="">All Students / Campus-Wide</option>
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>{d.name} ({d.code})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Start Date</label>
              <input
                type="date"
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Expiry Date</label>
              <input
                type="date"
                value={formData.expiryDate}
                onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Category</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                <option value="general">General</option>
                <option value="exam">Examinations</option>
                <option value="attendance">Attendance</option>
                <option value="fee">Fees</option>
                <option value="placement">Placements</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Priority</label>
              <select
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                <option value="Normal">Normal</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                <option value="Active">Active (Published)</option>
                <option value="Scheduled">Scheduled</option>
                <option value="Draft">Draft</option>
                <option value="Closed">Closed</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Message</label>
            <textarea
              rows="4"
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              required
              placeholder="Enter full circular message..."
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            ></textarea>
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-slate-500 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => handleSave(null, 'Draft')}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl"
            >
              Save as Draft
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs rounded-xl shadow-md transition-all"
            >
              {editingNote ? 'Update Announcement' : 'Publish / Save'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AnnouncementManagement;
