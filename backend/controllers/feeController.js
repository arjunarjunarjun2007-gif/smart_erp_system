const Fee = require('../models/Fee');
const Payment = require('../models/Payment');
const Student = require('../models/Student');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { extractId, resolveUserDepartmentId, resolveInchargeClassScope, semestersForYear } = require('../utils/rbacScope');
const { generateFeeReceiptPdf } = require('../utils/pdfGenerator');
const { calculateNetFeeAmount, generateBillNo, isOnlinePaymentMethod } = require('../utils/feeRules');

/**
 * Normalize Fee document fields & status consistently across MongoDB and in-memory adapter.
 */
function normalizeFeeRecord(f, paymentsByFee = new Map()) {
  const obj = typeof f.toObject === 'function' ? f.toObject() : { ...f };
  const feeCat = obj.feeCategory || obj.feeType || 'Tuition fee';
  const total = Number(obj.totalAmount ?? obj.amount ?? 0);
  const paid = Number(obj.paidAmount || 0);
  const pending = obj.pendingAmount !== undefined ? Number(obj.pendingAmount) : Math.max(0, total - paid);
  // 7.5% scheme never waives Placement fee
  const effectivelyWaived = Boolean(obj.isWaived && feeCat !== 'Placement fee');

  let derivedStatus = obj.status || 'Pending';
  if (effectivelyWaived || pending === 0) {
    derivedStatus = 'Paid';
  } else if (paid > 0 && pending > 0) {
    derivedStatus = 'Partially Paid';
  } else if (derivedStatus === 'Partial') {
    derivedStatus = 'Partially Paid';
  } else if (obj.dueDate && new Date() > new Date(obj.dueDate)) {
    derivedStatus = 'Overdue';
  } else {
    derivedStatus = 'Pending';
  }

  const feeId = extractId(obj._id);
  const billNo = obj.billNo || (feeId ? `BILL-2026-${feeId.slice(-6).toUpperCase()}` : 'BILL-2026-0001');
  const linkedPayments = paymentsByFee.get(feeId) || [];
  const history = Array.isArray(obj.paymentHistory) && obj.paymentHistory.length > 0
    ? obj.paymentHistory.map((h) => ({ ...h, billNo: h.billNo || billNo }))
    : linkedPayments.map((p) => ({
        payment: p._id,
        billNo: p.billNo || billNo,
        receiptNo: p.receiptNo,
        transactionId: p.transactionId,
        amount: p.amount,
        paymentMethod: p.paymentMethod,
        paymentDate: p.paymentDate,
        recordedBy: p.recordedBy,
        notes: p.notes
      }));

  const latestPay = history[history.length - 1] || linkedPayments[0] || null;

  return {
    ...obj,
    billNo,
    originalAmount: Number(obj.originalAmount ?? (total + Number(obj.concessionAmount || 0))),
    concessionAmount: Number(obj.concessionAmount || 0),
    concessionLabel: obj.concessionLabel || '',
    totalAmount: total,
    amount: total,
    paidAmount: paid,
    pendingAmount: pending,
    isWaived: effectivelyWaived,
    status: derivedStatus,
    registerNumber: obj.registerNumber || obj.student?.studentId || '',
    department: obj.department || obj.student?.department || null,
    year: obj.year || obj.student?.year || null,
    feeCategory: feeCat,
    feeType: obj.feeType || feeCat,
    latestReceiptNo: latestPay?.receiptNo || '',
    latestTransactionId: latestPay?.transactionId || '',
    latestPaymentMethod: latestPay?.paymentMethod || '',
    latestPaymentDate: latestPay?.paymentDate || null,
    paymentHistory: history
  };
}

/**
 * Resolve role-scoped & filtered normalized fee records plus aggregate analytics.
 */
