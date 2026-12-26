import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  CreditCard,
  CheckCircle2,
  AlertTriangle,
  DollarSign,
  Edit2,
  Bell,
  Download,
  FileText,
  User,
  Calendar,
  Receipt
} from 'lucide-react';
import StatCard from '../../components/StatCard';
import Modal from '../../components/Modal';
import { feeAPI } from '../../services/api';
import { triggerBlobDownload } from '../../utils/downloadBlob';
import { useAuth } from '../../context/AuthContext';

const FeeDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const baseFeesPath = user?.role === 'fee_manager' ? '/fees/dashboard' : '/admin/fees';
  const baseInvoicePath = user?.role === 'fee_manager' ? '/fees/invoices' : '/admin/fees';
  const [fee, setFee] = useState(null);
  const [payments, setPayments] = useState([]);
  const [studentFees, setStudentFees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [notice, setNotice] = useState('');

  // Edit Fee Modal
  const [editOpen, setEditOpen] = useState(false);
  const [editData, setEditData] = useState({
    title: '',
    feeCategory: 'Tuition fee',
    totalAmount: 0,
    academicYear: '2025-2026',
    semester: 5,
    dueDate: '',
    remarks: ''
  });

  // Record Payment Modal
  const [payOpen, setPayOpen] = useState(false);
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState('Online (UPI)');
  const [payTransactionId, setPayTransactionId] = useState('');
  const [payNotes, setPayNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const showNotice = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 4500);
  };

  const fetchFeeDetail = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await feeAPI.getById(id);
      if (res.data?.success) {
        const f = res.data.data;
        setFee(f);
        setPayments(res.data.payments || []);
        setStudentFees(res.data.studentFees || []);
        setEditData({
          title: f.title || '',
          feeCategory: f.feeCategory || 'Tuition fee',
          totalAmount: Number(f.totalAmount || 0),
          academicYear: f.academicYear || '2025-2026',
          semester: f.semester || 5,
          dueDate: f.dueDate ? new Date(f.dueDate).toISOString().split('T')[0] : '',
          remarks: f.remarks || ''
        });
        setPayAmount(Number(f.pendingAmount || 0));
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to load fee record details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeeDetail();
  }, [id]);

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    try {
      const res = await feeAPI.update(id, {
        ...editData,
        totalAmount: Number(editData.totalAmount),
        semester: Number(editData.semester)
      });
      setEditOpen(false);
      showNotice(res.data?.message || 'Fee record updated successfully.');
      fetchFeeDetail();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to update fee record.');
    } finally {
      setSaving(false);
    }
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    try {
      const res = await feeAPI.pay({
        feeId: id,
        amount: Number(payAmount),
        paymentMethod: payMethod,
        transactionId: payTransactionId.trim() || undefined,
        notes: payNotes || 'Verified payment entry recorded via Fees Detail view.'
      });
      setPayOpen(false);
      setPayTransactionId('');
      showNotice(`Payment recorded! Receipt No: ${res.data?.payment?.receiptNo}`);
      fetchFeeDetail();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to record payment.');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadPdf = async (targetId, label) => {
    try {
      const res = await feeAPI.downloadReceipt(targetId);
      triggerBlobDownload(res.data, 'application/pdf', `fee_receipt_${label}.pdf`);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to download PDF receipt.');
    }
  };

  const handleSendReminder = async () => {
    try {
      const res = await feeAPI.sendReminder(id);
      if (res.data?.success) {
        showNotice(`Reminder sent to ${fee?.student?.name || 'student'}.`);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to send reminder.');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!fee) {
    return (
      <div className="space-y-4 max-w-4xl mx-auto">
        <Link to={baseFeesPath} className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-600 hover:underline">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Fees Management</span>
        </Link>
        <div className="p-6 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-bold">
          {errorMsg || 'Fee record not found.'}
        </div>
      </div>
    );
  }

  const is75 = Boolean(fee.isWaived && fee.feeCategory !== 'Placement fee');
  const statusLabel = is75 ? 'Paid (7.5% Govt Free)' : fee.status === 'Partial' ? 'Partially Paid' : fee.status;

  return (
    <div className="space-y-6 animate-fade-in max-w-6xl mx-auto">
      {/* Breadcrumb & Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1 flex-wrap">
            <Link to={baseFeesPath} className="text-brand-600 font-bold hover:underline inline-flex items-center gap-1">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Fees Management</span>
            </Link>
            <span>/</span>
            <span className="px-2 py-0.5 rounded bg-cyan-50 text-cyan-800 border border-cyan-200 font-mono font-bold">
              Bill No: {fee.billNo || '-'}
            </span>
            <span className="font-mono text-slate-500">ID: {fee._id}</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">{fee.title}</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {fee.feeCategory} • Academic Year {fee.academicYear || '2025-2026'} • Semester {fee.semester}
            {Number(fee.concessionAmount || 0) > 0 && (
              <span className="ml-2 font-bold text-purple-700">({fee.concessionLabel || `Concession -₹${fee.concessionAmount}`})</span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(fee.paidAmount > 0 || is75) && (
            <button
              type="button"
              onClick={() => handleDownloadPdf(payments[0]?._id || fee._id, payments[0]?.receiptNo || fee._id)}
              className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              <span>PDF Receipt</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Edit2 className="w-4 h-4" />
            <span>Edit Fee</span>
          </button>
          {fee.pendingAmount > 0 && !is75 && (
            <>
              <button
                type="button"
                onClick={handleSendReminder}
                className="px-3.5 py-2 bg-amber-50 border border-amber-200 hover:bg-amber-100 text-amber-800 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Bell className="w-4 h-4" />
                <span>Send Reminder</span>
              </button>
              <button
                type="button"
                onClick={() => setPayOpen(true)}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
              >
                <DollarSign className="w-4 h-4" />
                <span>Record Payment</span>
              </button>
            </>
          )}
        </div>
      </div>

      {notice && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
          {notice}
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
          {errorMsg}
        </div>
      )}

      {/* Balance KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Fee Amount"
          value={is75 ? '₹0' : `₹${Number(fee.totalAmount || 0).toLocaleString()}`}
          subtitle={fee.feeCategory}
          icon={CreditCard}
          color="blue"
        />
        <StatCard
          title="Paid Amount"
          value={is75 ? '₹0' : `₹${Number(fee.paidAmount || 0).toLocaleString()}`}
          subtitle={`${payments.length} verified payment(s)`}
          icon={CheckCircle2}
          color="emerald"
        />
        <StatCard
          title="Pending Balance"
          value={is75 ? '₹0' : `₹${Number(fee.pendingAmount || 0).toLocaleString()}`}
          subtitle={`Status: ${statusLabel}`}
          icon={AlertTriangle}
          color={fee.pendingAmount > 0 && !is75 ? 'rose' : 'emerald'}
        />
        <StatCard
          title="Due Date"
          value={fee.dueDate ? new Date(fee.dueDate).toLocaleDateString() : '-'}
          subtitle={`Sem ${fee.semester} (${fee.academicYear || '2025-2026'})`}
          icon={Calendar}
          color="purple"
        />
      </div>

      {/* Student Profile & Payment History Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-3 text-xs">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <div className="p-2 rounded-xl bg-brand-50 text-brand-600">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-sm">{fee.student?.name || 'Student'}</h3>
              <span className="font-mono text-slate-500">{fee.registerNumber || fee.student?.studentId}</span>
            </div>
          </div>

          <div className="space-y-2 text-slate-600">
            <p className="flex justify-between"><span>Department:</span><strong className="text-slate-900">{fee.student?.department?.name || fee.department?.name || '-'}</strong></p>
            <p className="flex justify-between"><span>Year / Semester:</span><strong className="text-slate-900">Year {fee.year || fee.student?.year || '-'} / Sem {fee.semester}</strong></p>
            <p className="flex justify-between"><span>Residence:</span><strong className="text-slate-900">{fee.student?.residenceType || 'Day Scholar'}</strong></p>
            <p className="flex justify-between"><span>Quota:</span><strong className="text-slate-900">{fee.student?.admissionQuota || 'GQ'}</strong></p>
            <p className="flex justify-between"><span>First Graduate:</span><strong className="text-purple-700">{fee.student?.isFirstGraduate ? 'Yes (-₹25,000 Tuition)' : 'No'}</strong></p>
            <p className="flex justify-between"><span>Fees Bill No:</span><strong className="font-mono text-cyan-700">{fee.billNo || '-'}</strong></p>
            <p className="flex justify-between"><span>Status:</span><strong className="text-brand-700">{statusLabel}</strong></p>
          </div>

          {fee.student?._id && user?.role === 'admin' && (
            <Link
              to={`/admin/students/${fee.student._id}`}
              className="mt-3 block text-center py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
            >
              Open Full Student Profile
            </Link>
          )}
        </div>

        <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Receipt className="w-4 h-4 text-emerald-600" />
              <h3 className="font-extrabold text-slate-900 text-sm">Verified Payment History & Receipts</h3>
            </div>
            <span className="text-xs text-slate-400">{payments.length} transaction(s)</span>
          </div>

          {payments.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">
              {is75 ? '100% Free Education under 7.5% Reservation Scheme.' : 'No payments recorded yet for this Fee ID.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-100">
                  <tr>
                    <th className="py-3 px-4">Receipt & Txn ID</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Method</th>
                    <th className="py-3 px-4">Amount</th>
                    <th className="py-3 px-4 text-right">PDF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.map((p) => (
                    <tr key={p._id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <span className="font-mono font-bold text-brand-700 block">{p.receiptNo}</span>
                        <span className="font-mono text-[10px] text-slate-400">{p.transactionId}</span>
                      </td>
                      <td className="py-3 px-4">{new Date(p.paymentDate).toLocaleDateString()}</td>
                      <td className="py-3 px-4">{p.paymentMethod}</td>
                      <td className="py-3 px-4 font-extrabold text-emerald-600">₹{Number(p.amount || 0).toLocaleString()}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleDownloadPdf(p._id, p.receiptNo)}
                          className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg font-bold inline-flex items-center gap-1"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>PDF</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Sibling Fee Invoices for this Student */}
      {studentFees.length > 0 && (
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-3">
          <h3 className="font-extrabold text-slate-900 text-sm">All Fee Records for {fee.student?.name}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {studentFees.map((sf) => (
              <Link
                key={sf._id}
                to={`${baseInvoicePath}/${sf._id}`}
                className={`p-3.5 rounded-2xl border transition-all text-xs ${
                  sf._id === fee._id ? 'bg-brand-50 border-brand-300' : 'bg-slate-50 border-slate-100 hover:border-brand-200'
                }`}
              >
                <div className="flex items-center justify-between font-bold text-slate-900 mb-1">
                  <span className="truncate">{sf.feeCategory}</span>
                  <span className={sf.pendingAmount > 0 && !sf.isWaived ? 'text-rose-600' : 'text-emerald-600'}>
                    {sf.isWaived ? 'Free' : sf.status}
                  </span>
                </div>
                <p className="text-slate-600 truncate">{sf.title}</p>
                <p className="text-[11px] font-mono text-cyan-700 font-semibold mt-0.5">{sf.billNo}</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Sem {sf.semester} • Total ₹{Number(sf.totalAmount || 0).toLocaleString()} • Pending ₹{Number(sf.pendingAmount || 0).toLocaleString()}
                </p>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Edit Modal */}
      <Modal isOpen={editOpen} onClose={() => setEditOpen(false)} title="Edit Fee Details">
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Title</label>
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
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Total Amount (₹)</label>
              <input
                type="number"
                min={fee.paidAmount || 0}
                value={editData.totalAmount}
                onChange={(e) => setEditData({ ...editData, totalAmount: Number(e.target.value) })}
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Due Date</label>
              <input
                type="date"
                value={editData.dueDate}
                onChange={(e) => setEditData({ ...editData, dueDate: e.target.value })}
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditOpen(false)} className="px-4 py-2 text-xs text-slate-500">Cancel</button>
            <button type="submit" disabled={saving} className="px-4 py-2 bg-brand-600 text-white rounded-xl text-xs font-bold">
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Record Payment Modal */}
      <Modal isOpen={payOpen} onClose={() => setPayOpen(false)} title="Record Verified Payment">
        <form onSubmit={handleRecordPayment} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Amount (₹ — Full or Partial)</label>
            <input
              type="number"
              min="1"
              max={fee.pendingAmount || 0}
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Method</label>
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
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Transaction ID / UTR Reference</label>
            <input
              type="text"
              value={payTransactionId}
              onChange={(e) => setPayTransactionId(e.target.value)}
              placeholder="e.g. UPI202612258841 or UTR reference"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Notes</label>
            <input
              type="text"
              value={payNotes}
              onChange={(e) => setPayNotes(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setPayOpen(false)} className="px-4 py-2 text-xs text-slate-500">Cancel</button>
            <button type="submit" disabled={saving || Number(payAmount) <= 0} className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold">
              {saving ? 'Recording...' : `Record ₹${Number(payAmount || 0).toLocaleString()}`}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default FeeDetail;
