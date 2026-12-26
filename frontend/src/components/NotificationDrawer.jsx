import React, { useState, useEffect } from 'react';
import { Bell, X, CheckCheck, AlertTriangle, CreditCard, Calendar, Briefcase, Info } from 'lucide-react';
import { notificationAPI } from '../services/api';

const categoryIcons = {
  attendance: { icon: AlertTriangle, color: 'text-amber-500 bg-amber-50' },
  fee: { icon: CreditCard, color: 'text-rose-500 bg-rose-50' },
  exam: { icon: Calendar, color: 'text-blue-500 bg-blue-50' },
  placement: { icon: Briefcase, color: 'text-emerald-500 bg-emerald-50' },
  general: { icon: Info, color: 'text-purple-500 bg-purple-50' },
};

const NotificationDrawer = ({ isOpen, onClose }) => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const res = await notificationAPI.getAll();
      if (res.data.success) {
        setNotifications(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchNotifications();
    }
  }, [isOpen]);

  const handleMarkAllRead = async () => {
    try {
      await notificationAPI.markAllAsRead();
      fetchNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkOne = async (id) => {
    try {
      await notificationAPI.markAsRead(id);
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true, isReadByMe: true } : n));
    } catch (err) {
      console.error(err);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
      <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity" onClick={onClose} />

      <div className="relative w-full max-w-md bg-white h-full shadow-2xl z-10 flex flex-col transform transition-transform animate-slide-left">
        {/* Header */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-brand-50 text-brand-600 rounded-xl">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-base">Notifications</h3>
              <p className="text-xs text-slate-400">{notifications.length} updates available</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={handleMarkAllRead}
              title="Mark all as read"
              className="p-2 text-slate-500 hover:text-brand-600 hover:bg-slate-100 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors"
            >
              <CheckCheck className="w-4 h-4" />
              <span className="hidden sm:inline">Read all</span>
            </button>
            <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="w-7 h-7 border-3 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : notifications.length === 0 ? (
            <div className="text-center py-16 text-slate-400">
              <Bell className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p className="text-sm font-semibold text-slate-600">No new notifications</p>
              <p className="text-xs mt-1">You are completely up to date!</p>
            </div>
          ) : (
            notifications.map((item) => {
              const catConf = categoryIcons[item.category] || categoryIcons.general;
              const Icon = catConf.icon;

              return (
                <div
                  key={item._id}
                  onClick={() => handleMarkOne(item._id)}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                    item.priority === 'Urgent'
                      ? 'border-rose-200 bg-rose-50/40'
                      : item.priority === 'High'
                      ? 'border-amber-200 bg-amber-50/30'
                      : 'border-slate-100 bg-white hover:border-slate-200'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-xl shrink-0 ${catConf.color}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <h4 className="text-xs font-bold text-slate-800 truncate">{item.title}</h4>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {new Date(item.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed break-words">{item.message}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
                        <span className="capitalize px-1.5 py-0.5 bg-slate-100 rounded text-slate-600">{item.category}</span>
                        <span className={`px-1.5 py-0.5 rounded font-semibold ${item.targetDepartment ? 'bg-indigo-50 text-indigo-700' : 'bg-emerald-50 text-emerald-700'}`}>
                          {item.targetDepartment?.code ? `Dept: ${item.targetDepartment.code}` : 'College-Wide'}
                        </span>
                        {item.priority && item.priority !== 'Normal' && (
                          <span className={`px-1.5 py-0.5 rounded font-semibold ${item.priority === 'Urgent' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'}`}>
                            {item.priority}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default NotificationDrawer;
