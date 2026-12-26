import React, { useState, useEffect } from 'react';
import { CreditCard, CheckCircle2, Download, Printer, Shield, ArrowRight } from 'lucide-react';
import Modal from './Modal';
import { feeAPI } from '../services/api';
import { triggerBlobDownload } from '../utils/downloadBlob';

const FeePaymentModal = ({ isOpen, onClose, fee, onPaymentSuccess }) => {
  const [amount, setAmount] = useState(fee ? fee.pendingAmount : 0);
  const [paymentMethod, setPaymentMethod] = useState('Online (UPI)');
  const [transactionId, setTransactionId] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    setAmount(fee ? fee.pendingAmount : 0);
    setReceipt(null);
    setError(null);
    setTransactionId('');
    setNotes('');
  }, [fee?._id, fee?.pendingAmount, isOpen]);

  if (!fee) return null;

  const isOnlineMethod = /online|upi|card|net\s*banking/i.test(paymentMethod);

  const handlePay = async (e) => {
    e.preventDefault();
    setError(null);
    if (isOnlineMethod && transactionId.trim().length < 4) {
      setError('Please enter your Online Payment Transaction ID / UTR Number (at least 4 characters).');
      return;
    }
    setLoading(true);
    try {
      const res = await feeAPI.pay({
        feeId: fee._id,
        amount: Number(amount),
        paymentMethod,
        transactionId: transactionId.trim() || undefined,
        notes: notes || 'Verified fee payment settlement.'
      });

      if (res.data.success) {
        setReceipt({
          ...res.data.payment,
          billNo: res.data.payment?.billNo || res.data.fee?.billNo || fee.billNo,
          feeTitle: fee.title,
          studentName: fee.student?.name || 'Student',
          studentId: fee.student?.studentId || 'ID'
        });
        if (onPaymentSuccess) onPaymentSuccess();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Payment processing failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = async () => {
    try {
      const targetId = receipt?._id || receipt?.receiptNo || fee?._id;
      const res = await feeAPI.downloadReceipt(targetId);
      triggerBlobDownload(res.data, 'application/pdf', `fee_receipt_${receipt?.receiptNo || 'slip'}.pdf`);
    } catch (err) {
      setError('Failed to download PDF receipt.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        setReceipt(null);
        setError(null);
        onClose();
      }}
      title={receipt ? 'Payment Confirmation & Official Receipt' : 'Complete Fee Payment'}
      size={receipt ? 'lg' : 'md'}
    >
      {receipt ? (
        <div className="space-y-6">
          <div className="text-center py-4 bg-emerald-50 rounded-2xl border border-emerald-100">
            <div className="w-12 h-12 bg-emerald-500 text-white rounded-full flex items-center justify-center mx-auto mb-2 shadow-md">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h4 className="text-lg font-bold text-emerald-900">Payment Processed Successfully!</h4>
            <p className="text-xs text-emerald-700 mt-0.5">Your official college fee receipt has been generated.</p>
          </div>

          {/* Printable Receipt Card */}
          <div className="border border-slate-200 rounded-2xl p-6 bg-white shadow-2xs print:border-none print:shadow-none space-y-4">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-black text-base text-slate-900">EDUSMART UNIVERSITY & COLLEGES</h3>
                <p className="text-xs text-slate-500">Official Fee Remittance Slip (Student Copy)</p>
              </div>
              <div className="text-right text-xs">
                <span className="font-bold text-slate-800 block">Bill No: <span className="font-mono text-cyan-700">{receipt.billNo || fee.billNo || '-'}</span></span>
                <span className="font-bold text-slate-800">Receipt No:</span>
                <p className="font-mono text-brand-600 font-bold">{receipt.receiptNo}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs py-2">
              <div>
                <span className="text-slate-400 block">Fee Category & Item:</span>
                <strong className="text-slate-800 text-sm">{receipt.feeTitle}</strong>
              </div>
              <div>
                <span className="text-slate-400 block">Amount Paid:</span>
                <strong className="text-emerald-600 text-sm font-extrabold">₹{Number(receipt.amount).toLocaleString()}</strong>
              </div>
              <div>
                <span className="text-slate-400 block">Transaction Reference:</span>
                <span className="font-mono text-slate-700">{receipt.transactionId}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Payment Date & Method:</span>
                <span className="text-slate-700">{new Date(receipt.paymentDate).toLocaleDateString()} via {receipt.paymentMethod}</span>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-3 flex items-center justify-between text-[11px] text-slate-400">
              <span>Status: <strong className="text-emerald-600 uppercase font-bold">PAID & VERIFIED</strong></span>
              <span>Computer Generated Document</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 no-print">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs"
            >
              <Download className="w-4 h-4" />
              Download PDF Receipt
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <Printer className="w-4 h-4" />
              Print Receipt
            </button>
            <button
              onClick={() => {
                setReceipt(null);
                onClose();
              }}
              className="px-5 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handlePay} className="space-y-4">
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400 font-medium">Selected Fee:</span>
              {fee.billNo && <span className="font-mono font-bold text-cyan-700">Bill No: {fee.billNo}</span>}
            </div>
            <h4 className="text-base font-bold text-slate-800">{fee.title}</h4>
            <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200/60 mt-2">
              <span className="text-slate-500">Total Bill: ₹{fee.totalAmount.toLocaleString()}</span>
              <span className="text-rose-600 font-bold">Pending: ₹{fee.pendingAmount.toLocaleString()}</span>
            </div>
          </div>

          {error && (
            <div className="p-3 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Payment Amount (₹)
            </label>
            <input
              type="number"
              min="1"
              max={fee.pendingAmount}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
            />
            <p className="text-[11px] text-slate-400 mt-1">You can pay in full or make a partial installment.</p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Select Payment Method
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {['Online (UPI)', 'Credit/Debit Card', 'Net Banking'].map((m) => (
                <button
                  type="button"
                  key={m}
                  onClick={() => setPaymentMethod(m)}
                  className={`p-3 rounded-xl border text-xs font-semibold text-center transition-all ${
                    paymentMethod === m
                      ? 'border-brand-500 bg-brand-50 text-brand-700 shadow-2xs'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {isOnlineMethod && (
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Online Transaction ID / UTR Number *
              </label>
              <input
                type="text"
                value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)}
                required
                placeholder="e.g. UPI202612259981 or UTR4089123456"
                className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Enter your UPI / Bank / Card transaction reference to verify payment and print on your Bill Receipt.
              </p>
            </div>
          )}

          <div className="p-3 bg-brand-50/50 rounded-xl border border-brand-100 flex items-center gap-2 text-xs text-brand-800">
            <Shield className="w-4 h-4 text-brand-600 shrink-0" />
            <span>256-bit encrypted simulated academic gateway settlement.</span>
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-slate-500 hover:text-slate-700 font-semibold text-xs transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || Number(amount) <= 0}
              className="px-6 py-2.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-md shadow-brand-600/20 transition-all"
            >
              {loading ? (
                'Processing...'
              ) : (
                <>
                  <span>Pay ₹{Number(amount).toLocaleString()}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
};

export default FeePaymentModal;
