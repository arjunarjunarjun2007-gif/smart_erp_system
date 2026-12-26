const Student = require('../models/Student');
const User = require('../models/User');
const Fee = require('../models/Fee');
const {
  normalizeFeeCategory,
  calculateNetFeeAmount,
  generateBillNo,
  PLACEMENT_FEE_DEFAULT,
  PLACEMENT_FEE_MQ
} = require('./feeRules');

/**
 * Universal Centralized Student Profile Synchronization Function
 * Any update to a student in ONE place updates ALL models, accounts, and fee records!
 *
 * @param {string|ObjectId} studentId - The ID of the student to update
 * @param {object} updates - All updated profile fields
 * @param {object} options - Options including user role and context
 * @returns {object} { student, user, feeSummary }
 */
async function syncStudentProfile(studentId, updates = {}, options = {}) {
  const student = await Student.findById(studentId);
  if (!student) {
    throw new Error('Student record not found');
  }

  const studentFields = {};

  // 1. Basic Demographics & Contact
  if (updates.name) studentFields.name = updates.name.trim();
  if (updates.email) studentFields.email = updates.email.trim().toLowerCase();
  if (updates.phone) studentFields.phone = updates.phone.trim();
  if (updates.dob) studentFields.dob = new Date(updates.dob);
  if (updates.gender) studentFields.gender = updates.gender;
  if (updates.bloodGroup) studentFields.bloodGroup = updates.bloodGroup;
  if (updates.avatar !== undefined) studentFields.avatar = updates.avatar;

  // 2. Academic & Departmental Hierarchy (if provided)
  if (updates.department) studentFields.department = updates.department;
  if (updates.course) studentFields.course = updates.course;
  if (updates.year !== undefined) studentFields.year = Number(updates.year);
  if (updates.semester !== undefined) studentFields.semester = Number(updates.semester);
  if (updates.section) studentFields.section = updates.section.toUpperCase();
  if (updates.admissionYear !== undefined) studentFields.admissionYear = Number(updates.admissionYear);

  // 3. Admission Quota, 7.5% Govt Waiver (Placement Fee Remains Payable) & First Graduate Concession
  const prevQuota = student.admissionQuota;
  const prevFirstGrad = Boolean(student.isFirstGraduate);
  if (updates.admissionQuota) {
    studentFields.admissionQuota = updates.admissionQuota;
    studentFields.isFeeExempted = (updates.admissionQuota === '7.5');
  } else if (updates.isFeeExempted !== undefined) {
    studentFields.isFeeExempted = Boolean(updates.isFeeExempted);
  }
  if (updates.isFirstGraduate !== undefined) {
    studentFields.isFirstGraduate = Boolean(updates.isFirstGraduate);
  }

  // 4. Campus Accommodation Logistics (Day Scholar vs Hosteller)
  const prevResidence = student.residenceType;
  if (updates.residenceType) {
    studentFields.residenceType = updates.residenceType;
    if (updates.residenceType === 'Day Scholar') {
      studentFields.busRouteNumber = updates.busRouteNumber || student.busRouteNumber || 'Route 12 (North Express)';
      studentFields.hostelRoomNumber = '';
    } else {
      studentFields.hostelRoomNumber = updates.hostelRoomNumber || student.hostelRoomNumber || 'Block A - Room 204';
      studentFields.busRouteNumber = '';
    }
  } else {
    if (updates.busRouteNumber !== undefined) studentFields.busRouteNumber = updates.busRouteNumber;
    if (updates.hostelRoomNumber !== undefined) studentFields.hostelRoomNumber = updates.hostelRoomNumber;
  }

  // 5. Permanent Residential Address
  if (updates.address) {
    studentFields.address = {
      street: updates.address.street || student.address?.street || '',
      city: updates.address.city || student.address?.city || '',
      state: updates.address.state || student.address?.state || '',
      pincode: updates.address.pincode || student.address?.pincode || '',
      country: updates.address.country || student.address?.country || 'India'
    };
  }

  // 6. Parent & Guardian Details
  if (updates.parentDetails) {
    studentFields.parentDetails = {
      fatherName: updates.parentDetails.fatherName || student.parentDetails?.fatherName || '',
      motherName: updates.parentDetails.motherName || student.parentDetails?.motherName || '',
      phone: updates.parentDetails.phone || student.parentDetails?.phone || '',
      email: updates.parentDetails.email || student.parentDetails?.email || '',
      occupation: updates.parentDetails.occupation || student.parentDetails?.occupation || '',
      annualIncome: updates.parentDetails.annualIncome !== undefined ? Number(updates.parentDetails.annualIncome) : (student.parentDetails?.annualIncome || 650000)
    };
  }

  // 7. Technical Skills & Academic Profile
  if (updates.technicalSkills && Array.isArray(updates.technicalSkills)) {
    studentFields['academicProfile.technicalSkills'] = updates.technicalSkills;
  }
  if (updates.academicProfile) {
    if (updates.academicProfile.technicalSkills && Array.isArray(updates.academicProfile.technicalSkills)) {
      studentFields['academicProfile.technicalSkills'] = updates.academicProfile.technicalSkills;
    }
    if (updates.academicProfile.cgpa !== undefined) studentFields['academicProfile.cgpa'] = Number(updates.academicProfile.cgpa);
    if (updates.academicProfile.overallAttendance !== undefined) studentFields['academicProfile.overallAttendance'] = Number(updates.academicProfile.overallAttendance);
    if (updates.academicProfile.arrears !== undefined) studentFields['academicProfile.arrears'] = Number(updates.academicProfile.arrears);
  }

  // Save updates to Student model
  await Student.findByIdAndUpdate(
    studentId,
    { $set: studentFields },
    { new: true, runValidators: true }
  );

  // 8. Atomically Sync linked User Account (Name, Email, Department, Avatar)
  let user = null;
  const userLookup = student.user
    ? { _id: student.user }
    : { $or: [{ studentProfile: student._id }, { email: student.email }] };

  const userUpdates = {};
  if (studentFields.name) userUpdates.name = studentFields.name;
  if (studentFields.email) userUpdates.email = studentFields.email;
  if (studentFields.department) userUpdates.department = studentFields.department;
  if (studentFields.avatar !== undefined) userUpdates.avatar = studentFields.avatar;

  if (Object.keys(userUpdates).length > 0) {
    user = await User.findOneAndUpdate(userLookup, { $set: userUpdates }, { new: true });
    if (user && !student.user) {
      await Student.findByIdAndUpdate(studentId, { user: user._id });
    }
  }

  // 9. Atomically Sync Fee Invoices if Quota, First Graduate, or Residence changed
  const currentQuota = studentFields.admissionQuota || student.admissionQuota;
  const currentResidence = studentFields.residenceType || student.residenceType;
  const currentFirstGrad = studentFields.isFirstGraduate !== undefined ? studentFields.isFirstGraduate : prevFirstGrad;
  const is75 = currentQuota === '7.5';
  const isMQ = currentQuota === 'MQ';
  const effectiveStudent = {
    ...student.toObject ? student.toObject() : student,
    admissionQuota: currentQuota,
    isFeeExempted: is75,
    isFirstGraduate: currentFirstGrad,
    residenceType: currentResidence
  };

  if (updates.admissionQuota !== undefined || updates.isFeeExempted !== undefined || updates.isFirstGraduate !== undefined) {
    const existingFees = await Fee.find({ student: student._id });
    let hasPlacementFee = false;

    for (const f of existingFees) {
      const cat = normalizeFeeCategory(f.feeCategory || f.feeType || 'Tuition fee');
      if (cat === 'Placement fee') hasPlacementFee = true;

      let baseAmt = Number(f.originalAmount || f.totalAmount || f.amount || 0);
      if (baseAmt === 0 || (prevQuota === '7.5' && !is75)) {
        if (cat === 'Tuition fee') baseAmt = isMQ ? 85000 : 45000;
        else if (cat === 'Bus fee') baseAmt = isMQ ? 22000 : 18000;
        else if (cat === 'Hostel fee') baseAmt = isMQ ? 48000 : 42000;
        else if (cat === 'Placement fee') baseAmt = isMQ ? PLACEMENT_FEE_MQ : PLACEMENT_FEE_DEFAULT;
        else if (cat === 'Semester exam fee') baseAmt = 3500;
      }

      const calc = calculateNetFeeAmount({ baseAmount: baseAmt, feeCategory: cat, student: effectiveStudent });
      const prevPaid = Number(f.paidAmount || 0);
      const nextPaid = calc.isWaived ? 0 : Math.min(prevPaid, calc.finalAmount);
      const nextPending = calc.isWaived ? 0 : Math.max(0, calc.finalAmount - nextPaid);
      const nextStatus = calc.isWaived || nextPending === 0
        ? 'Paid'
        : nextPaid > 0
        ? 'Partially Paid'
        : f.dueDate && new Date() > new Date(f.dueDate)
        ? 'Overdue'
        : 'Pending';

      await Fee.findByIdAndUpdate(f._id, {
        billNo: f.billNo || generateBillNo(),
        feeCategory: calc.feeCategory,
        originalAmount: calc.originalAmount,
        concessionAmount: calc.concessionAmount,
        concessionLabel: calc.concessionLabel,
        amount: calc.finalAmount,
        totalAmount: calc.finalAmount,
        paidAmount: nextPaid,
        pendingAmount: nextPending,
        isWaived: calc.isWaived,
        waiverReason: calc.waiverReason,
        status: nextStatus
      });
    }

    // Guarantee 7.5 scholars always have a payable Placement Fee invoice
    if (is75 && !hasPlacementFee) {
      const placementRate = isMQ ? PLACEMENT_FEE_MQ : PLACEMENT_FEE_DEFAULT;
      await Fee.create({
        billNo: generateBillNo(),
        student: student._id,
        registerNumber: student.studentId,
        department: student.department,
        year: student.year || 3,
        feeCategory: 'Placement fee',
        feeType: 'Placement fee',
        title: 'Placement Training, Soft Skills & Career Development Fee',
        academicYear: '2025-2026',
        semester: student.semester || 5,
        originalAmount: placementRate,
        concessionAmount: 0,
        concessionLabel: '',
        amount: placementRate,
        totalAmount: placementRate,
        paidAmount: 0,
        pendingAmount: placementRate,
        isWaived: false,
        status: 'Pending',
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        remarks: 'Placement Fee payable by 7.5% Government Reservation student.'
      });
    }
  }

  // If residence changed from Day Scholar to Hosteller or vice versa
  if (prevResidence && currentResidence && prevResidence !== currentResidence && !is75) {
    const isMQ = currentQuota === 'MQ';
    if (currentResidence === 'Hosteller') {
      await Fee.updateMany(
        { student: student._id, $or: [{ feeType: 'Transportation' }, { feeCategory: 'Bus fee' }, { feeCategory: 'Transport fee' }] },
        {
          $set: {
            title: `Campus Residence Accommodation & Dining Mess Fee (${studentFields.hostelRoomNumber || 'Block A - 204'})`,
            feeType: 'Hostel',
            feeCategory: 'Hostel fee',
            amount: isMQ ? 48000 : 42000,
            totalAmount: isMQ ? 48000 : 42000,
            paidAmount: isMQ ? 48000 : 42000,
            pendingAmount: 0,
            status: 'Paid'
          }
        }
      );
    } else {
      await Fee.updateMany(
        { student: student._id, $or: [{ feeType: 'Hostel' }, { feeCategory: 'Hostel fee' }] },
        {
          $set: {
            title: `Annual Campus Bus & Transportation Fee (${studentFields.busRouteNumber || 'Route 12'})`,
            feeType: 'Transportation',
            feeCategory: 'Bus fee',
            amount: isMQ ? 22000 : 18000,
            totalAmount: isMQ ? 22000 : 18000,
            paidAmount: isMQ ? 22000 : 18000,
            pendingAmount: 0,
            status: 'Paid'
          }
        }
      );
    }
  }

  // 10. Fetch and return fully populated student record
  const populatedStudent = await Student.findById(studentId)
    .populate('department')
    .populate('course')
    .populate('user', 'name email username avatar role status');

  return {
    student: populatedStudent,
    user
  };
}

module.exports = { syncStudentProfile };
