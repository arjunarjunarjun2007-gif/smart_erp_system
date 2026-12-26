import React, { useState, useEffect } from 'react';
import {
  UserCheck,
  Plus,
  Edit2,
  Trash2,
  Eye,
  Mail,
  Phone,
  Building2,
  GraduationCap,
  Users,
  BookOpen,
  Award,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Shield,
  Briefcase
} from 'lucide-react';
import DataTable from '../../components/DataTable';
import StatCard from '../../components/StatCard';
import Modal from '../../components/Modal';
import { hodAPI, departmentAPI, facultyAPI } from '../../services/api';

const HODManagement = () => {
  const [hodList, setHodList] = useState([]);
  const [summary, setSummary] = useState({
    totalHods: 0,
    totalDepartments: 0,
    coveredDepartments: 0,
    vacantDepartmentsCount: 0,
    totalStudentsSupervised: 0,
  });
  const [vacantDepartments, setVacantDepartments] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [allFaculty, setAllFaculty] = useState([]);

  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [feedback, setFeedback] = useState('');

  // Detail Modal State
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [hodDetail, setHodDetail] = useState(null);

  // Add / Edit Modal State
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [addMode, setAddMode] = useState('new'); // 'new' | 'promote'
  const [editingHodId, setEditingHodId] = useState(null);
  const [formSaving, setFormSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [formData, setFormData] = useState({
    existingFacultyId: '',
    hodId: '',
    facultyId: '',
    name: '',
    email: '',
    facultyEmail: '',
    phone: '+91 98765 00000',
    dob: '1980-05-14',
    department: '',
    qualification: 'Ph.D in Engineering & Research',
    experienceYears: 12,
    password: '',
  });

  // Remove Modal State
  const [removeTarget, setRemoveTarget] = useState(null);
  const [keepAsFaculty, setKeepAsFaculty] = useState(false);
  const [removing, setRemoving] = useState(false);

  const fetchHods = async () => {
    setLoading(true);
    try {
      const res = await hodAPI.getAll({
        search: searchTerm || undefined,
        department: selectedDept || undefined,
      });
      if (res.data?.success) {
        setHodList(res.data.data || []);
        setSummary(res.data.summary || {});
        setVacantDepartments(res.data.vacantDepartments || []);
      }
    } catch (err) {
      console.error('Failed to fetch HOD list:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchMetadata = async () => {
    try {
      const [dRes, fRes] = await Promise.all([
        departmentAPI.getAll(),
        facultyAPI.getAll({ limit: 200 }),
      ]);
      if (dRes.data?.success) setDepartments(dRes.data.data || []);
      if (fRes.data?.success) setAllFaculty(fRes.data.data || []);
    } catch (err) {
      console.error('Failed to fetch departments/faculty:', err);
    }
  };

  useEffect(() => {
    fetchMetadata();
  }, []);

  useEffect(() => {
    fetchHods();
  }, [searchTerm, selectedDept]);

  const handleOpenDetail = async (row) => {
    setDetailModalOpen(true);
    setDetailLoading(true);
    setHodDetail(row);
    try {
      const res = await hodAPI.getById(row._id);
      if (res.data?.success) {
        setHodDetail(res.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch HOD detail:', err);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleOpenAdd = (preselectedDeptId = '') => {
    setIsEditMode(false);
    setAddMode('new');
    setEditingHodId(null);
    setFormError('');
    const defaultDept = preselectedDeptId || vacantDepartments[0]?._id || departments[0]?._id || '';
    const promotable = allFaculty.filter((f) => !f.isHOD);
    const numSuffix = Math.floor(100 + Math.random() * 899);
    const firstProm = promotable[0];
    setFormData({
      existingFacultyId: firstProm?._id || '',
      hodId: `HOD${numSuffix}`,
      facultyId: `FAC${numSuffix}`,
      name: '',
      email: '',
      facultyEmail: '',
      phone: '+91 98765 00000',
      dob: '1980-05-14',
      department: defaultDept,
      qualification: 'Ph.D in Computer Science & Engineering',
      experienceYears: 12,
      password: '',
    });
    setFormModalOpen(true);
  };

  const handleOpenEdit = (row) => {
    setIsEditMode(true);
    setAddMode('new');
    setEditingHodId(row._id);
    setFormError('');
    setFormData({
      existingFacultyId: '',
      hodId: row.hodId || '',
      facultyId: row.facultyId || '',
      name: row.name || '',
      email: row.hodAccount?.email || row.email || '',
      facultyEmail: row.facultyAccount?.email || row.email || '',
      phone: row.phone || '',
      dob: row.dob ? new Date(row.dob).toISOString().split('T')[0] : '1980-05-14',
      department: row.department?._id || '',
      qualification: row.qualification || 'Ph.D',
      experienceYears: row.experienceYears || 10,
      password: '',
    });
    setDetailModalOpen(false);
    setFormModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormSaving(true);
    setFormError('');
    try {
      if (isEditMode) {
        const res = await hodAPI.update(editingHodId, {
          hodId: formData.hodId,
          facultyId: formData.facultyId,
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          dob: formData.dob,
          department: formData.department,
          qualification: formData.qualification,
          experienceYears: Number(formData.experienceYears) || 0,
          ...(formData.password ? { password: formData.password } : {}),
        });
        if (res.data?.success) {
          setFeedback(res.data.message || `Updated HOD "${formData.name}".`);
        }
      } else if (addMode === 'promote') {
        if (!formData.existingFacultyId) {
          setFormError('Please select a faculty member to appoint as HOD.');
          setFormSaving(false);
          return;
        }
        const res = await hodAPI.create({
          existingFacultyId: formData.existingFacultyId,
          hodId: formData.hodId,
          department: formData.department,
          qualification: formData.qualification,
          experienceYears: formData.experienceYears,
        });
        if (res.data?.success) {
          setFeedback(res.data.message || 'Faculty appointed as HOD successfully.');
        }
      } else {
        const res = await hodAPI.create({
          hodId: formData.hodId,
          facultyId: formData.facultyId,
          name: formData.name,
          email: formData.email,
          ...(formData.facultyEmail ? { facultyEmail: formData.facultyEmail } : {}),
          phone: formData.phone,
          dob: formData.dob,
          department: formData.department,
          qualification: formData.qualification,
          experienceYears: Number(formData.experienceYears) || 10,
          ...(formData.password ? { password: formData.password } : {}),
        });
        if (res.data?.success) {
          setFeedback(res.data.message || `Added HOD "${formData.name}" successfully.`);
        }
      }
      setFormModalOpen(false);
      await Promise.all([fetchHods(), fetchMetadata()]);
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to save HOD details.');
    } finally {
      setFormSaving(false);
    }
  };

  const handleConfirmRemove = async () => {
    if (!removeTarget) return;
    setRemoving(true);
    try {
      const res = await hodAPI.remove(removeTarget._id, {
        keepFaculty: keepAsFaculty ? 'true' : 'false',
      });
      if (res.data?.success) {
        setFeedback(res.data.message || `Removed HOD "${removeTarget.name}".`);
      }
      setRemoveTarget(null);
      setDetailModalOpen(false);
      await Promise.all([fetchHods(), fetchMetadata()]);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to remove HOD.');
    } finally {
      setRemoving(false);
    }
  };

  const promotableFaculty = allFaculty.filter((f) => !f.isHOD);

  const columns = [
    {
      header: 'HOD Profile',
      render: (row) => (
        <button
          type="button"
          onClick={() => handleOpenDetail(row)}
          className="flex items-center gap-3 text-left group cursor-pointer"
        >
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-brand-600 to-indigo-700 text-white font-extrabold text-sm flex items-center justify-center shrink-0 shadow-xs">
            {row.name?.[0] || 'H'}
          </div>
          <div>
            <h4 className="font-extrabold text-slate-900 group-hover:text-brand-600 transition-colors">
              {row.name}
            </h4>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 mt-1">
              {row.hodId && (
                <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 font-mono font-bold text-[10px]">
                  HOD: {row.hodId}
                </span>
              )}
              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 font-mono font-bold text-[10px]">
                FAC: {row.facultyId}
              </span>
              <span>• {row.qualification}</span>
            </div>
          </div>
        </button>
      ),
    },
    {
      header: 'Managed Department',
      render: (row) => (
        <div>
          {row.department ? (
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-100 font-extrabold text-[11px]">
                {row.department.code}
              </span>
              <span className="font-bold text-slate-800 text-xs">{row.department.name}</span>
            </div>
          ) : (
            <span className="px-2 py-0.5 rounded-lg bg-amber-50 text-amber-700 text-[11px] font-bold">
              Unassigned
            </span>
          )}
          <p className="text-[11px] text-slate-400 mt-1">
            Exp: <strong className="text-slate-600">{row.experienceYears || 0} yrs</strong>
            {row.isDepartmentChair && (
              <span className="ml-2 text-emerald-600 font-semibold">• Official Dept Chair</span>
            )}
          </p>
        </div>
      ),
    },
    {
      header: 'Department Metrics',
      render: (row) => {
        const st = row.departmentStats || {};
        return (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold">
              {st.studentCount || 0} Students
            </span>
            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold">
              {st.facultyCount || 0} Faculty
            </span>
            <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-bold">
              CGPA {st.avgCgpa || 0}
            </span>
          </div>
        );
      },
    },
    {
      header: 'Contact & Login',
      render: (row) => (
        <div className="text-xs text-slate-600 space-y-0.5">
          <p className="flex items-center gap-1.5 font-medium">
            <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate max-w-[180px]">{row.hodAccount?.email || row.email}</span>
          </p>
          <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <Phone className="w-3 h-3 text-slate-400 shrink-0" />
            <span>{row.phone}</span>
          </p>
        </div>
      ),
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
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-brand-700 bg-brand-50 hover:bg-brand-100 rounded-xl transition-colors"
            title="Show HOD Details"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Details</span>
          </button>
          <button
            type="button"
            onClick={() => handleOpenEdit(row)}
            className="p-2 text-slate-400 hover:text-blue-600 hover:bg-slate-100 rounded-xl transition-colors"
            title="Edit HOD"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setRemoveTarget(row);
              setKeepAsFaculty(Boolean(row.hasFacultyAccount));
            }}
            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
            title="Remove HOD"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            HOD Management & Department Heads
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Inspect detailed Head of Department profiles, view supervised department analytics, and add or remove HODs
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleOpenAdd()}
          className="px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-brand-600/20 transition-all self-start sm:self-auto min-h-[40px]"
        >
          <Plus className="w-4 h-4" />
          <span>Add HOD</span>
        </button>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{feedback}</span>
          </div>
          <button type="button" onClick={() => setFeedback('')} className="text-emerald-700 hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Active HODs"
          value={summary.totalHods || hodList.length}
          subtitle="Appointed academic heads"
          icon={UserCheck}
          color="brand"
        />
        <StatCard
          title="Departments Covered"
          value={`${summary.coveredDepartments || 0} / ${summary.totalDepartments || departments.length}`}
          subtitle="Active leadership assigned"
          icon={Building2}
          color="indigo"
        />
        <StatCard
          title="Vacant HOD Chairs"
          value={summary.vacantDepartmentsCount || vacantDepartments.length}
          subtitle={vacantDepartments.length > 0 ? 'Needs HOD assignment' : 'All departments covered'}
          icon={AlertTriangle}
          color={vacantDepartments.length > 0 ? 'amber' : 'emerald'}
        />
        <StatCard
          title="Supervised Students"
          value={summary.totalStudentsSupervised || 0}
          subtitle="Across HOD-led departments"
          icon={Users}
          color="emerald"
        />
      </div>

      {/* Vacant Departments Action Strip */}
      {vacantDepartments.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <div>
              <strong>Departments awaiting HOD assignment:</strong>{' '}
              <span>{vacantDepartments.map((d) => `${d.name} (${d.code})`).join(', ')}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {vacantDepartments.map((d) => (
              <button
                key={d._id}
                type="button"
                onClick={() => handleOpenAdd(d._id)}
                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-all"
              >
                + Assign {d.code} HOD
              </button>
            ))}
          </div>
        </div>
      )}

      {/* HOD Directory DataTable */}
      <DataTable
        columns={columns}
        data={hodList}
        loading={loading}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Search HOD by name, ID, email, qualification, or department..."
        emptyMessage="No Heads of Department found"
        actions={
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d._id} value={d._id}>
                {d.name} ({d.code})
              </option>
            ))}
          </select>
        }
      />

      {/* HOD Detail Inspection Modal */}
      <Modal
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        title={`HOD Detail: ${hodDetail?.name || ''}`}
        size="xl"
      >
        {detailLoading && !hodDetail ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : hodDetail ? (
          <div className="space-y-6">
            {/* Top Profile Card */}
            <div className="p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-navy-950 to-brand-950 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center text-xl font-black shrink-0">
                  {hodDetail.name?.[0] || 'H'}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-extrabold">{hodDetail.name}</h3>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[10px] font-bold">
                      {hodDetail.designation || 'Head of Department'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1">
                    HOD ID: <strong className="font-mono text-white">{hodDetail.hodId || hodDetail.hodAccount?.username?.toUpperCase() || 'Not Set'}</strong> •{' '}
                    Faculty ID: <strong className="font-mono text-white">{hodDetail.facultyId}</strong> •{' '}
                    {hodDetail.qualification} ({hodDetail.experienceYears || 0} Yrs)
                  </p>
                  {hodDetail.department && (
                    <p className="text-xs text-brand-300 font-semibold mt-1 flex items-center gap-1">
                      <Building2 className="w-3.5 h-3.5" />
                      {hodDetail.department.name} ({hodDetail.department.code})
                    </p>
                  )}
                </div>
              </div>

              <div className="text-left sm:text-right text-xs text-slate-300 space-y-1 shrink-0">
                <p>
                  Dual Login Access:{' '}
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold text-[10px]">
                    2 Portal IDs Active
                  </span>
                </p>
                <p className="font-mono text-[11px] text-white">
                  {hodDetail.hodId || 'HOD'} &bull; {hodDetail.facultyId}
                </p>
              </div>
            </div>

            {/* Dual Login Credentials Box */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 block">
                    Login ID 1 &bull; HOD Portal Access
                  </span>
                  <p className="font-mono font-black text-indigo-950 text-sm mt-0.5">
                    {hodDetail.hodId || hodDetail.hodAccount?.username?.toUpperCase() || 'HOD001'}
                  </p>
                  <p className="text-[11px] text-indigo-700 mt-0.5">
                    Email: {hodDetail.hodAccount?.email || hodDetail.email}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-xl bg-indigo-600 text-white text-[10px] font-extrabold uppercase shrink-0">
                  Role: HOD
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-600 block">
                    Login ID 2 &bull; Faculty Portal Access
                  </span>
                  <p className="font-mono font-black text-slate-900 text-sm mt-0.5">
                    {hodDetail.facultyId}
                  </p>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    Email: {hodDetail.facultyAccount?.email || hodDetail.email}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-xl bg-slate-800 text-white text-[10px] font-extrabold uppercase shrink-0">
                  Role: Faculty
                </span>
              </div>
            </div>

            {/* Contact & Identity Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Email Address</span>
                <p className="font-bold text-slate-800 mt-0.5 break-all">{hodDetail.email}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Phone Number</span>
                <p className="font-bold text-slate-800 mt-0.5">{hodDetail.phone || 'Not provided'}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Date of Birth</span>
                <p className="font-bold text-slate-800 mt-0.5">
                  {hodDetail.dob ? new Date(hodDetail.dob).toLocaleDateString() : 'N/A'}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Joining Date</span>
                <p className="font-bold text-slate-800 mt-0.5">
                  {hodDetail.joiningDate ? new Date(hodDetail.joiningDate).toLocaleDateString() : 'N/A'}
                </p>
              </div>
            </div>

            {/* Department Supervision Metrics */}
            <div>
              <h4 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-brand-600" />
                Supervised Department Performance & Scale
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {[
                  { label: 'Active Students', value: hodDetail.departmentStats?.studentCount ?? 0, Icon: Users },
                  { label: 'Faculty Staff', value: hodDetail.departmentStats?.facultyCount ?? 0, Icon: GraduationCap },
                  { label: 'Subjects', value: hodDetail.departmentStats?.subjectCount ?? 0, Icon: BookOpen },
                  { label: 'Avg CGPA', value: hodDetail.departmentStats?.avgCgpa ?? 0, Icon: Award },
                  { label: 'Avg Attendance', value: `${hodDetail.departmentStats?.avgAttendance ?? 0}%`, Icon: Calendar },
                  { label: 'Placed Students', value: hodDetail.departmentStats?.placedCount ?? 0, Icon: Briefcase },
                ].map((metric, idx) => (
                  <div key={idx} className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-center">
                    <metric.Icon className="w-4 h-4 text-brand-600 mx-auto mb-1" />
                    <p className="text-lg font-black text-slate-900">{metric.value}</p>
                    <p className="text-[10px] font-semibold text-slate-500">{metric.label}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Faculty & Subjects Breakdown */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50 space-y-2.5">
                <h5 className="text-xs font-extrabold text-slate-800">
                  Department Faculty ({hodDetail.departmentFaculty?.length || 0})
                </h5>
                <div className="max-h-44 overflow-y-auto space-y-1.5">
                  {(hodDetail.departmentFaculty || []).map((f) => (
                    <div key={f._id} className="p-2.5 rounded-xl bg-white border border-slate-100 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-bold text-slate-800">{f.name}</p>
                        <p className="text-[10px] text-slate-500">{f.facultyId} • {f.designation}</p>
                      </div>
                      {f.isHOD && (
                        <span className="px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 font-bold text-[10px]">
                          HOD
                        </span>
                      )}
                    </div>
                  ))}
                  {(!hodDetail.departmentFaculty || hodDetail.departmentFaculty.length === 0) && (
                    <p className="text-xs text-slate-400">No faculty records in this department.</p>
                  )}
                </div>
              </div>

              <div className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50 space-y-2.5">
                <h5 className="text-xs font-extrabold text-slate-800">
                  Department Subjects ({hodDetail.departmentSubjects?.length || hodDetail.assignedSubjects?.length || 0})
                </h5>
                <div className="max-h-44 overflow-y-auto flex flex-wrap gap-1.5 content-start">
                  {(hodDetail.departmentSubjects || hodDetail.assignedSubjects || []).map((sub) => (
                    <span
                      key={sub._id}
                      className="px-2.5 py-1 rounded-xl bg-white border border-slate-200 text-[11px] font-semibold text-slate-700"
                    >
                      {sub.code}: {sub.name}
                    </span>
                  ))}
                  {(!hodDetail.departmentSubjects?.length && !hodDetail.assignedSubjects?.length) && (
                    <p className="text-xs text-slate-400">No subjects assigned yet.</p>
                  )}
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setRemoveTarget(hodDetail);
                  setKeepAsFaculty(Boolean(hodDetail.hasFacultyAccount));
                }}
                className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove HOD
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenEdit(hodDetail)}
                  className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  Edit HOD
                </button>
                <button
                  type="button"
                  onClick={() => setDetailModalOpen(false)}
                  className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Add / Appoint / Edit HOD Modal */}
      <Modal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title={isEditMode ? `Edit HOD: ${formData.name}` : 'Add / Appoint Head of Department'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {formError}
            </div>
          )}

          {!isEditMode && (
            <div className="flex p-1 bg-slate-100 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setAddMode('new')}
                className={`flex-1 py-2 rounded-lg transition-all ${
                  addMode === 'new' ? 'bg-white text-brand-700 shadow-2xs' : 'text-slate-500'
                }`}
              >
                Create New HOD Account
              </button>
              <button
                type="button"
                onClick={() => setAddMode('promote')}
                className={`flex-1 py-2 rounded-lg transition-all ${
                  addMode === 'promote' ? 'bg-white text-brand-700 shadow-2xs' : 'text-slate-500'
                }`}
              >
                Appoint Existing Faculty ({promotableFaculty.length})
              </button>
            </div>
          )}

          {!isEditMode && addMode === 'promote' ? (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Select Existing Faculty Member
                </label>
                <select
                  value={formData.existingFacultyId}
                  onChange={(e) => {
                    const fac = promotableFaculty.find((f) => f._id === e.target.value);
                    setFormData((prev) => ({
                      ...prev,
                      existingFacultyId: e.target.value,
                      department: prev.department || fac?.department?._id || fac?.department || '',
                      qualification: fac?.qualification || prev.qualification,
                      experienceYears: fac?.experienceYears || prev.experienceYears,
                    }));
                  }}
                  required
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  <option value="">-- Select Faculty --</option>
                  {promotableFaculty.map((f) => (
                    <option key={f._id} value={f._id}>
                      {f.name} ({f.facultyId}) — {f.department?.code || 'DEPT'} • {f.designation}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    HOD Login ID
                  </label>
                  <input
                    type="text"
                    value={formData.hodId}
                    onChange={(e) => setFormData({ ...formData, hodId: e.target.value })}
                    required
                    placeholder="HOD104"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Assign Department Chair
                  </label>
                  <select
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    required
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  >
                    {departments.map((d) => (
                      <option key={d._id} value={d._id}>
                        {d.name} ({d.code}) {d.hod ? '• Has Current HOD' : '• Vacant'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  1. HOD Login ID (HOD Portal)
                </label>
                <input
                  type="text"
                  value={formData.hodId}
                  onChange={(e) => setFormData({ ...formData, hodId: e.target.value })}
                  required
                  placeholder="HOD101"
                  className="w-full px-3.5 py-2 bg-indigo-50/70 border border-indigo-200 rounded-xl text-xs font-mono font-bold text-indigo-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  2. Faculty Login ID (Faculty Portal)
                </label>
                <input
                  type="text"
                  value={formData.facultyId}
                  onChange={(e) => setFormData({ ...formData, facultyId: e.target.value })}
                  required
                  placeholder="FAC101"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  placeholder="Dr. Kavitha Ramanathan"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Department
                </label>
                <select
                  value={formData.department}
                  onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  required
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  <option value="">-- Select Department --</option>
                  {departments.map((d) => (
                    <option key={d._id} value={d._id}>
                      {d.name} ({d.code}) {d.hod ? '' : '• Vacant'}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  HOD Official Email
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                  placeholder="hod.it@college.edu"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              {!isEditMode && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Faculty Portal Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={formData.facultyEmail}
                    onChange={(e) => setFormData({ ...formData, facultyEmail: e.target.value })}
                    placeholder={`${(formData.facultyId || 'fac101').toLowerCase()}@college.edu`}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  required
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Date of Birth
                </label>
                <input
                  type="date"
                  value={formData.dob}
                  onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Qualification
                </label>
                <input
                  type="text"
                  value={formData.qualification}
                  onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Experience (Years)
                </label>
                <input
                  type="number"
                  min="0"
                  max="60"
                  value={formData.experienceYears}
                  onChange={(e) => setFormData({ ...formData, experienceYears: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  {isEditMode ? 'Reset Login Password (leave blank to keep existing)' : 'Portal Password (default: HOD@123)'}
                </label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  minLength={formData.password ? 6 : undefined}
                  placeholder={isEditMode ? 'Optional new password (min 6 chars)' : 'Optional (defaults to HOD@123)'}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setFormModalOpen(false)}
              className="px-4 py-2 text-slate-500 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={formSaving}
              className="px-5 py-2 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-600/20"
            >
              {formSaving
                ? 'Saving...'
                : isEditMode
                ? 'Update HOD'
                : addMode === 'promote'
                ? 'Appoint as HOD'
                : 'Add HOD'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Remove HOD Confirmation Modal */}
      <Modal
        isOpen={!!removeTarget}
        onClose={() => setRemoveTarget(null)}
        title={`Remove HOD: ${removeTarget?.name || ''}`}
      >
        {removeTarget && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-1.5">
              <p className="font-bold">Are you sure you want to remove {removeTarget.name} from the HOD role?</p>
              <p className="text-rose-700">
                Department <strong>{removeTarget.department?.name || 'Assigned Department'}</strong> will be unassigned and their HOD login credentials will be revoked.
              </p>
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={keepAsFaculty}
                onChange={(e) => setKeepAsFaculty(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-brand-600"
              />
              <div>
                <span className="font-bold text-slate-800 block">Retain in Faculty Teaching Directory</span>
                <span className="text-[11px] text-slate-500">
                  Leave unchecked to completely remove the HOD record, or check to step down to Professor while preserving timetable/attendance history.
                </span>
              </div>
            </label>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setRemoveTarget(null)}
                className="px-4 py-2 text-slate-600 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={removing}
                onClick={handleConfirmRemove}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold"
              >
                {removing ? 'Removing...' : keepAsFaculty ? 'Remove HOD & Keep Faculty' : 'Remove HOD Completely'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default HODManagement;
