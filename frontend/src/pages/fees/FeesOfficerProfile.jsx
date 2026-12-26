import React, { useState } from 'react';
import {
  UserCheck,
  KeyRound,
  Mail,
  Phone,
  ShieldCheck,
  CheckCircle2,
  CreditCard,
  Save,
  Lock,
  BadgeCheck
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

const FeesOfficerProfile = () => {
  const { user, refreshUser } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '+91 98765 00100',
    designation: user?.designation || 'Chief Accounts & Fee Officer'
  });
  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loginId = String(user?.username || 'FEE001').toUpperCase();

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setFeedback('');
    setErrorMsg('');
    try {
      const res = await api.put('/auth/profile', form);
      if (res.data?.success) {
        await refreshUser?.();
        setFeedback('Fees Officer details updated successfully.');
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to update profile details.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setFeedback('');
    setErrorMsg('');
    if (pwForm.newPassword.length < 6) {
      setErrorMsg('New password must be at least 6 characters.');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setErrorMsg('New password and confirmation do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      const res = await api.put('/auth/updatepassword', {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword
      });
      if (res.data?.success) {
        setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
        setFeedback('Password updated securely. Use your updated credentials on next login.');
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to update password.');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-cyan-950 via-slate-900 to-blue-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-2xl font-black shadow-lg shrink-0">
            {user?.name?.[0] || 'F'}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-extrabold">{user?.name || 'Fees Management Officer'}</h1>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[11px] font-bold inline-flex items-center gap-1">
                <BadgeCheck className="w-3.5 h-3.5" />
                <span>{user?.status === 'inactive' ? 'Inactive' : 'Active'}</span>
              </span>
            </div>
            <p className="text-xs text-cyan-200 mt-1">{user?.designation || 'Chief Accounts & Fee Officer'}</p>
            <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-slate-300">
              <span className="px-2.5 py-1 rounded-lg bg-white/10 font-mono font-bold text-cyan-200 inline-flex items-center gap-1">
                <KeyRound className="w-3.5 h-3.5" />
                Login ID: {loginId}
              </span>
              <span className="inline-flex items-center gap-1">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                {user?.email || 'fees@college.edu'}
              </span>
            </div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white/10 border border-white/15 text-xs space-y-1 shrink-0">
          <div className="text-cyan-200 font-bold uppercase tracking-wider text-[10px]">Dedicated Portal Access</div>
          <div className="font-extrabold text-sm">Fees Management Portal</div>
          <div className="text-slate-300">Role Scope: Billing, Receipts &amp; Ledgers</div>
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
          {errorMsg}
        </div>
      )}

      {/* Institutional Fee Rules Quick Reference */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-100 shadow-xs text-xs space-y-1">
          <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>7.5% Govt School Policy</span>
          </div>
          <p className="text-slate-500 leading-relaxed">
            Tuition, Bus, Hostel &amp; Semester Exam fees are 100% sponsored (₹0). Placement Training Fee remains payable separately.
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-100 shadow-xs text-xs space-y-1">
          <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
            <CreditCard className="w-4 h-4 text-purple-600" />
            <span>First Graduate Concession</span>
          </div>
          <p className="text-slate-500 leading-relaxed">
            Verified First Graduate scholars receive an automatic ₹25,000 deduction applied directly to their Tuition Fee.
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-100 shadow-xs text-xs space-y-1">
          <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
            <UserCheck className="w-4 h-4 text-cyan-600" />
            <span>Bill No &amp; Online UTR Audit</span>
          </div>
          <p className="text-slate-500 leading-relaxed">
            Every fee invoice carries a unique Bill No, and online student payments record verified UPI/Bank Transaction IDs.
          </p>
        </div>
      </div>

      {/* Forms Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleSaveProfile} className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4">
          <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-cyan-600" />
            <span>Our Officer Details</span>
          </h2>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Full Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Official Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Contact Phone</label>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Designation</label>
            <input
              type="text"
              value={form.designation}
              onChange={(e) => setForm({ ...form, designation: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="px-5 py-2.5 bg-cyan-600 hover:bg-cyan-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
          >
            <Save className="w-4 h-4" />
            <span>{savingProfile ? 'Saving...' : 'Update Officer Details'}</span>
          </button>
        </form>

        <form onSubmit={handleUpdatePassword} className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4">
          <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <Lock className="w-4 h-4 text-brand-600" />
            <span>Change Account Password</span>
          </h2>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Current Password</label>
            <input
              type="password"
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
              required
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">New Password (min 6 chars)</label>
            <input
              type="password"
              minLength={6}
              value={pwForm.newPassword}
              onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
              required
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Confirm New Password</label>
            <input
              type="password"
              minLength={6}
              value={pwForm.confirmPassword}
              onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
              required
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={savingPassword}
            className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
          >
            <KeyRound className="w-4 h-4" />
            <span>{savingPassword ? 'Updating...' : 'Update Password'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};

export default FeesOfficerProfile;
