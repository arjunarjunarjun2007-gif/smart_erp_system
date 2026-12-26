import React, { useState, useEffect, useMemo } from 'react';
import {
  UserCog,
  Plus,
  Edit2,
  Trash2,
  Eye,
  KeyRound,
  ShieldCheck,
  ShieldOff,
  Users,
  Search,
  Building2,
  CheckCircle2,
  RefreshCw,
  Mail,
  Phone
} from 'lucide-react';
import DataTable from '../../components/DataTable';
import StatCard from '../../components/StatCard';
import Modal from '../../components/Modal';
import { classInchargeAPI } from '../../services/api';

const INITIAL_FORM = {
  name: '',
  employeeId: '',
  loginId: '',
  email: '',
  phone: '+91 98765 00000',
  department: '',
  academicYear: '2025-2026',
  year: 3,
  semester: 5,
  className: '',
  section: 'A',
  password: '',
  accountStatus: 'Active',
  existingFacultyId: '',
  studentIds: []
};

const ClassInchargeManagement = () => {
  const [incharges, setIncharges] = useState([]);
  const [summary, setSummary] = useState({
    totalIncharges: 0,
    activeCount: 0,
    inactiveCount: 0,
    totalAssignedStudents: 0
  });
  const [departments, setDepartments] = useState([]);
  const [allFaculty, setAllFaculty] = useState([]);
  const [allStudents, setAllStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterSem, setFilterSem] = useState('');
  const [filterSection, setFilterSection] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Add / Edit Modal
  const [formOpen, setFormOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [studentPickerSearch, setStudentPickerSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Detail Modal
  const [detailTarget, setDetailTarget] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Reset Credentials Modal
  const [credTarget, setCredTarget] = useState(null);
  const [credLoginId, setCredLoginId] = useState('');
  const [credPassword, setCredPassword] = useState('');
  const [credSaving, setCredSaving] = useState(false);

  const showToast = (msg) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 5000);
  };

  const fetchIncharges = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await classInchargeAPI.getAll({
        search: searchTerm || undefined,
        department: filterDept || undefined,
        semester: filterSem || undefined,
        section: filterSection || undefined,
        status: filterStatus || undefined
      });
      if (res.data?.success) {
        setIncharges(res.data.data || []);
        setSummary(res.data.summary || {});
        if (res.data.departments) setDepartments(res.data.departments);
        if (res.data.faculty) setAllFaculty(res.data.faculty);
        if (res.data.students) setAllStudents(res.data.students);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to load Class Incharges.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIncharges();
  }, [searchTerm, filterDept, filterSem, filterSection, filterStatus]);

  const generateLoginId = () => {
    const suffix = Math.floor(100 + Math.random() * 899);
    setFormData((prev) => ({
      ...prev,
      loginId: `INC${suffix}`,
      employeeId: prev.employeeId || `EMP${suffix}`
    }));
  };

  const handleOpenAdd = () => {
    const suffix = Math.floor(100 + Math.random() * 899);
    const firstDept = departments[0]?._id || '';
    const firstCode = departments[0]?.code || 'CSE';
    setIsEditMode(false);
    setEditingId(null);
    setFormError('');
    setStudentPickerSearch('');
    setFormData({
      ...INITIAL_FORM,
      department: firstDept,
      loginId: `INC${suffix}`,
      employeeId: `EMP${suffix}`,
      className: `Year 3 ${firstCode} - Section A`
    });
    setFormOpen(true);
  };

  const handleOpenEdit = async (row) => {
    setIsEditMode(true);
    setEditingId(row._id);
    setFormError('');
    setStudentPickerSearch('');
    const preAssigned = (row.assignedStudents || []).map((id) => (typeof id === 'object' ? id._id : id));
    setFormData({
      name: row.name || '',
      employeeId: row.employeeId || '',
      loginId: row.loginId || '',
      email: row.email || '',
      phone: row.phone || '',
      department: row.department?._id || row.department || '',
      academicYear: row.academicYear || '2025-2026',
      year: row.year || 3,
      semester: row.semester || 5,
      className: row.className || '',
      section: row.section || 'A',
      password: '',
      accountStatus: row.accountStatus || 'Active',
      existingFacultyId: row.faculty?._id || row.faculty || '',
      studentIds: preAssigned
    });
    setFormOpen(true);
  };

  const handleOpenDetail = async (row) => {
    setDetailTarget(row);
    setDetailLoading(true);
    try {
      const res = await classInchargeAPI.getById(row._id);
      if (res.data?.success) setDetailTarget(res.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      if (isEditMode && editingId) {
        const res = await classInchargeAPI.update(editingId, {
          name: formData.name,
          employeeId: formData.employeeId,
          loginId: formData.loginId,
          email: formData.email,
          phone: formData.phone,
          department: formData.department,
          academicYear: formData.academicYear,
          year: Number(formData.year),
          semester: Number(formData.semester),
          className: formData.className,
          section: formData.section,
          accountStatus: formData.accountStatus,
          studentIds: formData.studentIds
        });
        showToast(res.data?.message || 'Class Incharge updated.');
      } else {
        const res = await classInchargeAPI.create({
          ...formData,
          year: Number(formData.year),
          semester: Number(formData.semester)
        });
        showToast(res.data?.message || 'Class Incharge created.');
      }
      setFormOpen(false);
      fetchIncharges();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to save Class Incharge.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (row) => {
    const nextStatus = row.accountStatus === 'Active' ? 'Inactive' : 'Active';
    try {
      const res = await classInchargeAPI.toggleStatus(row._id, nextStatus);
      showToast(res.data?.message || `Account updated to ${nextStatus}`);
      fetchIncharges();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to toggle status.');
    }
  };

  const handleResetCredentials = async (e) => {
    e.preventDefault();
    if (!credTarget) return;
    setCredSaving(true);
    setFormError('');
    try {
      const res = await classInchargeAPI.resetCredentials(credTarget._id, {
        loginId: credLoginId,
        newPassword: credPassword
      });
      setCredTarget(null);
      setCredPassword('');
      showToast(res.data?.message || 'Login credentials reset securely.');
      fetchIncharges();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to reset credentials.');
    } finally {
      setCredSaving(false);
    }
  };

  const handleDelete = async (row) => {
    if (!window.confirm(`Remove Class Incharge "${row.name}" (${row.loginId})? This will revoke their Class Incharge login.`)) return;
    try {
      const res = await classInchargeAPI.remove(row._id);
      showToast(res.data?.message || 'Class Incharge removed.');
      fetchIncharges();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to remove Class Incharge.');
    }
  };

  const toggleStudentSelection = (id) => {
    setFormData((prev) => {
      const set = new Set(prev.studentIds || []);
      if (set.has(id)) set.delete(id);
      else set.add(id);
      return { ...prev, studentIds: Array.from(set) };
    });
  };

  const filteredPickerStudents = useMemo(() => {
    const q = studentPickerSearch.trim().toLowerCase();
    return allStudents.filter((s) => {
      if (formData.department && (s.department?._id || s.department) !== formData.department) {
        return false;
      }
      if (!q) return true;
      return s.name?.toLowerCase().includes(q) || s.studentId?.toLowerCase().includes(q);
    });
  }, [allStudents, formData.department, studentPickerSearch]);

  const columns = [
    {
      header: 'Class Incharge & IDs',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-teal-600 to-cyan-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
            {row.name?.[0] || 'C'}
          </div>
          <div>
            <h4 className="font-bold text-slate-900">{row.name}</h4>
            <div className="flex items-center gap-1.5 text-[11px] font-mono">
              <span className="px-1.5 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-200 font-bold">
                Login: {row.loginId}
              </span>
              <span className="text-slate-400">Emp: {row.employeeId}</span>
            </div>
          </div>
        </div>
      )
    },
    {
      header: 'Contact Details',
      render: (row) => (
        <div className="text-xs text-slate-600 space-y-0.5">
          <div className="flex items-center gap-1"><Mail className="w-3 h-3 text-slate-400" /> {row.email}</div>
          <div className="flex items-center gap-1 text-slate-400"><Phone className="w-3 h-3" /> {row.phone}</div>
        </div>
      )
    },
    {
      header: 'Assigned Class & Dept',
      render: (row) => (
        <div>
          <span className="font-semibold text-slate-800 block">{row.department?.name || 'Department'}</span>
          <span className="text-[11px] text-slate-500">
            {row.className} • Sem {row.semester} • Sec {row.section} ({row.academicYear})
          </span>
        </div>
      )
    },
    {
      header: 'Students',
      render: (row) => (
        <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-extrabold">
          {row.assignedStudentsCount || 0} Assigned
        </span>
      )
    },
    {
      header: 'Status',
      render: (row) => (
        <span
          className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
            row.accountStatus === 'Active'
              ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
              : 'bg-rose-100 text-rose-700 border border-rose-200'
          }`}
        >
          {row.accountStatus}
        </span>
      )
    },
    {
      header: 'Actions',
      className: 'text-right',
      cellClassName: 'text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => handleOpenDetail(row)}
            className="p-1.5 text-slate-500 hover:text-brand-600 hover:bg-slate-100 rounded-lg"
            title="View Class Incharge & Roster Details"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleOpenEdit(row)}
            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-slate-100 rounded-lg"
            title="Edit Details & Assign Students"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setCredTarget(row);
              setCredLoginId(row.loginId);
              setCredPassword('');
              setFormError('');
            }}
            className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg"
            title="Reset Login Credentials"
          >
            <KeyRound className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleToggleStatus(row)}
            className={`p-1.5 rounded-lg ${
              row.accountStatus === 'Active'
                ? 'text-rose-500 hover:bg-rose-50'
                : 'text-emerald-600 hover:bg-emerald-50'
            }`}
            title={row.accountStatus === 'Active' ? 'Deactivate Account' : 'Activate Account'}
          >
            {row.accountStatus === 'Active' ? <ShieldOff className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => handleDelete(row)}
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
            title="Delete Class Incharge"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Class Incharge Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Create Class Incharge accounts, assign Login IDs & encrypted credentials, map classes/sections/students, and control account status
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-md shadow-teal-600/20 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Class Incharge</span>
        </button>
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

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Class Incharges" value={summary.totalIncharges || 0} subtitle="Configured class advisors" icon={UserCog} color="blue" />
        <StatCard title="Active Accounts" value={summary.activeCount || 0} subtitle="Enabled login access" icon={ShieldCheck} color="emerald" />
        <StatCard title="Deactivated Accounts" value={summary.inactiveCount || 0} subtitle="Suspended access" icon={ShieldOff} color="rose" />
        <StatCard title="Assigned Students" value={summary.totalAssignedStudents || 0} subtitle="Covered across sections" icon={Users} color="purple" />
      </div>

      {/* Filters */}
      <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-xs flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by name, Employee ID, Login ID, or email..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          />
        </div>

        <select
          value={filterDept}
          onChange={(e) => setFilterDept(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium min-h-[38px]"
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d._id} value={d._id}>{d.code} — {d.name}</option>
          ))}
        </select>

        <select
          value={filterSem}
          onChange={(e) => setFilterSem(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium min-h-[38px]"
        >
          <option value="">All Semesters</option>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
            <option key={s} value={s}>Sem {s}</option>
          ))}
        </select>

        <select
          value={filterSection}
          onChange={(e) => setFilterSection(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium min-h-[38px]"
        >
          <option value="">All Sections</option>
          {['A', 'B', 'C', 'D'].map((sec) => (
            <option key={sec} value={sec}>Sec {sec}</option>
          ))}
        </select>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium min-h-[38px]"
        >
          <option value="">All Account Status</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        data={incharges}
        loading={loading}
        emptyMessage="No Class Incharge records found matching filters"
      />

      {/* Add / Edit Class Incharge Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={isEditMode ? `Edit Class Incharge — ${formData.name}` : 'Add New Class Incharge'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {formError}
            </div>
          )}

          {!isEditMode && allFaculty.length > 0 && (
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Prefill From Existing Faculty (Optional)
              </label>
              <select
                value={formData.existingFacultyId}
                onChange={(e) => {
                  const f = allFaculty.find((item) => item._id === e.target.value);
                  if (f) {
                    setFormData((prev) => ({
                      ...prev,
                      existingFacultyId: f._id,
                      name: f.name,
                      employeeId: f.facultyId,
                      email: prev.email || `${f.facultyId.toLowerCase()}.incharge@college.edu`,
                      phone: f.phone || prev.phone,
                      department: f.department?._id || f.department || prev.department
                    }));
                  } else {
                    setFormData((prev) => ({ ...prev, existingFacultyId: '' }));
                  }
                }}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                <option value="">-- Create Brand New Class Incharge Profile --</option>
                {allFaculty.map((f) => (
                  <option key={f._id} value={f._id}>{f.name} ({f.facultyId})</option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Full Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Employee ID</label>
              <input
                type="text"
                value={formData.employeeId}
                onChange={(e) => setFormData({ ...formData, employeeId: e.target.value.toUpperCase() })}
                required
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Unique Login ID</label>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={formData.loginId}
                  onChange={(e) => setFormData({ ...formData, loginId: e.target.value.toUpperCase() })}
                  required
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold"
                />
                <button
                  type="button"
                  onClick={generateLoginId}
                  className="p-2.5 bg-teal-50 text-teal-700 hover:bg-teal-100 rounded-xl shrink-0"
                  title="Generate Unique Login ID"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Email Address</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Phone Number</label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                required
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Department</label>
              <select
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                required
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>{d.code} — {d.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Academic Year</label>
              <input
                type="text"
                value={formData.academicYear}
                onChange={(e) => setFormData({ ...formData, academicYear: e.target.value })}
                required
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Account Status</label>
              <select
                value={formData.accountStatus}
                onChange={(e) => setFormData({ ...formData, accountStatus: e.target.value })}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Year (1-4)</label>
              <select
                value={formData.year}
                onChange={(e) => setFormData({ ...formData, year: Number(e.target.value) })}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                {[1, 2, 3, 4].map((y) => <option key={y} value={y}>Year {y}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Semester</label>
              <select
                value={formData.semester}
                onChange={(e) => setFormData({ ...formData, semester: Number(e.target.value) })}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => <option key={s} value={s}>Sem {s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Section</label>
              <select
                value={formData.section}
                onChange={(e) => setFormData({ ...formData, section: e.target.value })}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                {['A', 'B', 'C', 'D'].map((sec) => <option key={sec} value={sec}>Section {sec}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Class Name</label>
              <input
                type="text"
                value={formData.className}
                onChange={(e) => setFormData({ ...formData, className: e.target.value })}
                required
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
          </div>

          {!isEditMode && (
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Initial Password (Encrypted with bcrypt; min 6 chars)
              </label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                required
                minLength={6}
                placeholder="Enter secure initial password"
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
          )}

          {/* Assign Students Multi-select */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700">
                Assign Students to Class ({formData.studentIds?.length || 0} selected)
              </span>
              <input
                type="text"
                value={studentPickerSearch}
                onChange={(e) => setStudentPickerSearch(e.target.value)}
                placeholder="Filter students..."
                className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-[11px]"
              />
            </div>
            <div className="max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
              {filteredPickerStudents.slice(0, 30).map((stu) => {
                const checked = (formData.studentIds || []).includes(stu._id);
                return (
                  <label
                    key={stu._id}
                    className={`flex items-center gap-2 p-2 rounded-xl border cursor-pointer ${
                      checked ? 'bg-teal-50 border-teal-300 text-teal-900 font-bold' : 'bg-white border-slate-100 text-slate-700'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleStudentSelection(stu._id)}
                    />
                    <span className="truncate">{stu.name} ({stu.studentId})</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button type="button" onClick={() => setFormOpen(false)} className="px-4 py-2 text-slate-500 text-xs font-semibold">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold shadow-sm"
            >
              {saving ? 'Saving...' : isEditMode ? 'Update Class Incharge' : 'Create Class Incharge'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Reset Credentials Modal */}
      <Modal
        isOpen={!!credTarget}
        onClose={() => setCredTarget(null)}
        title={`Reset Login Credentials — ${credTarget?.name || ''}`}
      >
        <form onSubmit={handleResetCredentials} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {formError}
            </div>
          )}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Unique Login ID</label>
            <input
              type="text"
              value={credLoginId}
              onChange={(e) => setCredLoginId(e.target.value.toUpperCase())}
              required
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              New Password (min 6 characters, stored hashed)
            </label>
            <input
              type="password"
              value={credPassword}
              onChange={(e) => setCredPassword(e.target.value)}
              required
              minLength={6}
              placeholder="Enter new secure password"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button type="button" onClick={() => setCredTarget(null)} className="px-4 py-2 text-slate-500 text-xs font-semibold">
              Cancel
            </button>
            <button
              type="submit"
              disabled={credSaving}
              className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold"
            >
              {credSaving ? 'Updating...' : 'Reset Credentials'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Detail Modal */}
      <Modal
        isOpen={!!detailTarget}
        onClose={() => setDetailTarget(null)}
        title={`Class Incharge Details — ${detailTarget?.name || ''}`}
        size="lg"
      >
        {detailLoading ? (
          <div className="py-10 text-center text-xs text-slate-400">Loading assigned class roster...</div>
        ) : detailTarget && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <div><span className="text-slate-400 block">Login ID</span><strong className="font-mono text-teal-700">{detailTarget.loginId}</strong></div>
              <div><span className="text-slate-400 block">Employee ID</span><strong className="font-mono">{detailTarget.employeeId}</strong></div>
              <div><span className="text-slate-400 block">Status</span><strong>{detailTarget.accountStatus}</strong></div>
              <div><span className="text-slate-400 block">Department</span><strong>{detailTarget.department?.name}</strong></div>
              <div><span className="text-slate-400 block">Class / Section</span><strong>{detailTarget.className} (Sec {detailTarget.section})</strong></div>
              <div><span className="text-slate-400 block">Sem / Academic Year</span><strong>Sem {detailTarget.semester} • {detailTarget.academicYear}</strong></div>
            </div>

            <div>
              <h4 className="font-extrabold text-slate-800 mb-2">
                Assigned Class Roster ({detailTarget.classRoster?.length || detailTarget.assignedStudentsCount || 0} Students)
              </h4>
              <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 border border-slate-100 rounded-2xl">
                {(detailTarget.classRoster || detailTarget.assignedStudentsPreview || []).map((st) => (
                  <div key={st._id} className="p-2.5 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-800">{st.name}</span>
                      <span className="ml-2 font-mono text-[11px] text-slate-400">{st.studentId}</span>
                    </div>
                    <span className="text-slate-500">Sem {st.semester} - Sec {st.section}</span>
                  </div>
                ))}
                {(detailTarget.classRoster?.length || detailTarget.assignedStudentsPreview?.length || 0) === 0 && (
                  <p className="p-6 text-center text-slate-400">No students currently assigned to this class section.</p>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default ClassInchargeManagement;
