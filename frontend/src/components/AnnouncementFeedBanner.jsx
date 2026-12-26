import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Megaphone, Building2, Globe, Calendar, CheckCircle2, ChevronDown, ChevronUp,
  Lock, Unlock, X, Eye
} from 'lucide-react';
import { notificationAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Modal from './Modal';

const ROLE_ANNOUNCEMENTS_PATH = {
  admin: '/admin/announcements',
  hod: '/hod/announcements',
  faculty: '/faculty/announcements',
  class_incharge: '/incharge/announcements',
  student: '/student/announcements',
  placement_officer: '/placement/announcements',
};

const AnnouncementFeedBanner = ({ title = 'Campus & Department Announcements', maxItems = 6, dark = false }) => {
  const { user } = useAuth();
  const [announcements, setAnnouncements] = useState([]);
  const [scopeFilter, setScopeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('Active');
  const [isOpenPanel, setIsOpenPanel] = useState(true);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadAnnouncements = async (targetStatus = statusFilter) => {
    setLoading(true);
    try {
      const res = await notificationAPI.getAll({ status: targetStatus || undefined });
      if (res.data?.success) {
        setAnnouncements(res.data.data || []);
      }
    } catch (err) {
      console.error('Failed to load announcements feed:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnnouncements(statusFilter);
  }, [statusFilter]);

  const handleOpenAnnouncement = async (note) => {
    setSelectedAnnouncement(note);
    if (!note.isReadByMe) {
      try {
        await notificationAPI.markAsRead(note._id);
        setAnnouncements((prev) => prev.map((a) => (a._id === note._id ? { ...a, isReadByMe: true } : a)));
      } catch (err) {
        console.error(err);
      }
    }
  };

  const canToggleStatus = (note) => {
    if (!user || !note) return false;
    if (user.role === 'admin' || user.role === 'hod') return true;
    const creatorId = note.createdBy?._id || note.createdBy;
    const myId = user._id || user.id;
    return Boolean(creatorId && myId && creatorId.toString() === myId.toString());
  };

  const handleToggleStatus = async (note) => {
    const nextStatus = note.status === 'Active' ? 'Closed' : 'Active';
    try {
      await notificationAPI.updateStatus(note._id, nextStatus);
      setSelectedAnnouncement(null);
      loadAnnouncements(statusFilter);
    } catch (err) {
      alert(err.response?.data?.message || 'Unable to change announcement status');
    }
  };

  const filtered = announcements
    .filter((a) => {
      if (scopeFilter === 'college') return !a.targetDepartment;
      if (scopeFilter === 'department') return !!a.targetDepartment;
      return true;
    })
    .slice(0, maxItems);

  const unreadCount = announcements.filter((a) => !a.isReadByMe).length;
  const announcementsHref = ROLE_ANNOUNCEMENTS_PATH[user?.role] || '/student/announcements';

  const containerCls = dark
    ? 'bg-slate-900/80 border border-slate-800 rounded-2xl p-6 text-white'
    : 'bg-white rounded-3xl p-6 border border-slate-100 shadow-sm';

  return (
    <div className={containerCls}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className={`p-2 rounded-xl ${dark ? 'bg-amber-500/20 text-amber-300' : 'bg-brand-50 text-brand-600'}`}>
            <Megaphone className="w-5 h-5" />
          </div>
          <div>
            <h3 className={`font-extrabold text-base flex items-center gap-2 ${dark ? 'text-white' : 'text-slate-900'}`}>
              {title}
              {unreadCount > 0 && statusFilter === 'Active' && (
                <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold">
                  {unreadCount} Open
                </span>
              )}
            </h3>
            <p className="text-xs text-slate-400">
              Click any circular to Open & read, or toggle Open / Closed notices
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Open vs Closed Tabs */}
          <div className={`flex p-1 rounded-xl text-xs font-bold ${dark ? 'bg-slate-950 border border-slate-800' : 'bg-slate-100'}`}>
            {[
              { id: 'Active', label: 'Open' },
              { id: 'Closed', label: 'Closed' },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  statusFilter === st.id
                    ? st.id === 'Active'
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'bg-amber-600 text-white shadow-2xs'
                    : dark
                      ? 'text-slate-400 hover:text-white'
                      : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          <Link
            to={announcementsHref}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
              dark
                ? 'border-slate-700 text-teal-300 hover:bg-slate-800'
                : 'border-slate-200 text-brand-600 hover:bg-brand-50'
            }`}
          >
            View All →
          </Link>

          <button
            type="button"
            onClick={() => setIsOpenPanel((prev) => !prev)}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
              dark
                ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
            title={isOpenPanel ? 'Close Announcements Panel' : 'Open Announcements Panel'}
          >
            {isOpenPanel ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>{isOpenPanel ? 'Close' : 'Open'}</span>
          </button>
        </div>
      </div>

      {isOpenPanel && (
        <div className="mt-4 space-y-4">
          <div className={`inline-flex p-1 rounded-xl text-xs font-bold ${dark ? 'bg-slate-950 border border-slate-800' : 'bg-slate-100'}`}>
            {[
              { id: 'all', label: `All (${announcements.length})` },
              { id: 'college', label: 'College' },
              { id: 'department', label: 'Department' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setScopeFilter(tab.id)}
                className={`px-3 py-1 rounded-lg transition-all ${
                  scopeFilter === tab.id
                    ? dark
                      ? 'bg-teal-500 text-slate-950'
                      : 'bg-white text-brand-700 shadow-2xs'
                    : dark
                      ? 'text-slate-400 hover:text-white'
                      : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="flex justify-center py-8">
              <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : filtered.length === 0 ? (
            <p className="text-xs text-center py-6 text-slate-400">
              No {statusFilter === 'Closed' ? 'closed' : 'open'} announcements found for this filter.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filtered.map((n) => {
                const isDept = !!n.targetDepartment;
                return (
                  <div
                    key={n._id}
                    onClick={() => handleOpenAnnouncement(n)}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                      dark
                        ? `bg-slate-950/60 ${!n.isReadByMe ? 'border-teal-500/40' : 'border-slate-800'}`
                        : `${!n.isReadByMe ? 'bg-brand-50/40 border-brand-200' : 'bg-slate-50 border-slate-100 hover:border-slate-200'}`
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isDept
                            ? dark ? 'bg-indigo-500/20 text-indigo-300' : 'bg-indigo-100 text-indigo-700'
                            : dark ? 'bg-emerald-500/20 text-emerald-300' : 'bg-emerald-100 text-emerald-700'
                        }`}>
                          {isDept ? <Building2 className="w-3 h-3" /> : <Globe className="w-3 h-3" />}
                          {isDept ? `Dept: ${n.targetDepartment?.code || n.targetDepartment?.name || 'DEPT'}` : 'College-Wide'}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          n.status === 'Closed'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}>
                          {n.status === 'Closed' ? 'Closed' : 'Open'}
                        </span>
                      </div>
                      <span className={`inline-flex items-center gap-1 text-[10px] font-bold ${dark ? 'text-teal-300' : 'text-brand-600'}`}>
                        <Eye className="w-3 h-3" /> Open
                      </span>
                    </div>

                    <h4 className={`font-bold text-xs mb-1 ${dark ? 'text-white' : 'text-slate-900'}`}>{n.title}</h4>
                    <p className={`text-xs leading-relaxed line-clamp-2 ${dark ? 'text-slate-300' : 'text-slate-600'}`}>{n.message}</p>

                    <div className={`mt-2.5 flex items-center justify-between text-[10px] ${dark ? 'text-slate-500' : 'text-slate-400'}`}>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {new Date(n.announcementDate || n.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                      {!n.isReadByMe ? (
                        <span className="inline-flex items-center gap-1 text-brand-500 font-bold">Unread</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-emerald-500 font-semibold">
                          <CheckCircle2 className="w-3 h-3" /> Read
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Open / Close Single Announcement Detail Modal */}
      <Modal
        isOpen={!!selectedAnnouncement}
        onClose={() => setSelectedAnnouncement(null)}
        title={selectedAnnouncement?.title || 'Announcement Details'}
      >
        {selectedAnnouncement && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                selectedAnnouncement.status === 'Closed' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-700'
              }`}>
                Status: {selectedAnnouncement.status === 'Closed' ? 'Closed' : 'Open (Active)'}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 uppercase">
                {selectedAnnouncement.category} • {selectedAnnouncement.priority || 'Normal'}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700">
                {selectedAnnouncement.targetDepartment?.name || 'All Campus Departments'}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
              {selectedAnnouncement.message}
            </div>

            <div className="text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2">
              <span>
                Posted: {new Date(selectedAnnouncement.announcementDate || selectedAnnouncement.createdAt).toLocaleDateString()}
              </span>
              {selectedAnnouncement.expiryDate && (
                <span>Expires: {new Date(selectedAnnouncement.expiryDate).toLocaleDateString()}</span>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
              {canToggleStatus(selectedAnnouncement) && (
                <button
                  type="button"
                  onClick={() => handleToggleStatus(selectedAnnouncement)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold ${
                    selectedAnnouncement.status === 'Closed'
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-amber-500 hover:bg-amber-600 text-white'
                  }`}
                >
                  {selectedAnnouncement.status === 'Closed' ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  {selectedAnnouncement.status === 'Closed' ? 'Re-Open Announcement' : 'Close Announcement'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedAnnouncement(null)}
                className="inline-flex items-center gap-1 px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold"
              >
                <X className="w-3.5 h-3.5" /> Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AnnouncementFeedBanner;
