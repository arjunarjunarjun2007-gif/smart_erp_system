import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Plus,
  Download,
  Search,
  Filter,
  Eye,
  Edit2,
  Trash2,
  AlertTriangle,
  FileSpreadsheet,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  Bus,
  Home
} from 'lucide-react';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import api, { studentAPI, departmentAPI } from '../../services/api';

const StudentManagement = () => {
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [selectedQuota, setSelectedQuota] = useState('');
  const [selectedResidence, setSelectedResidence] = useState('');
  const [cgpaRange, setCgpaRange] = useState('');
  const [lowAttendanceFilter, setLowAttendanceFilter] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [formData, setFormData] = useState({
    studentId: '',
    name: '',
    dob: '2003-05-15',
    gender: 'Male',
    email: '',
    phone: '',
    department: '',
    course: '',
    year: 3,
    semester: 5,
    section: 'A',
    admissionYear: 2023,
    admissionQuota: 'GQ',
    isFirstGraduate: false,
    residenceType: 'Day Scholar',
    busRouteNumber: 'Route 12 (North Express)',
    hostelRoomNumber: '',
    address: { street: '', city: 'Bengaluru', state: 'Karnataka', pincode: '560001' },
    parentDetails: { fatherName: '', motherName: '', phone: '', email: '', occupation: 'Engineer', annualIncome: 600000 },
    academicProfile: { cgpa: 8.0, overallAttendance: 85, arrears: 0 }
  });
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  const getCgpaBounds = (range) => {
    if (range === '9-10') return { minCgpa: 9.0, maxCgpa: 10.0 };
    if (range === '8-9') return { minCgpa: 8.0, maxCgpa: 8.99 };
    if (range === '7-8') return { minCgpa: 7.0, maxCgpa: 7.99 };
    if (range === '0-7') return { minCgpa: 0, maxCgpa: 6.99 };
    return {};
  };

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const { minCgpa, maxCgpa } = getCgpaBounds(cgpaRange);
      const res = await studentAPI.getAll({
        search: searchTerm,
        department: selectedDept,
        year: selectedYear || undefined,
        semester: selectedSemester,
        section: selectedSection || undefined,
        quota: selectedQuota || undefined,
        residence: selectedResidence || undefined,
        lowAttendance: lowAttendanceFilter ? 'true' : undefined,
        minCgpa,
        maxCgpa,
        page: currentPage,
        limit: 12
      });
      if (res.data.success) {
        setStudents(res.data.data);
        setTotalPages(res.data.totalPages || 1);
      }
    } catch (err) {
      console.error('Failed to load students:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchDepartments = async () => {
    try {
      const res = await departmentAPI.getAll();
      if (res.data.success) {
        setDepartments(res.data.data);
        if (res.data.data.length > 0 && !formData.department) {
          setFormData((prev) => ({ ...prev, department: res.data.data[0]._id }));
        }
      }
    } catch (err) {
      console.error('Failed to load departments:', err);
    }
  };

  useEffect(() => {
    fetchDepartments();
  }, []);

  useEffect(() => {
    fetchStudents();

    const handleProfileEvent = () => {
      fetchStudents();
    };
    window.addEventListener('erp:profile-updated', handleProfileEvent);
    return () => window.removeEventListener('erp:profile-updated', handleProfileEvent);
  }, [searchTerm, selectedDept, selectedYear, selectedSemester, selectedSection, selectedQuota, selectedResidence, cgpaRange, lowAttendanceFilter, currentPage]);

  const handleExport = async (format) => {
    try {
      const { minCgpa, maxCgpa } = getCgpaBounds(cgpaRange);
      const res = await api.get('/students/export', {
        params: {
          format,
          search: searchTerm || undefined,
          department: selectedDept || undefined,
          year: selectedYear || undefined,
          semester: selectedSemester || undefined,
          section: selectedSection || undefined,
          quota: selectedQuota || undefined,
          residence: selectedResidence || undefined,
          lowAttendance: lowAttendanceFilter ? 'true' : undefined,
          minCgpa,
          maxCgpa
        },
        responseType: 'blob'
      });
      const blob = new Blob([res.data], {
        type: format === 'excel' ? 'application/vnd.ms-excel' : 'text/csv'
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = format === 'excel' ? 'students_export.xls' : 'students_export.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert('Failed to export student records');
    }
  };

  const handleOpenAdd = () => {
    setFormData({
      studentId: `STU2023${Math.floor(100 + Math.random() * 900)}`,
      name: '',
      dob: '2003-05-15',
      gender: 'Male',
      email: '',
      phone: '+91 98765 00000',
      department: departments[0]?._id || '',
      course: '',
      year: 3,
      semester: 5,
      section: 'A',
      admissionYear: 2023,
      admissionQuota: 'GQ',
      residenceType: 'Day Scholar',
      busRouteNumber: 'Route 12 (North Express)',
      hostelRoomNumber: '',
      address: { street: '12 Tech Park Avenue', city: 'Bengaluru', state: 'Karnataka', pincode: '560001' },
      parentDetails: { fatherName: 'Mr. Sharma', motherName: 'Mrs. Sharma', phone: '+91 98765 11111', email: 'parent@gmail.com', occupation: 'Professional', annualIncome: 650000 },
      academicProfile: { cgpa: 8.2, overallAttendance: 88, arrears: 0 }
    });
    setFormError('');
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (student) => {
    setSelectedStudent(student);
    setFormData({
      studentId: student.studentId,
      name: student.name,
      dob: student.dob ? new Date(student.dob).toISOString().split('T')[0] : '2003-05-15',
      gender: student.gender || 'Male',
      email: student.email,
      phone: student.phone,
      department: student.department?._id || student.department,
      course: student.course?._id || student.course,
      year: student.year,
      semester: student.semester,
      section: student.section,
      admissionYear: student.admissionYear,
      admissionQuota: student.admissionQuota || 'GQ',
      isFirstGraduate: Boolean(student.isFirstGraduate),
      residenceType: student.residenceType || 'Day Scholar',
      busRouteNumber: student.busRouteNumber || '',
      hostelRoomNumber: student.hostelRoomNumber || '',
      address: student.address || { street: '', city: '', state: '', pincode: '' },
      parentDetails: student.parentDetails || { fatherName: '', motherName: '', phone: '', email: '', occupation: '', annualIncome: 0 },
      academicProfile: student.academicProfile || { cgpa: 8.0, overallAttendance: 85, arrears: 0 }
    });
    setFormError('');
    setIsEditModalOpen(true);
  };

  const handleSaveStudent = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    setFormError('');

    try {
      if (isEditModalOpen && selectedStudent) {
        await studentAPI.update(selectedStudent._id, formData);
      } else {
        await studentAPI.create(formData);
      }
      setIsAddModalOpen(false);
      setIsEditModalOpen(false);
      fetchStudents();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to save student record');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteStudent = async (id, name) => {
    if (window.confirm(`Are you sure you want to delete scholar "${name}"? This action cannot be undone.`)) {
      try {
        await studentAPI.delete(id);
        fetchStudents();
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to delete student.');
      }
    }
  };

  const renderQuotaBadge = (quota, isExempted, isFirstGraduate) => {
    const fgBadge = isFirstGraduate ? (
      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-purple-100 text-purple-800 border border-purple-200 ml-1">
        First Grad (-₹25k)
      </span>
    ) : null;
    if (quota === '7.5' || isExempted) {
      return (
        <span className="inline-flex items-center flex-wrap gap-1">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300 shadow-2xs">
            <Sparkles className="w-3 h-3 text-emerald-600" />
            <span>7.5 Govt (Placement Payable)</span>
          </span>
          {fgBadge}
        </span>
      );
    }
    if (quota === 'MQ') {
      return (
        <span className="inline-flex items-center flex-wrap gap-1">
          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-purple-100 text-purple-700 border border-purple-200">
            MQ (Management)
          </span>
          {fgBadge}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center flex-wrap gap-1">
        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-100 text-blue-700 border border-blue-200">
          GQ (Govt Quota)
        </span>
        {fgBadge}
      </span>
    );
  };

  const columns = [
    {
      header: 'Student',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
            {row.name?.[0] || 'S'}
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-slate-900">{row.name}</span>
            </div>
            <span className="block text-[11px] text-slate-400 font-mono">{row.studentId}</span>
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
            {renderQuotaBadge(row.admissionQuota, row.isFeeExempted, row.isFirstGraduate)}
          </div>
        );
      }
    },
    {
      header: 'Department & Batch',
      render: (row) => (
        <div>
          <span className="font-semibold text-slate-800">{row.department?.name || 'Department'}</span>
          <span className="block text-[11px] text-slate-400">Year {row.year} • Sem {row.semester} ({row.section})</span>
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
        <span className="font-extrabold text-slate-900">
          {row.academicProfile?.cgpa ? `${row.academicProfile.cgpa} / 10` : '—'}
        </span>
      )
    },
    {
      header: 'AI Outcome',
      render: (row) => (
        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-brand-50 text-brand-700 border border-brand-200">
          {row.academicProfile?.latestPerformanceCategory || 'Good'}
        </span>
      )
    },
    {
      header: 'Actions',
      className: 'text-right',
      cellClassName: 'text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            onClick={() => navigate(`/admin/students/${row._id}`)}
            className="p-2 text-slate-400 hover:text-brand-600 hover:bg-slate-100 rounded-xl transition-colors min-h-[36px] min-w-[36px] flex items-center justify-center touch-manipulation"
            title="View Student Profile"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleOpenEdit(row)}
            className="p-2 text-slate-400 hover:text-blue-600 hover:bg-slate-100 rounded-xl transition-colors min-h-[36px] min-w-[36px] flex items-center justify-center touch-manipulation"
            title="Edit Student"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleDeleteStudent(row._id, row.name)}
            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-slate-100 rounded-xl transition-colors min-h-[36px] min-w-[36px] flex items-center justify-center touch-manipulation"
            title="Delete Student"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Student Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">Comprehensive student records, Day Scholar vs Hosteller categorization, quota waivers (MQ / GQ / 7.5 Reservation)</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleExport('csv')}
            className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-all min-h-[40px]"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => handleExport('excel')}
            className="px-3.5 py-2 bg-white border border-emerald-200 hover:bg-emerald-50 text-emerald-700 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-all min-h-[40px]"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            <span>Export Excel</span>
          </button>
          <button
            onClick={handleOpenAdd}
            className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-brand-600/20 transition-all min-h-[40px] touch-manipulation"
          >
            <Plus className="w-4 h-4" />
            <span>Add Student</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-xs flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
          <Filter className="w-4 h-4 text-slate-400" />
          <span>Filters:</span>
        </div>

        {/* Accommodation Filter (Day Scholar vs Hosteller) */}
        <select
          value={selectedResidence}
          onChange={(e) => {
            setSelectedResidence(e.target.value);
            setCurrentPage(1);
          }}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-brand-500/20 min-h-[40px]"
        >
          <option value="">All Accommodation Types</option>
          <option value="Day Scholar">🚌 Day Scholar (Tuition + Bus + Placement + Exam)</option>
          <option value="Hosteller">🏠 Hosteller (Tuition + Hostel + Placement + Exam)</option>
        </select>

        {/* Admission Quota Filter */}
        <select
          value={selectedQuota}
          onChange={(e) => {
            setSelectedQuota(e.target.value);
            setCurrentPage(1);
          }}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/20 min-h-[40px]"
        >
          <option value="">All Quotas</option>
          <option value="GQ">Government Quota (GQ)</option>
          <option value="MQ">Management Quota (MQ)</option>
          <option value="7.5">✨ 7.5% Govt School Reservation (100% Free)</option>
        </select>

        {/* Department Filter */}
        <select
          value={selectedDept}
          onChange={(e) => {
            setSelectedDept(e.target.value);
            setCurrentPage(1);
          }}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/20 min-h-[40px]"
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d._id} value={d._id}>{d.name} ({d.code})</option>
          ))}
        </select>

        {/* Year Filter */}
        <select
          value={selectedYear}
          onChange={(e) => {
            setSelectedYear(e.target.value);
            setCurrentPage(1);
          }}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/20 min-h-[40px]"
        >
          <option value="">All Years</option>
          <option value="1">1st Year</option>
          <option value="2">2nd Year</option>
          <option value="3">3rd Year</option>
          <option value="4">4th Year</option>
        </select>

        {/* Semester Filter */}
        <select
          value={selectedSemester}
          onChange={(e) => {
            setSelectedSemester(e.target.value);
            setCurrentPage(1);
          }}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/20 min-h-[40px]"
        >
          <option value="">All Semesters</option>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
            <option key={s} value={s}>Semester {s}</option>
          ))}
        </select>

        {/* Section Filter */}
        <select
          value={selectedSection}
          onChange={(e) => {
            setSelectedSection(e.target.value);
            setCurrentPage(1);
          }}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/20 min-h-[40px]"
        >
          <option value="">All Sections</option>
          {['A', 'B', 'C'].map((sec) => (
            <option key={sec} value={sec}>Section {sec}</option>
          ))}
        </select>

        {/* CGPA Range Filter */}
        <select
          value={cgpaRange}
          onChange={(e) => {
            setCgpaRange(e.target.value);
            setCurrentPage(1);
          }}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-brand-500/20 min-h-[40px]"
        >
          <option value="">All CGPA Ranges</option>
          <option value="9-10">9.0 - 10.0 (Distinction)</option>
          <option value="8-9">8.0 - 8.99 (First Class)</option>
          <option value="7-8">7.0 - 7.99 (Second Class)</option>
          <option value="0-7">Below 7.0 (Needs Support)</option>
        </select>

        {/* Low Attendance Toggle */}
        <button
          onClick={() => {
            setLowAttendanceFilter(!lowAttendanceFilter);
            setCurrentPage(1);
          }}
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
        onSearchChange={(val) => {
          setSearchTerm(val);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search by name, student ID, email..."
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        emptyMessage="No students match the selected filter criteria"
      />

      {/* Add / Edit Student Modal */}
      <Modal
        isOpen={isAddModalOpen || isEditModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setIsEditModalOpen(false);
        }}
        title={isEditModalOpen ? `Edit Student: ${selectedStudent?.name}` : 'Enroll New Student'}
        size="lg"
      >
        <form onSubmit={handleSaveStudent} className="space-y-4">
          {formError && (
            <div className="p-3 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs font-medium">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Student ID / Roll No</label>
              <input
                type="text"
                value={formData.studentId}
                onChange={(e) => setFormData({ ...formData, studentId: e.target.value })}
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Full Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                placeholder="e.g. Aditya Sharma"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            {/* Accommodation Type (Day Scholar vs Hosteller) */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Accommodation Type</label>
              <select
                value={formData.residenceType}
                onChange={(e) => setFormData({ ...formData, residenceType: e.target.value })}
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              >
                <option value="Day Scholar">🚌 Day Scholar (Tuition + Bus + Placement + Exam Fees)</option>
                <option value="Hosteller">🏠 Hosteller (Tuition + Hostel + Placement + Exam Fees)</option>
              </select>
            </div>

            {/* Route or Room Number */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                {formData.residenceType === 'Day Scholar' ? 'Bus Route / Boarding Point' : 'Hostel Block & Room No'}
              </label>
              <input
                type="text"
                value={formData.residenceType === 'Day Scholar' ? formData.busRouteNumber : formData.hostelRoomNumber}
                onChange={(e) => {
                  if (formData.residenceType === 'Day Scholar') {
                    setFormData({ ...formData, busRouteNumber: e.target.value });
                  } else {
                    setFormData({ ...formData, hostelRoomNumber: e.target.value });
                  }
                }}
                placeholder={formData.residenceType === 'Day Scholar' ? 'e.g. Route 12 - North Campus Express' : 'e.g. Block B - Room 304'}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Admission Quota Category</label>
              <select
                value={formData.admissionQuota}
                onChange={(e) => setFormData({ ...formData, admissionQuota: e.target.value })}
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              >
                <option value="GQ">Government Quota (GQ) — Standard Subsidized Fee</option>
                <option value="MQ">Management Quota (MQ) — Standard Management Fee</option>
                <option value="7.5">✨ 7.5% Govt School Reservation — Tuition/Stay Free (Placement Fee Payable)</option>
              </select>
              {formData.admissionQuota === '7.5' && (
                <p className="text-[11px] text-emerald-700 font-medium mt-1 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-emerald-600 shrink-0" />
                  <span>Tuition, Bus/Hostel &amp; Exam Fees waived (₹0). Placement Training Fee remains payable.</span>
                </p>
              )}
              <label className="mt-2.5 inline-flex items-center gap-2 text-xs font-bold text-purple-800 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={Boolean(formData.isFirstGraduate)}
                  onChange={(e) => setFormData({ ...formData, isFirstGraduate: e.target.checked })}
                  className="w-4 h-4 accent-purple-600 rounded"
                />
                <span>First Graduate Student (Reduces Tuition Fee by ₹25,000)</span>
              </label>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Institutional Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
                placeholder="scholar@college.edu"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Contact Phone</label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Department</label>
              <select
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              >
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>{d.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Gender</label>
              <select
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Semester & Section</label>
              <div className="flex gap-2">
                <select
                  value={formData.semester}
                  onChange={(e) => setFormData({ ...formData, semester: Number(e.target.value) })}
                  className="w-1/2 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                    <option key={s} value={s}>Sem {s}</option>
                  ))}
                </select>
                <select
                  value={formData.section}
                  onChange={(e) => setFormData({ ...formData, section: e.target.value })}
                  className="w-1/2 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  <option value="A">Section A</option>
                  <option value="B">Section B</option>
                  <option value="C">Section C</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Current CGPA (0 - 10)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="10"
                value={formData.academicProfile?.cgpa || 8.0}
                onChange={(e) => setFormData({
                  ...formData,
                  academicProfile: { ...formData.academicProfile, cgpa: Number(e.target.value) }
                })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setIsAddModalOpen(false);
                setIsEditModalOpen(false);
              }}
              className="px-4 py-2.5 text-slate-500 hover:text-slate-700 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={formLoading}
              className="px-6 py-2.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-600/20 transition-all min-h-[40px] touch-manipulation"
            >
              {formLoading ? 'Saving...' : isEditModalOpen ? 'Update Student' : 'Enroll Student'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default StudentManagement;
