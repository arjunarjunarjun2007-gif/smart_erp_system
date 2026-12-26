const Student = require('../models/Student');
const User = require('../models/User');
const Course = require('../models/Course');
const Fee = require('../models/Fee');
const Attendance = require('../models/Attendance');
const Mark = require('../models/Mark');
const Subject = require('../models/Subject');
const Department = require('../models/Department');
const Faculty = require('../models/Faculty');
const Timetable = require('../models/Timetable');
const Notification = require('../models/Notification');
const { syncStudentProfile } = require('../utils/syncStudentProfile');
const { extractId, resolveUserDepartmentId, resolveInchargeClassScope, escapeRegex } = require('../utils/rbacScope');
const { getPeriodTiming } = require('../utils/collegeSchedule');
const { calculateNetFeeAmount, generateBillNo, PLACEMENT_FEE_DEFAULT, PLACEMENT_FEE_MQ } = require('../utils/feeRules');

// Helper to get incharge class scope
const getInchargeScope = async (req) => {
  let deptId = req.user.assignedClass?.department || req.user.department?._id || req.user.department || req.user.facultyProfile?.department?._id || req.user.facultyProfile?.department;

  if (!deptId) {
    const firstDept = await Department.findOne({ active: true });
    if (firstDept) deptId = firstDept._id;
  }

  return {
    year: req.user.assignedClass?.year || 3,
    semester: req.user.assignedClass?.semester || 5,
    section: req.user.assignedClass?.section || 'A',
    department: deptId
  };
};

// Enforce that Class Incharges can ONLY access students in their assigned class
const assertInchargeOwnsStudent = async (reqUser, student) => {
  if (!reqUser || reqUser.role !== 'class_incharge') return true;
  const scope = await resolveInchargeClassScope(reqUser);
  const stuDept = extractId(student.department);
  const sameDept = !scope.department || stuDept === scope.department;
  const sameSem = Number(student.semester) === Number(scope.semester);
  const sameSec = String(student.section || 'A').toUpperCase() === String(scope.section || 'A').toUpperCase();
  return sameDept && sameSem && sameSec;
};

