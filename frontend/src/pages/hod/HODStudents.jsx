import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Filter,
  AlertTriangle,
  Sparkles,
  Bus,
  Home,
  FileSpreadsheet,
  Building2,
  Plus,
  Trash2,
  Pencil,
  Eye,
  X,
  CheckCircle2,
  CreditCard,
  Phone,
  Mail,
  MapPin,
  CalendarCheck,
  Award,
  GraduationCap,
  Info,
  ShieldCheck
} from 'lucide-react';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import { studentAPI, departmentAPI, subjectAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const HODStudents = () => {
  const { user } = useAuth();
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('');
  const [selectedQuota, setSelectedQuota] = useState('');
  const [selectedResidence, setSelectedResidence] = useState('');
  const [lowAttendanceFilter, setLowAttendanceFilter] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Enroll Modal
  const [enrollModalOpen, setEnrollModalOpen] = useState(false);
  const [enrollSaving, setEnrollSaving] = useState(false);
  const [enrollSuccess, setEnrollSuccess] = useState('');
  const [enrollError, setEnrollError] = useState('');
  const [enrollForm, setEnrollForm] = useState({
    studentId: '',
    name: '',
    email: '',
    phone: '',
    dob: '2003-05-15',
    gender: 'Male',
    admissionQuota: 'GQ',
    isFirstGraduate: false,
    residenceType: 'Day Scholar',
    busRouteNumber: '',
    hostelRoomNumber: '',
    year: 1,
    semester: 1,
    section: 'A',
    admissionYear: new Date().getFullYear(),
    address: {
      street: '',
      city: '',
      state: 'Tamil Nadu',
      pincode: '',
      country: 'India'
    },
    parentDetails: {
      fatherName: '',
      motherName: '',
      phone: '',
      email: '',
      occupation: '',
      annualIncome: 0
    }
  });

  // 360 Modal
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [student360Data, setStudent360Data] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('identity');

  // Edit Student Modal
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editStudent, setEditStudent] = useState(null);
  const [editSaving, setEditSaving] = useState(false);
  const [editSuccess, setEditSuccess] = useState('');

  // Delete Confirm
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const res = await studentAPI.getAll({
        search: searchTerm,
        semester: selectedSemester,
        quota: selectedQuota || undefined,
        residence: selectedResidence || undefined,
        lowAttendance: lowAttendanceFilter ? 'true' : undefined,
        page: currentPage,
        limit: 12
      });
      if (res.data.success) {
        setStudents(res.data.data);
        setTotalPages(res.data.totalPages || 1);
      }
    } catch (err) {
      console.error('Failed to load department students:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
    const handleProfileEvent = () => fetchStudents();
    window.addEventListener('erp:profile-updated', handleProfileEvent);
    return () => window.removeEventListener('erp:profile-updated', handleProfileEvent);
  }, [searchTerm, selectedSemester, selectedQuota, selectedResidence, lowAttendanceFilter, currentPage]);

  // --- Enroll Student ---
  const handleEnrollStudent = async (e) => {
    e.preventDefault();
    setEnrollSaving(true);
    setEnrollError('');
    setEnrollSuccess('');
    try {
      const res = await studentAPI.create({
        ...enrollForm,
        createAccount: true
      });
      if (res.data.success) {
        const last4 = enrollForm.studentId.slice(-4);
        const birthYear = enrollForm.dob ? new Date(enrollForm.dob).getFullYear() : '2003';
        setEnrollSuccess(`Student ${enrollForm.name} enrolled! Login: ${enrollForm.studentId} / Password: ${last4}@${birthYear}`);
        fetchStudents();
        setTimeout(() => {
          setEnrollModalOpen(false);
          setEnrollSuccess('');
          setEnrollForm({
            studentId: '', name: '', email: '', phone: '', dob: '2003-05-15', gender: 'Male',
            admissionQuota: 'GQ', isFirstGraduate: false, residenceType: 'Day Scholar', busRouteNumber: '', hostelRoomNumber: '',
            year: 1, semester: 1, section: 'A', admissionYear: new Date().getFullYear(),
            address: { street: '', city: '', state: 'Tamil Nadu', pincode: '', country: 'India' },
            parentDetails: { fatherName: '', motherName: '', phone: '', email: '', occupation: '', annualIncome: 0 }
          });
        }, 3000);
      }
    } catch (err) {
      setEnrollError(err.response?.data?.message || 'Failed to enroll student');
    } finally {
      setEnrollSaving(false);
    }
  };

  // --- View 360 ---
  const handleView360 = async (student) => {
    setSelectedStudent(student);
    setModalLoading(true);
    setActiveTab('identity');
    try {
      const res = await studentAPI.getById(student._id);
      if (res.data.success !== false) {
        setStudent360Data(res.data);
      }
    } catch (err) {
      console.error('Failed to load 360 data:', err);
    } finally {
      setModalLoading(false);
    }
  };

  // --- Edit Student ---
  const handleOpenEdit = (student) => {
    setEditStudent({
      _id: student._id,
      name: student.name || '',
      email: student.email || '',
      phone: student.phone || '',
      year: student.year || 1,
      semester: student.semester || 1,
      section: student.section || 'A',
      admissionQuota: student.admissionQuota || 'GQ',
      isFirstGraduate: Boolean(student.isFirstGraduate),
      residenceType: student.residenceType || 'Day Scholar',
      busRouteNumber: student.busRouteNumber || '',
      hostelRoomNumber: student.hostelRoomNumber || ''
    });
    setEditModalOpen(true);
    setEditSuccess('');
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setEditSaving(true);
    try {
      const { _id, ...updates } = editStudent;
      const res = await studentAPI.update(_id, updates);
      if (res.data.success) {
        setEditSuccess('Student updated successfully');
        fetchStudents();
        window.dispatchEvent(new Event('erp:profile-updated'));
        setTimeout(() => { setEditModalOpen(false); setEditSuccess(''); }, 1500);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update student');
    } finally {
      setEditSaving(false);
    }
  };

  // --- Delete Student ---
  const handleDeleteStudent = async (studentId) => {
    setDeleteLoading(true);
    try {
      const res = await studentAPI.delete(studentId);
      if (res.data.success) {
        fetchStudents();
        setDeleteConfirmId(null);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete student');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await studentAPI.exportStudents({
        format: 'csv',
        search: searchTerm || undefined,
        semester: selectedSemester || undefined,
        quota: selectedQuota || undefined,
        residence: selectedResidence || undefined,
        lowAttendance: lowAttendanceFilter ? 'true' : undefined
      });
      const blob = new Blob([res.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'department_students_export.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to export student records');
    }
  };

  const renderQuotaBadge = (quota, isExempted) => {
    if (quota === '7.5' || isExempted) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300 shadow-2xs">
          <Sparkles className="w-3 h-3 text-emerald-600" />
          <span>7.5 Govt Free</span>
        </span>
      );
    }
    if (quota === 'MQ') {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-purple-100 text-purple-700 border border-purple-200">
          MQ (Management)
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-100 text-blue-700 border border-blue-200">
        GQ (Govt Quota)
      </span>
    );
  };

  const columns = [
    {
      header: 'Department Scholar',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
            {row.name?.[0] || 'S'}
          </div>
          <div>
            <span className="font-bold text-slate-900 block">{row.name}</span>
            <span className="text-[11px] text-slate-400 font-mono">{row.studentId} &bull; {row.email}</span>
          </div>
        </div>
      )
    },
    {
      header: 'Accommodation & Quota',
      render: (row) => {
        const isDay = row.residenceType === 'Day Scholar';
        return (
          <div>
            <div className="flex items-center gap-1.5 mb-1">
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                isDay ? 'bg-amber-50 text-amber-800 border border-amber-200' : 'bg-cyan-50 text-cyan-800 border border-cyan-200'
              }`}>
                {isDay ? <Bus className="w-3 h-3 text-amber-600" /> : <Home className="w-3 h-3 text-cyan-600" />}
                <span>{row.residenceType || 'Day Scholar'}</span>
              </span>
            </div>
            {renderQuotaBadge(row.admissionQuota, row.isFeeExempted)}
          </div>
        );
      }
    },
    {
      header: 'Batch & Section',
      render: (row) => (
        <div>
          <span className="font-bold text-slate-800 text-xs">Year {row.year} &bull; Sem {row.semester}</span>
          <span className="block text-[11px] text-slate-400">Section {row.section}</span>
        </div>
      )
    },
    {
      header: 'Attendance %',
      render: (row) => {
        const att = row.academicProfile?.overallAttendance || 0;
        const isLow = att < 75;
        return (
          <div className="flex items-center gap-2">
            <span className={`px-2 py-0.5 rounded-md text-xs font-extrabold ${isLow ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
              {att}%
            </span>
            {isLow && <AlertTriangle className="w-3.5 h-3.5 text-rose-500" title="Low attendance alert" />}
          </div>
        );
      }
    },
    {
      header: 'CGPA',
      render: (row) => (
        <span className="font-extrabold text-slate-900 text-xs">
          {row.academicProfile?.cgpa ? `${row.academicProfile.cgpa} / 10` : '\u2014'}
        </span>
      )
    },
    {
      header: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => handleView360(row)}
            className="p-1.5 text-brand-600 hover:bg-brand-50 rounded-lg transition-colors"
            title="View 360 Dossier"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleOpenEdit(row)}
            className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg transition-colors"
            title="Edit Student"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            onClick={() => setDeleteConfirmId(row._id)}
            className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
            title="Delete Student"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )
    }
  ];

  const deptName = user?.department?.name || user?.facultyProfile?.department?.name || 'Department';

  return (
    <div className="space-y-6 animate-fade-in max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Building2 className="w-4 h-4 text-brand-600" />
            <span className="text-xs font-bold text-brand-700 uppercase tracking-wider">{deptName} &mdash; Student Roster</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Department Student Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Enroll, manage, and supervise all students in your department with 360&deg; dossiers
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => setEnrollModalOpen(true)}
            className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-brand-600/20 transition-all min-h-[40px]"
          >
            <Plus className="w-4 h-4" />
            <span>Enroll Student</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-all min-h-[40px]"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-xs flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
          <Filter className="w-4 h-4 text-slate-400" />
          <span>Filter Department:</span>
        </div>

        <select
          value={selectedResidence}
          onChange={(e) => { setSelectedResidence(e.target.value); setCurrentPage(1); }}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold min-h-[40px]"
        >
          <option value="">All Accommodation Types</option>
          <option value="Day Scholar">Day Scholar (Bus Routes)</option>
          <option value="Hosteller">Hosteller (Campus Residence)</option>
        </select>

        <select
          value={selectedQuota}
          onChange={(e) => { setSelectedQuota(e.target.value); setCurrentPage(1); }}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium min-h-[40px]"
        >
          <option value="">All Quotas</option>
          <option value="GQ">Government Quota (GQ)</option>
          <option value="MQ">Management Quota (MQ)</option>
          <option value="7.5">7.5% Govt School Reservation (Free)</option>
        </select>

        <select
          value={selectedSemester}
          onChange={(e) => { setSelectedSemester(e.target.value); setCurrentPage(1); }}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium min-h-[40px]"
        >
          <option value="">All Semesters</option>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
            <option key={s} value={s}>Semester {s}</option>
          ))}
        </select>

        <button
          onClick={() => { setLowAttendanceFilter(!lowAttendanceFilter); setCurrentPage(1); }}
          className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all min-h-[40px] touch-manipulation ${
            lowAttendanceFilter
              ? 'bg-rose-500 text-white shadow-xs'
              : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>Low Attendance (&lt;75%)</span>
        </button>
      </div>

      {/* Main Table */}
      <DataTable
        columns={columns}
        data={students}
        loading={loading}
        searchTerm={searchTerm}
        onSearchChange={(val) => { setSearchTerm(val); setCurrentPage(1); }}
        searchPlaceholder="Search department students..."
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        emptyMessage="No department students match the selected filter"
      />

      {/* ============ ENROLL STUDENT MODAL ============ */}
      <Modal
        isOpen={enrollModalOpen}
        onClose={() => { setEnrollModalOpen(false); setEnrollError(''); setEnrollSuccess(''); }}
        title="Enroll New Department Student"
      >
        {enrollSuccess ? (
          <div className="p-6 text-center">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
            <p className="text-sm font-bold text-emerald-700">{enrollSuccess}</p>
          </div>
        ) : (
          <form onSubmit={handleEnrollStudent} className="space-y-4 max-h-[65vh] overflow-y-auto p-1">
            {enrollError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium">
                {enrollError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Student ID *</label>
                <input
                  type="text"
                  value={enrollForm.studentId}
                  onChange={(e) => setEnrollForm({ ...enrollForm, studentId: e.target.value })}
                  placeholder="STU2025001"
                  required
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Full Name *</label>
                <input
                  type="text"
                  value={enrollForm.name}
                  onChange={(e) => setEnrollForm({ ...enrollForm, name: e.target.value })}
                  placeholder="John Doe"
                  required
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Email *</label>
                <input
                  type="email"
                  value={enrollForm.email}
                  onChange={(e) => setEnrollForm({ ...enrollForm, email: e.target.value })}
                  placeholder="student@college.edu"
                  required
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Phone *</label>
                <input
                  type="text"
                  value={enrollForm.phone}
                  onChange={(e) => setEnrollForm({ ...enrollForm, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  required
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Date of Birth *</label>
                <input
                  type="date"
                  value={enrollForm.dob}
                  onChange={(e) => setEnrollForm({ ...enrollForm, dob: e.target.value })}
                  required
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Gender</label>
                <select
                  value={enrollForm.gender}
                  onChange={(e) => setEnrollForm({ ...enrollForm, gender: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Admission Year</label>
                <input
                  type="number"
                  value={enrollForm.admissionYear}
                  onChange={(e) => setEnrollForm({ ...enrollForm, admissionYear: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Year</label>
                <select
                  value={enrollForm.year}
                  onChange={(e) => setEnrollForm({ ...enrollForm, year: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  {[1, 2, 3, 4].map(y => <option key={y} value={y}>Year {y}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Semester</label>
                <select
                  value={enrollForm.semester}
                  onChange={(e) => setEnrollForm({ ...enrollForm, semester: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map(s => <option key={s} value={s}>Semester {s}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Section</label>
                <select
                  value={enrollForm.section}
                  onChange={(e) => setEnrollForm({ ...enrollForm, section: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  <option value="A">Section A</option>
                  <option value="B">Section B</option>
                  <option value="C">Section C</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Admission Quota</label>
                <select
                  value={enrollForm.admissionQuota}
                  onChange={(e) => setEnrollForm({ ...enrollForm, admissionQuota: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  <option value="GQ">Government Quota (GQ)</option>
                  <option value="MQ">Management Quota (MQ)</option>
                  <option value="7.5">7.5% Govt School (Free)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Residence Type</label>
                <select
                  value={enrollForm.residenceType}
                  onChange={(e) => setEnrollForm({ ...enrollForm, residenceType: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  <option value="Day Scholar">Day Scholar</option>
                  <option value="Hosteller">Hosteller</option>
                </select>
              </div>
            </div>

            {enrollForm.residenceType === 'Day Scholar' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Bus Route</label>
                <input
                  type="text"
                  value={enrollForm.busRouteNumber}
                  onChange={(e) => setEnrollForm({ ...enrollForm, busRouteNumber: e.target.value })}
                  placeholder="Route 12 (North Express)"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            )}
            {enrollForm.residenceType === 'Hosteller' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Hostel Room</label>
                <input
                  type="text"
                  value={enrollForm.hostelRoomNumber}
                  onChange={(e) => setEnrollForm({ ...enrollForm, hostelRoomNumber: e.target.value })}
                  placeholder="Block A - Room 204"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            )}

            {enrollForm.admissionQuota === '7.5' && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-medium flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>7.5% Govt School Reservation: Tuition, Stay/Bus &amp; Exam fees waived; <strong>Placement Fee remains payable</strong>.</span>
              </div>
            )}

            <label className="inline-flex items-center gap-2 text-xs font-bold text-purple-800 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={Boolean(enrollForm.isFirstGraduate)}
                onChange={(e) => setEnrollForm({ ...enrollForm, isFirstGraduate: e.target.checked })}
                className="w-4 h-4 accent-purple-600 rounded"
              />
              <span>First Graduate Student (Reduces Tuition Fee by ₹25,000)</span>
            </label>

            {/* Parent Details */}
            <div className="pt-3 border-t border-slate-100">
              <p className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">Parent / Guardian Details</p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">Father's Name</label>
                  <input
                    type="text"
                    value={enrollForm.parentDetails.fatherName}
                    onChange={(e) => setEnrollForm({ ...enrollForm, parentDetails: { ...enrollForm.parentDetails, fatherName: e.target.value } })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">Mother's Name</label>
                  <input
                    type="text"
                    value={enrollForm.parentDetails.motherName}
                    onChange={(e) => setEnrollForm({ ...enrollForm, parentDetails: { ...enrollForm.parentDetails, motherName: e.target.value } })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 mt-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">Parent Phone</label>
                  <input
                    type="text"
                    value={enrollForm.parentDetails.phone}
                    onChange={(e) => setEnrollForm({ ...enrollForm, parentDetails: { ...enrollForm.parentDetails, phone: e.target.value } })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">Annual Income</label>
                  <input
                    type="number"
                    value={enrollForm.parentDetails.annualIncome}
                    onChange={(e) => setEnrollForm({ ...enrollForm, parentDetails: { ...enrollForm.parentDetails, annualIncome: Number(e.target.value) } })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Address */}
            <div className="pt-3 border-t border-slate-100">
              <p className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">Address</p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">Street</label>
                  <input
                    type="text"
                    value={enrollForm.address.street}
                    onChange={(e) => setEnrollForm({ ...enrollForm, address: { ...enrollForm.address, street: e.target.value } })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">City</label>
                  <input
                    type="text"
                    value={enrollForm.address.city}
                    onChange={(e) => setEnrollForm({ ...enrollForm, address: { ...enrollForm.address, city: e.target.value } })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 mt-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">State</label>
                  <input
                    type="text"
                    value={enrollForm.address.state}
                    onChange={(e) => setEnrollForm({ ...enrollForm, address: { ...enrollForm.address, state: e.target.value } })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">Pincode</label>
                  <input
                    type="text"
                    value={enrollForm.address.pincode}
                    onChange={(e) => setEnrollForm({ ...enrollForm, address: { ...enrollForm.address, pincode: e.target.value } })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">Country</label>
                  <input
                    type="text"
                    value={enrollForm.address.country}
                    onChange={(e) => setEnrollForm({ ...enrollForm, address: { ...enrollForm.address, country: e.target.value } })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl text-xs text-indigo-800 font-medium flex items-center gap-2">
              <Info className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>Password will be auto-generated: <strong>Last 4 digits of Roll No @ Birth Year</strong></span>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => { setEnrollModalOpen(false); setEnrollError(''); }}
                className="px-4 py-2 text-slate-500 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={enrollSaving}
                className="px-5 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md disabled:opacity-50"
              >
                {enrollSaving ? 'Enrolling...' : 'Enroll Student'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* ============ 360 STUDENT DOSSIER MODAL ============ */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm" onClick={() => { setSelectedStudent(null); setStudent360Data(null); }}>
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl max-h-[85vh] overflow-hidden" onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div className="p-5 bg-gradient-to-r from-brand-600 to-indigo-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-xs flex items-center justify-center font-extrabold text-xl">
                  {selectedStudent.name?.[0] || 'S'}
                </div>
                <div>
                  <h2 className="text-lg font-extrabold">{selectedStudent.name}</h2>
                  <p className="text-xs text-white/80 font-mono">{selectedStudent.studentId} &bull; {selectedStudent.email}</p>
                </div>
              </div>
              <button onClick={() => { setSelectedStudent(null); setStudent360Data(null); }} className="p-2 hover:bg-white/20 rounded-xl transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-slate-200 overflow-x-auto text-xs font-bold text-slate-500">
              {[
                { key: 'identity', label: 'Identity' },
                { key: 'academics', label: 'Academics' },
                { key: 'attendance', label: 'Attendance' },
                { key: 'marks', label: 'Marks' },
                { key: 'fees', label: 'Fees' },
                { key: 'parent', label: 'Parent' }
              ].map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-4 py-3 border-b-2 transition-all whitespace-nowrap ${
                    activeTab === tab.key ? 'border-brand-600 text-brand-600' : 'border-transparent hover:text-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Content */}
            <div className="p-5 overflow-y-auto max-h-[50vh]">
              {modalLoading ? (
                <div className="flex justify-center py-12">
                  <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : (
                <>
                  {activeTab === 'identity' && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <InfoBlock label="Student ID" value={selectedStudent.studentId} />
                        <InfoBlock label="Name" value={selectedStudent.name} />
                        <InfoBlock label="Email" value={selectedStudent.email} />
                        <InfoBlock label="Phone" value={selectedStudent.phone} />
                        <InfoBlock label="Gender" value={selectedStudent.gender} />
                        <InfoBlock label="DOB" value={selectedStudent.dob ? new Date(selectedStudent.dob).toLocaleDateString() : '\u2014'} />
                        <InfoBlock label="Department" value={selectedStudent.department?.name || deptName} />
                        <InfoBlock label="Course" value={selectedStudent.course?.name || '\u2014'} />
                        <InfoBlock label="Year / Semester" value={`Year ${selectedStudent.year} \u2022 Sem ${selectedStudent.semester}`} />
                        <InfoBlock label="Section" value={selectedStudent.section} />
                        <InfoBlock label="Admission Quota" value={selectedStudent.admissionQuota === '7.5' ? '7.5% Govt Free' : selectedStudent.admissionQuota === 'MQ' ? 'Management Quota' : 'Government Quota'} />
                        <InfoBlock label="Residence" value={selectedStudent.residenceType || 'Day Scholar'} />
                      </div>
                    </div>
                  )}

                  {activeTab === 'academics' && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-3 gap-4">
                        <div className="bg-brand-50 rounded-2xl p-4 text-center border border-brand-100">
                          <p className="text-2xl font-extrabold text-brand-700">{selectedStudent.academicProfile?.cgpa || '\u2014'}</p>
                          <p className="text-xs text-slate-500 font-bold mt-1">CGPA</p>
                        </div>
                        <div className="bg-emerald-50 rounded-2xl p-4 text-center border border-emerald-100">
                          <p className="text-2xl font-extrabold text-emerald-700">{selectedStudent.academicProfile?.overallAttendance || 0}%</p>
                          <p className="text-xs text-slate-500 font-bold mt-1">Attendance</p>
                        </div>
                        <div className="bg-indigo-50 rounded-2xl p-4 text-center border border-indigo-100">
                          <p className="text-2xl font-extrabold text-indigo-700">{selectedStudent.academicProfile?.latestPerformanceCategory || 'Good'}</p>
                          <p className="text-xs text-slate-500 font-bold mt-1">AI Eval</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === 'attendance' && (
                    <div>
                      {student360Data?.attendanceRecords?.length > 0 ? (
                        <div className="space-y-2">
                          {student360Data.attendanceRecords.slice(0, 15).map((rec, idx) => (
                            <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl text-xs">
                              <div>
                                <span className="font-bold text-slate-800">{rec.subject?.name || 'Subject'}</span>
                                <span className="text-slate-400 ml-2">{new Date(rec.date).toLocaleDateString()}</span>
                              </div>
                              <span className="font-bold text-emerald-600">
                                {rec.records?.find(r => r.student?.toString() === selectedStudent._id?.toString())?.status || '\u2014'}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-center text-slate-400 py-8 text-sm">No attendance records found</p>
                      )}
                    </div>
                  )}

                  {activeTab === 'marks' && (
                    <div>
                      {student360Data?.marks?.length > 0 ? (
                        <div className="space-y-2">
                          {student360Data.marks.map((mark, idx) => (
                            <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl text-xs">
                              <div>
                                <span className="font-bold text-slate-800">{mark.subject?.name || 'Subject'}</span>
                                <span className="text-slate-400 ml-2">({mark.examType})</span>
                              </div>
                              <span className="font-extrabold text-brand-700">{mark.score}/{mark.maxScore} ({mark.grade || '\u2014'})</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-center text-slate-400 py-8 text-sm">No marks records found</p>
                      )}
                    </div>
                  )}

                  {activeTab === 'fees' && (
                    <div>
                      {student360Data?.fees?.length > 0 ? (
                        <div className="space-y-2">
                          {student360Data.fees.map((fee, idx) => (
                            <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl text-xs">
                              <div>
                                <span className="font-bold text-slate-800">{fee.feeType} &mdash; Sem {fee.semester}</span>
                                <span className="text-slate-400 ml-2">{'\u20B9'}{fee.amount?.toLocaleString()}</span>
                              </div>
                              <span className={`px-2 py-0.5 rounded-md font-bold ${
                                fee.status === 'Paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                              }`}>
                                {fee.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-center text-slate-400 py-8 text-sm">No fee records found</p>
                      )}
                    </div>
                  )}

                  {activeTab === 'parent' && (
                    <div className="grid grid-cols-2 gap-4">
                      <InfoBlock label="Father's Name" value={student360Data?.student?.parentDetails?.fatherName || selectedStudent.parentDetails?.fatherName || '\u2014'} />
                      <InfoBlock label="Mother's Name" value={student360Data?.student?.parentDetails?.motherName || selectedStudent.parentDetails?.motherName || '\u2014'} />
                      <InfoBlock label="Parent Phone" value={student360Data?.student?.parentDetails?.phone || selectedStudent.parentDetails?.phone || '\u2014'} />
                      <InfoBlock label="Parent Email" value={student360Data?.student?.parentDetails?.email || selectedStudent.parentDetails?.email || '\u2014'} />
                      <InfoBlock label="Occupation" value={student360Data?.student?.parentDetails?.occupation || selectedStudent.parentDetails?.occupation || '\u2014'} />
                      <InfoBlock label="Annual Income" value={
                        (student360Data?.student?.parentDetails?.annualIncome || selectedStudent.parentDetails?.annualIncome)
                          ? `\u20B9${(student360Data?.student?.parentDetails?.annualIncome || selectedStudent.parentDetails?.annualIncome).toLocaleString()}`
                          : '\u2014'
                      } />
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ============ EDIT STUDENT MODAL ============ */}
      <Modal
        isOpen={editModalOpen}
        onClose={() => { setEditModalOpen(false); setEditSuccess(''); }}
        title="Edit Student Profile"
      >
        {editSuccess ? (
          <div className="p-6 text-center">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
            <p className="text-sm font-bold text-emerald-700">{editSuccess}</p>
          </div>
        ) : editStudent && (
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Name</label>
                <input
                  type="text"
                  value={editStudent.name}
                  onChange={(e) => setEditStudent({ ...editStudent, name: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Email</label>
                <input
                  type="email"
                  value={editStudent.email}
                  onChange={(e) => setEditStudent({ ...editStudent, email: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Year</label>
                <select
                  value={editStudent.year}
                  onChange={(e) => setEditStudent({ ...editStudent, year: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  {[1, 2, 3, 4].map(y => <option key={y} value={y}>Year {y}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Semester</label>
                <select
                  value={editStudent.semester}
                  onChange={(e) => setEditStudent({ ...editStudent, semester: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map(s => <option key={s} value={s}>Sem {s}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Section</label>
                <select
                  value={editStudent.section}
                  onChange={(e) => setEditStudent({ ...editStudent, section: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="C">C</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Phone</label>
                <input
                  type="text"
                  value={editStudent.phone}
                  onChange={(e) => setEditStudent({ ...editStudent, phone: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Quota</label>
                <select
                  value={editStudent.admissionQuota}
                  onChange={(e) => setEditStudent({ ...editStudent, admissionQuota: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  <option value="GQ">GQ</option>
                  <option value="MQ">MQ</option>
                  <option value="7.5">7.5%</option>
                </select>
                <label className="mt-2 inline-flex items-center gap-2 text-xs font-bold text-purple-800 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={Boolean(editStudent.isFirstGraduate)}
                    onChange={(e) => setEditStudent({ ...editStudent, isFirstGraduate: e.target.checked })}
                    className="w-4 h-4 accent-purple-600 rounded"
                  />
                  <span>First Graduate (-₹25k Tuition)</span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Residence</label>
                <select
                  value={editStudent.residenceType}
                  onChange={(e) => setEditStudent({ ...editStudent, residenceType: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  <option value="Day Scholar">Day Scholar</option>
                  <option value="Hosteller">Hosteller</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  {editStudent.residenceType === 'Hosteller' ? 'Room No.' : 'Bus Route'}
                </label>
                <input
                  type="text"
                  value={editStudent.residenceType === 'Hosteller' ? editStudent.hostelRoomNumber : editStudent.busRouteNumber}
                  onChange={(e) => setEditStudent({
                    ...editStudent,
                    ...(editStudent.residenceType === 'Hosteller'
                      ? { hostelRoomNumber: e.target.value }
                      : { busRouteNumber: e.target.value })
                  })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
              <button type="button" onClick={() => setEditModalOpen(false)} className="px-4 py-2 text-slate-500 text-xs font-semibold">
                Cancel
              </button>
              <button type="submit" disabled={editSaving} className="px-5 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md disabled:opacity-50">
                {editSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* ============ DELETE CONFIRMATION DIALOG ============ */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm" onClick={() => setDeleteConfirmId(null)}>
          <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-sm w-full" onClick={(e) => e.stopPropagation()}>
            <div className="text-center">
              <div className="w-14 h-14 rounded-full bg-rose-100 mx-auto mb-4 flex items-center justify-center">
                <Trash2 className="w-7 h-7 text-rose-600" />
              </div>
              <h3 className="text-lg font-extrabold text-slate-900">Delete Student?</h3>
              <p className="text-xs text-slate-500 mt-2">
                This will permanently remove the student, their login account, fee records, attendance, and marks. This action cannot be undone.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 mt-6">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="px-5 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteStudent(deleteConfirmId)}
                disabled={deleteLoading}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-md disabled:opacity-50"
              >
                {deleteLoading ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Helper component for 360 modal info blocks
const InfoBlock = ({ label, value }) => (
  <div>
    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{label}</p>
    <p className="text-sm font-bold text-slate-800 mt-0.5">{value}</p>
  </div>
);

export default HODStudents;