async function queryScopedFees(req) {
  const { student, department, year, semester, section, category, status, academicYear, search } = req.query;
  const query = {};

  if (category) query.feeCategory = category;
  if (academicYear) query.academicYear = academicYear;

  if (req.user.role === 'student') {
    const selfStudent = await Student.findOne({ user: req.user._id });
    if (!selfStudent) {
      return { fees: [], summary: buildEmptySummary(), forbiddenMessage: null };
    }
    query.student = selfStudent._id;
  } else if (req.user.role === 'hod') {
    const hodDept = await resolveUserDepartmentId(req.user);
    const stuQuery = {};
    if (hodDept) stuQuery.department = hodDept;
    if (year) stuQuery.year = Number(year);
    if (semester) stuQuery.semester = Number(semester);
    if (section) stuQuery.section = section;
    const deptStudents = await Student.find(stuQuery).select('_id');
    const allowedIds = deptStudents.map((s) => extractId(s._id));
    if (student && !allowedIds.includes(extractId(student))) {
      return { fees: [], summary: buildEmptySummary(), forbiddenMessage: 'HOD can only view fees for students in their own department.' };
    }
    query.student = student ? student : { $in: allowedIds };
  } else if (req.user.role === 'class_incharge') {
    const scope = await resolveInchargeClassScope(req.user);
    const stuQuery = {
      year: year ? Number(year) : scope.year,
      semester: semester ? Number(semester) : scope.semester,
      section: section || scope.section
    };
    if (scope.department) stuQuery.department = scope.department;
    const classStudents = await Student.find(stuQuery).select('_id');
    const allowedIds = classStudents.map((s) => extractId(s._id));
    if (student && !allowedIds.includes(extractId(student))) {
      return { fees: [], summary: buildEmptySummary(), forbiddenMessage: 'Class Incharge can only view fees for students in their assigned class.' };
    }
    query.student = student ? student : { $in: allowedIds };
  } else if (req.user.role === 'faculty' || req.user.role === 'placement_officer') {
    return { fees: [], summary: buildEmptySummary(), forbiddenMessage: `Role '${req.user.role}' is not authorized to access institutional fee records.` };
  } else {
    // Admin scope: filter by student / department / year / semester / section
    if (student) {
      query.student = student;
    } else if (department || section || year) {
      const stuQuery = {};
      if (department) stuQuery.department = department;
      if (section) stuQuery.section = section;
      if (year) stuQuery.year = Number(year);
      if (semester) stuQuery.semester = Number(semester);
      const matchingStudents = await Student.find(stuQuery).select('_id');
      query.student = { $in: matchingStudents.map((s) => s._id) };
    }
  }

  if (semester) {
    query.semester = Number(semester);
  }

  const rawFees = await Fee.find(query)
    .populate({
      path: 'student',
      select: 'name studentId department course year semester section email phone admissionQuota isFeeExempted isFirstGraduate residenceType busRouteNumber hostelRoomNumber',
      populate: { path: 'department', select: 'name code' }
    })
    .populate('department', 'name code')
    .sort({ dueDate: 1 });

  const feeIds = rawFees.map((f) => f._id);
  const allLinkedPayments = feeIds.length
    ? await Payment.find({ fee: { $in: feeIds } }).sort({ paymentDate: -1 })
    : [];

  const paymentsByFee = new Map();
  allLinkedPayments.forEach((p) => {
    const fid = extractId(p.fee);
    if (!paymentsByFee.has(fid)) paymentsByFee.set(fid, []);
    paymentsByFee.get(fid).push(p);
  });

  let fees = rawFees.map((f) => normalizeFeeRecord(f, paymentsByFee));

  // Year filter safety (for students/fees matched via semester ranges)
  if (year) {
    const validSems = semestersForYear(year) || [];
    fees = fees.filter((f) => Number(f.year || f.student?.year) === Number(year) || validSems.includes(Number(f.semester)));
  }

  // Filter status normalizing Partial / Partially Paid
  if (status) {
    const normTarget = status === 'Partial' ? 'Partially Paid' : status;
    fees = fees.filter((f) => f.status === normTarget);
  }

  // Search by student name, register number, bill no, receipt no, transaction ID, invoice title, or category
  if (search) {
    const q = String(search).trim().toLowerCase();
    fees = fees.filter((f) =>
      f.student?.name?.toLowerCase().includes(q) ||
      f.student?.studentId?.toLowerCase().includes(q) ||
      f.registerNumber?.toLowerCase().includes(q) ||
      f.billNo?.toLowerCase().includes(q) ||
      f.latestTransactionId?.toLowerCase().includes(q) ||
      f.latestReceiptNo?.toLowerCase().includes(q) ||
      f.title?.toLowerCase().includes(q) ||
      f.feeCategory?.toLowerCase().includes(q)
    );
  }

  const summary = computeFeeSummary(fees);
  return { fees, summary, forbiddenMessage: null };
}

function buildEmptySummary() {
  return {
    totalBilled: 0,
    totalCollected: 0,
    totalPending: 0,
    totalOutstandingFees: 0,
    totalPaidStudents: 0,
    totalUnpaidStudents: 0,
    paidCount: 0,
    partialCount: 0,
    pendingCount: 0,
    overdueCount: 0,
    waivedCount: 0
  };
}

function computeFeeSummary(fees) {
  let totalBilled = 0;
  let totalCollected = 0;
  let totalPending = 0;
  let paidCount = 0;
  let partialCount = 0;
  let pendingCount = 0;
  let overdueCount = 0;
  let waivedCount = 0;

  const studentStatusMap = new Map();

  fees.forEach((f) => {
    totalBilled += Number(f.totalAmount || 0);
    totalCollected += Number(f.paidAmount || 0);
    totalPending += Number(f.pendingAmount || 0);

    if (f.isWaived) waivedCount += 1;
    if (f.status === 'Paid') paidCount += 1;
    else if (f.status === 'Partially Paid' || f.status === 'Partial') partialCount += 1;
    else if (f.status === 'Overdue') overdueCount += 1;
    else pendingCount += 1;

    const sId = extractId(f.student);
    if (sId) {
      const prev = studentStatusMap.get(sId) || { hasPending: false, hasPaidOrCleared: false };
      if (Number(f.pendingAmount || 0) > 0) prev.hasPending = true;
      else prev.hasPaidOrCleared = true;
      studentStatusMap.set(sId, prev);
    }
  });

  let totalPaidStudents = 0;
  let totalUnpaidStudents = 0;
  for (const st of studentStatusMap.values()) {
    if (st.hasPending) totalUnpaidStudents += 1;
    else if (st.hasPaidOrCleared) totalPaidStudents += 1;
  }

  return {
    totalBilled,
    totalCollected,
    totalPending,
    totalOutstandingFees: totalPending,
    totalPaidStudents,
    totalUnpaidStudents,
    paidCount,
    partialCount,
    pendingCount,
    overdueCount,
    waivedCount
  };
}

