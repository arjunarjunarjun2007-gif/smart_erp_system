import React, { useState, useEffect } from 'react';
import {
  KeyRound,
  Plus,
  Edit2,
  CheckCircle2,
  Power,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import Modal from './Modal';
import { feeOfficerAPI } from '../services/api';

const EMPTY_FORM = {
  loginId: '',
  name: '',
  email: '',
  phone: '',
  designation: 'Fees Management Officer',
  password: ''
};

const FeeOfficersSection = ({ onNotify }) => {
  const [officers, setOfficers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [addForm, setAddForm] = useState(EMPTY_FORM);

  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({
    loginId: '',
    name: '',
    email: '',
    phone: '',
    designation: '',
    newPassword: ''
  });

  const loadOfficers = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await feeOfficerAPI.getAll();
      if (res.data?.success) {
        setOfficers(res.data.data || []);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to load Fees Officer accounts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOfficers();
  }, []);

  const handleCreateOfficer = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    try {
      const res = await feeOfficerAPI.create(addForm);
      if (res.data?.success) {
        setIsAddOpen(false);
        setAddForm(EMPTY_FORM);
        onNotify?.(res.data.message || 'Fees Officer Login ID created.');
        await loadOfficers();
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to create Fees Officer account.');
    } finally {
      setSaving(false);
    }
  };

  const handleOpenEdit = (officer) => {
    setEditing(officer);
    setEditForm({
      loginId: officer.loginId || '',
      name: officer.name || '',
      email: officer.email || '',
      phone: officer.phone || '',
      designation: officer.designation || 'Fees Management Officer',
      newPassword: ''
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setErrorMsg('');
    try {
      const payload = { ...editForm };
      if (!payload.newPassword) delete payload.newPassword;
      const res = await feeOfficerAPI.update(editing._id, payload);
      if (res.data?.success) {
        setEditing(null);
        onNotify?.(res.data.message || 'Fees Officer credentials updated.');
        await loadOfficers();
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to update Fees Officer.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (officer) => {
    setErrorMsg('');
    try {
      const nextStatus = officer.status === 'active' ? 'inactive' : 'active';
      const res = await feeOfficerAPI.update(officer._id, { status: nextStatus });
      if (res.data?.success) {
        onNotify?.(`${officer.loginId} is now ${nextStatus === 'active' ? 'Active' : 'Inactive'}.`);
        await loadOfficers();
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to change account status.');
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-cyan-600" />
            <span>Fees Management Portal Login IDs ({officers.length})</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Dedicated Login IDs for sign-in at <span className="font-mono font-bold text-cyan-700">/login/fees</span> — restricted strictly to Fees &amp; Receipt operations
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAddOpen(true)}
          className="px-3.5 py-2 bg-cyan-600 hover:bg-cyan-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-sm min-h-[38px]"
        >
          <Plus className="w-4 h-4" />
          <span>Add Fees Officer Login ID</span>
        </button>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="py-8 text-center text-xs text-slate-400">Loading Fees Officer accounts...</div>
      ) : officers.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-400">No Fees Officer accounts configured.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-100">
              <tr>
                <th className="py-3 px-4">Login ID</th>
                <th className="py-3 px-4">Officer Name &amp; Role</th>
                <th className="py-3 px-4">Official Email / Phone</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {officers.map((o) => {
                const isActive = o.status === 'active';
                return (
                  <tr key={o._id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <span className="font-mono font-extrabold px-2.5 py-1 rounded-lg bg-cyan-50 text-cyan-800 border border-cyan-200">
                        {o.loginId}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{o.name}</div>
                      <div className="text-[11px] text-slate-500">{o.designation}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-slate-700 font-medium">{o.email}</div>
                      {o.phone && <div className="text-[11px] text-slate-400">{o.phone}</div>}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                      }`}>
                        {isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(o)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold inline-flex items-center gap-1"
                        >
                          <KeyRound className="w-3 h-3" />
                          <span>Edit / Reset</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(o)}
                          className={`px-2.5 py-1.5 rounded-lg font-bold inline-flex items-center gap-1 ${
                            isActive
                              ? 'bg-rose-50 hover:bg-rose-100 text-rose-700'
                              : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          <Power className="w-3 h-3" />
                          <span>{isActive ? 'Deactivate' : 'Activate'}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Officer Modal */}
      <Modal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Add Fees Officer Separate Login ID"
      >
        <form onSubmit={handleCreateOfficer} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Login ID (Optional auto-FEE###)
              </label>
              <input
                type="text"
                value={addForm.loginId}
                onChange={(e) => setAddForm((p) => ({ ...p, loginId: e.target.value.toUpperCase() }))}
                placeholder="e.g. FEE002"
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Officer Name *
              </label>
              <input
                type="text"
                value={addForm.name}
                onChange={(e) => setAddForm((p) => ({ ...p, name: e.target.value }))}
                required
                placeholder="e.g. Ms. Priya Nair"
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Official Email *
              </label>
              <input
                type="email"
                value={addForm.email}
                onChange={(e) => setAddForm((p) => ({ ...p, email: e.target.value }))}
                required
                placeholder="accounts@college.edu"
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Initial Password * (min 6 chars)
              </label>
              <input
                type="password"
                minLength={6}
                value={addForm.password}
                onChange={(e) => setAddForm((p) => ({ ...p, password: e.target.value }))}
                required
                placeholder="••••••••"
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Phone</label>
              <input
                type="text"
                value={addForm.phone}
                onChange={(e) => setAddForm((p) => ({ ...p, phone: e.target.value }))}
                placeholder="+91 9876543210"
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Designation</label>
              <input
                type="text"
                value={addForm.designation}
                onChange={(e) => setAddForm((p) => ({ ...p, designation: e.target.value }))}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button type="button" onClick={() => setIsAddOpen(false)} className="px-4 py-2 text-slate-500 text-xs font-semibold">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 bg-cyan-600 hover:bg-cyan-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{saving ? 'Creating...' : 'Create Fees Login ID'}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit / Reset Password Modal */}
      <Modal
        isOpen={!!editing}
        onClose={() => setEditing(null)}
        title={`Edit Credentials — ${editing?.loginId || ''}`}
      >
        <form onSubmit={handleSaveEdit} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Login ID</label>
              <input
                type="text"
                value={editForm.loginId}
                onChange={(e) => setEditForm((p) => ({ ...p, loginId: e.target.value.toUpperCase() }))}
                required
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Name</label>
              <input
                type="text"
                value={editForm.name}
                onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
                required
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Email</label>
              <input
                type="email"
                value={editForm.email}
                onChange={(e) => setEditForm((p) => ({ ...p, email: e.target.value }))}
                required
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Reset Password (optional)
              </label>
              <input
                type="password"
                minLength={6}
                value={editForm.newPassword}
                onChange={(e) => setEditForm((p) => ({ ...p, newPassword: e.target.value }))}
                placeholder="Leave blank to keep current"
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 text-slate-500 text-xs font-semibold">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 bg-cyan-600 hover:bg-cyan-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default FeeOfficersSection;
