import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Search,
  CreditCard,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Download,
  Eye,
  Receipt,
  FileSpreadsheet,
  Award
} from 'lucide-react';
import StatCard from '../../components/StatCard';
import { feeAPI, departmentAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { triggerBlobDownload } from '../../utils/downloadBlob';

const FeesStudentDetails = () => {
  const { user } = useAuth();
  const detailPrefix = user?.role === 'admin' ? '/admin/fees' : '/fees/invoices';
  const [fees, setFees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [selectedQuota, setSelectedQuota] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const fetchAll = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [fRes, dRes] = await Promise.all([
        feeAPI.getFees({ department: selectedDepartment || undefined }),
        departmentAPI.getAll().catch(() => ({ data: { success: false } }))
      ]);
      if (fRes.data?.success) setFees(fRes.data.data || []);
      if (dRes.data?.success) setDepartments(dRes.data.data || []);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to load student fee records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, [selectedDepartment]);

  const studentGroups = useMemo(() => {
    const map = new Map();
    const q = searchTerm.trim().toLowerCase();

    fees.forEach((f) => {
      const st = f.student;
      const sid = st?._id || f.registerNumber;
      if (!sid) return;

      if (!map.has(sid)) {
        map.set(sid, {
          studentId: sid,
          registerNo: f.registerNumber || st?.studentId || '-',
          name: st?.name || 'Student',
          email: st?.email || '',
          phone: st?.phone || '',
          departmentName: st?.department?.name || f.department?.name || '-',
          departmentCode: st?.department?.code || f.department?.code || '-',
          year: st?.year || f.year || '-',
          semester: st?.semester || f.semester || '-',
          section: st?.section || 'A',
          residenceType: st?.residenceType || 'Day Scholar',
          quota: st?.admissionQuota || 'GQ',
          isFirstGraduate: Boolean(st?.isFirstGraduate),
          totalBilled: 0,
          totalPaid: 0,
          totalPending: 0,
          firstGradReduction: 0,
          items: []
        });
      }

      const grp = map.get(sid);
      grp.totalBilled += Number(f.totalAmount || 0);
      grp.totalPaid += Number(f.paidAmount || 0);
      grp.totalPending += Number(f.pendingAmount || 0);
      if (Number(f.concessionAmount || 0) > 0 && f.feeCategory === 'Tuition fee') {
        grp.firstGradReduction += Number(f.concessionAmount || 0);
      }
      grp.items.push(f);
    });

    let list = Array.from(map.values());
    if (selectedQuota === 'FG') {
      list = list.filter((g) => g.isFirstGraduate);
    } else if (selectedQuota) {
      list = list.filter((g) => g.quota === selectedQuota);
    }
    if (q) {
      list = list.filter(
        (g) =>
          g.name?.toLowerCase().includes(q) ||
          g.registerNo?.toLowerCase().includes(q) ||
          g.items.some(
            (item) =>
              item.billNo?.toLowerCase().includes(q) ||
              item.latestReceiptNo?.toLowerCase().includes(q) ||
              item.latestTransactionId?.toLowerCase().includes(q)
          )
      );
    }
    return list.sort((a, b) => a.name.localeCompare(b.name));
  }, [fees, searchTerm, selectedQuota]);

  const activeGroup =
    studentGroups.find((g) => g.studentId === selectedStudentId) || studentGroups[0] || null;

  const handleDownloadPdf = async (targetId, label) => {
    try {
      const res = await feeAPI.downloadReceipt(targetId);
      triggerBlobDownload(res.data, 'application/pdf', `fee_receipt_${label}.pdf`);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to download PDF receipt.');
    }
  };

  const handleExport = async (format) => {
    try {
      const res = await feeAPI.exportFees({ format, department: selectedDepartment || undefined });
      triggerBlobDownload(
        res.data,
        format === 'csv' ? 'text/csv' : 'application/vnd.ms-excel',
        `student_fee_details.${format === 'csv' ? 'csv' : 'xls'}`
      );
    } catch (err) {
      setErrorMsg('Failed to export student fee report.');
    }
  };

  const fgCount = studentGroups.filter((g) => g.isFirstGraduate).length;
  const quota75Count = studentGroups.filter((g) => g.quota === '7.5').length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Student Fee Details &amp; Bill Numbers
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Inspect every student&apos;s itemized fee bills, First Graduate ₹25,000 Tuition reductions, 7.5% Placement fees, and Online Transaction IDs
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleExport('csv')}
            className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => handleExport('excel')}
            className="px-3.5 py-2 bg-white border border-emerald-200 hover:bg-emerald-50 text-emerald-700 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            <span>Export Excel</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
          {errorMsg}
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Students in Ledger"
          value={studentGroups.length}
          subtitle="Active billing accounts"
          icon={Users}
          color="blue"
        />
        <StatCard
          title="First Graduate Students"
          value={fgCount}
          subtitle="₹25,000 Tuition reduced"
          icon={Award}
          color="purple"
        />
        <StatCard
          title="7.5% Govt Quota"
          value={quota75Count}
          subtitle="Placement fee payable"
          icon={Sparkles}
          color="emerald"
        />
        <StatCard
          title="Total Fee Bills"
          value={fees.length}
          subtitle="With unique Bill Nos"
          icon={Receipt}
          color="amber"
        />
      </div>

      {/* Filters */}
      <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-xs flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by Student Name, Register No, Bill No, or Transaction ID..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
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
          value={selectedQuota}
          onChange={(e) => setSelectedQuota(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium min-h-[38px]"
        >
          <option value="">All Quotas &amp; Scholarships</option>
          <option value="GQ">Government Quota (GQ)</option>
          <option value="MQ">Management Quota (MQ)</option>
          <option value="7.5">7.5% Govt School (Placement Fee Due)</option>
          <option value="FG">First Graduate (-₹25,000 Tuition)</option>
        </select>
      </div>

      {/* Master-Detail View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Student List */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
            <span className="font-extrabold text-xs text-slate-800">Students ({studentGroups.length})</span>
            <span className="text-[11px] text-slate-400">Select to view all Bills</span>
          </div>
          {loading ? (
            <div className="p-10 text-center text-xs text-slate-400">Loading student fee details...</div>
          ) : studentGroups.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">No student fee profiles found.</div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
              {studentGroups.map((g) => {
                const selected = activeGroup?.studentId === g.studentId;
                return (
                  <button
                    key={g.studentId}
                    type="button"
                    onClick={() => setSelectedStudentId(g.studentId)}
                    className={`w-full p-4 text-left transition-colors flex items-start justify-between gap-3 ${
                      selected ? 'bg-cyan-50/80 border-l-4 border-cyan-600' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-slate-900 text-xs">{g.name}</span>
                        {g.quota === '7.5' && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[9px] font-extrabold">
                            7.5% Quota
                          </span>
                        )}
                        {g.isFirstGraduate && (
                          <span className="px-1.5 py-0.5 rounded bg-purple-100 text-purple-800 text-[9px] font-extrabold">
                            First Grad -₹25k
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-mono text-slate-500 block mt-0.5">
                        {g.registerNo} • {g.departmentCode} • Yr {g.year} Sem {g.semester} ({g.section})
                      </span>
                    </div>
                    <div className="text-right shrink-0 text-[11px]">
                      <span className="font-extrabold text-slate-900 block">₹{g.totalBilled.toLocaleString()}</span>
                      <span className={`font-bold ${g.totalPending > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                        {g.totalPending > 0 ? `Due: ₹${g.totalPending.toLocaleString()}` : 'Cleared'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Active Student Details + Fee Bills */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-100 shadow-sm p-5 sm:p-6 space-y-5">
          {!activeGroup ? (
            <div className="py-12 text-center text-xs text-slate-400">Select a student to inspect fee bills.</div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg font-extrabold text-slate-900">{activeGroup.name}</h2>
                    <span className="px-2 py-0.5 rounded bg-slate-100 font-mono text-[11px] font-bold text-slate-700">
                      {activeGroup.registerNo}
                    </span>
                    {activeGroup.isFirstGraduate && (
                      <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[10px] font-extrabold">
                        First Graduate (-₹25,000 Tuition)
                      </span>
                    )}
                    {activeGroup.quota === '7.5' && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                        7.5% Govt (Placement Fee Payable)
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {activeGroup.departmentName} • Sem {activeGroup.semester} ({activeGroup.section}) • {activeGroup.residenceType}
                  </p>
                </div>

                <div className="text-right text-xs">
                  <span className="text-slate-400 block">Pending Balance</span>
                  <span className={`text-lg font-black ${activeGroup.totalPending > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                    ₹{activeGroup.totalPending.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Fee Bills List */}
              <div className="space-y-3">
                {activeGroup.items.map((item) => {
                  const isPaid = item.status === 'Paid' || Number(item.pendingAmount || 0) === 0;
                  const latestRec = item.latestReceiptNo || item.paymentHistory?.[item.paymentHistory.length - 1]?.receiptNo;
                  const latestTx = item.latestTransactionId || item.paymentHistory?.[item.paymentHistory.length - 1]?.transactionId;
                  return (
                    <div key={item._id} className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-cyan-50 text-cyan-800 border border-cyan-200 font-mono font-extrabold text-[10px]">
                            Bill No: {item.billNo}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-bold text-[10px]">
                            {item.feeCategory}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            item.isWaived
                              ? 'bg-emerald-100 text-emerald-700'
                              : isPaid
                              ? 'bg-emerald-100 text-emerald-700'
                              : item.status === 'Overdue'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}>
                            {item.isWaived ? '7.5% Govt Waived' : item.status}
                          </span>
                        </div>
                        <div className="font-bold text-slate-900">{item.title}</div>
                        <div className="text-[11px] text-slate-500">
                          {Number(item.concessionAmount || 0) > 0 && item.feeCategory === 'Tuition fee' && (
                            <span className="text-purple-700 font-bold mr-2">
                              Gross ₹{Number(item.originalAmount || 0).toLocaleString()} − ₹{Number(item.concessionAmount).toLocaleString()} (First Grad)
                            </span>
                          )}
                          {latestRec && (
                            <span className="font-mono text-emerald-700 font-semibold">
                              Paid Receipt: {latestRec} {latestTx ? `• Txn: ${latestTx}` : ''}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 self-end sm:self-auto shrink-0">
                        <div className="text-right">
                          <div className="font-extrabold text-slate-900">₹{Number(item.totalAmount || 0).toLocaleString()}</div>
                          <div className={`text-[11px] font-bold ${Number(item.pendingAmount || 0) > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                            {item.isWaived ? '₹0 Payable' : `Due: ₹${Number(item.pendingAmount || 0).toLocaleString()}`}
                          </div>
                        </div>

                        {(Number(item.paidAmount || 0) > 0 || item.isWaived) && (
                          <button
                            type="button"
                            onClick={() => handleDownloadPdf(latestRec || item._id, item.billNo || latestRec)}
                            className="p-2 rounded-xl bg-white border border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                            title="Download PDF Receipt"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                        )}
                        <Link
                          to={`${detailPrefix}/${item._id}`}
                          className="px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold inline-flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Bill Details</span>
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default FeesStudentDetails;