// @desc    Get all fee records with strict role scoping, search, filters & admin stats
// @route   GET /api/fees
// @access  Private (Admin, HOD, Class Incharge, Student)
exports.getFees = async (req, res, next) => {
  try {
    const { fees, summary, forbiddenMessage } = await queryScopedFees(req);
    if (forbiddenMessage) {
      return res.status(403).json({ success: false, message: forbiddenMessage });
    }

    res.status(200).json({
      success: true,
      count: fees.length,
      summary,
      data: fees
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single fee record by ID with full student details & verified payment history
// @route   GET /api/fees/:id
// @access  Private (Admin, HOD, Class Incharge, Student)
exports.getFeeById = async (req, res, next) => {
  try {
    const feeDoc = await Fee.findById(req.params.id)
      .populate({
        path: 'student',
        populate: [
          { path: 'department', select: 'name code' },
          { path: 'course', select: 'name code' }
        ]
      })
      .populate('department', 'name code');

    if (!feeDoc) {
      return res.status(404).json({ success: false, message: 'Fee record not found.' });
    }

    const stuId = extractId(feeDoc.student);
    if (req.user.role === 'student') {
      const selfStudent = await Student.findOne({ user: req.user._id });
      if (!selfStudent || extractId(selfStudent._id) !== stuId) {
        return res.status(403).json({ success: false, message: 'You can only view your own fee records.' });
      }
    } else if (req.user.role === 'hod') {
      const hodDept = await resolveUserDepartmentId(req.user);
      if (hodDept && extractId(feeDoc.student?.department || feeDoc.department) !== hodDept) {
        return res.status(403).json({ success: false, message: 'HOD can only view fee details within their department.' });
      }
    } else if (req.user.role === 'class_incharge') {
      const scope = await resolveInchargeClassScope(req.user);
      const sameDept = !scope.department || extractId(feeDoc.student?.department || feeDoc.department) === scope.department;
      const sameSem = Number(feeDoc.student?.semester || feeDoc.semester) === Number(scope.semester);
      const sameSec = String(feeDoc.student?.section || 'A').toUpperCase() === String(scope.section || 'A').toUpperCase();
      if (!sameDept || !sameSem || !sameSec) {
        return res.status(403).json({ success: false, message: 'Class Incharge can only view fee details for their assigned class.' });
      }
    } else if (req.user.role !== 'admin' && req.user.role !== 'fee_manager') {
      return res.status(403).json({ success: false, message: 'Not authorized to inspect fee details.' });
    }

    const [linkedPayments, siblingFees] = await Promise.all([
      Payment.find({ fee: feeDoc._id }).sort({ paymentDate: -1 }),
      stuId
        ? Fee.find({ student: stuId }).sort({ semester: 1, dueDate: 1 })
        : Promise.resolve([])
    ]);

    const paymentsMap = new Map([[extractId(feeDoc._id), linkedPayments]]);
    const normalized = normalizeFeeRecord(feeDoc, paymentsMap);

    res.status(200).json({
      success: true,
      data: normalized,
      payments: linkedPayments,
      studentFees: siblingFees.map((sf) => normalizeFeeRecord(sf))
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Create fee item for student, explicit list, OR by department / academic year / semester
// @route   POST /api/fees
// @access  Private (Admin)
exports.createFee = async (req, res, next) => {
  try {
    const {
      students,
      student,
      department,
      year,
      section,
      feeCategory,
      title,
      academicYear = '2025-2026',
      semester,
      totalAmount,
      dueDate,
      remarks,
      allowDuplicate = false
    } = req.body;

    const parsedAmount = Number(totalAmount);
    if (!feeCategory || !title || Number.isNaN(parsedAmount) || parsedAmount < 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid feeCategory, title, and non-negative totalAmount are required.'
      });
    }

    const parsedDueDate = dueDate ? new Date(dueDate) : new Date(Date.now() + 30 * 86400000);
    if (Number.isNaN(parsedDueDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid dueDate provided.'
      });
    }

    let targetStudents = [];
    if (students && Array.isArray(students) && students.length > 0) {
      targetStudents = students;
    } else if (student) {
      targetStudents = [student];
    } else if (department || year || semester || section) {
      const cohortQuery = { status: 'Active' };
      if (department) cohortQuery.department = department;
      if (year) cohortQuery.year = Number(year);
      if (semester) cohortQuery.semester = Number(semester);
      if (section) cohortQuery.section = section;
      const cohort = await Student.find(cohortQuery).select('_id');
      targetStudents = cohort.map((s) => s._id);
    }

    if (targetStudents.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No matching students found for fee assignment. Please specify a student or valid department/year/semester filter.'
      });
    }

    const createdFees = [];
    const skippedDuplicates = [];

    for (const sId of targetStudents) {
      const studentObj = await Student.findById(sId);
      if (!studentObj) continue;

      const resolvedSem = Number(semester || studentObj.semester || 5);
      const resolvedYear = Number(year || studentObj.year || Math.ceil(resolvedSem / 2) || 3);

      // Duplicate invoice guard (student + category + semester + academicYear)
      if (!allowDuplicate) {
        const dup = await Fee.findOne({
          student: studentObj._id,
          feeCategory,
          semester: resolvedSem,
          academicYear
        });
        if (dup) {
          skippedDuplicates.push(`${studentObj.name} (${studentObj.studentId})`);
          continue;
        }
      }

      const feeCalc = calculateNetFeeAmount({
        baseAmount: parsedAmount,
        feeCategory,
        student: studentObj
      });
      const finalTotal = feeCalc.finalAmount;
      const initialStatus = feeCalc.isWaived ? 'Paid' : (parsedDueDate < new Date() ? 'Overdue' : 'Pending');
      const billNo = generateBillNo();

      const fee = await Fee.create({
        billNo,
        student: studentObj._id,
        registerNumber: studentObj.studentId || '',
        department: studentObj.department?._id || studentObj.department || department || undefined,
        year: resolvedYear,
        feeCategory: feeCalc.feeCategory,
        title: String(title).trim(),
        academicYear,
        semester: resolvedSem,
        originalAmount: feeCalc.originalAmount,
        concessionAmount: feeCalc.concessionAmount,
        concessionLabel: feeCalc.concessionLabel,
        totalAmount: finalTotal,
        paidAmount: 0,
        pendingAmount: finalTotal,
        status: initialStatus,
        isWaived: feeCalc.isWaived,
        waiverReason: feeCalc.waiverReason,
        dueDate: parsedDueDate,
        paymentHistory: [],
        remarks: feeCalc.isWaived
          ? '100% Govt Waiver applied under 7.5% Reservation Scheme.'
          : feeCalc.concessionLabel
          ? `${feeCalc.concessionLabel} applied.`
          : (remarks || '')
      });
      createdFees.push(fee);

      await Notification.create({
        title: feeCalc.isWaived ? `🎉 100% Fee Exemption: ${title}` : `💳 New Fee Invoice (${billNo}): ${title}`,
        message: feeCalc.isWaived
          ? `Your fee for ${feeCategory} (Sem ${resolvedSem}) has been 100% waived (₹0) under the 7.5% Government School Reservation Scheme.`
          : `Bill ${billNo}: Fee of ₹${finalTotal.toLocaleString()} for ${feeCategory} (Sem ${resolvedSem}) generated${feeCalc.concessionAmount > 0 ? ` (after -₹${feeCalc.concessionAmount.toLocaleString()} First Graduate reduction)` : ''}. Due date: ${parsedDueDate.toLocaleDateString()}.`,
        category: 'fee',
        targetRole: 'student',
        targetRoles: ['student'],
        recipientStudent: studentObj._id,
        recipientUser: studentObj.user,
        status: 'Active',
        priority: 'Normal'
      });
    }

    if (createdFees.length === 0 && skippedDuplicates.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Duplicate fee record already exists for: ${skippedDuplicates.slice(0, 4).join(', ')}${skippedDuplicates.length > 4 ? ` (+${skippedDuplicates.length - 4} more)` : ''}.`
      });
    }

    res.status(201).json({
      success: true,
      message: `Created fee invoice for ${createdFees.length} student(s)${skippedDuplicates.length ? ` (${skippedDuplicates.length} duplicate skipped)` : ''}`,
      data: createdFees
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update existing fee invoice details (Admin only, cannot mark Paid without verified payment)
// @route   PUT /api/fees/:id
// @access  Private (Admin)
exports.updateFee = async (req, res, next) => {
  try {
    const fee = await Fee.findById(req.params.id).populate('student');
    if (!fee) {
      return res.status(404).json({ success: false, message: 'Fee record not found' });
    }

    const { title, feeCategory, totalAmount, academicYear, semester, dueDate, remarks } = req.body;

    if (totalAmount !== undefined) {
      const parsedTotal = Number(totalAmount);
      if (Number.isNaN(parsedTotal) || parsedTotal < 0) {
        return res.status(400).json({ success: false, message: 'totalAmount must be a non-negative number.' });
      }
      if (parsedTotal < Number(fee.paidAmount || 0)) {
        return res.status(400).json({
          success: false,
          message: `totalAmount (₹${parsedTotal}) cannot be less than already paid amount (₹${fee.paidAmount}).`
        });
      }
      fee.totalAmount = fee.isWaived ? 0 : parsedTotal;
    }

    if (dueDate) {
      const parsedDue = new Date(dueDate);
      if (Number.isNaN(parsedDue.getTime())) {
        return res.status(400).json({ success: false, message: 'Invalid dueDate provided.' });
      }
      fee.dueDate = parsedDue;
    }

    if (title) fee.title = String(title).trim();
    if (feeCategory) fee.feeCategory = feeCategory;
    if (academicYear) fee.academicYear = academicYear;
    if (semester !== undefined && semester !== '') {
      fee.semester = Number(semester);
      fee.year = Math.ceil(Number(semester) / 2);
    }
    if (remarks !== undefined) fee.remarks = remarks;

    // Never allow bypassing payment verification to force status='Paid'
    const paid = Number(fee.paidAmount || 0);
    const pending = fee.isWaived ? 0 : Math.max(0, Number(fee.totalAmount || 0) - paid);
    fee.pendingAmount = pending;
    if (fee.isWaived || pending === 0) {
      fee.status = 'Paid';
    } else if (paid > 0) {
      fee.status = 'Partially Paid';
    } else if (fee.dueDate && new Date() > new Date(fee.dueDate)) {
      fee.status = 'Overdue';
    } else {
      fee.status = 'Pending';
    }

    await fee.save();

    res.status(200).json({
      success: true,
      message: 'Fee record updated successfully',
      data: normalizeFeeRecord(fee)
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Record a full or partial fee payment (with verified transaction log)
// @route   POST /api/fees/pay
// @access  Private (Admin, Student)
exports.recordPayment = async (req, res, next) => {
  try {
    const {
      feeId,
      amount,
      paymentMethod = 'Online (UPI)',
      transactionId: rawTransactionId = '',
      notes = ''
    } = req.body;

    const fee = await Fee.findById(feeId).populate('student');
    if (!fee) {
      return res.status(404).json({ success: false, message: 'Fee record not found' });
    }

    if (req.user.role === 'student') {
      const selfStudent = await Student.findOne({ user: req.user._id });
      if (!selfStudent || extractId(selfStudent._id) !== extractId(fee.student)) {
        return res.status(403).json({ success: false, message: 'You can only pay your own fee invoices.' });
      }
    }

    const effectivelyWaived = Boolean(fee.isWaived && fee.feeCategory !== 'Placement fee');
    if (effectivelyWaived || Number(fee.pendingAmount || 0) <= 0) {
      return res.status(400).json({ success: false, message: 'This fee invoice is already settled with ₹0 pending balance.' });
    }

    const payAmount = Number(amount);
    if (Number.isNaN(payAmount) || payAmount <= 0) {
      return res.status(400).json({ success: false, message: 'Payment amount must be greater than 0' });
    }

    const currentPending = Number(fee.pendingAmount ?? Math.max(0, Number(fee.totalAmount || 0) - Number(fee.paidAmount || 0)));
    if (payAmount > currentPending) {
      return res.status(400).json({
        success: false,
        message: `Payment amount ₹${payAmount} exceeds pending balance of ₹${currentPending}`
      });
    }

    const cleanedTxnInput = String(rawTransactionId || '').trim();
    if (req.user.role === 'student' && isOnlinePaymentMethod(paymentMethod) && !cleanedTxnInput) {
      return res.status(400).json({
        success: false,
        message: 'Please enter your Online Payment Transaction ID / UTR Number.'
      });
    }
    if (cleanedTxnInput && cleanedTxnInput.length < 4) {
      return res.status(400).json({
        success: false,
        message: 'Transaction ID must be at least 4 characters.'
      });
    }

    const txId = cleanedTxnInput || ('TXN-' + Date.now().toString(36).toUpperCase() + '-' + Math.floor(1000 + Math.random() * 9000));
    const dupTx = await Payment.findOne({ transactionId: txId });
    if (dupTx) {
      return res.status(400).json({
        success: false,
        message: `Transaction ID "${txId}" has already been recorded for another payment.`
      });
    }

    const receiptNo = 'REC-' + new Date().getFullYear() + '-' + Math.floor(100000 + Math.random() * 900000);
    const billNo = fee.billNo || generateBillNo();
    fee.billNo = billNo;
    const now = new Date();

    const payment = await Payment.create({
      student: fee.student._id,
      fee: fee._id,
      amount: payAmount,
      paymentDate: now,
      paymentMethod,
      transactionId: txId,
      receiptNo,
      billNo,
      status: 'Success',
      recordedBy: req.user._id,
      recordedByName: req.user.name || req.user.email,
      recordedByRole: req.user.role,
      notes: notes || (['admin', 'fee_manager'].includes(req.user.role) ? 'Verified counter/fees office payment entry.' : 'Online student portal payment settlement.')
    });

    fee.paidAmount = Number(fee.paidAmount || 0) + payAmount;
    fee.pendingAmount = Math.max(0, Number(fee.totalAmount || 0) - fee.paidAmount);
    fee.status = fee.pendingAmount === 0 ? 'Paid' : 'Partially Paid';
    fee.registerNumber = fee.registerNumber || fee.student?.studentId || '';
    fee.department = fee.department || fee.student?.department?._id || fee.student?.department || undefined;
    fee.paymentHistory = [
      ...(Array.isArray(fee.paymentHistory) ? fee.paymentHistory : []),
      {
        payment: payment._id,
        billNo,
        receiptNo,
        transactionId: txId,
        amount: payAmount,
        paymentMethod,
        paymentDate: now,
        recordedBy: req.user._id,
        notes: payment.notes
      }
    ];
    await fee.save();

    if (fee.student) {
      await Notification.create({
        title: fee.pendingAmount === 0 ? '✅ Fee Paid in Full' : '✅ Partial Fee Payment Recorded',
        message: `Payment of ₹${payAmount.toLocaleString()} for ${fee.title} (${billNo}) recorded successfully. Receipt No: ${receiptNo} | Txn ID: ${txId}. Remaining balance: ₹${fee.pendingAmount.toLocaleString()}.`,
        category: 'fee',
        targetRole: 'student',
        targetRoles: ['student'],
        recipientStudent: fee.student._id,
        recipientUser: fee.student.user,
        status: 'Active',
        priority: 'Normal'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Payment recorded successfully',
      payment,
      fee: normalizeFeeRecord(fee)
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get payment history for a student or fee (strictly role-scoped)
// @route   GET /api/fees/payments
// @access  Private (Admin, HOD, Class Incharge, Student)
exports.getPayments = async (req, res, next) => {
  try {
    const { student, feeId } = req.query;
    const query = {};

    if (req.user.role === 'student') {
      const selfStudent = await Student.findOne({ user: req.user._id });
      if (!selfStudent) return res.status(200).json({ success: true, count: 0, data: [] });
      query.student = selfStudent._id;
    } else if (req.user.role === 'hod') {
      const hodDept = await resolveUserDepartmentId(req.user);
      const deptStudents = await Student.find(hodDept ? { department: hodDept } : {}).select('_id');
      const allowedIds = deptStudents.map((s) => extractId(s._id));
      if (student && !allowedIds.includes(extractId(student))) {
        return res.status(403).json({ success: false, message: 'HOD can only view payments for their department.' });
      }
      query.student = student || { $in: deptStudents.map((s) => s._id) };
    } else if (req.user.role === 'class_incharge') {
      const scope = await resolveInchargeClassScope(req.user);
      const stuQuery = {
        semester: scope.semester,
        section: scope.section
      };
      if (scope.department) stuQuery.department = scope.department;
      const classStudents = await Student.find(stuQuery).select('_id');
      const allowedIds = classStudents.map((s) => extractId(s._id));
      if (student && !allowedIds.includes(extractId(student))) {
        return res.status(403).json({ success: false, message: 'Class Incharge can only view payments for their assigned class.' });
      }
      query.student = student || { $in: classStudents.map((s) => s._id) };
    } else if (req.user.role === 'faculty' || req.user.role === 'placement_officer') {
      return res.status(403).json({ success: false, message: 'Not authorized to access payment records.' });
    } else if (student) {
      query.student = student;
    }

    if (feeId) query.fee = feeId;

    const payments = await Payment.find(query)
      .populate({
        path: 'student',
        select: 'name studentId department year semester section',
        populate: { path: 'department', select: 'name code' }
      })
      .populate('fee', 'title feeCategory totalAmount paidAmount pendingAmount academicYear semester status')
      .sort({ paymentDate: -1 });

    res.status(200).json({
      success: true,
      count: payments.length,
      data: payments
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Download PDF receipt for a payment ID, receiptNo, or fee ID
// @route   GET /api/fees/receipt/:id
// @access  Private (Admin, HOD, Class Incharge, Student)
exports.downloadReceiptPdf = async (req, res, next) => {
  try {
    const idParam = req.params.id;
    let payment = null;

    if (idParam.startsWith('REC-')) {
      payment = await Payment.findOne({ receiptNo: idParam })
        .populate({ path: 'student', populate: { path: 'department', select: 'name code' } })
        .populate('fee');
    } else {
      payment = await Payment.findById(idParam)
        .populate({ path: 'student', populate: { path: 'department', select: 'name code' } })
        .populate('fee');
    }

    let fee = payment?.fee || null;
    if (!payment) {
      fee = await Fee.findById(idParam).populate({
        path: 'student',
        populate: { path: 'department', select: 'name code' }
      });
      if (fee) {
        payment = await Payment.findOne({ fee: fee._id })
          .sort({ paymentDate: -1 })
          .populate({ path: 'student', populate: { path: 'department', select: 'name code' } })
          .populate('fee');
      }
    }

    if (!payment && !fee) {
      return res.status(404).json({ success: false, message: 'Receipt or fee invoice not found.' });
    }

    const stuDoc = payment?.student || fee?.student;
    const stuId = extractId(stuDoc);

    // RBAC Verification
    if (req.user.role === 'student') {
      const selfStudent = await Student.findOne({ user: req.user._id });
      if (!selfStudent || extractId(selfStudent._id) !== stuId) {
        return res.status(403).json({ success: false, message: 'Not authorized to download another student’s fee receipt.' });
      }
    } else if (req.user.role === 'hod') {
      const hodDept = await resolveUserDepartmentId(req.user);
      if (hodDept && extractId(stuDoc?.department) !== hodDept) {
        return res.status(403).json({ success: false, message: 'Not authorized to download receipt outside your department.' });
      }
    } else if (req.user.role === 'class_incharge') {
      const scope = await resolveInchargeClassScope(req.user);
      if (scope.department && extractId(stuDoc?.department) !== scope.department) {
        return res.status(403).json({ success: false, message: 'Not authorized to download receipt outside your assigned class.' });
      }
    } else if (req.user.role !== 'admin' && req.user.role !== 'fee_manager') {
      return res.status(403).json({ success: false, message: 'Not authorized to download fee receipts.' });
    }

    const receiptNo = payment?.receiptNo || `WAIV-${(stuDoc?.studentId || 'STU')}-S${fee?.semester || 5}`;
    const normFee = fee ? normalizeFeeRecord(fee) : null;

    const pdfBuffer = generateFeeReceiptPdf({
      billNo: normFee?.billNo || payment?.billNo || receiptNo,
      receiptNo,
      transactionId: payment?.transactionId || (normFee?.isWaived ? 'GOVT-7.5-WAIVER' : 'UNPAID-INVOICE'),
      paymentDate: payment?.paymentDate || normFee?.updatedAt || new Date(),
      paymentMethod: payment?.paymentMethod || (normFee?.isWaived ? '7.5% Govt Reservation Waiver' : 'Pending Settlement'),
      studentName: stuDoc?.name || 'Student',
      registerNumber: stuDoc?.studentId || normFee?.registerNumber || '-',
      department: stuDoc?.department?.name || normFee?.department?.name || 'Engineering',
      academicYear: normFee?.academicYear || '2025-2026',
      semester: normFee?.semester || stuDoc?.semester || '',
      feeTitle: normFee?.title || 'Academic Fee',
      feeCategory: normFee?.feeCategory || 'Tuition fee',
      originalAmount: normFee?.originalAmount,
      concessionAmount: normFee?.concessionAmount || 0,
      concessionLabel: normFee?.concessionLabel || '',
      totalAmount: normFee?.totalAmount ?? payment?.amount ?? 0,
      paidAmount: normFee?.paidAmount ?? payment?.amount ?? 0,
      thisPaymentAmount: payment?.amount ?? normFee?.paidAmount ?? 0,
      pendingAmount: normFee?.pendingAmount ?? 0,
      status: normFee?.status || (payment ? 'Paid' : 'Pending'),
      isWaived: Boolean(normFee?.isWaived),
      notes: payment?.notes || normFee?.remarks || ''
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="fee_receipt_${receiptNo}.pdf"`);
    return res.status(200).send(pdfBuffer);
  } catch (err) {
    next(err);
  }
};

// @desc    Export fee report as Excel (.xls), CSV, or JSON
// @route   GET /api/fees/export
// @access  Private (Admin, HOD, Class Incharge, Student)
exports.exportFees = async (req, res, next) => {
  try {
    const { format = 'csv' } = req.query;
    const { fees, summary, forbiddenMessage } = await queryScopedFees(req);
    if (forbiddenMessage) {
      return res.status(403).json({ success: false, message: forbiddenMessage });
    }

    const headers = [
      'Bill No',
      'Register No',
      'Student Name',
      'Department',
      'Year',
      'Semester',
      'Academic Year',
      'Fee Category',
      'Fee Title',
      'Original Amount (INR)',
      'Concession (INR)',
      'Total Amount (INR)',
      'Paid Amount (INR)',
      'Pending Amount (INR)',
      'Payment Status',
      'Due Date',
      'Latest Receipt No',
      'Transaction ID'
    ];

    const mapRow = (f) => {
      const latestRec = f.paymentHistory?.[f.paymentHistory.length - 1]?.receiptNo || f.latestReceiptNo || (f.isWaived ? 'GOVT-7.5-WAIVED' : '');
      const latestTx = f.paymentHistory?.[f.paymentHistory.length - 1]?.transactionId || f.latestTransactionId || '';
      const dueStr = f.dueDate ? new Date(f.dueDate).toISOString().split('T')[0] : '';
      return [
        f.billNo || '',
        f.registerNumber || f.student?.studentId || '',
        f.student?.name || '',
        f.department?.name || f.student?.department?.name || '',
        f.year || f.student?.year || '',
        f.semester || '',
        f.academicYear || '2025-2026',
        f.feeCategory || '',
        f.title || '',
        f.originalAmount ?? f.totalAmount ?? 0,
        f.concessionAmount ?? 0,
        f.totalAmount ?? 0,
        f.paidAmount ?? 0,
        f.pendingAmount ?? 0,
        f.isWaived ? 'Paid (7.5% Govt Free)' : (f.status || 'Pending'),
        dueStr,
        latestRec,
        latestTx
      ];
    };

    if (format === 'csv') {
      const rows = fees.map((f) =>
        mapRow(f)
          .map((val) => `"${String(val ?? '').replace(/"/g, '""')}"`)
          .join(',')
      );
      const csvContent = [headers.join(','), ...rows].join('\n');
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="fees_report.csv"');
      return res.status(200).send(csvContent);
    }

    if (format === 'excel' || format === 'xlsx') {
      const escXml = (v) =>
        String(v ?? '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
      const headerXml = `<Row>${headers.map((h) => `<Cell ss:StyleID="Header"><Data ss:Type="String">${escXml(h)}</Data></Cell>`).join('')}</Row>`;
      const dataXml = fees
        .map((f) => {
          const vals = mapRow(f);
          return `<Row>${vals
            .map((val, idx) => {
              const isNum = [3, 4, 8, 9, 10].includes(idx) && val !== '' && !Number.isNaN(Number(val));
              return `<Cell><Data ss:Type="${isNum ? 'Number' : 'String'}">${escXml(val)}</Data></Cell>`;
            })
            .join('')}</Row>`;
        })
        .join('');

      const xml = `<?xml version="1.0"?>\n<?mso-application progid="Excel.Sheet"?>\n<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">\n<Styles><Style ss:ID="Header"><Font ss:Bold="1"/></Style></Styles>\n<Worksheet ss:Name="FeeReport"><Table>${headerXml}${dataXml}</Table></Worksheet>\n</Workbook>`;
      res.setHeader('Content-Type', 'application/vnd.ms-excel');
      res.setHeader('Content-Disposition', 'attachment; filename="fees_report.xls"');
      return res.status(200).send(xml);
    }

    res.status(200).json({
      success: true,
      count: fees.length,
      summary,
      data: fees
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Send fee reminder alert
// @route   POST /api/fees/:id/remind
// @access  Private (Admin, HOD)
exports.sendFeeReminder = async (req, res, next) => {
  try {
    const fee = await Fee.findById(req.params.id).populate('student');
    if (!fee) {
      return res.status(404).json({ success: false, message: 'Fee record not found' });
    }

    if (fee.status === 'Paid' || Number(fee.pendingAmount || 0) === 0) {
      return res.status(400).json({ success: false, message: 'Fee is already paid in full.' });
    }

    fee.lastReminderSentAt = new Date();
    await fee.save({ validateBeforeSave: false });

    if (fee.student) {
      await Notification.create({
        title: '⏰ Urgent: Pending Fee Reminder',
        message: `Gentle reminder: You have a pending fee of ₹${Number(fee.pendingAmount || 0).toLocaleString()} for ${fee.title} due on ${new Date(fee.dueDate).toLocaleDateString()}. Please clear to avoid late penalties.`,
        category: 'fee',
        targetRole: 'student',
        targetRoles: ['student'],
        recipientStudent: fee.student._id,
        recipientUser: fee.student.user,
        status: 'Active',
        priority: 'Urgent'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Reminder notification sent to student successfully'
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Format safe Fees Officer response (never exposes password hash).
 */
function formatFeeOfficer(userDoc) {
  const obj = typeof userDoc.toObject === 'function' ? userDoc.toObject() : { ...userDoc };
  return {
    _id: obj._id,
    loginId: String(obj.username || '').toUpperCase(),
    username: obj.username,
    email: obj.email,
    name: obj.name,
    phone: obj.phone || '',
    designation: obj.designation || 'Fees Management Officer',
    role: obj.role,
    status: obj.status || 'active',
    accountStatus: obj.status === 'active' ? 'Active' : 'Inactive',
    isCustomCredentials: Boolean(obj.isCustomCredentials),
    lastLogin: obj.lastLogin || null,
    createdAt: obj.createdAt || null
  };
}

// @desc    Get all dedicated Fees Management Portal Officer accounts
// @route   GET /api/fees/officers
// @access  Private (Admin)
exports.getFeeOfficers = async (req, res, next) => {
  try {
    const officers = await User.find({ role: 'fee_manager' })
      .select('username email name phone designation role status isCustomCredentials lastLogin createdAt')
      .sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: officers.length,
      data: officers.map(formatFeeOfficer)
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Create a dedicated Fees Management Officer account with unique Login ID
// @route   POST /api/fees/officers
// @access  Private (Admin)
exports.createFeeOfficer = async (req, res, next) => {
  try {
    const { loginId, name, email, phone = '', designation = 'Fees Management Officer', password } = req.body;
    if (!name || !email || !password || String(password).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Name, valid email, and password (minimum 6 characters) are required.'
      });
    }

    const existingOfficers = await User.find({ role: 'fee_manager' }).select('username');
    let nextLoginId = loginId ? String(loginId).trim().toUpperCase() : '';
    if (!nextLoginId) {
      let seq = existingOfficers.length + 1;
      while (existingOfficers.some((o) => String(o.username || '').toUpperCase() === `FEE${String(seq).padStart(3, '0')}`)) {
        seq += 1;
      }
      nextLoginId = `FEE${String(seq).padStart(3, '0')}`;
    }

    const normUsername = nextLoginId.toLowerCase();
    const normEmail = String(email).trim().toLowerCase();

    const dup = await User.findOne({ $or: [{ username: normUsername }, { email: normEmail }] });
    if (dup) {
      return res.status(409).json({
        success: false,
        message: 'A user with that Login ID or Email already exists.'
      });
    }

    const created = await User.create({
      username: normUsername,
      email: normEmail,
      password: String(password),
      name: String(name).trim(),
      phone: String(phone || '').trim(),
      designation: String(designation || 'Fees Management Officer').trim(),
      role: 'fee_manager',
      status: 'active',
      isCustomCredentials: true
    });

    res.status(201).json({
      success: true,
      message: `Fees Officer "${created.name}" created with Login ID ${nextLoginId}.`,
      data: formatFeeOfficer(created)
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update Fees Officer profile, status (Active/Inactive), or securely reset Login ID / password
// @route   PUT /api/fees/officers/:id
// @access  Private (Admin)
exports.updateFeeOfficer = async (req, res, next) => {
  try {
    const user = await User.findOne({ _id: req.params.id, role: 'fee_manager' }).select('+password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'Fees Officer account not found.' });
    }

    const { loginId, name, email, phone, designation, status, accountStatus, newPassword } = req.body;

    if (loginId && String(loginId).trim()) {
      const normUsername = String(loginId).trim().toLowerCase();
      const dupUsername = await User.findOne({ _id: { $ne: user._id }, username: normUsername });
      if (dupUsername) {
        return res.status(409).json({ success: false, message: `Login ID "${loginId}" is already taken.` });
      }
      user.username = normUsername;
    }

    if (email && String(email).trim()) {
      const normEmail = String(email).trim().toLowerCase();
      const dupEmail = await User.findOne({ _id: { $ne: user._id }, email: normEmail });
      if (dupEmail) {
        return res.status(409).json({ success: false, message: `Email "${normEmail}" is already registered.` });
      }
      user.email = normEmail;
    }

    if (name !== undefined && String(name).trim()) user.name = String(name).trim();
    if (phone !== undefined) user.phone = String(phone).trim();
    if (designation !== undefined && String(designation).trim()) user.designation = String(designation).trim();

    if (status) {
      user.status = status === 'inactive' ? 'inactive' : 'active';
    } else if (accountStatus) {
      user.status = accountStatus === 'Inactive' ? 'inactive' : 'active';
    }

    if (newPassword !== undefined && String(newPassword).length > 0) {
      if (String(newPassword).length < 6) {
        return res.status(400).json({ success: false, message: 'New password must be at least 6 characters.' });
      }
      user.password = String(newPassword);
      user.isCustomCredentials = true;
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: `Updated Fees Officer account ${String(user.username || '').toUpperCase()}.`,
      data: formatFeeOfficer(user)
    });
  } catch (err) {
    next(err);
  }
};
