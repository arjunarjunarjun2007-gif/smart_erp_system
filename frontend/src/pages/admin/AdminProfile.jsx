import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Mail,
  Phone,
  Building2,
  Users,
  GraduationCap,
  Key,
  Pencil,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Lock,
  Layers,
  Save,
  X
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { authAPI, dashboardAPI } from '../../services/api';
import ProfileEditor from '../../components/ProfileEditor';
import Modal from '../../components/Modal';

const AdminProfile = () => {
  const { user, refreshUser, updateUserLocally } = useAuth();
  const [editing, setEditing] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState('');
  const [saveError, setSaveError] = useState('');

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');

  // System Stats
  const [stats, setStats] = useState(null);

  useEffect(() => {
    const fetchAdminStats = async () => {
      try {
        const res = await dashboardAPI.getAdminStats();
        if (res.data.success) {
          setStats(res.data.stats || res.data.data);
        }
      } catch (err) {
        console.warn('Could not load admin stats:', err.message);
      }
    };
    fetchAdminStats();
  }, []);

  const handleProfileSave = async (updates) => {
    setSaveError('');
    try {
      const res = await authAPI.updateProfile(updates);
      if (res.data.success) {
        if (res.data.user) {
          updateUserLocally(res.data.user);
        }
        await refreshUser();
        setEditing(false);
        setSaveSuccess('Administrator profile updated successfully!');
        setTimeout(() => setSaveSuccess(''), 4000);
      }
    } catch (err) {
      setSaveError(err.response?.data?.message || 'Failed to update admin profile');
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwError('');
    setPwSuccess('');

    if (newPassword.length < 6) {
      setPwError('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('New password and confirm password do not match.');
      return;
    }

    setPwLoading(true);
    try {
      const res = await authAPI.updatePassword({
        currentPassword,
        newPassword
      });
      if (res.data.success) {
        setPwSuccess('Password changed successfully!');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setTimeout(() => {
          setPasswordModalOpen(false);
          setPwSuccess('');
        }, 1800);
      }
    } catch (err) {
      setPwError(err.response?.data?.message || 'Failed to update password. Verify current password.');
    } finally {
      setPwLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
      {/* Banner / Success & Error Alerts */}
      {saveSuccess && (
        <div className="p-4 bg-emerald-950/80 border border-emerald-800 rounded-2xl text-emerald-300 text-xs font-semibold flex items-center gap-2 shadow-lg animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          {saveSuccess}
        </div>
      )}

      {saveError && (
        <div className="p-4 bg-rose-950/80 border border-rose-800 rounded-2xl text-rose-300 text-xs font-semibold flex items-center gap-2 shadow-lg animate-fade-in">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          {saveError}
        </div>
      )}

      {/* Inline Profile Editor */}
      {editing && (
        <ProfileEditor
          role="admin"
          profile={{
            name: user?.name,
            email: user?.email,
            phone: user?.phone || '+91 98400 11223',
            dob: user?.dob,
            designation: user?.designation || 'Chief System Administrator'
          }}
          onSave={handleProfileSave}
          onCancel={() => setEditing(false)}
        />
      )}

      {/* Admin Profile Hero Card */}
      <div className="bg-gradient-to-br from-slate-900 via-navy-900 to-indigo-950 rounded-3xl p-6 sm:p-8 border border-slate-800 shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="flex items-center gap-5 sm:gap-6 relative z-10">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-gradient-to-tr from-purple-600 via-brand-600 to-indigo-500 text-white font-black text-3xl sm:text-4xl flex items-center justify-center shadow-xl shadow-brand-600/30 border-2 border-white/20">
            {user?.name?.[0] || 'A'}
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                {user?.name || 'Administrator'}
              </h1>
              <span className="px-3 py-1 bg-purple-900/70 text-purple-200 border border-purple-500/40 font-bold rounded-full text-xs flex items-center gap-1.5 shadow-xs">
                <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
                Super Admin
              </span>
            </div>

            <p className="text-xs sm:text-sm text-brand-300 font-semibold flex items-center gap-2">
              <Layers className="w-4 h-4 text-brand-400" />
              {user?.designation || 'Chief System Administrator & Operations Lead'}
            </p>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 pt-1 font-medium">
              <span className="flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-indigo-400" /> {user?.email}
              </span>
              <span className="flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-indigo-400" /> {user?.phone || '+91 98400 11223'}
              </span>
              <span className="flex items-center gap-1.5 font-mono text-slate-300 bg-slate-800/60 px-2 py-0.5 rounded-md border border-slate-700">
                User: @{user?.username || 'admin'}
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 relative z-10 w-full md:w-auto shrink-0">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="flex-1 md:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold transition-all shadow-lg shadow-brand-600/30 min-h-[42px]"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Edit Profile</span>
          </button>
          <button
            type="button"
            onClick={() => setPasswordModalOpen(true)}
            className="flex-1 md:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold transition-all min-h-[42px]"
          >
            <Key className="w-3.5 h-3.5 text-amber-400" />
            <span>Security</span>
          </button>
        </div>
      </div>

      {/* System Governance & Authority Information */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Administrative Roles & Capabilities */}
        <div className="bg-slate-900 rounded-3xl p-6 border border-slate-800 shadow-xl space-y-4 text-xs">
          <div className="flex items-center gap-2 text-sm font-extrabold text-white">
            <ShieldCheck className="w-4 h-4 text-purple-400" />
            <span>Administrative Scope & Authority</span>
          </div>
          <div className="space-y-2.5 text-slate-300">
            <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800/80 flex items-center justify-between">
              <span className="text-slate-400">Institutional Access Level</span>
              <span className="font-bold text-emerald-400">Level 5 (Unrestricted SuperAdmin)</span>
            </div>
            <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800/80 flex items-center justify-between">
              <span className="text-slate-400">User Account Management</span>
              <span className="font-bold text-white">Full Read / Write / Terminate</span>
            </div>
            <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800/80 flex items-center justify-between">
              <span className="text-slate-400">Department Governance</span>
              <span className="font-bold text-white">All Academic & Applied Wings</span>
            </div>
            <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800/80 flex items-center justify-between">
              <span className="text-slate-400">AI Intelligence Oversight</span>
              <span className="font-bold text-brand-400">Predictive Analytics & At-Risk Insights</span>
            </div>
          </div>
        </div>

        {/* Institution Real-Time Snapshot */}
        <div className="bg-slate-900 rounded-3xl p-6 border border-slate-800 shadow-xl space-y-4 text-xs">
          <div className="flex items-center gap-2 text-sm font-extrabold text-white">
            <Building2 className="w-4 h-4 text-brand-400" />
            <span>Campus Overview Managed</span>
          </div>
          <div className="grid grid-cols-2 gap-3 text-slate-300">
            <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800/80 space-y-1">
              <span className="text-[11px] text-slate-500 block">Total Students</span>
              <span className="text-xl font-black text-white">{stats?.totalStudents || 120}</span>
            </div>
            <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800/80 space-y-1">
              <span className="text-[11px] text-slate-500 block">Active Faculty</span>
              <span className="text-xl font-black text-white">{stats?.totalFaculty || 14}</span>
            </div>
            <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800/80 space-y-1">
              <span className="text-[11px] text-slate-500 block">Departments</span>
              <span className="text-xl font-black text-indigo-300">{stats?.totalDepartments || 4}</span>
            </div>
            <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800/80 space-y-1">
              <span className="text-[11px] text-slate-500 block">System Status</span>
              <span className="text-xs font-bold text-emerald-400 flex items-center gap-1 mt-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span> Operational
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Password Change Modal */}
      <Modal
        isOpen={passwordModalOpen}
        onClose={() => setPasswordModalOpen(false)}
        title="Admin Security & Password Change"
      >
        <form onSubmit={handlePasswordChange} className="space-y-4">
          {pwError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {pwError}
            </div>
          )}

          {pwSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {pwSuccess}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">
              Current Password
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              placeholder="Enter current password"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-brand-500 focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">
              New Password
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={6}
              placeholder="Minimum 6 characters"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-brand-500 focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">
              Confirm New Password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              placeholder="Re-enter new password"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-brand-500 focus:bg-white"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setPasswordModalOpen(false)}
              className="px-4 py-2 text-slate-500 text-xs font-bold hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={pwLoading}
              className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-600/20 flex items-center gap-1.5 disabled:opacity-60"
            >
              <Lock className="w-3.5 h-3.5" />
              {pwLoading ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminProfile;
