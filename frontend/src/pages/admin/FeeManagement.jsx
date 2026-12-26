import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  CreditCard,
  Plus,
  Bell,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  Download,
  Search,
  Bus,
  Home,
  Edit2,
  Eye,
  DollarSign,
  FileText,
  Users,
  UserX,
  Receipt,
  ShieldCheck
} from 'lucide-react';
import { Doughnut, Bar } from 'react-chartjs-2';
import DataTable from '../../components/DataTable';
import StatCard from '../../components/StatCard';
import Modal from '../../components/Modal';
import FeeOfficersSection from '../../components/FeeOfficersSection';
import { feeAPI, studentAPI, departmentAPI } from '../../services/api';
import { triggerBlobDownload } from '../../utils/downloadBlob';
import { useAuth } from '../../context/AuthContext';

const FeeManagement = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const feeDetailBasePath = user?.role === 'fee_manager' ? '/fees/invoices' : '/admin/fees';
  const [fees, setFees] = useState([]);
  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState({
    totalBilled: 0,
    totalCollected: 0,
    totalPending: 0,
    totalOutstandingFees: 0,
    totalPaidStudents: 0,
    totalUnpaidStudents: 0,
    paidCount: 0,
    partialCount: 0,
    pendingCount: 0,
    overdueCount: 0
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('records'); // 'records' | 'payments'

  // Search & Multi-Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');

  // Metadata
  const [students, setStudents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Create Fee Modal State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [assignScope, setAssignScope] = useState('single'); // 'single' | 'cohort'
  const [createData, setCreateData] = useState({
    student: '',
    department: '',
    year: '',
    semester: 5,
    section: '',
    feeCategory: 'Tuition fee',
    title: 'Semester 5 Tuition & Academic Fee',
    academicYear: '2025-2026',
    totalAmount: 45000,
    dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString().split('T')[0],
    remarks: 'Standard academic semester fee assignment.'
  });

  // Edit Fee Modal State
  const [editFee, setEditFee] = useState(null);
  const [editData, setEditData] = useState({
    title: '',
    feeCategory: 'Tuition fee',
    totalAmount: 0,
    academicYear: '2025-2026',
    semester: 5,
    dueDate: '',
    remarks: ''
  });

  // Record Payment Modal State (Admin full or partial payment)
  const [payFee, setPayFee] = useState(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState('Online (UPI)');
  const [payTransactionId, setPayTransactionId] = useState('');
  const [payNotes, setPayNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const showNotice = (msg) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 4500);
  };

  const fetchFees = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const params = {
        search: searchTerm || undefined,
        department: selectedDepartment || undefined,
        year: selectedYear || undefined,
        semester: selectedSemester || undefined,
        category: selectedCategory || undefined,
        status: selectedStatus || undefined
      };
      const [fRes, pRes] = await Promise.all([
        feeAPI.getFees(params),
        feeAPI.getPayments()
      ]);
      if (fRes.data?.success) {
        setFees(fRes.data.data || []);
        setSummary(fRes.data.summary || summary);
      }
      if (pRes.data?.success) {
        setPayments(pRes.data.data || []);
      }
    } catch (err) {
      console.error('Failed to load fees:', err);
      setErrorMsg(err.response?.data?.message || 'Failed to load fee records.');
    } finally {
      setLoading(false);
    }
  };

  const fetchMeta = async () => {
    try {
      const [sRes, dRes] = await Promise.all([
        studentAPI.getAll({ limit: 150 }),
        departmentAPI.getAll()
      ]);
      if (sRes.data?.success) {
        const list = sRes.data.data || [];
        setStudents(list);
        if (list.length > 0 && !createData.student) {
          setCreateData((prev) => ({ ...prev, student: list[0]._id }));
        }
      }
      if (dRes.data?.success) {
        setDepartments(dRes.data.data || []);
      }
    } catch (err) {
      console.error('Failed to load metadata:', err);
    }
  };

  useEffect(() => {
    fetchMeta();
  }, []);

  useEffect(() => {
    fetchFees();
  }, [searchTerm, selectedDepartment, selectedYear, selectedSemester, selectedCategory, selectedStatus]);

  const handleCreateFee = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    try {
      const payload =
        assignScope === 'single'
          ? {
              student: createData.student,
              feeCategory: createData.feeCategory,
              title: createData.title,
              academicYear: createData.academicYear,
              semester: Number(createData.semester || 5),
              totalAmount: Number(createData.totalAmount),
              dueDate: createData.dueDate,
              remarks: createData.remarks
            }
          : {
              department: createData.department || undefined,
              year: createData.year ? Number(createData.year) : undefined,
              semester: createData.semester ? Number(createData.semester) : undefined,
              section: createData.section || undefined,
              feeCategory: createData.feeCategory,
              title: createData.title,
              academicYear: createData.academicYear,
              totalAmount: Number(createData.totalAmount),
              dueDate: createData.dueDate,
              remarks: createData.remarks
            };

      const res = await feeAPI.create(payload);
      setIsCreateOpen(false);
      showNotice(res.data?.message || 'Fee invoice created successfully.');
      fetchFees();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to assign fee.');
    } finally {
      setSaving(false);
    }
  };

  const handleOpenEdit = (row) => {
    setEditFee(row);
    setEditData({
      title: row.title || '',
      feeCategory: row.feeCategory || 'Tuition fee',
      totalAmount: Number(row.totalAmount || 0),
      academicYear: row.academicYear || '2025-2026',
      semester: row.semester || 5,
      dueDate: row.dueDate ? new Date(row.dueDate).toISOString().split('T')[0] : '',
      remarks: row.remarks || ''
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editFee) return;
    setSaving(true);
    setErrorMsg('');
    try {
      const res = await feeAPI.update(editFee._id, {
        ...editData,
        totalAmount: Number(editData.totalAmount),
        semester: Number(editData.semester)
      });
      setEditFee(null);
      showNotice(res.data?.message || 'Fee record updated successfully.');
      fetchFees();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to update fee record.');
    } finally {
      setSaving(false);
    }
  };

  const handleOpenRecordPayment = (row) => {
    setPayFee(row);
    setPayAmount(Number(row.pendingAmount || 0));
    setPayMethod('Online (UPI)');
    setPayTransactionId('');
    setPayNotes('Verified payment recorded via Fees Management.');
  };

  const handleSubmitPayment = async (e) => {
    e.preventDefault();
    if (!payFee) return;
    setSaving(true);
    setErrorMsg('');
    try {
      const res = await feeAPI.pay({
        feeId: payFee._id,
        amount: Number(payAmount),
        paymentMethod: payMethod,
        transactionId: payTransactionId.trim() || undefined,
        notes: payNotes
      });
      setPayFee(null);
      showNotice(`Payment recorded! Receipt No: ${res.data?.payment?.receiptNo}`);
      fetchFees();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to record payment.');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadReceipt = async (id, label = 'receipt') => {
    try {
      const res = await feeAPI.downloadReceipt(id);
      triggerBlobDownload(res.data, 'application/pdf', `fee_receipt_${label}.pdf`);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to download PDF receipt.');
    }
  };

  const handleExport = async (format) => {
    try {
      const res = await feeAPI.exportFees({
        format,
        search: searchTerm || undefined,
        department: selectedDepartment || undefined,
        year: selectedYear || undefined,
        semester: selectedSemester || undefined,
        category: selectedCategory || undefined,
        status: selectedStatus || undefined
      });
      const mime = format === 'excel' ? 'application/vnd.ms-excel' : 'text/csv;charset=utf-8';
      const filename = format === 'excel' ? 'admin_fees_report.xls' : 'admin_fees_report.csv';
      triggerBlobDownload(res.data, mime, filename);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to export fee report.');
    }
  };

  const handleSendReminder = async (feeId, studentName) => {
    try {
      const res = await feeAPI.sendReminder(feeId);
      if (res.data?.success) {
        showNotice(`Fee reminder alert sent to ${studentName}`);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to send reminder.');
    }
  };

  const statusChartData = useMemo(
    () => ({
      labels: ['Paid', 'Partially Paid', 'Pending', 'Overdue'],
      datasets: [
        {
          data: [
            summary.paidCount || 0,
            summary.partialCount || 0,
            summary.pendingCount || 0,
            summary.overdueCount || 0
          ],
          backgroundColor: ['#10b981', '#f59e0b', '#64748b', '#ef4444'],
          borderWidth: 2,
          borderColor: '#ffffff'
        }
      ]
    }),
    [summary]
  );

  const categoryChartData = useMemo(() => {
    const catTotals = {};
    fees.forEach((f) => {
      const cat = f.feeCategory || 'Other fees';
      if (!catTotals[cat]) catTotals[cat] = { paid: 0, pending: 0 };
      catTotals[cat].paid += Number(f.paidAmount || 0);
      catTotals[cat].pending += Number(f.pendingAmount || 0);
    });
    const labels = Object.keys(catTotals);
    return {
      labels: labels.length ? labels : ['Tuition fee'],
      datasets: [
        {
          label: 'Collected (₹)',
          data: labels.map((l) => catTotals[l].paid),
          backgroundColor: '#10b981',
          borderRadius: 6
        },
        {
          label: 'Outstanding (₹)',
          data: labels.map((l) => catTotals[l].pending),
          backgroundColor: '#f43f5e',
          borderRadius: 6
        }
      ]
    };
  }, [fees]);

  const selectedStudentObj = students.find((s) => s._id === createData.student);
  const isSelected75 =
    assignScope === 'single' &&
    selectedStudentObj &&
    (selectedStudentObj.admissionQuota === '7.5' || selectedStudentObj.isFeeExempted) &&
    createData.feeCategory !== 'Placement fee';

  const columns = [
    {
      header: 'Bill No',
      render: (row) => (
        <Link
          to={`${feeDetailBasePath}/${row._id}`}
          className="px-2 py-1 rounded bg-cyan-50 text-cyan-800 border border-cyan-200 font-mono text-[11px] font-extrabold hover:bg-cyan-100 whitespace-nowrap inline-block"
        >
          {row.billNo || `BILL-${String(row._id || '').slice(-4).toUpperCase()}`}
        </Link>
      )
    },
    {
      header: 'Student & Register No',
      render: (row) => {
        const is75Waived = Boolean(row.isWaived && row.feeCategory !== 'Placement fee');
        const isFirstGrad = Boolean(row.student?.isFirstGraduate);
        const isDay = row.student?.residenceType === 'Day Scholar';
        return (
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <h4 className="font-bold text-slate-900">{row.student?.name}</h4>
              <span
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold ${
                  isDay ? 'bg-amber-50 text-amber-800 border border-amber-200' : 'bg-cyan-50 text-cyan-800 border border-cyan-200'
                }`}
              >
                {isDay ? <Bus className="w-2.5 h-2.5" /> : <Home className="w-2.5 h-2.5" />}
                <span>{row.student?.residenceType || 'Day Scholar'}</span>
              </span>
              {is75Waived && (
                <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300">
                  7.5 Free
                </span>
              )}
              {isFirstGrad && (
                <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-purple-100 text-purple-800 border border-purple-200">
                  First Grad -₹25k
                </span>
              )}
            </div>
            <span className="text-[11px] text-slate-400 font-mono">
              {row.registerNumber || row.student?.studentId} • {row.student?.department?.code || row.department?.code} • Yr {row.year || row.student?.year || '-'} Sem {row.semester}
            </span>
          </div>
        );
      }
    },
    {
      header: 'Fee Category & Details',
      render: (row) => (
        <div>
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 inline-block mb-0.5">
            {row.feeCategory}
          </span>
          <span className="block font-semibold text-slate-800 text-xs">{row.title}</span>
          <span className="text-[10px] text-slate-400">
            {row.academicYear || '2025-2026'}
            {Number(row.concessionAmount || 0) > 0 && row.feeCategory === 'Tuition fee' && (
              <span className="ml-1.5 text-purple-700 font-bold">(-₹{Number(row.concessionAmount).toLocaleString()} First Grad)</span>
            )}
          </span>
        </div>
      )
    },
    {
      header: 'Total, Paid & Txn ID',
      render: (row) => {
        const is75Waived = Boolean(row.isWaived && row.feeCategory !== 'Placement fee');
        if (is75Waived) {
          return (
            <div>
              <span className="font-extrabold text-emerald-700 text-xs">₹0 (7.5% Govt Free)</span>
            </div>
          );
        }
        const latestRec = row.latestReceiptNo || row.paymentHistory?.[row.paymentHistory.length - 1]?.receiptNo;
        const latestTx = row.latestTransactionId || row.paymentHistory?.[row.paymentHistory.length - 1]?.transactionId;
        return (
          <div>
            {Number(row.concessionAmount || 0) > 0 && Number(row.originalAmount || 0) > Number(row.totalAmount || 0) && (
              <span className="block text-[10px] text-slate-400 line-through">₹{Number(row.originalAmount).toLocaleString()}</span>
            )}
            <span className="font-bold text-slate-900">₹{Number(row.totalAmount || 0).toLocaleString()}</span>
            <span className="block text-[11px] text-emerald-600 font-semibold">
              Paid: ₹{Number(row.paidAmount || 0).toLocaleString()}
            </span>
            {latestTx && (
              <span className="block text-[10px] font-mono text-brand-700 truncate max-w-[160px]" title={`Receipt ${latestRec || ''} | Txn ${latestTx}`}>
                Txn: {latestTx}
              </span>
            )}
          </div>
        );
      }
    },
    {
      header: 'Pending Balance',
      render: (row) => {
        const is75Waived = Boolean(row.isWaived && row.feeCategory !== 'Placement fee');
        if (is75Waived) return <span className="font-extrabold text-xs text-emerald-600">₹0</span>;
        return (
          <span className={`font-extrabold text-xs ${row.pendingAmount > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
            ₹{Number(row.pendingAmount || 0).toLocaleString()}
          </span>
        );
      }
    },
    {
      header: 'Status & Due Date',
      render: (row) => {
        const is75Waived = Boolean(row.isWaived && row.feeCategory !== 'Placement fee');
        const statusLabel = is75Waived ? 'Paid (Govt Free)' : row.status === 'Partial' ? 'Partially Paid' : row.status;
        return (
          <div>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                is75Waived || statusLabel === 'Paid'
                  ? 'bg-emerald-100 text-emerald-700'
                  : statusLabel === 'Overdue'
                  ? 'bg-rose-100 text-rose-700'
                  : statusLabel === 'Partially Paid'
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {statusLabel}
            </span>
            <span className="block text-[10px] text-slate-400 mt-0.5">
              Due: {new Date(row.dueDate).toLocaleDateString()}
            </span>
          </div>
        );
      }
    },
    {
      header: 'Actions',
      className: 'text-right',
      cellClassName: 'text-right',
      render: (row) => {
        const latestRec = row.paymentHistory?.[0]?.receiptNo;
        const canDownload = row.paidAmount > 0 || row.isWaived;
        return (
          <div className="flex items-center justify-end gap-1 flex-wrap">
            <Link
              to={`${feeDetailBasePath}/${row._id}`}
              className="p-1.5 text-brand-600 hover:bg-brand-50 rounded-lg"
              title="Open Fee ID Detail Page"
            >
              <Eye className="w-3.5 h-3.5" />
            </Link>
            {row.pendingAmount > 0 && !row.isWaived && (
              <button
                type="button"
                onClick={() => handleOpenRecordPayment(row)}
                className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-[11px] font-bold inline-flex items-center gap-1"
                title="Record Full or Partial Payment"
              >
                <DollarSign className="w-3.5 h-3.5" />
                <span>Pay</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => handleOpenEdit(row)}
              className="p-1.5 text-slate-500 hover:text-brand-600 hover:bg-slate-100 rounded-lg"
              title="Edit Fee Details"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>
            {canDownload && (
              <button
                type="button"
                onClick={() => handleDownloadReceipt(latestRec || row._id, latestRec || row._id)}
                className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg"
                title="Download PDF Receipt"
              >
                <FileText className="w-3.5 h-3.5" />
              </button>
            )}
            {row.pendingAmount > 0 && !row.isWaived && (
              <button
                type="button"
                onClick={() => handleSendReminder(row._id, row.student?.name)}
                className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg"
                title="Send Fee Reminder"
              >
                <Bell className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        );
      }
    }
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            {isAdmin ? 'Admin Fees Management' : 'Fees Management Portal'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Assign semester fees by student or department cohort, record full/partial payments, generate PDF receipts & export reports
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleExport('csv')}
            className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs min-h-[40px]"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => handleExport('excel')}
            className="px-3.5 py-2 bg-white border border-emerald-200 hover:bg-emerald-50 text-emerald-700 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs min-h-[40px]"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            <span>Export Excel</span>
          </button>
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-md shadow-brand-600/20 min-h-[40px]"
          >
            <Plus className="w-4 h-4" />
            <span>Assign Fee</span>
          </button>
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

      {/* Admin Fee KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          title="Total Fees Collected"
          value={`₹${(summary.totalCollected || 0).toLocaleString()}`}
          subtitle="Verified settlements"
          icon={CheckCircle2}
          color="emerald"
        />
        <StatCard
          title="Total Pending Fees"
          value={`₹${(summary.totalPending || 0).toLocaleString()}`}
          subtitle="Awaiting collection"
          icon={AlertTriangle}
          color="amber"
        />
        <StatCard
          title="Outstanding Fees"
          value={`₹${(summary.totalOutstandingFees || summary.totalPending || 0).toLocaleString()}`}
          subtitle={`Out of ₹${(summary.totalBilled || 0).toLocaleString()}`}
          icon={CreditCard}
          color="rose"
        />
        <StatCard
          title="Paid Students"
          value={summary.totalPaidStudents || 0}
          subtitle="Zero balance students"
          icon={Users}
          color="blue"
        />
        <StatCard
          title="Unpaid Students"
          value={summary.totalUnpaidStudents || 0}
          subtitle="Students with dues"
          icon={UserX}
          color="purple"
        />
      </div>

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-white rounded-3xl p-5 border border-slate-100 shadow-sm">
          <h3 className="text-sm font-extrabold text-slate-900 mb-3">Payment Status Breakdown</h3>
          <div className="h-52">
            <Doughnut data={statusChartData} options={{ responsive: true, maintainAspectRatio: false, cutout: '65%' }} />
          </div>
        </div>
        <div className="lg:col-span-8 bg-white rounded-3xl p-5 border border-slate-100 shadow-sm">
          <h3 className="text-sm font-extrabold text-slate-900 mb-3">Category Collection vs Outstanding</h3>
          <div className="h-52">
            <Bar data={categoryChartData} options={{ responsive: true, maintainAspectRatio: false }} />
          </div>
        </div>
      </div>

      {/* Search & Multi-Filters */}
      <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-xs flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by student name or register number..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          />
        </div>

        <select
          value={selectedDepartment}
          onChange={(e) => setSelectedDepartment(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium min-h-[38px]"
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d._id} value={d._id}>{d.code} — {d.name}</option>
          ))}
        </select>

        <select
          value={selectedYear}
          onChange={(e) => setSelectedYear(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium min-h-[38px]"
        >
          <option value="">All Years</option>
          <option value="1">Year 1</option>
          <option value="2">Year 2</option>
          <option value="3">Year 3</option>
          <option value="4">Year 4</option>
        </select>

        <select
          value={selectedSemester}
          onChange={(e) => setSelectedSemester(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium min-h-[38px]"
        >
          <option value="">All Semesters</option>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
            <option key={s} value={s}>Sem {s}</option>
          ))}
        </select>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium min-h-[38px]"
        >
          <option value="">All Categories</option>
          <option value="Tuition fee">Tuition fee</option>
          <option value="Bus fee">Bus fee</option>
          <option value="Hostel fee">Hostel fee</option>
          <option value="Placement fee">Placement fee</option>
          <option value="Semester exam fee">Semester exam fee</option>
          <option value="Other fees">Other fees</option>
        </select>

        <select
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium min-h-[38px]"
        >
          <option value="">All Statuses</option>
          <option value="Paid">Paid</option>
          <option value="Partially Paid">Partially Paid</option>
          <option value="Pending">Pending</option>
          <option value="Overdue">Overdue</option>
        </select>
      </div>

      {/* Tabs: Fee Records vs Payment History */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-1">
        <button
          type="button"
          onClick={() => setActiveTab('records')}
          className={`px-4 py-2 rounded-t-xl text-xs font-bold transition-colors ${
            activeTab === 'records' ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          All Fee Records ({fees.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('payments')}
          className={`px-4 py-2 rounded-t-xl text-xs font-bold transition-colors inline-flex items-center gap-1.5 ${
            activeTab === 'payments' ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Receipt className="w-3.5 h-3.5" />
          <span>Payment History & Receipts ({payments.length})</span>
        </button>
        {isAdmin && (
          <button
            type="button"
            onClick={() => setActiveTab('officers')}
            className={`px-4 py-2 rounded-t-xl text-xs font-bold transition-colors inline-flex items-center gap-1.5 ${
              activeTab === 'officers' ? 'bg-cyan-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Fees Portal Login IDs</span>
          </button>
        )}
      </div>

      {isAdmin && activeTab === 'officers' ? (
        <FeeOfficersSection onNotify={showNotice} />
      ) : activeTab === 'records' ? (
        <DataTable
          columns={columns}
          data={fees}
          loading={loading}
          emptyMessage="No fee records match the selected filters"
        />
      ) : (
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Bill No, Receipt &amp; Txn ID</th>
                  <th className="py-3 px-4">Student & Reg No</th>
                  <th className="py-3 px-4">Fee Item</th>
                  <th className="py-3 px-4">Date & Method</th>
                  <th className="py-3 px-4">Paid Amount</th>
                  <th className="py-3 px-4 text-right">PDF Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <span className="font-mono font-extrabold text-cyan-700 block">{p.billNo || p.fee?.billNo || '-'}</span>
                      <span className="font-mono font-bold text-brand-700 block">{p.receiptNo}</span>
                      <span className="font-mono text-[10px] text-slate-400">{p.transactionId}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-bold text-slate-900 block">{p.student?.name}</span>
                      <span className="font-mono text-[10px] text-slate-400">
                        {p.student?.studentId} • {p.student?.department?.code || '-'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-800 block">{p.fee?.title || 'Fee Payment'}</span>
                      <span className="text-[10px] text-slate-400">{p.fee?.feeCategory}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      <div>{new Date(p.paymentDate).toLocaleDateString()}</div>
                      <div className="text-[10px] text-slate-400">{p.paymentMethod}</div>
                    </td>
                    <td className="py-3 px-4 font-extrabold text-emerald-600">
                      ₹{Number(p.amount || 0).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDownloadReceipt(p._id, p.receiptNo)}
                        className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl font-bold inline-flex items-center gap-1"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>PDF</span>
                      </button>
                    </td>
                  </tr>
                ))}
                {payments.length === 0 && (
                  <tr>
                    <td colSpan="6" className="py-10 text-center text-slate-400">No payment history records found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Assign / Create Fee Modal */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Assign Fee by Student or Department / Year / Semester"
        size="lg"
      >
        <form onSubmit={handleCreateFee} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl text-xs font-bold">
            <button
              type="button"
              onClick={() => setAssignScope('single')}
              className={`py-2 rounded-lg transition-all ${assignScope === 'single' ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-600'}`}
            >
              Single Student
            </button>
            <button
              type="button"
              onClick={() => setAssignScope('cohort')}
              className={`py-2 rounded-lg transition-all ${assignScope === 'cohort' ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-600'}`}
            >
              Bulk Assign by Dept / Year / Sem
            </button>
          </div>

          {assignScope === 'single' ? (
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Target Student</label>
              <select
                value={createData.student}
                onChange={(e) => setCreateData({ ...createData, student: e.target.value })}
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                {students.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name} ({s.studentId}) — {s.department?.code || ''} Sem {s.semester} ({s.admissionQuota})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Department</label>
                <select
                  value={createData.department}
                  onChange={(e) => setCreateData({ ...createData, department: e.target.value })}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  <option value="">All Departments</option>
                  {departments.map((d) => (
                    <option key={d._id} value={d._id}>{d.code} — {d.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Academic Year (Batch)</label>
                <select
                  value={createData.year}
                  onChange={(e) => setCreateData({ ...createData, year: e.target.value })}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  <option value="">All Years</option>
                  <option value="1">1st Year</option>
                  <option value="2">2nd Year</option>
                  <option value="3">3rd Year</option>
                  <option value="4">4th Year</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Section</label>
                <select
                  value={createData.section}
                  onChange={(e) => setCreateData({ ...createData, section: e.target.value })}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  <option value="">All Sections</option>
                  <option value="A">Section A</option>
                  <option value="B">Section B</option>
                  <option value="C">Section C</option>
                  <option value="D">Section D</option>
                </select>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Fee Category</label>
              <select
                value={createData.feeCategory}
                onChange={(e) => setCreateData({ ...createData, feeCategory: e.target.value })}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                <option value="Tuition fee">Tuition fee</option>
                <option value="Bus fee">Bus fee</option>
                <option value="Hostel fee">Hostel fee</option>
                <option value="Placement fee">Placement fee</option>
                <option value="Semester exam fee">Semester exam fee</option>
                <option value="Other fees">Other fees</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Semester</label>
              <select
                value={createData.semester}
                onChange={(e) => setCreateData({ ...createData, semester: Number(e.target.value) })}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                  <option key={s} value={s}>Semester {s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Total Amount (₹)</label>
              <input
                type="number"
                min="0"
                value={isSelected75 ? 0 : createData.totalAmount}
                disabled={isSelected75}
                onChange={(e) => setCreateData({ ...createData, totalAmount: Number(e.target.value) })}
                required
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Invoice Title</label>
              <input
                type="text"
                value={createData.title}
                onChange={(e) => setCreateData({ ...createData, title: e.target.value })}
                required
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Academic Year</label>
              <input
                type="text"
                value={createData.academicYear}
                onChange={(e) => setCreateData({ ...createData, academicYear: e.target.value })}
                required
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Due Date</label>
            <input
              type="date"
              value={createData.dueDate}
              onChange={(e) => setCreateData({ ...createData, dueDate: e.target.value })}
              required
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button type="button" onClick={() => setIsCreateOpen(false)} className="px-4 py-2 text-slate-500 text-xs font-semibold">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md"
            >
              {saving ? 'Assigning...' : 'Assign Fee'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Fee Modal */}
      <Modal
        isOpen={!!editFee}
        onClose={() => setEditFee(null)}
        title={`Edit Fee Details — ${editFee?.student?.name || ''}`}
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Fee Title</label>
            <input
              type="text"
              value={editData.title}
              onChange={(e) => setEditData({ ...editData, title: e.target.value })}
              required
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Category</label>
              <select
                value={editData.feeCategory}
                onChange={(e) => setEditData({ ...editData, feeCategory: e.target.value })}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                <option value="Tuition fee">Tuition fee</option>
                <option value="Bus fee">Bus fee</option>
                <option value="Hostel fee">Hostel fee</option>
                <option value="Placement fee">Placement fee</option>
                <option value="Semester exam fee">Semester exam fee</option>
                <option value="Other fees">Other fees</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Total Amount (₹)</label>
              <input
                type="number"
                min={editFee?.paidAmount || 0}
                value={editData.totalAmount}
                onChange={(e) => setEditData({ ...editData, totalAmount: Number(e.target.value) })}
                required
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Semester</label>
              <input
                type="number"
                min="1"
                max="8"
                value={editData.semester}
                onChange={(e) => setEditData({ ...editData, semester: Number(e.target.value) })}
                required
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Due Date</label>
              <input
                type="date"
                value={editData.dueDate}
                onChange={(e) => setEditData({ ...editData, dueDate: e.target.value })}
                required
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Remarks</label>
            <input
              type="text"
              value={editData.remarks}
              onChange={(e) => setEditData({ ...editData, remarks: e.target.value })}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button type="button" onClick={() => setEditFee(null)} className="px-4 py-2 text-slate-500 text-xs font-semibold">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Admin Record Full or Partial Payment Modal */}
      <Modal
        isOpen={!!payFee}
        onClose={() => setPayFee(null)}
        title={`Record Payment — ${payFee?.student?.name || ''}`}
      >
        <form onSubmit={handleSubmitPayment} className="space-y-4">
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 text-xs space-y-1">
            <div className="font-bold text-slate-900">{payFee?.title}</div>
            <div className="flex items-center justify-between text-slate-500">
              <span>Total: ₹{Number(payFee?.totalAmount || 0).toLocaleString()}</span>
              <span className="font-extrabold text-rose-600">Pending: ₹{Number(payFee?.pendingAmount || 0).toLocaleString()}</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Payment Amount (₹ — Full or Partial)
            </label>
            <input
              type="number"
              min="1"
              max={payFee?.pendingAmount || 0}
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Payment Method</label>
            <select
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
            >
              <option value="Online (UPI)">Online (UPI)</option>
              <option value="Cash">Cash</option>
              <option value="Demand Draft">Demand Draft</option>
              <option value="Net Banking">Net Banking</option>
              <option value="Credit/Debit Card">Credit/Debit Card</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Online Transaction ID / UTR No (Optional for Counter)
            </label>
            <input
              type="text"
              value={payTransactionId}
              onChange={(e) => setPayTransactionId(e.target.value)}
              placeholder="e.g. UPI202612258841 or Bank Reference"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Notes / Reference</label>
            <input
              type="text"
              value={payNotes}
              onChange={(e) => setPayNotes(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button type="button" onClick={() => setPayFee(null)} className="px-4 py-2 text-slate-500 text-xs font-semibold">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || Number(payAmount) <= 0}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm"
            >
              {saving ? 'Recording...' : `Record ₹${Number(payAmount || 0).toLocaleString()}`}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default FeeManagement;
