import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Filter,
  GraduationCap,
  CalendarCheck,
  Award,
  AlertTriangle,
  CreditCard,
  Phone,
  Mail,
  MapPin,
  Bus,
  Home,
  Bot,
  Send,
  X,
  CheckCircle2,
  FileText,
  Sparkles,
  Info,
  ShieldCheck,
  Plus,
  Pencil
} from 'lucide-react';
import { inchargeAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import ProfileEditor from '../../components/ProfileEditor';
import { COLLEGE_HOURS, COLLEGE_PERIODS, getPeriodMeta } from '../../utils/collegeSchedule';

const InchargeClassStudents = () => {
  const { user } = useAuth();
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [residenceFilter, setResidenceFilter] = useState('all');
  const [quotaFilter, setQuotaFilter] = useState('all');
  const [lowAttOnly, setLowAttOnly] = useState(false);
  const [feeFilter, setFeeFilter] = useState('all'); // all | pending | paid | 7.5
  const [feeReminderSendingId, setFeeReminderSendingId] = useState(null);
  const [feeReminderAlert, setFeeReminderAlert] = useState('');

  // 360° Modal State
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [student360Data, setStudent360Data] = useState(null);
  const [activeTab, setActiveTab] = useState('identity'); // identity | accommodation | fees | parent | academics | ai

  // Alert State
  const [alertOpen, setAlertOpen] = useState(false);
  const [alertType, setAlertType] = useState('warning');
  const [recipientType, setRecipientType] = useState('student');
  const [alertTitle, setAlertTitle] = useState('');
  const [alertMessage, setAlertMessage] = useState('');
  const [alertSending, setAlertSending] = useState(false);
  const [alertSuccess, setAlertSuccess] = useState('');

  // Enroll New Scholar State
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
    bloodGroup: 'O+',
    admissionQuota: 'GQ',
    isFirstGraduate: false,
    residenceType: 'Day Scholar',
    busRouteNumber: 'Route 12 (North Express)',
    hostelRoomNumber: 'Block A - Room 204',
    address: {
      street: '12 Tech Residency',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560100',
      country: 'India'
    },
    parentDetails: {
      fatherName: 'Parent Guardian',
      motherName: 'Mother Guardian',
      phone: '+91 98765 00000',
      email: 'parent@college.edu',
      occupation: 'Professional',
      annualIncome: 650000
    },
    technicalSkills: ['JavaScript', 'Python', 'React']
  });

  // Edit Student Profile State
  const [editingStudent, setEditingStudent] = useState(null);
  const [editSuccess, setEditSuccess] = useState('');

  // Class Incharge Subjects State
  const [classSubjects, setClassSubjects] = useState([]);

  // Mark Attendance Modal State
  const [markAttOpen, setMarkAttOpen] = useState(false);
  const [markAttSubmitting, setMarkAttSubmitting] = useState(false);
  const [markAttSuccess, setMarkAttSuccess] = useState('');
  const [markAttError, setMarkAttError] = useState('');
  const [attSubject, setAttSubject] = useState('');
  const [attDate, setAttDate] = useState(new Date().toISOString().split('T')[0]);
  const [attPeriodNumber, setAttPeriodNumber] = useState(1);
  const [attTimeSlot, setAttTimeSlot] = useState(getPeriodMeta(1).timeSlot);
  const [attTopic, setAttTopic] = useState('Unit 3: Design Analysis & Laboratory Exercise');
  const [attStatuses, setAttStatuses] = useState({});
  const [attRemarks, setAttRemarks] = useState({});

  // Enter Marks Modal State
  const [enterMarksOpen, setEnterMarksOpen] = useState(false);
  const [enterMarksSubmitting, setEnterMarksSubmitting] = useState(false);
  const [enterMarksSuccess, setEnterMarksSuccess] = useState('');
  const [enterMarksError, setEnterMarksError] = useState('');
  const [marksSubject, setMarksSubject] = useState('');
  const [examType, setExamType] = useState('Internal Assessment 1');
  const [maxMarks, setMaxMarks] = useState(50);
  const [studentMarks, setStudentMarks] = useState({});
  const [studentRemarks, setStudentRemarks] = useState({});

  const fetchSubjects = async () => {
    try {
      const res = await inchargeAPI.getSubjects();
      if (res.data?.success && res.data.data?.length > 0) {
        setClassSubjects(res.data.data);
        setAttSubject(res.data.data[0]._id);
        setMarksSubject(res.data.data[0]._id);
      }
    } catch (err) {
      console.error('Failed to load class incharge subjects:', err);
    }
  };

  const openMarkAttendanceModal = () => {
    const initial = {};
    const initialRemarks = {};
    students.forEach(s => {
      initial[s._id] = 'Present';
      initialRemarks[s._id] = '';
    });
    setAttStatuses(initial);
    setAttRemarks(initialRemarks);
    setMarkAttError('');
    setMarkAttSuccess('');
    setMarkAttOpen(true);
  };

  const openEnterMarksModal = () => {
    const initialMarks = {};
    const initialRemarks = {};
    students.forEach(s => {
      initialMarks[s._id] = Math.round(maxMarks * 0.75 + Math.random() * (maxMarks * 0.2));
      initialRemarks[s._id] = 'Good understanding of concepts';
    });
    setStudentMarks(initialMarks);
    setStudentRemarks(initialRemarks);
    setEnterMarksError('');
    setEnterMarksSuccess('');
    setEnterMarksOpen(true);
  };

  const handleMarkAllAttendance = (status) => {
    const updated = {};
    students.forEach(s => { updated[s._id] = status; });
    setAttStatuses(updated);
  };

  const handleToggleAttendance = (id) => {
    setAttStatuses(prev => ({
      ...prev,
      [id]: prev[id] === 'Present' ? 'Absent' : 'Present'
    }));
  };

  const handleMarkAttendanceSubmit = async (e) => {
    e.preventDefault();
    setMarkAttError('');
    setMarkAttSuccess('');
    setMarkAttSubmitting(true);
    try {
      const records = students.map(s => ({
        student: s._id,
        status: attStatuses[s._id] || 'Present',
        remarks: attRemarks[s._id] || ''
      }));

      const res = await inchargeAPI.markAttendance({
        subject: attSubject,
        date: attDate,
        periodNumber: attPeriodNumber,
        timeSlot: attTimeSlot,
        topicCovered: attTopic,
        records
      });

      if (res.data?.success) {
        setMarkAttSuccess(`Attendance for ${students.length} students recorded successfully!`);
        await fetchClassStudents();
        window.dispatchEvent(new CustomEvent('erp:profile-updated'));
        setTimeout(() => {
          setMarkAttOpen(false);
          setMarkAttSuccess('');
        }, 1800);
      }
    } catch (err) {
      setMarkAttError(err.response?.data?.message || err.message || 'Failed to submit attendance.');
    } finally {
      setMarkAttSubmitting(false);
    }
  };

  const handleSaveMarksSubmit = async (e) => {
    e.preventDefault();
    setEnterMarksError('');
    setEnterMarksSuccess('');
    setEnterMarksSubmitting(true);
    try {
      const entries = students.map(s => ({
        student: s._id,
        marksObtained: Number(studentMarks[s._id] || 0),
        remarks: studentRemarks[s._id] || ''
      }));

      const res = await inchargeAPI.saveMarks({
        subject: marksSubject,
        examType,
        maxMarks: Number(maxMarks),
        entries
      });

      if (res.data?.success) {
        setEnterMarksSuccess(`Marks for ${students.length} students in ${examType} saved successfully!`);
        await fetchClassStudents();
        window.dispatchEvent(new CustomEvent('erp:profile-updated'));
        setTimeout(() => {
          setEnterMarksOpen(false);
          setEnterMarksSuccess('');
        }, 1800);
      }
    } catch (err) {
      setEnterMarksError(err.response?.data?.message || err.message || 'Failed to submit marks.');
    } finally {
      setEnterMarksSubmitting(false);
    }
  };

  const getScoreGrade = (score, max) => {
    const pct = (score / max) * 100;
    if (pct >= 90) return { grade: 'O', label: 'Outstanding', color: 'bg-purple-950 text-purple-300 border-purple-800' };
    if (pct >= 80) return { grade: 'A+', label: 'Excellent', color: 'bg-emerald-950 text-emerald-300 border-emerald-800' };
    if (pct >= 70) return { grade: 'A', label: 'Very Good', color: 'bg-blue-950 text-blue-300 border-blue-800' };
    if (pct >= 60) return { grade: 'B+', label: 'Good', color: 'bg-cyan-950 text-cyan-300 border-cyan-800' };
    if (pct >= 50) return { grade: 'B', label: 'Above Average', color: 'bg-amber-950 text-amber-300 border-amber-800' };
    return { grade: 'F', label: 'Re-appear', color: 'bg-rose-950 text-rose-300 border-rose-800' };
  };

  const handleEnrollSubmit = async (e) => {
    e.preventDefault();
    setEnrollError('');
    setEnrollSuccess('');
    setEnrollSaving(true);
    try {
      const res = await inchargeAPI.enrollStudent(enrollForm);
      if (res.data?.success) {
        setEnrollSuccess(res.data.message || 'Student enrolled successfully!');
        await fetchClassStudents();
        setTimeout(() => {
          setEnrollModalOpen(false);
          setEnrollSuccess('');
        }, 1800);
      }
    } catch (err) {
      setEnrollError(err.response?.data?.message || err.message || 'Failed to enroll student.');
    } finally {
      setEnrollSaving(false);
    }
  };

  const handleSaveStudentProfile = async (updates) => {
    if (!editingStudent) return;
    try {
      const res = await inchargeAPI.updateStudent(editingStudent._id, updates);
      if (res.data?.success) {
        setEditSuccess(`Profile for ${res.data.data.name} updated successfully!`);
        await fetchClassStudents();
        if (selectedStudent && selectedStudent._id === editingStudent._id) {
          await openStudent360(res.data.data);
        }
        setEditingStudent(null);
        setTimeout(() => setEditSuccess(''), 4000);
      }
    } catch (err) {
      console.error('Failed to update student profile:', err);
    }
  };

  useEffect(() => {
    fetchClassStudents();
    fetchSubjects();

    const handleProfileEvent = () => {
      fetchClassStudents();
    };
    window.addEventListener('erp:profile-updated', handleProfileEvent);
    return () => window.removeEventListener('erp:profile-updated', handleProfileEvent);
  }, [residenceFilter, quotaFilter, lowAttOnly]);

  const fetchClassStudents = async () => {
    try {
      setLoading(true);
      const params = {};
      if (residenceFilter !== 'all') params.residence = residenceFilter;
      if (quotaFilter !== 'all') params.quota = quotaFilter;
      if (lowAttOnly) params.lowAttendance = 'true';
      if (search) params.search = search;

      const res = await inchargeAPI.getClassStudents(params);
      if (res.data?.success) {
        setStudents(res.data.data || []);
      }
    } catch (err) {
      console.error('Failed to fetch class students:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchClassStudents();
  };

  const openStudent360 = async (student) => {
    setSelectedStudent(student);
    setActiveTab('identity');
    setAlertSuccess('');
    try {
      setModalLoading(true);
      const res = await inchargeAPI.getStudent360(student._id);
      if (res.data?.success) {
        setStudent360Data(res.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch student 360 details:', err);
    } finally {
      setModalLoading(false);
    }
  };

  const handleSendAlert = async (e) => {
    e.preventDefault();
    if (!selectedStudent) return;
    try {
      setAlertSending(true);
      const res = await inchargeAPI.sendStudentAlert({
        studentId: selectedStudent._id,
        title: alertTitle || `Advisor Notice: ${selectedStudent.name}`,
        message: alertMessage,
        type: alertType,
        recipientType
      });
      if (res.data?.success) {
        setAlertSuccess(res.data.message);
        setAlertOpen(false);
        setAlertTitle('');
        setAlertMessage('');
      }
    } catch (err) {
      console.error('Failed to dispatch alert:', err);
    } finally {
      setAlertSending(false);
    }
  };

  const handleSendFeeReminder = async (student, invoice = null) => {
    try {
      setFeeReminderSendingId(student._id);
      const invoiceTitle = invoice?.title || invoice?.feeCategory || invoice?.feeType || 'Semester Tuition & Stay Dues';
      const pendingAmount = invoice ? invoice.pendingAmount : (student.feeSummary?.pending || 25000);
      const dueDate = invoice?.dueDate || new Date(Date.now() + 15 * 86400000);
      const res = await inchargeAPI.sendFeeReminder({
        studentId: student._id,
        invoiceTitle,
        pendingAmount,
        dueDate
      });
      if (res.data?.success) {
        setFeeReminderAlert(`Fee dues reminder dispatched to ${student.name} and parent (${student.parentDetails?.phone || student.phone}) successfully!`);
        setTimeout(() => setFeeReminderAlert(''), 4000);
      }
    } catch (err) {
      console.error('Failed to send fee reminder:', err);
      alert('Failed to send fee reminder notice.');
    } finally {
      setFeeReminderSendingId(null);
    }
  };

  const classFeeSummary = students.reduce((acc, s) => {
    const is75 = s.admissionQuota === '7.5' || s.isFeeExempted;
    const total = s.feeSummary?.total ?? (is75 ? 6000 : 75000);
    const paid = s.feeSummary?.paid ?? (is75 ? 0 : 50000);
    const pending = s.feeSummary?.pending ?? (is75 ? 6000 : 25000);
    acc.total += total;
    acc.paid += paid;
    acc.pending += pending;
    if (is75) acc.freeCount += 1;
    if (pending > 0) acc.pendingCount += 1;
    return acc;
  }, { total: 0, paid: 0, pending: 0, freeCount: 0, pendingCount: 0 });

  const displayedStudents = students.filter(student => {
    if (feeFilter === 'pending') {
      const pending = student.feeSummary?.pending ?? (student.isFeeExempted ? 6000 : 25000);
      if (pending <= 0) return false;
    } else if (feeFilter === 'paid') {
      const pending = student.feeSummary?.pending ?? (student.isFeeExempted ? 6000 : 25000);
      if (pending > 0) return false;
    } else if (feeFilter === '7.5') {
      if (student.admissionQuota !== '7.5' && !student.isFeeExempted) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/30 text-teal-400 text-xs font-semibold uppercase tracking-wider mb-2">
            <GraduationCap className="w-3.5 h-3.5" />
            Class Student Identification & Oversight
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Class Student 360° Roster
          </h1>
          <p className="text-slate-400 text-sm mt-0.5">
            Supervising all enrolled scholars in 3rd Year • Semester 5 • Section A
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={openMarkAttendanceModal}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 border border-emerald-500/40 text-xs font-bold transition-all shadow-md transform active:scale-95"
          >
            <CalendarCheck className="w-4 h-4" />
            <span>Mark Attendance</span>
          </button>
          <button
            type="button"
            onClick={openEnterMarksModal}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-500/20 hover:bg-indigo-500 text-indigo-300 hover:text-white border border-indigo-500/40 text-xs font-bold transition-all shadow-md transform active:scale-95"
          >
            <Award className="w-4 h-4" />
            <span>Enter Marks</span>
          </button>
          <button
            type="button"
            onClick={() => { setEnrollModalOpen(true); setEnrollError(''); setEnrollSuccess(''); }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-500 hover:to-cyan-500 text-white text-xs font-bold shadow-lg shadow-teal-600/25 transition-all transform active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Enroll Scholar</span>
          </button>
          <span className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 text-xs font-semibold">
            {students.length} Students
          </span>
        </div>
      </div>

      {/* Edit Success Banner */}
      {editSuccess && (
        <div className="p-4 bg-emerald-950/80 border border-emerald-800 rounded-2xl text-emerald-300 text-xs font-semibold flex items-center gap-2 shadow-lg animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          {editSuccess}
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by student name, roll ID (e.g. STU2023101), or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:border-teal-500/60 transition-all"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-semibold text-sm transition-all shadow-md shadow-teal-600/20"
          >
            Search
          </button>
        </form>

        {/* Filter Badges */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/60">
          <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5 mr-2">
            <Filter className="w-3.5 h-3.5 text-teal-400" />
            Filters:
          </span>

          {/* Residence Filter */}
          <button
            type="button"
            onClick={() => setResidenceFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              residenceFilter === 'all'
                ? 'bg-teal-500 text-slate-950 shadow-xs'
                : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-white'
            }`}
          >
            All Residence
          </button>
          <button
            type="button"
            onClick={() => setResidenceFilter('Day Scholar')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
              residenceFilter === 'Day Scholar'
                ? 'bg-blue-500 text-slate-950 shadow-xs'
                : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-white'
            }`}
          >
            <Bus className="w-3 h-3" />
            Day Scholars 🚌
          </button>
          <button
            type="button"
            onClick={() => setResidenceFilter('Hosteller')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
              residenceFilter === 'Hosteller'
                ? 'bg-purple-500 text-slate-950 shadow-xs'
                : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-white'
            }`}
          >
            <Home className="w-3 h-3" />
            Hostellers 🏠
          </button>

          <span className="text-slate-700 hidden sm:inline">|</span>

          {/* Fee Status Filter */}
          <button
            type="button"
            onClick={() => setFeeFilter(feeFilter === 'pending' ? 'all' : 'pending')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
              feeFilter === 'pending'
                ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                : 'bg-slate-950 text-amber-400 border border-amber-900/50 hover:bg-amber-950/40'
            }`}
          >
            <CreditCard className="w-3 h-3" />
            Pending Fee Dues ({classFeeSummary.pendingCount})
          </button>

          <button
            type="button"
            onClick={() => setFeeFilter(feeFilter === 'paid' ? 'all' : 'paid')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              feeFilter === 'paid'
                ? 'bg-emerald-500 text-slate-950 font-bold'
                : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-white'
            }`}
          >
            Fully Paid Invoices
          </button>

          <button
            type="button"
            onClick={() => setFeeFilter(feeFilter === '7.5' ? 'all' : '7.5')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1 ${
              feeFilter === '7.5'
                ? 'bg-emerald-500 text-slate-950 font-bold'
                : 'bg-slate-950 text-emerald-400 border border-emerald-900/60 hover:bg-emerald-950/40'
            }`}
          >
            <ShieldCheck className="w-3 h-3" />
            7.5% Govt Free ({classFeeSummary.freeCount})
          </button>

          <span className="text-slate-700 hidden sm:inline">|</span>

          {/* Low Attendance Toggle */}
          <button
            type="button"
            onClick={() => setLowAttOnly(!lowAttOnly)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
              lowAttOnly
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-slate-950 text-rose-400 border border-rose-900/50 hover:bg-rose-950/40'
            }`}
          >
            <AlertTriangle className="w-3 h-3" />
            &lt;75% Attendance Only
          </button>
        </div>
      </div>

      {/* Class Fee Summary Overview Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-2xl relative overflow-hidden">
          <span className="text-xs font-semibold text-slate-400 block uppercase tracking-wider">Class Gross Billed</span>
          <span className="text-xl font-bold text-white mt-1 block">
            ₹{classFeeSummary.total.toLocaleString()}
          </span>
          <span className="text-[11px] text-slate-500 mt-0.5 block">Semester 5 Schedules</span>
        </div>

        <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-2xl relative overflow-hidden">
          <span className="text-xs font-semibold text-slate-400 block uppercase tracking-wider">Fees Collected</span>
          <span className="text-xl font-bold text-emerald-400 mt-1 block">
            ₹{classFeeSummary.paid.toLocaleString()}
          </span>
          <span className="text-[11px] text-emerald-400/80 mt-0.5 block">Cleared Invoices</span>
        </div>

        <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-2xl relative overflow-hidden">
          <span className="text-xs font-semibold text-slate-400 block uppercase tracking-wider">Pending Dues</span>
          <span className="text-xl font-bold text-amber-400 mt-1 block">
            ₹{classFeeSummary.pending.toLocaleString()}
          </span>
          <span className="text-[11px] text-amber-400/80 mt-0.5 block">{classFeeSummary.pendingCount} Scholars with balance</span>
        </div>

        <div className="p-4 bg-emerald-950/30 border border-emerald-800/40 rounded-2xl relative overflow-hidden">
          <span className="text-xs font-semibold text-emerald-300 block uppercase tracking-wider flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            7.5% Govt Free
          </span>
          <span className="text-xl font-bold text-emerald-300 mt-1 block">
            {classFeeSummary.freeCount} Scholars
          </span>
          <span className="text-[11px] text-emerald-400 mt-0.5 block font-medium">100% Free Tuition & Hostel</span>
        </div>
      </div>

      {/* Fee Reminder Alert Banner */}
      {feeReminderAlert && (
        <div className="p-4 bg-teal-950/80 border border-teal-800 rounded-2xl text-teal-300 text-xs font-semibold flex items-center gap-2 shadow-lg animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
          {feeReminderAlert}
        </div>
      )}

      {/* Student Roster Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-8 h-8 border-3 border-teal-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : displayedStudents.length === 0 ? (
          <div className="text-center py-16 px-4">
            <Users className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <h3 className="text-base font-bold text-white">No Students Found</h3>
            <p className="text-xs text-slate-400 mt-1">Try clearing your filters or search terms.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="text-xs uppercase bg-slate-950/80 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-4 py-3.5">Student Details</th>
                  <th className="px-4 py-3.5">Quota & Status</th>
                  <th className="px-4 py-3.5">Stay & Logistics</th>
                  <th className="px-4 py-3.5 text-center">Attendance %</th>
                  <th className="px-4 py-3.5 text-center">CGPA / Arrears</th>
                  <th className="px-4 py-3.5">Fee Schedule & Dues</th>
                  <th className="px-4 py-3.5 text-right">360° Identification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {displayedStudents.map((student) => {
                  const is75 = student.admissionQuota === '7.5';
                  const att = student.academicProfile?.overallAttendance || 85;
                  const arrears = student.academicProfile?.arrears || 0;

                  return (
                    <tr key={student._id} className="hover:bg-slate-800/40 transition-colors">
                      {/* Name & ID */}
                      <td className="px-4 py-3.5 font-medium text-white">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-600 to-cyan-700 flex items-center justify-center text-white font-bold text-xs shadow-md">
                            {student.name.charAt(0)}
                          </div>
                          <div>
                            <div className="font-semibold text-white">{student.name}</div>
                            <div className="text-xs text-slate-500 font-mono">{student.studentId} • {student.email}</div>
                          </div>
                        </div>
                      </td>

                      {/* Quota */}
                      <td className="px-4 py-3.5">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold ${
                          is75 ? 'bg-emerald-950 text-emerald-300 border border-emerald-700' :
                          student.admissionQuota === 'MQ' ? 'bg-amber-950 text-amber-300 border border-amber-700' :
                          'bg-indigo-950 text-indigo-300 border border-indigo-700'
                        }`}>
                          {student.admissionQuota}
                          {is75 && ' (Free ₹0)'}
                        </span>
                      </td>

                      {/* Accommodation */}
                      <td className="px-4 py-3.5">
                        <div className="flex flex-col text-xs">
                          <span className={`font-semibold flex items-center gap-1 ${
                            student.residenceType === 'Day Scholar' ? 'text-blue-400' : 'text-purple-400'
                          }`}>
                            {student.residenceType === 'Day Scholar' ? <Bus className="w-3 h-3" /> : <Home className="w-3 h-3" />}
                            {student.residenceType}
                          </span>
                          <span className="text-[11px] text-slate-500 mt-0.5">
                            {student.residenceType === 'Day Scholar'
                              ? (student.busRouteNumber || 'Bus Route Mapped')
                              : (student.hostelRoomNumber || 'Hostel Room Mapped')}
                          </span>
                        </div>
                      </td>

                      {/* Attendance */}
                      <td className="px-4 py-3.5 text-center">
                        <span className={`font-bold px-2.5 py-1 rounded-full text-xs ${
                          att < 75 ? 'bg-rose-950/90 text-rose-300 border border-rose-800' : 'bg-emerald-950/60 text-emerald-400 border border-emerald-800/60'
                        }`}>
                          {att}%
                        </span>
                      </td>

                      {/* CGPA */}
                      <td className="px-4 py-3.5 text-center">
                        <div className="font-semibold text-slate-200">{student.academicProfile?.cgpa || 8.0}</div>
                        {arrears > 0 ? (
                          <span className="text-[10px] font-bold text-rose-400 bg-rose-950/60 px-1.5 py-0.5 rounded">
                            {arrears} Arrear{arrears > 1 ? 's' : ''}
                          </span>
                        ) : (
                          <span className="text-[10px] text-emerald-400">Clear</span>
                        )}
                      </td>

                      {/* Fee Dues */}
                      <td className="px-4 py-3.5">
                        {is75 ? (
                          <div>
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold bg-emerald-950/80 text-emerald-300 border border-emerald-800/80">
                              <ShieldCheck className="w-3.5 h-3.5" />
                              100% Free
                            </span>
                            <span className="text-[10px] text-emerald-400 block mt-0.5 font-mono">₹0 Dues Waiver</span>
                          </div>
                        ) : (
                          <div className="space-y-1">
                            <div className="text-xs font-semibold text-slate-200">
                              ₹{(student.feeSummary?.total || 75000).toLocaleString()}
                            </div>
                            {student.feeSummary?.pending > 0 ? (
                              <div className="flex items-center gap-1.5">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-950/80 text-amber-300 border border-amber-800/80">
                                  Due: ₹{student.feeSummary.pending.toLocaleString()}
                                </span>
                                <button
                                  type="button"
                                  title="Send Instant Fee Dues Alert to Student & Parent"
                                  disabled={feeReminderSendingId === student._id}
                                  onClick={() => handleSendFeeReminder(student)}
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold transition-all"
                                >
                                  <Send className="w-2.5 h-2.5" />
                                  <span>{feeReminderSendingId === student._id ? '...' : 'Remind'}</span>
                                </button>
                              </div>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-950/60 text-emerald-300 border border-emerald-800/60">
                                <CheckCircle2 className="w-3 h-3" />
                                All Cleared
                              </span>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingStudent(student)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 text-xs font-bold transition-all shadow-xs"
                          >
                            <Pencil className="w-3.5 h-3.5 text-teal-400" />
                            <span>Edit Profile</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openStudent360(student)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-500/10 hover:bg-teal-500 text-teal-300 hover:text-slate-950 border border-teal-500/30 text-xs font-bold transition-all shadow-xs"
                          >
                            <Info className="w-3.5 h-3.5" />
                            <span>Inspect 360°</span>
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
      </div>

      {/* 360° Interactive Student Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden my-6">
            {/* Modal Header */}
            <div className="p-5 sm:p-6 bg-gradient-to-r from-teal-900/90 via-slate-900 to-cyan-950 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-teal-500 flex items-center justify-center text-slate-950 font-bold text-lg shadow-lg">
                  {selectedStudent.name.charAt(0)}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    {selectedStudent.name}
                    {selectedStudent.admissionQuota === '7.5' && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500 text-slate-950">
                        7.5% Free Scheme
                      </span>
                    )}
                  </h2>
                  <p className="text-xs text-teal-300/90 font-mono">
                    Roll ID: {selectedStudent.studentId} • {selectedStudent.email}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingStudent(selectedStudent)}
                  className="px-3 py-1.5 rounded-xl bg-teal-500/20 hover:bg-teal-500 text-teal-200 hover:text-slate-950 border border-teal-500/40 text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit Profile</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAlertOpen(true)}
                  className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Notice</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedStudent(null)}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Alert banner if sent */}
            {alertSuccess && (
              <div className="px-6 py-2.5 bg-emerald-950/80 border-b border-emerald-800/80 text-emerald-300 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                {alertSuccess}
              </div>
            )}

            {/* Navigation Tabs */}
            <div className="flex items-center gap-1 p-2 bg-slate-950/80 border-b border-slate-800 overflow-x-auto text-xs">
              <button
                type="button"
                onClick={() => setActiveTab('identity')}
                className={`px-3.5 py-2 rounded-xl font-bold whitespace-nowrap transition-all ${
                  activeTab === 'identity' ? 'bg-teal-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                Personal & Contact 📇
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('accommodation')}
                className={`px-3.5 py-2 rounded-xl font-bold whitespace-nowrap transition-all ${
                  activeTab === 'accommodation' ? 'bg-teal-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                Accommodation & Logistics 🏠🚌
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('fees')}
                className={`px-3.5 py-2 rounded-xl font-bold whitespace-nowrap transition-all ${
                  activeTab === 'fees' ? 'bg-teal-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                Itemized Fees & Quota 💳
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('parent')}
                className={`px-3.5 py-2 rounded-xl font-bold whitespace-nowrap transition-all ${
                  activeTab === 'parent' ? 'bg-teal-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                Parent / Guardian 👨‍👩‍👧
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('academics')}
                className={`px-3.5 py-2 rounded-xl font-bold whitespace-nowrap transition-all ${
                  activeTab === 'academics' ? 'bg-teal-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                Academics & Attendance 📊
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('ai')}
                className={`px-3.5 py-2 rounded-xl font-bold whitespace-nowrap transition-all ${
                  activeTab === 'ai' ? 'bg-teal-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                AI Performance Predictor 🤖
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto flex-1 space-y-6">
              {modalLoading ? (
                <div className="flex items-center justify-center py-16">
                  <div className="w-8 h-8 border-3 border-teal-500 border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : (
                <>
                  {/* TAB 1: IDENTITY & CONTACT */}
                  {activeTab === 'identity' && (
                    <div className="space-y-4">
                      <h3 className="text-sm font-bold text-teal-400 uppercase tracking-wider">Personal Demographics & Profile</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                        <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800">
                          <span className="text-[11px] text-slate-500 block">Full Name</span>
                          <span className="text-sm font-semibold text-white">{selectedStudent.name}</span>
                        </div>
                        <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800">
                          <span className="text-[11px] text-slate-500 block">Student Roll ID</span>
                          <span className="text-sm font-semibold text-teal-300 font-mono">{selectedStudent.studentId}</span>
                        </div>
                        <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800">
                          <span className="text-[11px] text-slate-500 block">Gender & Blood Group</span>
                          <span className="text-sm font-semibold text-white">{selectedStudent.gender || 'Not Specified'} • {selectedStudent.bloodGroup || 'O+'}</span>
                        </div>
                        <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800">
                          <span className="text-[11px] text-slate-500 block">Student Mobile</span>
                          <span className="text-sm font-semibold text-slate-200">{selectedStudent.phone}</span>
                        </div>
                        <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800">
                          <span className="text-[11px] text-slate-500 block">Institutional Email</span>
                          <span className="text-sm font-semibold text-slate-200">{selectedStudent.email}</span>
                        </div>
                        <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800">
                          <span className="text-[11px] text-slate-500 block">Date of Birth</span>
                          <span className="text-sm font-semibold text-slate-200">
                            {selectedStudent.dob ? new Date(selectedStudent.dob).toLocaleDateString() : '15/08/2003'}
                          </span>
                        </div>
                      </div>

                      <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800">
                        <span className="text-[11px] text-slate-500 block mb-1">Permanent Residential Address</span>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {selectedStudent.address?.street || '12, Tech Residency, Avenue 4'}, {selectedStudent.address?.city || 'Bengaluru'}, {selectedStudent.address?.state || 'Karnataka'} - {selectedStudent.address?.pincode || '560001'}, {selectedStudent.address?.country || 'India'}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: ACCOMMODATION & LOGISTICS */}
                  {activeTab === 'accommodation' && (
                    <div className="space-y-4">
                      <h3 className="text-sm font-bold text-teal-400 uppercase tracking-wider">Campus Residence & Transport Profile</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className={`p-5 rounded-2xl border ${
                          selectedStudent.residenceType === 'Day Scholar'
                            ? 'bg-blue-950/30 border-blue-500/40'
                            : 'bg-slate-950/60 border-slate-800'
                        }`}>
                          <div className="flex items-center gap-3 mb-3">
                            <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400">
                              <Bus className="w-5 h-5" />
                            </div>
                            <div>
                              <h4 className="text-sm font-bold text-white">Day Scholar Commuter</h4>
                              <p className="text-xs text-slate-400">Daily Bus Transport</p>
                            </div>
                          </div>
                          {selectedStudent.residenceType === 'Day Scholar' ? (
                            <div className="space-y-2 text-xs">
                              <p className="text-slate-300"><span className="text-slate-500">Allocated Route:</span> <span className="font-semibold text-blue-300">{selectedStudent.busRouteNumber || 'Route 12 (North Express)'}</span></p>
                              <p className="text-slate-300"><span className="text-slate-500">Fee Component:</span> Annual Campus Bus & Transportation Fee</p>
                              <p className="text-slate-300"><span className="text-slate-500">Status:</span> <span className="text-emerald-400 font-bold">Active Commuter Pass</span></p>
                            </div>
                          ) : (
                            <p className="text-xs text-slate-500">Not enrolled as a Day Scholar.</p>
                          )}
                        </div>

                        <div className={`p-5 rounded-2xl border ${
                          selectedStudent.residenceType === 'Hosteller'
                            ? 'bg-purple-950/30 border-purple-500/40'
                            : 'bg-slate-950/60 border-slate-800'
                        }`}>
                          <div className="flex items-center gap-3 mb-3">
                            <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
                              <Home className="w-5 h-5" />
                            </div>
                            <div>
                              <h4 className="text-sm font-bold text-white">Campus Hosteller</h4>
                              <p className="text-xs text-slate-400">Residential Dormitory & Mess</p>
                            </div>
                          </div>
                          {selectedStudent.residenceType === 'Hosteller' ? (
                            <div className="space-y-2 text-xs">
                              <p className="text-slate-300"><span className="text-slate-500">Allocated Room:</span> <span className="font-semibold text-purple-300">{selectedStudent.hostelRoomNumber || 'Block A - Room 204'}</span></p>
                              <p className="text-slate-300"><span className="text-slate-500">Fee Component:</span> Campus Residence & Dining Mess Fee</p>
                              <p className="text-slate-300"><span className="text-slate-500">Status:</span> <span className="text-emerald-400 font-bold">Active Hostel Resident</span></p>
                            </div>
                          ) : (
                            <p className="text-xs text-slate-500">Not residing in campus hostel.</p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 3: ITEMIZED FEES & QUOTA */}
                  {activeTab === 'fees' && (
                    <div className="space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div>
                          <h3 className="text-sm font-bold text-teal-400 uppercase tracking-wider flex items-center gap-2">
                            <CreditCard className="w-4 h-4" />
                            <span>Semester Fee Schedule & Invoice Breakdown</span>
                          </h3>
                          <p className="text-xs text-slate-400 mt-0.5">Track Tuition, Stay/Transportation, Placement & University Exam fee balances</p>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1.5 self-start sm:self-auto ${
                          selectedStudent.admissionQuota === '7.5' ? 'bg-emerald-950 text-emerald-300 border border-emerald-700' :
                          selectedStudent.admissionQuota === 'MQ' ? 'bg-amber-950 text-amber-300 border border-amber-700' :
                          'bg-blue-950 text-blue-300 border border-blue-700'
                        }`}>
                          {selectedStudent.admissionQuota === '7.5' && <ShieldCheck className="w-3.5 h-3.5" />}
                          Quota: {selectedStudent.admissionQuota} {selectedStudent.admissionQuota === '7.5' && '(Placement Fee Payable)'}
                          {selectedStudent.isFirstGraduate && ' • First Grad (-₹25k)'}
                        </span>
                      </div>

                      {/* Fee Overview Cards */}
                      <div className="grid grid-cols-3 gap-3">
                        <div className="p-3.5 bg-slate-950/70 rounded-xl border border-slate-800 text-center">
                          <span className="text-[11px] text-slate-400 block uppercase font-medium">Total Billed</span>
                          <span className="text-base sm:text-lg font-bold text-white block mt-0.5">
                            ₹{(student360Data?.fees?.totalAmount ?? (selectedStudent.isFeeExempted ? 6000 : 75000)).toLocaleString()}
                          </span>
                        </div>
                        <div className="p-3.5 bg-slate-950/70 rounded-xl border border-slate-800 text-center">
                          <span className="text-[11px] text-slate-400 block uppercase font-medium">Total Paid</span>
                          <span className="text-base sm:text-lg font-bold text-emerald-400 block mt-0.5">
                            ₹{(student360Data?.fees?.paidAmount ?? (selectedStudent.isFeeExempted ? 0 : 50000)).toLocaleString()}
                          </span>
                        </div>
                        <div className="p-3.5 bg-slate-950/70 rounded-xl border border-slate-800 text-center">
                          <span className="text-[11px] text-slate-400 block uppercase font-medium">Pending Dues</span>
                          <span className="text-base sm:text-lg font-bold text-amber-400 block mt-0.5">
                            ₹{(student360Data?.fees?.pendingAmount ?? (selectedStudent.isFeeExempted ? 6000 : 25000)).toLocaleString()}
                          </span>
                        </div>
                      </div>

                      {/* Itemized Invoices List */}
                      {student360Data?.fees?.invoices && student360Data.fees.invoices.length > 0 ? (
                        <div className="space-y-2.5">
                          {student360Data.fees.invoices.map((inv) => {
                            const isWaived = Boolean(inv.isWaived && (inv.feeCategory || inv.feeType) !== 'Placement fee');
                            const isPaid = inv.status === 'Paid' || Number(inv.pendingAmount || 0) === 0 || isWaived;
                            const latestPay = Array.isArray(inv.paymentHistory) && inv.paymentHistory.length > 0 ? inv.paymentHistory[inv.paymentHistory.length - 1] : null;
                            return (
                              <div key={inv._id} className="p-4 bg-slate-950/60 rounded-xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs hover:border-slate-700 transition-all">
                                <div className="space-y-1 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    {inv.billNo && (
                                      <span className="px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800 font-mono text-[10px] font-bold">
                                        {inv.billNo}
                                      </span>
                                    )}
                                    <span className="font-bold text-white text-sm">
                                      {inv.title || inv.feeCategory || inv.feeType || 'Semester Fee'}
                                    </span>
                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                      isWaived ? 'bg-emerald-950 text-emerald-300 border border-emerald-700' :
                                      isPaid ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-800' :
                                      'bg-amber-950/80 text-amber-300 border border-amber-800'
                                    }`}>
                                      {isWaived ? '7.5% Waived' : inv.status || (isPaid ? 'Paid' : 'Pending')}
                                    </span>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-3 text-slate-400 text-[11px]">
                                    <span>Category: <strong className="text-slate-300">{inv.feeCategory || inv.feeType || 'Tuition'}</strong></span>
                                    <span>•</span>
                                    <span>Due Date: <strong className="text-slate-300">{inv.dueDate ? new Date(inv.dueDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'End of Term'}</strong></span>
                                    {Number(inv.concessionAmount || 0) > 0 && inv.feeCategory === 'Tuition fee' && (
                                      <>
                                        <span>•</span>
                                        <span className="text-purple-300 font-bold">First Grad: -₹{Number(inv.concessionAmount).toLocaleString()}</span>
                                      </>
                                    )}
                                    {latestPay?.receiptNo && (
                                      <>
                                        <span>•</span>
                                        <span className="font-mono text-emerald-300">Rec: {latestPay.receiptNo} {latestPay.transactionId ? `(Txn: ${latestPay.transactionId})` : ''}</span>
                                      </>
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                                  <div className="text-left sm:text-right">
                                    <span className="font-bold text-white text-sm block">₹{(inv.totalAmount || inv.amount || 0).toLocaleString()}</span>
                                    <span className={`text-[11px] font-medium block ${isPaid || isWaived ? 'text-emerald-400' : 'text-amber-400'}`}>
                                      {isWaived ? '₹0 Due (Waiver)' : isPaid ? '₹0 Pending' : `Pending: ₹${(inv.pendingAmount || 0).toLocaleString()}`}
                                    </span>
                                  </div>

                                  {!isPaid && !isWaived && (
                                    <button
                                      type="button"
                                      disabled={feeReminderSendingId === selectedStudent._id}
                                      onClick={() => handleSendFeeReminder(selectedStudent, inv)}
                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold transition-all shadow-xs"
                                    >
                                      <Send className="w-3 h-3" />
                                      <span>{feeReminderSendingId === selectedStudent._id ? 'Sending...' : 'Remind'}</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="p-4 bg-emerald-950/30 border border-emerald-800/40 rounded-xl text-xs text-emerald-300 space-y-1">
                          <p className="font-bold flex items-center gap-1.5">
                            <ShieldCheck className="w-4 h-4 text-emerald-400" />
                            {selectedStudent.admissionQuota === '7.5'
                              ? '7.5% Government School Reservation Scheme (100% Free Education)'
                              : 'Standard Semester Fee Schedule'}
                          </p>
                          <p className="text-slate-400 text-[11px]">
                            {selectedStudent.admissionQuota === '7.5'
                              ? 'Tuition Fee, Campus Bus Transportation, Hostel Accommodation & Mess Fee, Placement Training and End-Semester Exam fees are 100% exempted by State Government order.'
                              : 'All semester invoice schedules are in good standing.'}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 4: PARENT / GUARDIAN */}
                  {activeTab === 'parent' && (
                    <div className="space-y-4">
                      <h3 className="text-sm font-bold text-teal-400 uppercase tracking-wider">Parent & Guardian Contact Information</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800 space-y-2 text-xs">
                          <p className="text-slate-400"><span className="text-slate-500">Father's Name:</span> <span className="font-semibold text-white">{selectedStudent.parentDetails?.fatherName || 'Mr. Sharma Sr.'}</span></p>
                          <p className="text-slate-400"><span className="text-slate-500">Mother's Name:</span> <span className="font-semibold text-white">{selectedStudent.parentDetails?.motherName || 'Mrs. Sunita Sharma'}</span></p>
                          <p className="text-slate-400"><span className="text-slate-500">Occupation:</span> <span className="font-semibold text-slate-200">{selectedStudent.parentDetails?.occupation || 'Senior Engineer'}</span></p>
                        </div>
                        <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800 space-y-2 text-xs">
                          <p className="text-slate-400"><span className="text-slate-500">Parent Phone:</span> <span className="font-semibold text-teal-300">{selectedStudent.parentDetails?.phone || selectedStudent.phone}</span></p>
                          <p className="text-slate-400"><span className="text-slate-500">Parent Email:</span> <span className="font-semibold text-slate-200">{selectedStudent.parentDetails?.email || 'parent@gmail.com'}</span></p>
                          <p className="text-slate-400"><span className="text-slate-500">Annual Family Income:</span> <span className="font-semibold text-slate-200">₹{(selectedStudent.parentDetails?.annualIncome || 650000).toLocaleString()}</span></p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 5: ACADEMICS & ATTENDANCE */}
                  {activeTab === 'academics' && (
                    <div className="space-y-4">
                      <h3 className="text-sm font-bold text-teal-400 uppercase tracking-wider">Academic Record & Subject Attendance</h3>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 text-center">
                          <span className="text-[10px] text-slate-500 uppercase">CGPA</span>
                          <span className="text-lg font-bold text-cyan-400 block">{selectedStudent.academicProfile?.cgpa || 8.0}</span>
                        </div>
                        <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 text-center">
                          <span className="text-[10px] text-slate-500 uppercase">Attendance %</span>
                          <span className="text-lg font-bold text-emerald-400 block">{selectedStudent.academicProfile?.overallAttendance || 85}%</span>
                        </div>
                        <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 text-center">
                          <span className="text-[10px] text-slate-500 uppercase">Backlogs</span>
                          <span className="text-lg font-bold text-rose-400 block">{selectedStudent.academicProfile?.arrears || 0}</span>
                        </div>
                        <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 text-center">
                          <span className="text-[10px] text-slate-500 uppercase">Projects / Certs</span>
                          <span className="text-lg font-bold text-teal-400 block">{selectedStudent.academicProfile?.projectsCount || 2} / {selectedStudent.academicProfile?.certificationsCount || 2}</span>
                        </div>
                      </div>

                      {/* Technical Skills */}
                      {selectedStudent.academicProfile?.technicalSkills && (
                        <div>
                          <span className="text-xs text-slate-400 block mb-2 font-semibold">Technical Skillset:</span>
                          <div className="flex flex-wrap gap-1.5">
                            {selectedStudent.academicProfile.technicalSkills.map((skill, idx) => (
                              <span key={idx} className="px-2.5 py-1 rounded-lg bg-teal-950/80 border border-teal-800/60 text-teal-300 text-xs font-mono font-semibold">
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 6: AI INSIGHTS */}
                  {activeTab === 'ai' && (
                    <div className="space-y-4">
                      <div className="flex items-center gap-2">
                        <Bot className="w-4 h-4 text-teal-400" />
                        <h3 className="text-sm font-bold text-teal-400 uppercase tracking-wider">AI Machine Learning Risk & Employability Analysis</h3>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800">
                          <span className="text-xs text-slate-400 block">AI Predicted Performance</span>
                          <span className="text-base font-bold text-teal-300 mt-1 block">
                            {student360Data?.aiPrediction?.predictedCategory || 'Good'}
                          </span>
                        </div>
                        <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800">
                          <span className="text-xs text-slate-400 block">AI Risk Level</span>
                          <span className={`text-base font-bold mt-1 block ${
                            student360Data?.aiPrediction?.riskLevel === 'High' ? 'text-rose-400' :
                            student360Data?.aiPrediction?.riskLevel === 'Medium' ? 'text-amber-400' :
                            'text-emerald-400'
                          }`}>
                            {student360Data?.aiPrediction?.riskLevel || 'Low'} Risk
                          </span>
                        </div>
                        <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800">
                          <span className="text-xs text-slate-400 block">Employability Readiness</span>
                          <span className="text-base font-bold text-cyan-300 mt-1 block">
                            {student360Data?.aiPrediction?.placementReadiness || 'High readiness'} ({student360Data?.aiPrediction?.employabilityScore || 88}/100)
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-500">
                Class Incharge Verification & Oversight Console
              </span>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition-colors"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Send Notice Alert Modal */}
      {alertOpen && selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Send className="w-4 h-4 text-teal-400" />
                Dispatch Advisor Notice
              </h3>
              <button
                type="button"
                onClick={() => setAlertOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSendAlert} className="space-y-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Target Recipient</label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setRecipientType('student')}
                    className={`py-2 rounded-lg font-semibold border ${
                      recipientType === 'student'
                        ? 'bg-teal-500/20 text-teal-300 border-teal-500'
                        : 'bg-slate-950 text-slate-400 border-slate-800'
                    }`}
                  >
                    Student ({selectedStudent.name})
                  </button>
                  <button
                    type="button"
                    onClick={() => setRecipientType('parent')}
                    className={`py-2 rounded-lg font-semibold border ${
                      recipientType === 'parent'
                        ? 'bg-teal-500/20 text-teal-300 border-teal-500'
                        : 'bg-slate-950 text-slate-400 border-slate-800'
                    }`}
                  >
                    Parent ({selectedStudent.parentDetails?.phone || selectedStudent.phone})
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">Notice Title</label>
                <input
                  type="text"
                  placeholder="e.g. Attendance Advisory or Fee Notice"
                  value={alertTitle}
                  onChange={(e) => setAlertTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white text-xs focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">Message Content</label>
                <textarea
                  rows={3}
                  placeholder="Enter detailed counseling message or reminder..."
                  value={alertMessage}
                  onChange={(e) => setAlertMessage(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white text-xs focus:outline-none focus:border-teal-500"
                ></textarea>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAlertOpen(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={alertSending}
                  className="px-4 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold transition-all disabled:opacity-50"
                >
                  {alertSending ? 'Sending...' : 'Send Advisory Notice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Profile Editor Modal for Anytime Class Student Profile Updates */}
      {editingStudent && (
        <ProfileEditor
          role="student"
          profile={editingStudent}
          onSave={handleSaveStudentProfile}
          onCancel={() => setEditingStudent(null)}
        />
      )}

      {/* Enroll New Student Modal */}
      {enrollModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
          <form onSubmit={handleEnrollSubmit} className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden my-6">
            {/* Modal Header */}
            <div className="p-5 sm:p-6 bg-gradient-to-r from-teal-900/90 via-slate-900 to-cyan-950 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-teal-500 to-cyan-500 flex items-center justify-center text-slate-950 font-black text-xl shadow-lg">
                  <Plus className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">Enroll New Student</h2>
                  <p className="text-xs text-teal-300">
                    Auto-Scoped: Computer Science & Engineering • 3rd Year • Semester 5 • Section A
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEnrollModalOpen(false)}
                className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Error and Success Alerts */}
            {enrollError && (
              <div className="mx-6 mt-4 p-3 bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs rounded-xl">
                {enrollError}
              </div>
            )}
            {enrollSuccess && (
              <div className="mx-6 mt-4 p-3 bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs rounded-xl flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                {enrollSuccess}
              </div>
            )}

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto flex-1 space-y-5 text-xs">
              {/* 1. Basic Demographics */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-teal-400 uppercase tracking-wider">
                  1. Scholar Identity & Contact Details
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Student ID / Roll No *</label>
                    <input
                      type="text"
                      placeholder="e.g. STU2023107"
                      value={enrollForm.studentId}
                      onChange={(e) => setEnrollForm(prev => ({ ...prev, studentId: e.target.value }))}
                      required
                      className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white text-xs uppercase font-mono focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Full Name *</label>
                    <input
                      type="text"
                      placeholder="e.g. Priya Venkatesh"
                      value={enrollForm.name}
                      onChange={(e) => setEnrollForm(prev => ({ ...prev, name: e.target.value }))}
                      required
                      className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white text-xs focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Institutional Email *</label>
                    <input
                      type="email"
                      placeholder="e.g. priya.v@college.edu"
                      value={enrollForm.email}
                      onChange={(e) => setEnrollForm(prev => ({ ...prev, email: e.target.value }))}
                      required
                      className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white text-xs focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Phone Number *</label>
                    <input
                      type="tel"
                      placeholder="e.g. +91 98765 43210"
                      value={enrollForm.phone}
                      onChange={(e) => setEnrollForm(prev => ({ ...prev, phone: e.target.value }))}
                      required
                      className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white text-xs focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Date of Birth</label>
                    <input
                      type="date"
                      value={enrollForm.dob}
                      onChange={(e) => setEnrollForm(prev => ({ ...prev, dob: e.target.value }))}
                      className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white text-xs focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-slate-400 font-semibold block mb-1">Gender</label>
                      <select
                        value={enrollForm.gender}
                        onChange={(e) => setEnrollForm(prev => ({ ...prev, gender: e.target.value }))}
                        className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white text-xs focus:border-teal-500 focus:outline-none"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-slate-400 font-semibold block mb-1">Blood Group</label>
                      <select
                        value={enrollForm.bloodGroup}
                        onChange={(e) => setEnrollForm(prev => ({ ...prev, bloodGroup: e.target.value }))}
                        className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white text-xs focus:border-teal-500 focus:outline-none"
                      >
                        {['A+', 'B+', 'O+', 'AB+', 'A-', 'B-', 'O-', 'AB-'].map(bg => (
                          <option key={bg} value={bg}>{bg}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Quota & Accommodation Selection */}
              <div className="space-y-3 pt-3 border-t border-slate-800">
                <h3 className="text-xs font-bold text-teal-400 uppercase tracking-wider">
                  2. Admission Quota & Campus Accommodation
                </h3>
                <div>
                  <label className="text-slate-400 font-semibold block mb-1.5">Admission Quota Category</label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setEnrollForm(prev => ({ ...prev, admissionQuota: 'GQ' }))}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        enrollForm.admissionQuota === 'GQ'
                          ? 'bg-blue-950 border-blue-500 text-white shadow-md'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <p className="font-bold text-xs">Govt Quota (GQ)</p>
                      <p className="text-[10px] text-slate-400">Standard Merit Rate</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEnrollForm(prev => ({ ...prev, admissionQuota: 'MQ' }))}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        enrollForm.admissionQuota === 'MQ'
                          ? 'bg-purple-950 border-purple-500 text-white shadow-md'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <p className="font-bold text-xs">Management (MQ)</p>
                      <p className="text-[10px] text-slate-400">Institutional Seat</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEnrollForm(prev => ({ ...prev, admissionQuota: '7.5' }))}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        enrollForm.admissionQuota === '7.5'
                          ? 'bg-emerald-950 border-emerald-500 text-white shadow-md'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <p className="font-bold text-xs text-emerald-400 flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        7.5% Govt Quota
                      </p>
                      <p className="text-[10px] text-emerald-400/80">Tuition Free (Placement Due)</p>
                    </button>
                  </div>
                  <label className="mt-2.5 inline-flex items-center gap-2 text-xs font-bold text-purple-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={Boolean(enrollForm.isFirstGraduate)}
                      onChange={(e) => setEnrollForm(prev => ({ ...prev, isFirstGraduate: e.target.checked }))}
                      className="w-4 h-4 accent-purple-500 rounded"
                    />
                    <span>First Graduate Student (-₹25,000 Tuition Fee Reduction)</span>
                  </label>
                </div>

                <div>
                  <label className="text-slate-400 font-semibold block mb-1.5">Accommodation Type</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setEnrollForm(prev => ({ ...prev, residenceType: 'Day Scholar' }))}
                      className={`p-2.5 rounded-xl border text-left flex items-center gap-2.5 transition-all ${
                        enrollForm.residenceType === 'Day Scholar'
                          ? 'bg-blue-950 border-blue-500 text-white shadow-md'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <Bus className="w-4 h-4 text-blue-400" />
                      <div>
                        <p className="font-bold text-xs">Day Scholar 🚌</p>
                        <p className="text-[10px] text-slate-400">Daily Bus Transport</p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEnrollForm(prev => ({ ...prev, residenceType: 'Hosteller' }))}
                      className={`p-2.5 rounded-xl border text-left flex items-center gap-2.5 transition-all ${
                        enrollForm.residenceType === 'Hosteller'
                          ? 'bg-purple-950 border-purple-500 text-white shadow-md'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <Home className="w-4 h-4 text-purple-400" />
                      <div>
                        <p className="font-bold text-xs">Hosteller 🏠</p>
                        <p className="text-[10px] text-slate-400">Campus Residence & Mess</p>
                      </div>
                    </button>
                  </div>
                </div>

                {enrollForm.residenceType === 'Day Scholar' ? (
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Bus Route Number & Boarding Point</label>
                    <input
                      type="text"
                      placeholder="e.g. Route 12 (North Express) / Majestic Stop"
                      value={enrollForm.busRouteNumber}
                      onChange={(e) => setEnrollForm(prev => ({ ...prev, busRouteNumber: e.target.value }))}
                      className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white text-xs focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Hostel Block & Room Number</label>
                    <input
                      type="text"
                      placeholder="e.g. Block A - Room 204"
                      value={enrollForm.hostelRoomNumber}
                      onChange={(e) => setEnrollForm(prev => ({ ...prev, hostelRoomNumber: e.target.value }))}
                      className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white text-xs focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {/* 3. Parent Details */}
              <div className="space-y-3 pt-3 border-t border-slate-800">
                <h3 className="text-xs font-bold text-teal-400 uppercase tracking-wider">
                  3. Parent & Guardian Contact Information
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Father's Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Mr. Venkatesh R."
                      value={enrollForm.parentDetails.fatherName}
                      onChange={(e) => setEnrollForm(prev => ({
                        ...prev,
                        parentDetails: { ...prev.parentDetails, fatherName: e.target.value }
                      }))}
                      className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white text-xs focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Parent Phone Number</label>
                    <input
                      type="tel"
                      placeholder="e.g. +91 98450 11223"
                      value={enrollForm.parentDetails.phone}
                      onChange={(e) => setEnrollForm(prev => ({
                        ...prev,
                        parentDetails: { ...prev.parentDetails, phone: e.target.value }
                      }))}
                      className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white text-xs focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-5 bg-slate-950 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <span className="text-[11px] text-slate-400 font-mono">
                Initial Account Password: <strong className="text-teal-300 font-bold">{enrollForm.studentId ? enrollForm.studentId.replace(/\D/g, '').slice(-4) || '3101' : '3101'}@{enrollForm.dob ? new Date(enrollForm.dob).getFullYear() : '2003'}</strong> <span className="text-slate-500">(Roll last 4 digits @ Birth year)</span>
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setEnrollModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={enrollSaving}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-500 hover:to-cyan-500 text-white text-xs font-bold shadow-lg shadow-teal-600/30 transition-all disabled:opacity-50"
                >
                  {enrollSaving ? 'Enrolling...' : 'Enroll Student'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
      {/* Mark Attendance Modal */}
      {markAttOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden my-6">
            <div className="p-5 bg-gradient-to-r from-emerald-950 via-slate-900 to-teal-950 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold shadow-md">
                  <CalendarCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    Mark Class Subject Attendance
                  </h2>
                  <p className="text-xs text-emerald-300/80">
                    Record daily lecture attendance for 3rd Year • Sem 5 • Sec A
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMarkAttOpen(false)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {markAttSuccess && (
              <div className="p-4 bg-emerald-950/90 border-b border-emerald-800 text-emerald-300 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                {markAttSuccess}
              </div>
            )}

            {markAttError && (
              <div className="p-4 bg-rose-950/90 border-b border-rose-800 text-rose-300 text-xs font-bold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
                {markAttError}
              </div>
            )}

            <form onSubmit={handleMarkAttendanceSubmit} className="flex-1 flex flex-col overflow-hidden">
              <div className="p-5 overflow-y-auto space-y-4">
                {/* Session Config */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-4 bg-slate-950/60 rounded-2xl border border-slate-800">
                  <div>
                    <label className="text-slate-400 text-xs font-bold block mb-1">Subject</label>
                    <select
                      value={attSubject}
                      onChange={(e) => setAttSubject(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs focus:border-emerald-500 focus:outline-none"
                    >
                      {classSubjects.map(sub => (
                        <option key={sub._id} value={sub._id}>{sub.name} ({sub.code})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-400 text-xs font-bold block mb-1">Date</label>
                    <input
                      type="date"
                      value={attDate}
                      onChange={(e) => setAttDate(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 text-xs font-bold block mb-1">Period ({COLLEGE_HOURS})</label>
                    <select
                      value={attPeriodNumber}
                      onChange={(e) => {
                        const pNum = Number(e.target.value) || 1;
                        setAttPeriodNumber(pNum);
                        setAttTimeSlot(getPeriodMeta(pNum).timeSlot);
                      }}
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs font-bold focus:border-emerald-500 focus:outline-none"
                    >
                      {COLLEGE_PERIODS.map((p) => (
                        <option key={p.periodNumber} value={p.periodNumber}>
                          {p.label} ({p.compactTime})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-400 text-xs font-bold block mb-1">Time Slot</label>
                    <input
                      type="text"
                      value={attTimeSlot}
                      onChange={(e) => setAttTimeSlot(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="text-slate-400 text-xs font-bold block mb-1">Topic Covered</label>
                    <input
                      type="text"
                      placeholder="e.g. Unit 4: Graph Traversals & Shortest Path Algorithms"
                      value={attTopic}
                      onChange={(e) => setAttTopic(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Batch Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-slate-950/40 rounded-xl border border-slate-800">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-400">Quick Actions:</span>
                    <button
                      type="button"
                      onClick={() => handleMarkAllAttendance('Present')}
                      className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 text-xs font-bold border border-emerald-500/30 transition-all"
                    >
                      Mark All Present
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMarkAllAttendance('Absent')}
                      className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500 text-rose-300 hover:text-white text-xs font-bold border border-rose-500/30 transition-all"
                    >
                      Mark All Absent
                    </button>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="text-emerald-400 font-bold">
                      Present: {Object.values(attStatuses).filter(v => v === 'Present').length}
                    </span>
                    <span className="text-rose-400 font-bold">
                      Absent: {Object.values(attStatuses).filter(v => v === 'Absent').length}
                    </span>
                    <span className="text-slate-400">
                      Total: {students.length}
                    </span>
                  </div>
                </div>

                {/* Students Roster Table */}
                <div className="border border-slate-800 rounded-2xl overflow-hidden bg-slate-950/60 max-h-72 overflow-y-auto">
                  <table className="w-full text-left text-xs text-slate-300">
                    <thead className="bg-slate-900 text-slate-400 uppercase font-bold sticky top-0 z-10 border-b border-slate-800">
                      <tr>
                        <th className="px-4 py-2.5">Student</th>
                        <th className="px-4 py-2.5 text-center">Status</th>
                        <th className="px-4 py-2.5">Remarks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {students.map((student) => {
                        const status = attStatuses[student._id] || 'Present';
                        return (
                          <tr key={student._id} className="hover:bg-slate-900/40 transition-colors">
                            <td className="px-4 py-2.5 font-medium text-white">
                              <div className="flex items-center gap-2">
                                <div className="w-7 h-7 rounded-lg bg-teal-600 flex items-center justify-center text-white font-bold text-xs">
                                  {student.name.charAt(0)}
                                </div>
                                <div>
                                  <div className="font-bold">{student.name}</div>
                                  <div className="text-[10px] text-slate-500 font-mono">{student.studentId}</div>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-2.5 text-center">
                              <div className="inline-flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
                                {['Present', 'Absent', 'Late', 'On Duty'].map((opt) => (
                                  <button
                                    key={opt}
                                    type="button"
                                    onClick={() => setAttStatuses(prev => ({ ...prev, [student._id]: opt }))}
                                    className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all ${
                                      status === opt
                                        ? opt === 'Present' ? 'bg-emerald-500 text-slate-950 shadow-xs'
                                          : opt === 'Absent' ? 'bg-rose-500 text-white shadow-xs'
                                          : opt === 'Late' ? 'bg-amber-500 text-slate-950 shadow-xs'
                                          : 'bg-blue-500 text-white shadow-xs'
                                        : 'text-slate-400 hover:text-white'
                                    }`}
                                  >
                                    {opt}
                                  </button>
                                ))}
                              </div>
                            </td>
                            <td className="px-4 py-2.5">
                              <input
                                type="text"
                                placeholder="Optional remark..."
                                value={attRemarks[student._id] || ''}
                                onChange={(e) => setAttRemarks(prev => ({ ...prev, [student._id]: e.target.value }))}
                                className="w-full px-2.5 py-1 bg-slate-900 border border-slate-800 rounded-lg text-white text-[11px] focus:border-emerald-500 focus:outline-none"
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setMarkAttOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={markAttSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/30 transition-all disabled:opacity-50 flex items-center gap-2"
                >
                  <CalendarCheck className="w-4 h-4" />
                  <span>{markAttSubmitting ? 'Recording...' : 'Submit Class Attendance'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Enter Marks Modal */}
      {enterMarksOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden my-6">
            <div className="p-5 bg-gradient-to-r from-indigo-950 via-slate-900 to-purple-950 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 font-bold shadow-md">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    Enter Subject Evaluation Marks
                  </h2>
                  <p className="text-xs text-indigo-300/80">
                    Record internal assessments, assignments, model exams & lab marks
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEnterMarksOpen(false)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {enterMarksSuccess && (
              <div className="p-4 bg-emerald-950/90 border-b border-emerald-800 text-emerald-300 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                {enterMarksSuccess}
              </div>
            )}

            {enterMarksError && (
              <div className="p-4 bg-rose-950/90 border-b border-rose-800 text-rose-300 text-xs font-bold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
                {enterMarksError}
              </div>
            )}

            <form onSubmit={handleSaveMarksSubmit} className="flex-1 flex flex-col overflow-hidden">
              <div className="p-5 overflow-y-auto space-y-4">
                {/* Config Bar */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-slate-950/60 rounded-2xl border border-slate-800">
                  <div>
                    <label className="text-slate-400 text-xs font-bold block mb-1">Subject</label>
                    <select
                      value={marksSubject}
                      onChange={(e) => setMarksSubject(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs focus:border-indigo-500 focus:outline-none"
                    >
                      {classSubjects.map(sub => (
                        <option key={sub._id} value={sub._id}>{sub.name} ({sub.code})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-400 text-xs font-bold block mb-1">Assessment Type</label>
                    <select
                      value={examType}
                      onChange={(e) => setExamType(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="Internal Assessment 1">Internal Assessment 1 (IA-1)</option>
                      <option value="Internal Assessment 2">Internal Assessment 2 (IA-2)</option>
                      <option value="Model Examination">Model Examination</option>
                      <option value="Lab Practical / Viva">Lab Practical / Viva</option>
                      <option value="Assignment 1">Assignment 1</option>
                      <option value="Assignment 2">Assignment 2</option>
                      <option value="Semester Final Grade">Semester Final Grade</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-400 text-xs font-bold block mb-1">Maximum Marks</label>
                    <input
                      type="number"
                      min="10"
                      max="100"
                      value={maxMarks}
                      onChange={(e) => setMaxMarks(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Score Table */}
                <div className="border border-slate-800 rounded-2xl overflow-hidden bg-slate-950/60 max-h-72 overflow-y-auto">
                  <table className="w-full text-left text-xs text-slate-300">
                    <thead className="bg-slate-900 text-slate-400 uppercase font-bold sticky top-0 z-10 border-b border-slate-800">
                      <tr>
                        <th className="px-4 py-2.5">Student</th>
                        <th className="px-4 py-2.5 text-center">Score (/{maxMarks})</th>
                        <th className="px-4 py-2.5 text-center">Grade</th>
                        <th className="px-4 py-2.5">Remarks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {students.map((student) => {
                        const score = Number(studentMarks[student._id] || 0);
                        const gradeInfo = getScoreGrade(score, maxMarks);
                        return (
                          <tr key={student._id} className="hover:bg-slate-900/40 transition-colors">
                            <td className="px-4 py-2.5 font-medium text-white">
                              <div className="flex items-center gap-2">
                                <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold text-xs">
                                  {student.name.charAt(0)}
                                </div>
                                <div>
                                  <div className="font-bold">{student.name}</div>
                                  <div className="text-[10px] text-slate-500 font-mono">{student.studentId}</div>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-2.5 text-center">
                              <input
                                type="number"
                                min="0"
                                max={maxMarks}
                                value={studentMarks[student._id] !== undefined ? studentMarks[student._id] : ''}
                                onChange={(e) => {
                                  const val = Math.min(maxMarks, Math.max(0, Number(e.target.value)));
                                  setStudentMarks(prev => ({ ...prev, [student._id]: val }));
                                }}
                                className="w-20 px-2 py-1 bg-slate-900 border border-slate-700 rounded-lg text-center font-bold text-white text-xs focus:border-indigo-500 focus:outline-none"
                              />
                            </td>
                            <td className="px-4 py-2.5 text-center">
                              <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${gradeInfo.color}`}>
                                {gradeInfo.grade} ({gradeInfo.label})
                              </span>
                            </td>
                            <td className="px-4 py-2.5">
                              <input
                                type="text"
                                placeholder="Remarks (optional)..."
                                value={studentRemarks[student._id] || ''}
                                onChange={(e) => setStudentRemarks(prev => ({ ...prev, [student._id]: e.target.value }))}
                                className="w-full px-2.5 py-1 bg-slate-900 border border-slate-800 rounded-lg text-white text-[11px] focus:border-indigo-500 focus:outline-none"
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEnterMarksOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={enterMarksSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 transition-all disabled:opacity-50 flex items-center gap-2"
                >
                  <Award className="w-4 h-4" />
                  <span>{enterMarksSubmitting ? 'Saving...' : 'Save & Compute Grades'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default InchargeClassStudents;

