import React, { useState } from 'react';
import {
  Mail,
  Phone,
  GraduationCap,
  Pencil,
  BookOpen,
  Building2,
  Key,
  Lock,
  CheckCircle2,
  AlertCircle,
  Briefcase
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { facultyAPI, authAPI } from '../../services/api';
import ProfileEditor from '../../components/ProfileEditor';
import Modal from '../../components/Modal';

const FacultyProfile = () => {
  const { user, refreshUser, updateUserLocally } = useAuth();
  const [editing, setEditing] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState('');
  const [saveError, setSaveError] = useState('');

  // Password state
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
      if (faculty._id) {
        await facultyAPI.update(faculty._id, updates);
      } else {
        await authAPI.updateProfile(updates);
      }
      await refreshUser();
      setEditing(false);
      setSaveSuccess('Faculty profile updated successfully!');
      setTimeout(() => setSaveSuccess(''), 4000);
    } catch (err) {
      setSaveError(err.response?.data?.message || 'Failed to update faculty profile');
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
      {/* Notifications */}
      {saveSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-semibold flex items-center gap-2 shadow-xs animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          {saveSuccess}
        </div>
      )}

      {saveError && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs font-semibold flex items-center gap-2 shadow-xs animate-fade-in">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          {saveError}
        </div>
      )}

      {/* Editing Modal/Form */}
      {editing && (
        <ProfileEditor
          role="faculty"
          profile={{
            ...faculty,
            name: user?.name || faculty.name,
            email: user?.email || faculty.email,
            phone: user?.phone || faculty.phone,
            dob: faculty.dob || user?.dob,
            designation: faculty.designation || user?.designation,
            qualification: faculty.qualification,
            experienceYears: faculty.experienceYears
          }}
          onSave={handleSave}
          onCancel={() => setEditing(false)}
        />
      )}

      {/* Hero Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-center gap-5 sm:gap-6">
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-indigo-600 to-brand-600 text-white font-black text-3xl flex items-center justify-center shadow-xl shadow-indigo-600/20 shrink-0">
            {user?.name?.[0] || 'F'}
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-extrabold text-slate-900">{user?.name || faculty.name}</h1>
              <span className="px-2.5 py-0.5 bg-indigo-50 text-indigo-700 font-mono font-bold rounded-lg text-xs">
                Faculty ID: {faculty.facultyId || 'FAC001'}
              </span>
              {faculty.hodId && (
                <span className="px-2.5 py-0.5 bg-purple-50 text-purple-700 border border-purple-200 font-mono font-bold rounded-lg text-xs">
                  HOD ID: {faculty.hodId}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 font-medium">
              {faculty.designation || 'Assistant Professor'} • Department of {department.name || faculty.department?.name || 'Engineering'}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-500">
              <span className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-slate-400" /> {user?.email || faculty.email}</span>
              <span className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-slate-400" /> {user?.phone || faculty.phone || '+91 98765 43210'}</span>
              {(faculty.dob || user?.dob) && (
                <span className="flex items-center gap-1.5 text-indigo-600 font-semibold bg-indigo-50 px-2 py-0.5 rounded-md">
                  DOB: {new Date(faculty.dob || user?.dob).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 w-full sm:w-auto shrink-0">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-bold transition-all min-h-[42px]"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Edit Profile</span>
          </button>
          <button
            type="button"
            onClick={() => setPasswordModalOpen(true)}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all min-h-[42px]"
          >
            <Key className="w-3.5 h-3.5 text-amber-500" />
            <span>Security</span>
          </button>
        </div>
      </div>

      {/* Information Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4 text-xs">
          <h2 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-brand-600" />
            <span>Professional & Academic Details</span>
          </h2>
          <div className="space-y-3 text-slate-600">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-[11px] text-slate-400 block">Date of Birth</span>
              <span className="font-bold text-slate-800 text-xs">
                {(faculty.dob || user?.dob)
                  ? new Date(faculty.dob || user?.dob).toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })
                  : '14 May 1985 (Default)'}
              </span>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-[11px] text-slate-400 block">Highest Qualification</span>
              <span className="font-bold text-slate-800 text-xs">{faculty.qualification || 'M.Tech / Ph.D'}</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-[11px] text-slate-400 block">Experience</span>
              <span className="font-bold text-slate-800 text-xs">{faculty.experienceYears || 5} Years in Teaching & Research</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-[11px] text-slate-400 block">Academic Department</span>
              <span className="font-bold text-slate-800 text-xs">{department.name || 'Computer Science & Engineering'}</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4 text-xs">
          <h2 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-indigo-600" />
            <span>Assigned Teaching Courses</span>
          </h2>
          <div className="space-y-2">
            {(faculty.assignedSubjects || []).length > 0 ? (
              <div className="grid grid-cols-1 gap-2">
                {faculty.assignedSubjects.map((subject) => (
                  <div key={subject._id} className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-100 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-indigo-900 text-xs block">{subject.name}</span>
                      <span className="text-[11px] text-indigo-600 font-mono">{subject.code}</span>
                    </div>
                    <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 rounded-md text-[10px] font-bold">
                      Sem {subject.semester || 5}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 p-4 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                No subjects assigned yet this semester.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Password Change Modal */}
      <Modal
        isOpen={passwordModalOpen}
        onClose={() => setPasswordModalOpen(false)}
        title="Change Account Password"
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

export default FacultyProfile;