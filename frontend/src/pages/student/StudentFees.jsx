import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  CreditCard,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  Gift,
  Bus,
  Home,
  BookOpen,
  Briefcase,
  GraduationCap,
  Search,
  Download,
  FileSpreadsheet,
  FileText,
  Receipt
} from 'lucide-react';
import StatCard from '../../components/StatCard';
import FeePaymentModal from '../../components/FeePaymentModal';
import { feeAPI, departmentAPI } from '../../services/api';
import { triggerBlobDownload } from '../../utils/downloadBlob';

const StudentFees = () => {
  const { user } = useAuth();
  const student = user?.studentProfile || {};
  const [fees, setFees] = useState([]);
  const [payments, setPayments] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedFeeForPay, setSelectedFeeForPay] = useState(null);

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [activeTab, setActiveTab] = useState('fees'); // 'fees' | 'history'
  const [actionError, setActionError] = useState('');

  const is75 = student.admissionQuota === '7.5' || student.isFeeExempted;
  const isFirstGrad = Boolean(student.isFirstGraduate);
  const isMQ = student.admissionQuota === 'MQ';
  const isDay = student.residenceType === 'Day Scholar';

  const fetchFeeDetails = async () => {
    setLoading(true);
    setActionError('');
    try {
      const [fRes, pRes, dRes] = await Promise.all([
        feeAPI.getFees({
          search: searchTerm || undefined,
          semester: selectedSemester || undefined,
          year: selectedYear || undefined,
          status: selectedStatus || undefined
        }),
        feeAPI.getPayments(),
        departmentAPI.getAll().catch(() => ({ data: { success: false } }))
      ]);
      if (fRes.data?.success) setFees(fRes.data.data || []);
      if (pRes.data?.success) setPayments(pRes.data.data || []);
      if (dRes.data?.success) setDepartments(dRes.data.data || []);
    } catch (err) {
      console.error('Failed to fetch student fees:', err);
      setActionError(err.response?.data?.message || 'Unable to load fee records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeeDetails();
  }, [student._id, selectedSemester, selectedYear, selectedStatus]);

  const filteredFees = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return fees.filter((f) => {
      if (selectedDepartment && (f.department?._id || f.department) !== selectedDepartment) return false;
      if (!q) return true;
      return (
        f.title?.toLowerCase().includes(q) ||
        f.billNo?.toLowerCase().includes(q) ||
        f.feeCategory?.toLowerCase().includes(q) ||
        f.latestTransactionId?.toLowerCase().includes(q) ||
        f.latestReceiptNo?.toLowerCase().includes(q) ||
        f.student?.name?.toLowerCase().includes(q) ||
        f.student?.studentId?.toLowerCase().includes(q) ||
        f.registerNumber?.toLowerCase().includes(q) ||
        (f.paymentHistory || []).some((ph) => ph.receiptNo?.toLowerCase().includes(q) || ph.transactionId?.toLowerCase().includes(q))
      );
    });
  }, [fees, searchTerm, selectedDepartment]);

  const filteredPayments = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return payments.filter((p) => {
      if (selectedSemester && Number(p.fee?.semester) !== Number(selectedSemester)) return false;
      if (!q) return true;
      return (
        p.receiptNo?.toLowerCase().includes(q) ||
        p.transactionId?.toLowerCase().includes(q) ||
        p.fee?.title?.toLowerCase().includes(q) ||
        p.paymentMethod?.toLowerCase().includes(q) ||
        p.student?.name?.toLowerCase().includes(q) ||
        p.student?.studentId?.toLowerCase().includes(q)
      );
    });
  }, [payments, searchTerm, selectedSemester]);

  const semesterBreakdown = useMemo(() => {
    const map = {};
    fees.forEach((f) => {
      const sem = f.semester || student.semester || 5;
      if (!map[sem]) {
        map[sem] = { semester: sem, total: 0, paid: 0, pending: 0, count: 0 };
      }
      map[sem].total += Number(f.totalAmount || 0);
      map[sem].paid += Number(f.paidAmount || 0);
      map[sem].pending += Number(f.pendingAmount || 0);
      map[sem].count += 1;
    });
    return Object.values(map).sort((a, b) => a.semester - b.semester);
  }, [fees, student.semester]);

  let totalBilled = 0;
  let totalPaid = 0;
  let totalPending = 0;
  filteredFees.forEach((f) => {
    totalBilled += Number(f.totalAmount || 0);
    totalPaid += Number(f.paidAmount || 0);
    totalPending += Number(f.pendingAmount || 0);
  });

  const handleDownloadReceipt = async (id, label = 'receipt') => {
    try {
      const res = await feeAPI.downloadReceipt(id);
      triggerBlobDownload(res.data, 'application/pdf', `fee_receipt_${label}.pdf`);
    } catch (err) {
      setActionError(err.response?.data?.message || 'Unable to generate PDF receipt.');
    }
  };

  const handleExportReport = async (format) => {
    try {
      const res = await feeAPI.exportFees({
        format,
        search: searchTerm || undefined,
        semester: selectedSemester || undefined,
        year: selectedYear || undefined,
        status: selectedStatus || undefined
      });
      const mime = format === 'excel' ? 'application/vnd.ms-excel' : 'text/csv;charset=utf-8';
      const filename = format === 'excel' ? 'student_fees_report.xls' : 'student_fees_report.csv';
      triggerBlobDownload(res.data, mime, filename);
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to export fee report.');
    }
  };

  const getCategoryIcon = (category) => {
    if (category === 'Tuition fee') return BookOpen;
    if (category === 'Bus fee' || category === 'Transport fee') return Bus;
    if (category === 'Hostel fee') return Home;
    if (category === 'Placement fee') return Briefcase;
    if (category === 'Semester exam fee' || category === 'Examination fee') return GraduationCap;
    return CreditCard;
  };

  const renderStatusBadge = (f, isFeeWaived) => {
    if (isFeeWaived) {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300">
          Paid (7.5% Govt Free)
        </span>
      );
    }
    const st = f.status === 'Partial' ? 'Partially Paid' : f.status;
    const cls =
      st === 'Paid'
        ? 'bg-emerald-100 text-emerald-700'
        : st === 'Partially Paid'
        ? 'bg-amber-100 text-amber-800'
        : st === 'Overdue'
        ? 'bg-rose-100 text-rose-700'
        : 'bg-slate-200 text-slate-700';
    return <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${cls}`}>{st}</span>;
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-6xl mx-auto">
      {/* Header Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-brand-600 uppercase tracking-wider mb-1">
            <span>Student Portal</span>
            <span>/</span>
            <span>Fees Management</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Student Fees Management Portal</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {student.name || user?.name} • Reg No: <strong className="font-mono text-slate-700">{student.studentId || 'N/A'}</strong> • {student.department?.name || 'Engineering'} (Year {student.year || 3} / Sem {student.semester || 5})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold ${
              isDay ? 'bg-amber-100 text-amber-800 border border-amber-200' : 'bg-cyan-100 text-cyan-800 border border-cyan-200'
            }`}
          >
            {isDay ? <Bus className="w-3.5 h-3.5 text-amber-600" /> : <Home className="w-3.5 h-3.5 text-cyan-600" />}
            <span>{student.residenceType || 'Day Scholar'}</span>
          </span>

          {isFirstGrad && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-100 text-purple-800 border border-purple-200 font-extrabold text-xs rounded-xl">
              <span>First Graduate (-₹25,000 Tuition)</span>
            </span>
          )}

          {is75 ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-100 text-emerald-800 border border-emerald-300 font-extrabold text-xs rounded-xl">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span>7.5% Govt Free Scheme</span>
            </span>
          ) : isMQ ? (
            <span className="px-3 py-1.5 bg-purple-100 text-purple-700 border border-purple-200 font-bold text-xs rounded-xl">
              Management Quota (MQ)
            </span>
          ) : (
            <span className="px-3 py-1.5 bg-blue-100 text-blue-700 border border-blue-200 font-bold text-xs rounded-xl">
              Government Quota (GQ)
            </span>
          )}

          <button
            type="button"
            onClick={() => handleExportReport('csv')}
            className="px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() => handleExportReport('excel')}
            className="px-3 py-2 bg-white border border-emerald-200 hover:bg-emerald-50 text-emerald-700 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600" />
            <span>Excel</span>
          </button>
        </div>
      </div>

      {actionError && (
        <div className="p-3 bg-rose-50 text-rose-700 border border-rose-200 rounded-2xl text-xs font-medium">
          {actionError}
        </div>
      )}

      {/* First Graduate Concession Notice */}
      {isFirstGrad && !is75 && (
        <div className="p-4 sm:p-5 bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 text-white rounded-3xl shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-purple-500/25 border border-purple-400/30 text-purple-200">
              First Graduate Scholarship Concession
            </span>
            <h2 className="text-base sm:text-lg font-extrabold mt-1">₹25,000 Tuition Fee Reduction Applied</h2>
            <p className="text-xs text-purple-100/80 mt-0.5">
              As a verified First Graduate student, ₹25,000 is automatically deducted from your Tuition Fee invoices.
            </p>
          </div>
          <div className="px-4 py-2.5 rounded-2xl bg-white/10 border border-white/20 text-center shrink-0">
            <span className="text-[10px] text-purple-200 uppercase font-bold block">Tuition Discount</span>
            <span className="text-lg font-black text-emerald-300">-₹25,000</span>
          </div>
        </div>
      )}

      {/* 7.5% Government Reservation Waiver Notice (Placement Fee Payable) */}
      {is75 && (
        <div className="p-6 bg-gradient-to-r from-emerald-950 via-teal-900 to-slate-900 text-white rounded-3xl shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 rounded-full text-xs font-extrabold">
              <Gift className="w-3.5 h-3.5 text-emerald-400" />
              7.5% Govt Academic Fee Exemption
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-white">7.5% Govt Reservation (Placement Fee Payable Separately)</h2>
            <p className="text-xs sm:text-sm text-emerald-100/80 max-w-2xl leading-relaxed">
              Your {student.residenceType || 'student'} academic &amp; campus fees (Tuition, {isDay ? 'Bus Transport' : 'Hostel & Mess'}, and Semester Exams) are 100% sponsored (₹0). <strong>Placement Training Fee remains payable under institutional policy.</strong>
            </p>
          </div>
          <div className="p-4 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 text-center shrink-0">
            <span className="text-[10px] text-emerald-200 uppercase font-bold tracking-wider block">Payable Dues (Placement)</span>
            <span className="text-2xl font-black text-emerald-300">₹{totalPending.toLocaleString()}</span>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <StatCard
          title="Total Fees Billed"
          value={`₹${totalBilled.toLocaleString()}`}
          subtitle={`${filteredFees.length} semester fee record(s)`}
          icon={CreditCard}
          color="blue"
        />
        <StatCard
          title="Total Paid Fees"
          value={`₹${totalPaid.toLocaleString()}`}
          subtitle={`${payments.length} verified transaction(s)`}
          icon={CheckCircle2}
          color="emerald"
        />
        <StatCard
          title="Pending Balance"
          value={`₹${totalPending.toLocaleString()}`}
          subtitle={totalPending === 0 ? 'All dues settled' : 'Outstanding amount due'}
          icon={totalPending > 0 ? AlertTriangle : ShieldCheck}
          color={totalPending > 0 ? 'rose' : 'emerald'}
        />
        <StatCard
          title="Official Receipts"
          value={payments.length}
          subtitle="Downloadable PDF receipts"
          icon={Receipt}
          color="purple"
        />
      </div>

      {/* Semester-wise Breakdown */}
      {semesterBreakdown.length > 0 && (
        <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm">
          <h3 className="text-sm font-extrabold text-slate-900 mb-3">Semester-Wise Fee Summary</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            {semesterBreakdown.map((sb) => (
              <button
                key={sb.semester}
                type="button"
                onClick={() => setSelectedSemester(selectedSemester === String(sb.semester) ? '' : String(sb.semester))}
                className={`p-3.5 rounded-2xl border text-left transition-all ${
                  selectedSemester === String(sb.semester)
                    ? 'bg-brand-50 border-brand-300 shadow-xs'
                    : 'bg-slate-50 border-slate-100 hover:border-brand-200'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-extrabold text-slate-800 mb-1">
                  <span>Semester {sb.semester}</span>
                  <span className={sb.pending > 0 ? 'text-rose-600' : 'text-emerald-600'}>
                    {sb.pending === 0 ? 'Cleared' : 'Balance Due'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">Total: ₹{sb.total.toLocaleString()}</p>
                <p className="text-[11px] text-emerald-700 font-semibold">Paid: ₹{sb.paid.toLocaleString()}</p>
                <p className="text-[11px] text-rose-600 font-semibold">Pending: ₹{sb.pending.toLocaleString()}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Search & Filters */}
      <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-xs flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by student name, register number, fee title or receipt no..."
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
          <option value="1">1st Year</option>
          <option value="2">2nd Year</option>
          <option value="3">3rd Year</option>
          <option value="4">4th Year</option>
        </select>

        <select
          value={selectedSemester}
          onChange={(e) => setSelectedSemester(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium min-h-[38px]"
        >
          <option value="">All Semesters</option>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
            <option key={s} value={s}>Semester {s}</option>
          ))}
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

      {/* View Toggle Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-1">
        <button
          type="button"
          onClick={() => setActiveTab('fees')}
          className={`px-4 py-2 rounded-t-xl text-xs font-bold transition-colors ${
            activeTab === 'fees' ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Semester-Wise Fee Details ({filteredFees.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`px-4 py-2 rounded-t-xl text-xs font-bold transition-colors ${
            activeTab === 'history' ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Payment History & PDF Receipts ({filteredPayments.length})
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-14">
          <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : activeTab === 'fees' ? (
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-slate-900 text-base">
              Itemized Student Fee Schedule ({student.residenceType || 'Day Scholar'})
            </h3>
            <span className="text-xs text-slate-400 font-medium">
              {isDay ? 'Tuition + Bus + Placement + Exam' : 'Tuition + Hostel + Placement + Exam'}
            </span>
          </div>

          {filteredFees.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-400">No fee records match the selected filters.</p>
          ) : (
            <div className="space-y-3">
              {filteredFees.map((f) => {
                const isFeeWaived = Boolean(f.isWaived || (is75 && f.feeCategory !== 'Placement fee'));
                const isPaid = f.status === 'Paid' || Number(f.pendingAmount || 0) === 0 || isFeeWaived;
                const Icon = getCategoryIcon(f.feeCategory);
                const latestPay = f.paymentHistory?.[f.paymentHistory.length - 1];
                const latestRec = f.latestReceiptNo || latestPay?.receiptNo;
                const latestTx = f.latestTransactionId || latestPay?.transactionId;

                return (
                  <div
                    key={f._id}
                    className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="w-10 h-10 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0 border border-brand-100">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          {f.billNo && (
                            <span className="px-2 py-0.5 bg-cyan-50 text-cyan-800 border border-cyan-200 rounded font-mono text-[10px] font-extrabold">
                              Bill No: {f.billNo}
                            </span>
                          )}
                          <span className="px-2 py-0.5 bg-slate-200 text-slate-700 rounded text-[10px] font-bold">
                            {f.feeCategory}
                          </span>
                          <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded text-[10px] font-bold">
                            Sem {f.semester || student.semester} • {f.academicYear || '2025-2026'}
                          </span>
                          {Number(f.concessionAmount || 0) > 0 && f.feeCategory === 'Tuition fee' && (
                            <span className="px-2 py-0.5 bg-purple-100 text-purple-800 border border-purple-200 rounded text-[10px] font-extrabold">
                              First Grad -₹{Number(f.concessionAmount).toLocaleString()}
                            </span>
                          )}
                          {renderStatusBadge(f, isFeeWaived)}
                        </div>
                        <h4 className="font-bold text-sm text-slate-900">{f.title}</h4>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Reg No: <span className="font-mono font-semibold">{f.registerNumber || student.studentId}</span> •{' '}
                          {isFeeWaived
                            ? '7.5% Academic Scholarship Applied'
                            : `Due Date: ${new Date(f.dueDate).toLocaleDateString()}`}
                          {latestRec && (
                            <>
                              {' • '}
                              <span className="font-mono font-bold text-emerald-700">Paid Receipt: {latestRec}</span>
                            </>
                          )}
                          {latestTx && (
                            <>
                              {' • '}
                              <span className="font-mono font-semibold text-brand-700">Txn ID: {latestTx}</span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 self-end lg:self-auto">
                      <div className="text-right text-xs space-y-0.5">
                        {Number(f.concessionAmount || 0) > 0 && Number(f.originalAmount || 0) > Number(f.totalAmount || 0) && (
                          <div className="text-[10px] text-slate-400 line-through">
                            ₹{Number(f.originalAmount).toLocaleString()}
                          </div>
                        )}
                        <div className="font-extrabold text-sm text-slate-900">
                          Total: {isFeeWaived ? '₹0' : `₹${Number(f.totalAmount || 0).toLocaleString()}`}
                        </div>
                        <div className="text-emerald-600 font-bold">
                          Paid: ₹{isFeeWaived ? '0' : Number(f.paidAmount || 0).toLocaleString()}
                        </div>
                        {Number(f.pendingAmount || 0) > 0 && !isFeeWaived && (
                          <div className="text-rose-600 font-extrabold">
                            Pending: ₹{Number(f.pendingAmount).toLocaleString()}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {(Number(f.paidAmount || 0) > 0 || isFeeWaived) && (
                          <button
                            type="button"
                            onClick={() => handleDownloadReceipt(latestRec || f._id, latestRec || f._id)}
                            className="px-3 py-2 bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>PDF Receipt</span>
                          </button>
                        )}
                        {!isPaid && !isFeeWaived && (
                          <button
                            type="button"
                            onClick={() => setSelectedFeeForPay(f)}
                            className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs rounded-xl shadow-md shadow-brand-600/20 transition-all inline-flex items-center gap-1 min-h-[38px]"
                          >
                            <span>Pay Online</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between">
            <span className="font-bold text-xs text-slate-700">Payment History & Official PDF Receipts</span>
            <span className="text-[11px] text-slate-400">Verified Transaction Ledger</span>
          </div>

          {filteredPayments.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">
              {is75
                ? '100% Free Education — All fees waived under 7.5% Government Scheme.'
                : 'No payment transactions recorded for the selected criteria.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-100">
                  <tr>
                    <th className="py-3 px-4">Bill No &amp; Receipt</th>
                    <th className="py-3 px-4">Transaction ID (UTR)</th>
                    <th className="py-3 px-4">Fee Item</th>
                    <th className="py-3 px-4">Date & Method</th>
                    <th className="py-3 px-4">Amount Paid</th>
                    <th className="py-3 px-4 text-right">PDF Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPayments.map((p) => (
                    <tr key={p._id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <span className="font-mono font-extrabold text-cyan-700 block">{p.billNo || p.fee?.billNo || '-'}</span>
                        <span className="font-mono text-[10px] text-brand-700 font-bold">{p.receiptNo}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-mono text-xs text-slate-700 font-semibold">{p.transactionId}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-800 block">{p.fee?.title || 'Fee Payment'}</span>
                        <span className="text-[10px] text-slate-400">{p.fee?.feeCategory} • Sem {p.fee?.semester || '-'}</span>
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
                          <span>Download PDF</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {selectedFeeForPay && (
        <FeePaymentModal
          isOpen={!!selectedFeeForPay}
          onClose={() => setSelectedFeeForPay(null)}
          fee={selectedFeeForPay}
          onPaymentSuccess={() => {
            fetchFeeDetails();
          }}
        />
      )}
    </div>
  );
};

export default StudentFees;
