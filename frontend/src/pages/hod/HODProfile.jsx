import React, { useState } from 'react';
import {
  Mail,
  Phone,
  GraduationCap,
  Building2,
  Award,
  CalendarCheck,
  Pencil,
  CheckCircle2,
  AlertCircle,
  Shield,
  Key,
  Lock,
  Clock,
  MapPin
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { authAPI } from '../../services/api';
import ProfileEditor from '../../components/ProfileEditor';
import Modal from '../../components/Modal';

const HODProfile = () => {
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

  const faculty = user?.facultyProfile || {};
  const department = user?.department || faculty?.department || {};

  const handleSave = async (updates) => {
    setSaveError('');
    try {
      const res = await authAPI.updateProfile(updates);
      if (res.data.success) {
        if (res.data.user) {
          updateUserLocally(res.data.user);
        }
        await refreshUser();
        setEditing(false);
        setSaveSuccess('HOD profile updated successfully!');
        setTimeout(() => setSaveSuccess(''), 4000);
      }
    } catch (err) {
      console.error('Failed to update HOD profile:', err);
      setSaveError(err.response?.data?.message || 'Failed to update HOD profile');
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
      {/* Success Notification Banner */}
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

      {/* Editing Form */}
      {editing && (
        <ProfileEditor
          role="hod"
          profile={{
            ...faculty,
            name: user?.name || faculty.name,
            email: user?.email || faculty.email,
            phone: user?.phone || faculty.phone,
            dob: faculty.dob || user?.dob,
            designation: user?.designation || faculty.designation || 'Professor & Head of Department',
            qualification: faculty.qualification,
            experienceYears: faculty.experienceYears
          }}
          onSave={handleSave}
          onCancel={() => setEditing(false)}
        />
      )}

      {/* HOD Header Card */}
      <div className="bg-gradient-to-br from-slate-900 via-navy-900 to-indigo-950 rounded-3xl p-6 sm:p-8 border border-slate-800 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-5 sm:gap-6">
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-indigo-600 via-blue-600 to-cyan-600 text-white font-black text-3xl flex items-center justify-center shadow-xl shadow-indigo-600/30 border-2 border-white/20 shrink-0">
            {user?.name?.[0] || 'H'}
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-extrabold text-white">{user?.name || faculty.name}</h1>
              <span className="px-3 py-1 bg-indigo-950/80 text-indigo-300 border border-indigo-800/80 font-bold rounded-full text-xs flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-indigo-400" />
                Head of Department (HOD)
              </span>
            </div>

            <p className="text-xs text-brand-300 font-semibold flex items-center gap-2">
              <Building2 className="w-3.5 h-3.5 text-indigo-400" />
              <span>Department of {department.name || 'Computer Science & Engineering'} ({department.code || 'CSE'})</span>
            </p>

            <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-slate-400 font-medium">
              <span className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-indigo-400" /> {user?.email}</span>
              <span className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-indigo-400" /> {user?.phone || faculty.phone || '+91 98450 12345'}</span>
              <span className="flex items-center gap-1.5 font-mono text-indigo-200 bg-indigo-900/60 px-2 py-0.5 rounded-md border border-indigo-700">
                HOD ID: {faculty.hodId || 'HOD001'}
              </span>
              <span className="flex items-center gap-1.5 font-mono text-slate-300 bg-slate-800/60 px-2 py-0.5 rounded-md border border-slate-700">
                Faculty ID: {faculty.facultyId || 'FAC001'}
              </span>
              {(faculty.dob || user?.dob) && (
                <span className="flex items-center gap-1.5 text-indigo-300 font-semibold bg-indigo-950/80 px-2 py-0.5 rounded-md border border-indigo-800/60">
                  DOB: {new Date(faculty.dob || user?.dob).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 w-full md:w-auto shrink-0">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="flex-1 md:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-lg shadow-indigo-600/30 min-h-[42px]"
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

      {/* Leadership & Academic Information Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Academic & Professional Credentials */}
        <div className="bg-slate-900 rounded-3xl p-6 border border-slate-800 shadow-xl space-y-4 text-xs">
          <div className="flex items-center gap-2 text-sm font-extrabold text-white">
            <GraduationCap className="w-4 h-4 text-indigo-400" />
            <span>Academic & Professional Credentials</span>
          </div>
          <div className="space-y-3 text-slate-300">
            <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800/80">
              <span className="text-[11px] text-slate-500 block">Date of Birth</span>
              <span className="text-sm font-semibold text-white">
                {(faculty.dob || user?.dob)
                  ? new Date(faculty.dob || user?.dob).toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })
                  : '14 May 1980 (Default)'}
              </span>
            </div>
            <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800/80">
              <span className="text-[11px] text-slate-500 block">Highest Qualification</span>
              <span className="text-sm font-semibold text-white">{faculty.qualification || 'Ph.D in Computer Science & Engineering'}</span>
            </div>
            <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800/80">
              <span className="text-[11px] text-slate-500 block">Total Academic Experience</span>
              <span className="text-sm font-semibold text-white">{faculty.experienceYears || 15} Years of Teaching & Research</span>
            </div>
            <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800/80">
              <span className="text-[11px] text-slate-500 block">Designation & Role</span>
              <span className="text-sm font-semibold text-indigo-300">{user?.designation || faculty.designation || 'Professor & Head of Department'}</span>
            </div>
          </div>
        </div>

        {/* Department Leadership & Governance Scope */}
        <div className="bg-slate-900 rounded-3xl p-6 border border-slate-800 shadow-xl space-y-4 text-xs">
          <div className="flex items-center gap-2 text-sm font-extrabold text-white">
            <Building2 className="w-4 h-4 text-indigo-400" />
            <span>Departmental Leadership & Office</span>
          </div>
          <div className="space-y-3 text-slate-300">
            <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800/80">
              <span className="text-[11px] text-slate-500 block">Department Name</span>
              <span className="text-sm font-semibold text-white">{department.name || 'Computer Science & Engineering'}</span>
            </div>
            <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800/80">
              <span className="text-[11px] text-slate-500 block">Office / HOD Cabin Location</span>
              <span className="text-sm font-semibold text-slate-200">Main Academic Block • 2nd Floor, Room H-201</span>
            </div>
            <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800/80">
              <span className="text-[11px] text-slate-500 block">Student Consultation Hours</span>
              <span className="text-sm font-semibold text-slate-200">Mon - Fri • 03:30 PM - 05:00 PM</span>
            </div>
          </div>
        </div>
      </div>

      {/* Password Change Modal */}
      <Modal
        isOpen={passwordModalOpen}
        onClose={() => setPasswordModalOpen(false)}
        title="HOD Security & Password Change"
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
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-600/20 flex items-center gap-1.5 disabled:opacity-60"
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

export default HODProfile;
