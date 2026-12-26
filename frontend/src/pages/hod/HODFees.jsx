import React, { useState, useEffect } from 'react';
import { CreditCard, CheckCircle2, AlertTriangle, Sparkles, Search, Filter, Bell, Download, FileSpreadsheet, Receipt } from 'lucide-react';
import StatCard from '../../components/StatCard';
import { feeAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { triggerBlobDownload } from '../../utils/downloadBlob';

const HODFees = () => {
  const { user } = useAuth();
  const isIncharge = user?.role === 'class_incharge';
  const [fees, setFees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [semesterFilter, setSemesterFilter] = useState('');
  const [sectionFilter, setSectionFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const fetchDeptFees = async () => {
    setLoading(true);
    try {
      const fRes = await feeAPI.getFees({
        status: statusFilter || undefined,
        semester: semesterFilter || undefined,
        section: sectionFilter || undefined,
        feeCategory: categoryFilter || undefined,
        search: searchTerm || undefined,
      });
      if (fRes.data.success) {
        setFees(fRes.data.data || []);
      }
    } catch (err) {
      console.error('Failed to load department fees:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDeptFees();
  }, [user, statusFilter, semesterFilter, sectionFilter, categoryFilter, searchTerm]);

  const handleRemind = async (id) => {
    try {
      const res = await feeAPI.sendReminder(id);
      alert(res.data?.message || 'Fee reminder sent to student');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to send reminder');
    }
  };

  const handleDownloadPdf = async (targetId, label) => {
    try {
      const res = await feeAPI.downloadReceipt(targetId);
      triggerBlobDownload(res.data, 'application/pdf', `fee_receipt_${label}.pdf`);
    } catch (err) {
      alert(err.response?.data?.message || 'Unable to download PDF receipt.');
    }
  };

  const handleExport = async (format) => {
    try {
      const res = await feeAPI.exportFees({
        format,
        status: statusFilter || undefined,
        semester: semesterFilter || undefined,
        section: sectionFilter || undefined,
        category: categoryFilter || undefined,
        search: searchTerm || undefined
      });
      triggerBlobDownload(
        res.data,
        format === 'csv' ? 'text/csv' : 'application/vnd.ms-excel',
        `${isIncharge ? 'class' : 'department'}_fees_report.${format === 'csv' ? 'csv' : 'xls'}`
      );
    } catch (err) {
      alert('Failed to export fee report.');
    }
  };

  const totalCollected = fees.reduce((sum, f) => sum + Number(f.paidAmount ?? (f.status === 'Paid' ? f.totalAmount || f.amount || 0 : 0)), 0);
  const totalPending = fees.reduce((sum, f) => sum + Number(f.pendingAmount ?? (f.status !== 'Paid' ? f.totalAmount || f.amount || 0 : 0)), 0);
  const pendingCount = fees.filter((f) => Number(f.pendingAmount ?? 0) > 0 || (f.status !== 'Paid' && !f.isWaived)).length;

  return (
    <div className="space-y-6 animate-fade-in max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            {isIncharge ? 'Class Student Fee Details & Bill Numbers' : 'Department Student Fee Details & Bill Numbers'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track Bill Nos, First Graduate ₹25,000 tuition deductions, 7.5% Placement fees, and Online Transaction IDs for your {isIncharge ? 'assigned class' : 'department'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleExport('csv')}
            className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() => handleExport('excel')}
            className="px-3.5 py-2 bg-white border border-emerald-200 hover:bg-emerald-50 text-emerald-700 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            <span>Excel</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Total Fee Invoices"
          value={fees.length}
          subtitle="Department student records"
          icon={CreditCard}
          color="blue"
        />
        <StatCard
          title="Total Collected"
          value={`₹${totalCollected.toLocaleString()}`}
          subtitle="Verified paid balance"
          icon={CheckCircle2}
          color="emerald"
        />
        <StatCard
          title="Pending / Overdue Balance"
          value={`₹${totalPending.toLocaleString()}`}
          subtitle={`${pendingCount} unpaid invoice(s)`}
          icon={AlertTriangle}
          color="amber"
        />
      </div>

      <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-xs flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by student name, reg no, Bill No, or Transaction ID..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={semesterFilter}
            onChange={(e) => setSemesterFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
          >
            <option value="">All Semesters</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
              <option key={s} value={s}>Semester {s}</option>
            ))}
          </select>

          <select
            value={sectionFilter}
            onChange={(e) => setSectionFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
          >
            <option value="">All Sections</option>
            {['A', 'B', 'C'].map((sec) => (
              <option key={sec} value={sec}>Section {sec}</option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
          >
            <option value="">All Fee Categories</option>
            <option value="Tuition fee">Tuition fee</option>
            <option value="Bus fee">Bus fee</option>
            <option value="Hostel fee">Hostel fee</option>
            <option value="Placement fee">Placement fee</option>
            <option value="Semester exam fee">Semester exam fee</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
          >
            <option value="">All Statuses</option>
            <option value="Paid">Paid</option>
            <option value="Partially Paid">Partially Paid</option>
            <option value="Pending">Pending</option>
            <option value="Overdue">Overdue</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm overflow-x-auto">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] uppercase text-slate-400">
                <th className="py-3 px-3">Bill No</th>
                <th className="py-3 px-3">Student & Class</th>
                <th className="py-3 px-3">Fee Category & Title</th>
                <th className="py-3 px-3">Net Fee</th>
                <th className="py-3 px-3">Paid &amp; Txn Reference</th>
                <th className="py-3 px-3">Pending</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {fees.map((f) => {
                const totalAmt = Number(f.totalAmount ?? f.amount ?? 0);
                const paidAmt = Number(f.paidAmount ?? (f.status === 'Paid' ? totalAmt : 0));
                const pendingAmt = Number(f.pendingAmount ?? Math.max(0, totalAmt - paidAmt));
                const latestRec = f.latestReceiptNo || f.paymentHistory?.[f.paymentHistory.length - 1]?.receiptNo;
                const latestTx = f.latestTransactionId || f.paymentHistory?.[f.paymentHistory.length - 1]?.transactionId;
                return (
                  <tr key={f._id} className="hover:bg-slate-50">
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded bg-cyan-50 text-cyan-800 border border-cyan-200 font-mono font-bold text-[10px] whitespace-nowrap">
                        {f.billNo || '-'}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-slate-900">{f.student?.name || 'Student'}</span>
                        {f.student?.isFirstGraduate && (
                          <span className="px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 text-[9px] font-bold">First Grad</span>
                        )}
                        {f.student?.admissionQuota === '7.5' && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[9px] font-bold">7.5%</span>
                        )}
                      </div>
                      <span className="block text-[10px] text-slate-400 font-mono">
                        {f.student?.studentId} • Sem {f.semester || f.student?.semester} ({f.student?.section || 'A'})
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className="font-semibold text-slate-800">{f.feeCategory || f.feeType || 'Tuition fee'}</span>
                      <span className="block text-[10px] text-slate-400">{f.title}</span>
                      {Number(f.concessionAmount || 0) > 0 && f.feeCategory === 'Tuition fee' && (
                        <span className="block text-[10px] text-purple-700 font-bold">
                          -₹{Number(f.concessionAmount).toLocaleString()} First Grad
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 font-extrabold text-slate-900">
                      {f.isWaived ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600">
                          <Sparkles className="w-3 h-3" /> ₹0 (Waived)
                        </span>
                      ) : `₹${totalAmt.toLocaleString()}`}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-bold text-emerald-700">₹{paidAmt.toLocaleString()}</div>
                      {latestRec && <div className="font-mono text-[10px] text-slate-500">Rec: {latestRec}</div>}
                      {latestTx && <div className="font-mono text-[10px] text-brand-700">Txn: {latestTx}</div>}
                    </td>
                    <td className="py-3 px-3 font-bold text-rose-600">₹{pendingAmt.toLocaleString()}</td>
                    <td className="py-3 px-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        f.status === 'Paid' ? 'bg-emerald-100 text-emerald-700' :
                        f.status === 'Overdue' ? 'bg-rose-100 text-rose-700' :
                        (f.status === 'Partial' || f.status === 'Partially Paid') ? 'bg-indigo-100 text-indigo-700' :
                        'bg-amber-100 text-amber-700'
                      }`}>
                        {f.isWaived ? '7.5% Waived' : f.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {(paidAmt > 0 || f.isWaived) && (
                          <button
                            type="button"
                            onClick={() => handleDownloadPdf(latestRec || f._id, f.billNo || latestRec || f._id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-[11px]"
                            title="Download Official Bill Receipt"
                          >
                            <Receipt className="w-3 h-3" /> PDF
                          </button>
                        )}
                        {pendingAmt > 0 && !isIncharge && (
                          <button
                            type="button"
                            onClick={() => handleRemind(f._id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-[11px]"
                          >
                            <Bell className="w-3 h-3" /> Remind
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {fees.length === 0 && (
                <tr>
                  <td colSpan="8" className="py-10 text-center text-slate-400">No fee records found matching the selected filters.</td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default HODFees;
