import React, { useState } from 'react';
import { Save, X } from 'lucide-react';

const ProfileEditor = ({ role, profile, onSave, onCancel }) => {
  const isStudent = role === 'student';
  const isAdmin = role === 'admin';
  const isHOD = role === 'hod';
  const isFaculty = role === 'faculty' || role === 'class_incharge';

  const [form, setForm] = useState({
    name: profile?.name || '',
    email: profile?.email || '',
    phone: profile?.phone || '',
    dob: profile?.dob ? new Date(profile.dob).toISOString().split('T')[0] : '',
    designation: profile?.designation || (isAdmin ? 'System Administrator' : isHOD ? 'Professor & HOD' : 'Assistant Professor'),
    qualification: profile?.qualification || '',
    experienceYears: profile?.experienceYears ?? 0,
    address: {
      street: profile?.address?.street || '',
      city: profile?.address?.city || '',
      state: profile?.address?.state || '',
      pincode: profile?.address?.pincode || ''
    },
    parentDetails: {
      phone: profile?.parentDetails?.phone || '',
      email: profile?.parentDetails?.email || ''
    }
  });
  const [saving, setSaving] = useState(false);

  const updateField = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const updateNested = (group, field, value) => setForm((current) => ({
    ...current,
    [group]: { ...current[group], [field]: value }
  }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      if (isStudent) {
        await onSave({
          name: form.name,
          email: form.email,
          phone: form.phone,
          dob: form.dob || null,
          address: form.address,
          parentDetails: { ...profile.parentDetails, ...form.parentDetails }
        });
      } else if (isAdmin) {
        await onSave({
          name: form.name,
          email: form.email,
          phone: form.phone,
          dob: form.dob || null,
          designation: form.designation
        });
      } else {
        // HOD or Faculty
        await onSave({
          name: form.name,
          email: form.email,
          phone: form.phone,
          dob: form.dob || null,
          designation: form.designation,
          qualification: form.qualification,
          experienceYears: Number(form.experienceYears) || 0
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const inputClass = 'w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 bg-slate-50 focus:bg-white transition-colors';

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-6 sm:p-7 border border-brand-100 shadow-xl space-y-5 animate-fade-in">
      <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900">
            {isAdmin ? 'Edit Administrator Profile' : isHOD ? 'Edit HOD Profile' : isFaculty ? 'Edit Faculty Profile' : 'Edit Student Profile'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">Keep contact and personal credentials current across the ERP system.</p>
        </div>
        <button type="button" onClick={onCancel} className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100" aria-label="Cancel editing">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="text-xs font-bold text-slate-700">
          Full Name
          <input className={`${inputClass} mt-1.5`} type="text" value={form.name} onChange={(e) => updateField('name', e.target.value)} required />
        </label>

        <label className="text-xs font-bold text-slate-700">
          Email Address
          <input className={`${inputClass} mt-1.5`} type="email" value={form.email} onChange={(e) => updateField('email', e.target.value)} required />
        </label>

        <label className="text-xs font-bold text-slate-700">
          Phone Number
          <input className={`${inputClass} mt-1.5`} type="tel" value={form.phone} onChange={(e) => updateField('phone', e.target.value)} placeholder="+91 98765 43210" required />
        </label>

        <label className="text-xs font-bold text-slate-700">
          Date of Birth (DOB)
          <input className={`${inputClass} mt-1.5`} type="date" value={form.dob} onChange={(e) => updateField('dob', e.target.value)} />
        </label>

        {(isAdmin || isHOD || isFaculty) && (
          <label className="text-xs font-bold text-slate-700">
            Designation / Title
            <input className={`${inputClass} mt-1.5`} type="text" value={form.designation} onChange={(e) => updateField('designation', e.target.value)} placeholder="e.g. Professor & HOD / System Admin" />
          </label>
        )}

        {(isHOD || isFaculty) && (
          <>
            <label className="text-xs font-bold text-slate-700">
              Highest Qualification
              <input className={`${inputClass} mt-1.5`} type="text" value={form.qualification} onChange={(e) => updateField('qualification', e.target.value)} placeholder="e.g. Ph.D in Computer Science" />
            </label>

            <label className="text-xs font-bold text-slate-700">
              Total Experience (Years)
              <input className={`${inputClass} mt-1.5`} type="number" min="0" max="60" value={form.experienceYears} onChange={(e) => updateField('experienceYears', e.target.value)} />
            </label>
          </>
        )}
      </div>

      {isStudent && (
        <>
          <div>
            <h3 className="text-sm font-extrabold text-slate-800 mb-3">Permanent Address</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {Object.entries({ street: 'Street', city: 'City', state: 'State', pincode: 'PIN Code' }).map(([field, label]) => (
                <label key={field} className="text-xs font-bold text-slate-700">
                  {label}
                  <input className={`${inputClass} mt-1.5`} value={form.address[field]} onChange={(event) => updateNested('address', field, event.target.value)} />
                </label>
              ))}
            </div>
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-800 mb-3">Parent or Guardian Contact</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {Object.entries({ phone: 'Phone Number', email: 'Email Address' }).map(([field, label]) => (
                <label key={field} className="text-xs font-bold text-slate-700">
                  {label}
                  <input className={`${inputClass} mt-1.5`} type={field === 'email' ? 'email' : 'tel'} value={form.parentDetails[field]} onChange={(event) => updateNested('parentDetails', field, event.target.value)} />
                </label>
              ))}
            </div>
          </div>
        </>
      )}

      <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
        <button type="button" onClick={onCancel} className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100">Cancel</button>
        <button type="submit" disabled={saving} className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold flex items-center gap-2 shadow-md shadow-brand-600/20 disabled:opacity-60 transition-all">
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </form>
  );
};

export default ProfileEditor;