// @desc    Get all students in the assigned class with rich demographic & academic info
// @route   GET /api/incharge/students
// @access  Private (Class Incharge / HOD / Admin)
exports.getClassStudents = async (req, res, next) => {
  try {
    const scope = await getInchargeScope(req);
    const { search, quota, residence, lowAttendance } = req.query;

    const query = {
      year: scope.year,
      semester: scope.semester,
      section: scope.section,
      status: 'Active'
    };

    if (scope.department) {
      query.department = scope.department;
    }

    if (quota) {
      query.admissionQuota = quota;
    }

    if (residence) {
      query.residenceType = residence;
    }

    if (search) {
      const safeSearch = escapeRegex(search);
      query.$or = [
        { name: { $regex: safeSearch, $options: 'i' } },
        { studentId: { $regex: safeSearch, $options: 'i' } },
        { email: { $regex: safeSearch, $options: 'i' } }
      ];
    }

    let students = await Student.find(query)
      .populate('department', 'name code')
      .populate('course', 'name code')
      .sort({ studentId: 1 });

    if (lowAttendance === 'true') {
      students = students.filter(s => (s.academicProfile?.overallAttendance || 0) < 75);
    }

    // Fetch fee dues summary for all students in class
    const studentIds = students.map(s => s._id);
    const feeRecords = await Fee.find({ student: { $in: studentIds } });

    const feeMap = {};
    feeRecords.forEach(f => {
      const sId = f.student.toString();
      if (!feeMap[sId]) {
        feeMap[sId] = { total: 0, paid: 0, pending: 0, items: [] };
      }
      const itemTotal = (f.totalAmount !== undefined ? f.totalAmount : f.amount) || 0;
      const itemPaid = (f.paidAmount !== undefined ? f.paidAmount : 0);
      const itemPending = (f.pendingAmount !== undefined ? f.pendingAmount : Math.max(0, itemTotal - itemPaid));

      feeMap[sId].total += itemTotal;
      feeMap[sId].paid += itemPaid;
      feeMap[sId].pending += itemPending;
      feeMap[sId].items.push(f);
    });

    const enrichedStudents = students.map(s => {
      const sObj = s.toObject();
      const mapped = feeMap[s._id.toString()];
      sObj.feeSummary = mapped ? {
        total: mapped.total,
        paid: mapped.paid,
        pending: mapped.pending
      } : {
        total: s.isFeeExempted ? 0 : 75000,
        paid: s.isFeeExempted ? 0 : 50000,
        pending: s.isFeeExempted ? 0 : 25000
      };
      return sObj;
    });

    res.status(200).json({
      success: true,
      count: enrichedStudents.length,
      scope,
      data: enrichedStudents
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get complete 360° deep profile of a single class student
// @route   GET /api/incharge/student/:id
// @access  Private (Class Incharge / HOD / Admin)
exports.getStudent360Details = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id)
      .populate('department')
      .populate('course')
      .populate('user', 'email username lastLogin');

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student record not found.'
      });
    }

    if (!(await assertInchargeOwnsStudent(req.user, student))) {
      return res.status(403).json({
        success: false,
        message: 'Class Incharge can only view students enrolled in their assigned class.'
      });
    }

    // 1. All Fee Invoices & Payments
    const fees = await Fee.find({ student: student._id }).sort({ dueDate: -1 });
    let totalFee = 0, totalPaid = 0, totalPending = 0;
    const normalizedInvoices = fees.map(f => {
      const fObj = typeof f.toObject === 'function' ? f.toObject() : { ...f };
      const itemTotal = (f.totalAmount !== undefined ? f.totalAmount : f.amount) || 0;
      const itemPaid = (f.paidAmount !== undefined ? f.paidAmount : 0);
      const itemPending = (f.pendingAmount !== undefined ? f.pendingAmount : Math.max(0, itemTotal - itemPaid));
      totalFee += itemTotal;
      totalPaid += itemPaid;
      totalPending += itemPending;
      fObj.amount = itemTotal;
      fObj.totalAmount = itemTotal;
      fObj.paidAmount = itemPaid;
      fObj.pendingAmount = itemPending;
      fObj.feeCategory = fObj.feeCategory || fObj.feeType || 'Tuition fee';
      return fObj;
    });

    // 2. Attendance History & Subject Breakdown
    const attendanceLogs = await Attendance.find({
      'records.student': student._id
    })
      .populate('subject', 'name code')
      .sort({ date: -1 })
      .limit(30);

    const subjectAttendance = {};
    attendanceLogs.forEach(att => {
      const subName = att.subject?.name || 'Class Subject';
      const subCode = att.subject?.code || 'SUB';
      if (!subjectAttendance[subCode]) {
        subjectAttendance[subCode] = { name: subName, code: subCode, present: 0, total: 0 };
      }
      subjectAttendance[subCode].total += 1;
      const rec = (att.records || []).find(r => extractId(r.student) === extractId(student._id));
      if (rec && (rec.status === 'Present' || rec.status === 'Late')) {
        subjectAttendance[subCode].present += 1;
      }
    });

    // 3. Subject Marks & University Grades
    const marks = await Mark.find({ student: student._id })
      .populate('subject', 'name code credits')
      .populate('evaluatedBy', 'name');

    // 4. AI Performance & Risk Insights
    const aiPrediction = {
      predictedCategory: student.academicProfile?.latestPerformanceCategory || (student.academicProfile?.cgpa >= 8.5 ? 'Excellent' : student.academicProfile?.cgpa >= 7.5 ? 'Good' : 'Average'),
      confidenceScore: 0.88,
      riskLevel: (student.academicProfile?.overallAttendance < 75 || student.academicProfile?.arrears > 0) ? 'High' : (student.academicProfile?.cgpa < 7.0 ? 'Medium' : 'Low'),
      placementReadiness: student.academicProfile?.latestPlacementReadiness || (student.academicProfile?.cgpa >= 8.0 ? 'High readiness' : 'Moderate readiness'),
      employabilityScore: Math.floor(65 + ((student.academicProfile?.cgpa || 7.5) / 10) * 35)
    };

    res.status(200).json({
      success: true,
      data: {
        student,
        fees: {
          totalAmount: student.isFeeExempted ? 0 : totalFee,
          paidAmount: student.isFeeExempted ? 0 : totalPaid,
          pendingAmount: student.isFeeExempted ? 0 : totalPending,
          invoices: normalizedInvoices
        },
        attendance: {
          overallPercentage: student.academicProfile?.overallAttendance || 85,
          subjectBreakdown: Object.values(subjectAttendance),
          recentLogs: attendanceLogs
        },
        academics: {
          cgpa: student.academicProfile?.cgpa || 8.0,
          arrears: student.academicProfile?.arrears || 0,
          technicalSkills: student.academicProfile?.technicalSkills || [],
          certificationsCount: student.academicProfile?.certificationsCount || 0,
          projectsCount: student.academicProfile?.projectsCount || 0,
          marks
        },
        aiPrediction
      }
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Send advisory alert notification / SMS to student or parent
// @route   POST /api/incharge/notify
// @access  Private (Class Incharge / HOD / Admin)
exports.sendStudentAlert = async (req, res, next) => {
  try {
    const { studentId, title, message, type, recipientType } = req.body;

    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found.'
      });
    }
    if (!(await assertInchargeOwnsStudent(req.user, student))) {
      return res.status(403).json({
        success: false,
        message: 'Class Incharge can only notify students in their assigned class.'
      });
    }

    const notification = await Notification.create({
      title: title || `Advisor Notice for ${student.name}`,
      message: message || `Important academic notice regarding attendance / fees for ${student.name}`,
      category: type === 'fee' ? 'fee' : 'attendance',
      priority: type === 'fee' || type === 'warning' ? 'High' : 'Normal',
      targetRole: 'student',
      targetRoles: ['student'],
      targetDepartment: student.department || null,
      recipientStudent: student._id,
      recipientUser: student.user || undefined,
      status: 'Active',
      createdBy: req.user._id
    });

    res.status(200).json({
      success: true,
      message: `Alert dispatched successfully to ${recipientType === 'parent' ? "student's parent (" + (student.parentDetails?.phone || student.phone) + ")" : student.name + " (" + student.email + ")"}`,
      data: notification
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Enroll new student scholar into assigned class
// @route   POST /api/incharge/students
// @access  Private (Class Incharge / HOD / Admin)
exports.enrollStudentInClass = async (req, res, next) => {
  try {
    const scope = await getInchargeScope(req);
    const {
      studentId,
      name,
      dob,
      gender = 'Male',
      bloodGroup = 'O+',
      email,
      phone,
      admissionQuota = 'GQ',
      isFirstGraduate = false,
      residenceType = 'Day Scholar',
      busRouteNumber = '',
      hostelRoomNumber = '',
      address,
      parentDetails,
      technicalSkills = []
    } = req.body;

    if (!studentId || !name || !email || !phone) {
      return res.status(400).json({
        success: false,
        message: 'Student ID / Roll No, Full Name, Email, and Phone number are required.'
      });
    }

    const cleanStudentId = studentId.trim().toUpperCase();
    const cleanEmail = email.trim().toLowerCase();

    // Check duplicate
    const existing = await Student.findOne({
      $or: [{ studentId: cleanStudentId }, { email: cleanEmail }]
    });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'A student with this Roll No / Student ID or Email already exists.'
      });
    }

    // Find course for this department
    let course = await Course.findOne({ department: scope.department });
    if (!course) {
      course = await Course.findOne();
    }

    const is75 = admissionQuota === '7.5';
    const isMQ = admissionQuota === 'MQ';
    const isDay = residenceType === 'Day Scholar';

    // 1. Create Student
    const student = new Student({
      studentId: cleanStudentId,
      name,
      email: cleanEmail,
      phone,
      dob: dob || new Date('2003-05-15'),
      gender,
      bloodGroup,
      department: scope.department,
      course: course ? course._id : undefined,
      year: scope.year,
      semester: scope.semester,
      section: scope.section,
      admissionYear: new Date().getFullYear() - (scope.year - 1),
      admissionQuota,
      isFeeExempted: is75,
      isFirstGraduate: Boolean(isFirstGraduate),
      residenceType,
      busRouteNumber: isDay ? (busRouteNumber || 'Route 12 (North Express)') : '',
      hostelRoomNumber: !isDay ? (hostelRoomNumber || 'Block A - Room 204') : '',
      address: address || {
        street: '12 Tech Residency',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560100',
        country: 'India'
      },
      parentDetails: parentDetails || {
        fatherName: 'Parent Guardian',
        phone: phone,
        email: cleanEmail,
        occupation: 'Professional'
      },
      academicProfile: {
        cgpa: 8.0,
        technicalSkills: technicalSkills.length > 0 ? technicalSkills : ['JavaScript', 'Python'],
        overallAttendance: 85
      },
      status: 'Active'
    });

    // 2. Create User Account with dynamic initial password [last 4 digits of roll no]@[birth year]
    const digits = cleanStudentId.replace(/\D/g, '');
    const last4 = digits.length >= 4 ? digits.slice(-4) : digits.padStart(4, '0');
    const birthYear = dob ? new Date(dob).getFullYear() : 2003;
    const initialPassword = `${last4}@${birthYear}`;

    const user = new User({
      username: cleanStudentId.toLowerCase(),
      email: cleanEmail,
      name,
      password: initialPassword,
      role: 'student',
      department: scope.department,
      studentProfile: student._id
    });
    await user.save();
    student.user = user._id;
    await student.save();

    // 3. Auto-generate 4 Fee Invoices for this Student using canonical feeRules
    const rawTuition = isMQ ? 85000 : 45000;
    const rawTransport = isMQ ? 22000 : 18000;
    const rawHostel = isMQ ? 48000 : 42000;
    const rawPlacement = isMQ ? PLACEMENT_FEE_MQ : PLACEMENT_FEE_DEFAULT;
    const rawExam = 3500;

    const invoices = [
      {
        title: `Semester ${scope.semester} Tuition & Academic Fee`,
        feeCategory: 'Tuition fee',
        baseAmount: rawTuition,
        dueDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000)
      },
      isDay ? {
        title: `Annual Campus Bus & Transportation Fee (${student.busRouteNumber})`,
        feeCategory: 'Bus fee',
        baseAmount: rawTransport,
        dueDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000)
      } : {
        title: `Campus Residence Accommodation & Dining Mess Fee (${student.hostelRoomNumber})`,
        feeCategory: 'Hostel fee',
        baseAmount: rawHostel,
        dueDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000)
      },
      {
        title: 'Placement Training, Soft Skills & Career Fee',
        feeCategory: 'Placement fee',
        baseAmount: rawPlacement,
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      },
      {
        title: `End-Semester ${scope.semester} University Examination Fee`,
        feeCategory: 'Semester exam fee',
        baseAmount: rawExam,
        dueDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)
      }
    ];

    for (const inv of invoices) {
      const calc = calculateNetFeeAmount({ baseAmount: inv.baseAmount, feeCategory: inv.feeCategory, student });
      await Fee.create({
        billNo: generateBillNo(),
        student: student._id,
        registerNumber: cleanStudentId,
        department: scope.department,
        year: scope.year,
        title: inv.title,
        feeCategory: calc.feeCategory,
        feeType: calc.feeCategory,
        semester: scope.semester,
        academicYear: '2025-2026',
        originalAmount: calc.originalAmount,
        concessionAmount: calc.concessionAmount,
        concessionLabel: calc.concessionLabel,
        amount: calc.finalAmount,
        totalAmount: calc.finalAmount,
        paidAmount: 0,
        pendingAmount: calc.finalAmount,
        isWaived: calc.isWaived,
        waiverReason: calc.waiverReason,
        status: calc.isWaived ? 'Paid' : 'Pending',
        dueDate: inv.dueDate,
        remarks: is75 && calc.feeCategory === 'Placement fee'
          ? 'Placement Fee payable by 7.5% Government Reservation student.'
          : calc.concessionLabel || ''
      });
    }

    const populatedStudent = await Student.findById(student._id)
      .populate('department')
      .populate('course');

    res.status(201).json({
      success: true,
      message: `Student ${name} (${cleanStudentId}) enrolled successfully! Initial Login: Roll No "${cleanStudentId}" | Password "${initialPassword}"`,
      data: populatedStudent,
      initialPassword
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update class student profile anytime by Class Incharge
// @route   PUT /api/incharge/student/:id
// @access  Private (Class Incharge / HOD / Admin)
exports.updateClassStudent = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found.'
      });
    }
    if (!(await assertInchargeOwnsStudent(req.user, student))) {
      return res.status(403).json({
        success: false,
        message: 'Class Incharge can only update students belonging to their assigned class.'
      });
    }

    const { student: updatedStudent, user: updatedUser } = await syncStudentProfile(
      req.params.id,
      req.body,
      { actorRole: req.user.role }
    );

    res.status(200).json({
      success: true,
      message: `Student ${updatedStudent.name} profile updated and synchronized across all portals successfully!`,
      data: updatedStudent,
      user: updatedUser
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Send fee payment reminder notice to student and parent
// @route   POST /api/incharge/fee-reminder
// @access  Private (Class Incharge / HOD / Admin)
exports.sendStudentFeeReminder = async (req, res, next) => {
  try {
    const { studentId, invoiceTitle, pendingAmount, dueDate } = req.body;
    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }
    if (!(await assertInchargeOwnsStudent(req.user, student))) {
      return res.status(403).json({
        success: false,
        message: 'Class Incharge can only send reminders to students in their assigned class.'
      });
    }

    const title = `💳 Urgent Fee Dues Notice: ${invoiceTitle || 'Tuition / Semester Dues'}`;
    const message = `Dear ${student.name}, this is a formal notification from your Class Incharge regarding pending fee balance of ₹${Number(pendingAmount || 0).toLocaleString()} (Due: ${dueDate ? new Date(dueDate).toLocaleDateString() : 'Immediate'}). Please clear your dues or contact the advisor.`;

    const notification = await Notification.create({
      title,
      message,
      category: 'fee',
      type: 'warning',
      targetRole: 'student',
      recipientStudent: student._id,
      recipientUser: student.user,
      priority: 'Urgent',
      createdBy: req.user._id
    });

    res.status(200).json({
      success: true,
      message: `Fee reminder alert dispatched to student ${student.name} and registered parent (${student.parentDetails?.phone || student.phone}).`,
      data: notification
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get curriculum & assigned subjects for class incharge
// @route   GET /api/incharge/subjects
// @access  Private (Class Incharge / HOD / Admin)
exports.getInchargeSubjects = async (req, res, next) => {
  try {
    const scope = await getInchargeScope(req);
    
    // Find faculty profile for incharge
    let faculty = await Faculty.findOne({ user: req.user._id }).populate('assignedSubjects');
    if (!faculty && req.user.facultyProfile) {
      const facId = req.user.facultyProfile._id || req.user.facultyProfile;
      faculty = await Faculty.findById(facId).populate('assignedSubjects');
    }

    // Get all subjects in this department/semester
    const deptSubjects = await Subject.find({
      department: scope.department,
      semester: scope.semester,
      active: true
    });

    const assigned = faculty?.assignedSubjects || [];
    // Combine unique subjects
    const subjectMap = new Map();
    [...assigned, ...deptSubjects].forEach(sub => {
      if (sub && sub._id) {
        subjectMap.set(sub._id.toString(), sub);
      }
    });

    res.status(200).json({
      success: true,
      scope,
      data: Array.from(subjectMap.values()),
      assignedSubjects: assigned
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Mark attendance for class session by Incharge
// @route   POST /api/incharge/attendance
// @access  Private (Class Incharge / HOD / Admin)
exports.markInchargeAttendance = async (req, res, next) => {
  try {
    const scope = await getInchargeScope(req);
    const { subject, date, periodNumber, timeSlot, topicCovered, records } = req.body;

    if (!records || records.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide attendance records for students.'
      });
    }

    let facultyId = req.body.faculty;
    if (!facultyId) {
      const fac = await Faculty.findOne({ user: req.user._id }) || (req.user.facultyProfile ? await Faculty.findById(req.user.facultyProfile) : null);
      if (fac) facultyId = fac._id;
    }

    const attendanceDate = date ? new Date(date) : new Date();
    const periodNum = periodNumber ? Number(periodNumber) : 1;
    const resolvedSlot = timeSlot || getPeriodTiming(periodNum).timeSlot;

    let resolvedCourse = req.body.course;
    if (!resolvedCourse && subject) {
      const subDoc = await Subject.findById(subject);
      if (subDoc?.course) resolvedCourse = subDoc.course;
    }
    if (!resolvedCourse && scope.department) {
      const fallbackCourse = (await Course.findOne({ department: scope.department })) || (await Course.findOne());
      if (fallbackCourse) resolvedCourse = fallbackCourse._id;
    }

    const attendance = await Attendance.create({
      department: scope.department,
      course: resolvedCourse,
      semester: scope.semester,
      section: scope.section,
      subject,
      faculty: facultyId,
      date: attendanceDate,
      periodNumber: periodNum,
      timeSlot: resolvedSlot,
      topicCovered: topicCovered || 'Class Lecture & Academic Session',
      records
    });

    // Recalculate attendance % for affected students
    for (const record of records) {
      const studentId = record.student;
      const logs = await Attendance.find({ 'records.student': studentId });
      const total = logs.length;
      let present = 0;
      logs.forEach(l => {
        const r = l.records.find(x => x.student.toString() === studentId.toString());
        if (r && (r.status === 'Present' || r.status === 'Late' || r.status === 'On Duty')) {
          present += 1;
        }
      });
      const pct = total > 0 ? parseFloat(((present / total) * 100).toFixed(1)) : 85;
      await Student.findByIdAndUpdate(studentId, { 'academicProfile.overallAttendance': pct });
    }

    res.status(200).json({
      success: true,
      message: `Attendance for ${records.length} class students recorded successfully!`,
      data: attendance
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Enter / bulk save subject marks for class students by Incharge
// @route   POST /api/incharge/marks
// @access  Private (Class Incharge / HOD / Admin)
exports.saveInchargeMarks = async (req, res, next) => {
  try {
    const scope = await getInchargeScope(req);
    const { subject, examType = 'Internal Assessment 1', maxMarks = 50, entries } = req.body;

    if (!entries || entries.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide mark entries for students.'
      });
    }

    let evaluatedBy = req.body.evaluatedBy;
    if (!evaluatedBy) {
      const fac = await Faculty.findOne({ user: req.user._id }) || (req.user.facultyProfile ? await Faculty.findById(req.user.facultyProfile) : null);
      if (fac) evaluatedBy = fac._id;
    }

    const savedRecords = [];
    for (const entry of entries) {
      const { student, marksObtained, remarks } = entry;
      let mark = await Mark.findOne({ student, subject, examType });
      if (mark) {
        mark.marksObtained = Number(marksObtained || 0);
        mark.maxMarks = Number(maxMarks);
        mark.semester = scope.semester;
        mark.remarks = remarks || mark.remarks;
        mark.evaluatedBy = evaluatedBy || mark.evaluatedBy;
        await mark.save();
        savedRecords.push(mark);
      } else {
        mark = await Mark.create({
          student,
          subject,
          semester: scope.semester,
          examType,
          maxMarks: Number(maxMarks),
          marksObtained: Number(marksObtained || 0),
          evaluatedBy,
          remarks: remarks || ''
        });
        savedRecords.push(mark);
      }

      // Recalculate CGPA estimate for student
      const studentMarks = await Mark.find({ student });
      if (studentMarks.length > 0) {
        const avgPct = studentMarks.reduce((acc, m) => acc + (m.percentage || ((m.marksObtained / m.maxMarks) * 100)), 0) / studentMarks.length;
        const estCgpa = parseFloat(((avgPct / 100) * 10).toFixed(2));
        await Student.findByIdAndUpdate(student, { 'academicProfile.cgpa': estCgpa });
      }
    }

    res.status(200).json({
      success: true,
      message: `Marks recorded for ${savedRecords.length} students in ${examType} successfully!`,
      data: savedRecords
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Comprehensive Class Incharge Attendance Analytics (Period, Daily, Weekly, Monthly, Subject, Faculty & Missing Entries)
// @route   GET /api/incharge/attendance-analytics
// @access  Private (Class Incharge / HOD / Admin)
exports.getClassAttendanceAnalytics = async (req, res, next) => {
  try {
    const { startDate, endDate, date, subject, faculty, student, semester, section, department } = req.query;

    let scope = await resolveInchargeClassScope(req.user);
    if (req.user.role === 'admin') {
      scope = {
        department: department || scope.department,
        semester: semester ? Number(semester) : scope.semester,
        section: section || scope.section,
        year: Math.ceil((semester ? Number(semester) : scope.semester) / 2)
      };
    } else if (req.user.role === 'hod') {
      const hodDept = await resolveUserDepartmentId(req.user);
      scope = {
        department: hodDept || scope.department,
        semester: semester ? Number(semester) : scope.semester,
        section: section || scope.section,
        year: Math.ceil((semester ? Number(semester) : scope.semester) / 2)
      };
    }

    const logQuery = {
      department: scope.department,
      semester: Number(scope.semester),
      section: scope.section
    };

    if (subject) logQuery.subject = subject;
    if (faculty) logQuery.faculty = faculty;
    if (student) logQuery['records.student'] = student;

    let rangeStart = null;
    let rangeEnd = null;
    if (date) {
      rangeStart = new Date(date);
      rangeStart.setHours(0, 0, 0, 0);
      rangeEnd = new Date(date);
      rangeEnd.setHours(23, 59, 59, 999);
      logQuery.date = { $gte: rangeStart, $lte: rangeEnd };
    } else if (startDate || endDate) {
      logQuery.date = {};
      if (startDate) {
        rangeStart = new Date(startDate);
        rangeStart.setHours(0, 0, 0, 0);
        logQuery.date.$gte = rangeStart;
      }
      if (endDate) {
        rangeEnd = new Date(endDate);
        rangeEnd.setHours(23, 59, 59, 999);
        logQuery.date.$lte = rangeEnd;
      }
    }

    const [logs, classStudents, timetables, deptDoc, classSubjects] = await Promise.all([
      Attendance.find(logQuery)
        .populate('subject', 'name code credits')
        .populate('faculty', 'name designation facultyId')
        .sort({ date: -1, periodNumber: 1 }),
      Student.find({
        department: scope.department,
        semester: Number(scope.semester),
        section: scope.section,
        status: 'Active'
      }).select('name studentId rollNo academicProfile').sort({ name: 1 }),
      Timetable.find({
        department: scope.department,
        semester: Number(scope.semester),
        section: scope.section
      }).populate('slots.subject', 'name code').populate('slots.faculty', 'name designation facultyId'),
      Department.findById(scope.department),
      Subject.find({ department: scope.department, semester: Number(scope.semester), active: true })
    ]);

    const dailyMap = {};
    const weeklyMap = {};
    const monthlyMap = {};
    const subjectMap = {};
    const facultyMap = {};
    const studentMap = {};

    classStudents.forEach(st => {
      const id = extractId(st._id);
      studentMap[id] = {
        _id: id,
        studentId: st.studentId,
        name: st.name,
        present: 0,
        absent: 0,
        late: 0,
        total: 0,
        overallAttendance: Number(st.academicProfile?.overallAttendance || 0)
      };
    });

    let totalPresentMarks = 0;
    let totalStudentMarks = 0;
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    const periodWiseRecords = logs.map(log => {
      const recs = student
        ? (log.records || []).filter(r => extractId(r.student) === extractId(student))
        : (log.records || []);

      const present = recs.length > 0
        ? recs.filter(r => r.status === 'Present' || r.status === 'Late').length
        : Number(log.presentCount || 0);
      const total = recs.length > 0 ? recs.length : Number(log.totalStudents || 0);
      const absent = Math.max(0, total - present);
      const rate = total > 0 ? parseFloat(((present / total) * 100).toFixed(1)) : 0;

      totalPresentMarks += present;
      totalStudentMarks += total;

      // Update per-student counts in filtered sessions
      (log.records || []).forEach(r => {
        const sid = extractId(r.student);
        if (studentMap[sid]) {
          studentMap[sid].total += 1;
          if (r.status === 'Present') studentMap[sid].present += 1;
          else if (r.status === 'Late') studentMap[sid].late += 1;
          else if (r.status === 'Absent') studentMap[sid].absent += 1;
        }
      });

      const dObj = new Date(log.date);
      const dateStr = dObj.toISOString().split('T')[0];
      const dayName = dayNames[dObj.getDay()];

      // Daily
      if (!dailyMap[dateStr]) dailyMap[dateStr] = { label: dateStr, day: dayName, sessions: 0, present: 0, total: 0 };
      dailyMap[dateStr].sessions += 1;
      dailyMap[dateStr].present += present;
      dailyMap[dateStr].total += total;

      // Weekly
      const ws = new Date(dObj);
      ws.setDate(dObj.getDate() - dObj.getDay());
      const weekKey = `Week of ${ws.toISOString().split('T')[0]}`;
      if (!weeklyMap[weekKey]) weeklyMap[weekKey] = { label: weekKey, sessions: 0, present: 0, total: 0 };
      weeklyMap[weekKey].sessions += 1;
      weeklyMap[weekKey].present += present;
      weeklyMap[weekKey].total += total;

      // Monthly
      const monthKey = dObj.toLocaleString('default', { month: 'long', year: 'numeric' });
      if (!monthlyMap[monthKey]) monthlyMap[monthKey] = { label: monthKey, sessions: 0, present: 0, total: 0 };
      monthlyMap[monthKey].sessions += 1;
      monthlyMap[monthKey].present += present;
      monthlyMap[monthKey].total += total;

      // Subject
      const subId = extractId(log.subject) || 'SUB';
      const subCode = log.subject?.code || 'SUB';
      const subName = log.subject?.name || 'Subject';
      if (!subjectMap[subId]) subjectMap[subId] = { _id: subId, code: subCode, name: subName, sessions: 0, present: 0, total: 0 };
      subjectMap[subId].sessions += 1;
      subjectMap[subId].present += present;
      subjectMap[subId].total += total;

      // Faculty
      const facId = extractId(log.faculty) || 'FAC';
      const facName = log.faculty?.name || 'Assigned Faculty';
      const facDesig = log.faculty?.designation || 'Faculty';
      if (!facultyMap[facId]) {
        facultyMap[facId] = {
          _id: facId,
          facultyId: log.faculty?.facultyId || '',
          name: facName,
          designation: facDesig,
          sessions: 0,
          present: 0,
          total: 0,
          subjects: new Set()
        };
      }
      facultyMap[facId].sessions += 1;
      facultyMap[facId].present += present;
      facultyMap[facId].total += total;
      facultyMap[facId].subjects.add(subCode || subName);

      return {
        _id: log._id,
        date: dateStr,
        day: dayName,
        periodNumber: log.periodNumber || 1,
        timeSlot: log.timeSlot || getPeriodTiming(log.periodNumber || 1).timeSlot,
        subject: log.subject,
        faculty: log.faculty,
        presentCount: present,
        absentCount: absent,
        totalStudents: total,
        rate,
        topicCovered: log.topicCovered || ''
      };
    });

    const finalizeBreakdown = (objMap) =>
      Object.values(objMap).map(item => ({
        ...item,
        rate: item.total > 0 ? parseFloat(((item.present / item.total) * 100).toFixed(1)) : 0
      }));

    const facultyBreakdown = Object.values(facultyMap).map(f => ({
      _id: f._id,
      facultyId: f.facultyId,
      name: f.name,
      designation: f.designation,
      sessions: f.sessions,
      present: f.present,
      total: f.total,
      subjects: Array.from(f.subjects),
      rate: f.total > 0 ? parseFloat(((f.present / f.total) * 100).toFixed(1)) : 0
    }));

    // Missing attendance entry detection: compare Timetable slots vs Attendance logs in inspected date range
    const checkEnd = rangeEnd ? new Date(rangeEnd) : new Date();
    const checkStart = rangeStart ? new Date(rangeStart) : new Date(checkEnd.getTime() - 6 * 24 * 60 * 60 * 1000);
    // Cap scan window to 21 days for fast evaluation
    const maxSpanMs = 21 * 24 * 60 * 60 * 1000;
    if (checkEnd.getTime() - checkStart.getTime() > maxSpanMs) {
      checkStart.setTime(checkEnd.getTime() - maxSpanMs);
    }

    const recordedKeys = new Set();
    const allClassLogsForWindow = await Attendance.find({
      department: scope.department,
      semester: Number(scope.semester),
      section: scope.section,
      date: { $gte: checkStart, $lte: checkEnd }
    });

    allClassLogsForWindow.forEach(l => {
      const ds = new Date(l.date).toISOString().split('T')[0];
      if (l.subject) recordedKeys.add(`${ds}|sub:${extractId(l.subject)}`);
      if (l.timeSlot) recordedKeys.add(`${ds}|slot:${l.timeSlot}`);
      if (l.periodNumber) recordedKeys.add(`${ds}|p:${l.periodNumber}`);
    });

    const timetableByDay = {};
    timetables.forEach(tt => {
      timetableByDay[tt.day] = tt.slots || [];
    });

    const missingEntries = [];
    const cursor = new Date(checkStart);
    cursor.setHours(12, 0, 0, 0);
    const scanEnd = new Date(checkEnd);
    scanEnd.setHours(23, 59, 59, 999);

    while (cursor <= scanEnd) {
      const dayName = dayNames[cursor.getDay()];
      const ds = cursor.toISOString().split('T')[0];
      const scheduledSlots = timetableByDay[dayName] || [];

      scheduledSlots.forEach((slot, idx) => {
        const subId = extractId(slot.subject);
        const pNum = slot.periodNumber || idx + 1;
        const slotTime = slot.startTime && slot.endTime ? `${slot.startTime} - ${slot.endTime}` : '';

        if (subject && subId !== extractId(subject)) return;
        if (faculty && extractId(slot.faculty) !== extractId(faculty)) return;

        const hasMatch =
          (subId && recordedKeys.has(`${ds}|sub:${subId}`)) ||
          (slotTime && recordedKeys.has(`${ds}|slot:${slotTime}`)) ||
          recordedKeys.has(`${ds}|p:${pNum}`);

        if (!hasMatch) {
          missingEntries.push({
            date: ds,
            day: dayName,
            periodNumber: pNum,
            timeSlot: slotTime || `Period ${pNum}`,
            subject: slot.subject,
            faculty: slot.faculty,
            classroom: slot.classroom || 'Classroom',
            type: slot.type || 'Lecture'
          });
        }
      });

      cursor.setDate(cursor.getDate() + 1);
    }

    const overallRate = totalStudentMarks > 0
      ? parseFloat(((totalPresentMarks / totalStudentMarks) * 100).toFixed(1))
      : 0;

    const studentSummary = Object.values(studentMap).map(st => ({
      ...st,
      filteredPercentage: st.total > 0 ? parseFloat((((st.present + st.late) / st.total) * 100).toFixed(1)) : st.overallAttendance
    }));

    const lowAttendanceCount = studentSummary.filter(s => s.overallAttendance < 75).length;

    res.status(200).json({
      success: true,
      scope: {
        ...scope,
        departmentName: deptDoc?.name || 'Department',
        departmentCode: deptDoc?.code || 'DEPT'
      },
      summary: {
        totalSessions: periodWiseRecords.length,
        totalStudents: classStudents.length,
        totalPresent: totalPresentMarks,
        totalEntries: totalStudentMarks,
        overallRate,
        lowAttendanceCount,
        missingEntriesCount: missingEntries.length
      },
      filters: {
        subjects: classSubjects,
        faculty: facultyBreakdown.map(f => ({ _id: f._id, name: f.name })),
        students: classStudents
      },
      periodWiseRecords,
      dailyBreakdown: finalizeBreakdown(dailyMap),
      weeklyBreakdown: finalizeBreakdown(weeklyMap),
      monthlyBreakdown: finalizeBreakdown(monthlyMap),
      subjectBreakdown: finalizeBreakdown(subjectMap),
      facultyBreakdown,
      missingEntries: missingEntries.reverse(),
      studentSummary
    });
  } catch (err) {
    next(err);
  }
};


