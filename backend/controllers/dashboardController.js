const Student = require('../models/Student');
const Faculty = require('../models/Faculty');
const Department = require('../models/Department');
const Subject = require('../models/Subject');
const Attendance = require('../models/Attendance');
const Fee = require('../models/Fee');
const Payment = require('../models/Payment');
const PlacementDrive = require('../models/PlacementDrive');
const Application = require('../models/Application');
const Mark = require('../models/Mark');
const Notification = require('../models/Notification');
const Timetable = require('../models/Timetable');
const LeaveRequest = require('../models/LeaveRequest');
const { extractId, resolveUserDepartmentId, resolveInchargeClassScope } = require('../utils/rbacScope');

function computeAttPresentTotal(log) {
  const recs = log.records || [];
  const total = recs.length > 0 ? recs.length : (log.totalStudents || 0);
  const present = recs.length > 0
    ? recs.filter(r => r.status === 'Present' || r.status === 'Late').length
    : (log.presentCount || 0);
  return { present, total };
}

// @desc    Get Admin Dashboard Analytics
// @route   GET /api/dashboard/admin
// @access  Private (Admin)
exports.getAdminDashboard = async (req, res, next) => {
  try {
    const [
      allStudents,
      totalFaculty,
      departments,
      totalSubjects,
      allFees,
      allAttendance,
      totalDrives,
      selectedApplications,
      topPackages,
      recentAnnouncements
    ] = await Promise.all([
      Student.find({ status: 'Active' }).populate('department', 'name code').lean(),
      Faculty.countDocuments({ active: true }),
      Department.find({ active: true }).lean(),
      Subject.countDocuments({ active: true }),
      Fee.find().lean(),
      Attendance.find().lean(),
      PlacementDrive.countDocuments(),
      Application.countDocuments({ status: 'Selected' }),
      PlacementDrive.find().populate('company', 'name logo').sort({ salaryPackage: -1 }).limit(4),
      Notification.find().sort({ createdAt: -1 }).limit(5)
    ]);

    const totalStudents = allStudents.length;
    const totalDepartments = departments.length;

    // Fee statistics
    let totalRevenue = 0;
    let totalPaid = 0;
    let totalPending = 0;
    const feeCatMap = {};
    const feeStudentStatus = new Map();
    allFees.forEach(f => {
      const t = Number(f.totalAmount ?? f.amount ?? 0);
      const p = Number(f.paidAmount || 0);
      const pend = f.pendingAmount !== undefined ? Number(f.pendingAmount) : Math.max(0, t - p);
      totalRevenue += t;
      totalPaid += p;
      totalPending += pend;
      const sId = extractId(f.student);
      if (sId) {
        const entry = feeStudentStatus.get(sId) || { hasPending: false, hasFee: false };
        entry.hasFee = true;
        if (pend > 0 && !f.isWaived) entry.hasPending = true;
        feeStudentStatus.set(sId, entry);
      }
      const cat = f.feeCategory || f.feeType || 'Other fees';
      if (!feeCatMap[cat]) feeCatMap[cat] = { _id: cat, total: 0, paid: 0, pending: 0 };
      feeCatMap[cat].total += t;
      feeCatMap[cat].paid += p;
      feeCatMap[cat].pending += pend;
    });
    let paidStudentsCount = 0;
    let unpaidStudentsCount = 0;
    for (const v of feeStudentStatus.values()) {
      if (v.hasPending) unpaidStudentsCount += 1;
      else if (v.hasFee) paidStudentsCount += 1;
    }

    // Today's attendance & last 7 days trend
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    let todayPresent = 0;
    let todayTotal = 0;
    const trendMap = {};

    allAttendance.forEach(log => {
      const logDate = new Date(log.date);
      const { present, total } = computeAttPresentTotal(log);

      if (logDate >= today && logDate < tomorrow) {
        todayPresent += present;
        todayTotal += total;
      }

      if (logDate >= sevenDaysAgo) {
        const key = logDate.toISOString().split('T')[0];
        if (!trendMap[key]) trendMap[key] = { _id: key, present: 0, total: 0 };
        trendMap[key].present += present;
        trendMap[key].total += total;
      }
    });

    // Fallback to overall avg if today has no sessions logged yet
    let todayAttendancePct = todayTotal > 0 ? ((todayPresent / todayTotal) * 100).toFixed(1) : null;
    if (todayAttendancePct === null) {
      let overallPres = 0;
      let overallTot = 0;
      allAttendance.slice(0, 30).forEach(log => {
        const { present, total } = computeAttPresentTotal(log);
        overallPres += present;
        overallTot += total;
      });
      todayAttendancePct = overallTot > 0 ? ((overallPres / overallTot) * 100).toFixed(1) : '88.5';
    }

    const attendanceTrends = Object.values(trendMap).sort((a, b) => a._id.localeCompare(b._id));

    // Student performance breakdown (CGPA distribution matching PerformanceDistributionChart labels)
    const rangeCounts = [0, 0, 0, 0]; // [<6.0, 6.0-7.5, 7.5-9.0, >=9.0]
    const deptDistMap = {};
    departments.forEach(d => {
      deptDistMap[extractId(d._id)] = { _id: d._id, name: d.name, code: d.code, count: 0, cgpaSum: 0 };
    });

    let lowAttendanceCount = 0;
    allStudents.forEach(s => {
      const cgpa = Number(s.academicProfile?.cgpa || 0);
      if (cgpa < 6.0) rangeCounts[0]++;
      else if (cgpa < 7.5) rangeCounts[1]++;
      else if (cgpa < 9.0) rangeCounts[2]++;
      else rangeCounts[3]++;

      if (Number(s.academicProfile?.overallAttendance ?? 100) < 75) {
        lowAttendanceCount++;
      }

      const dId = extractId(s.department);
      if (dId && deptDistMap[dId]) {
        deptDistMap[dId].count += 1;
        deptDistMap[dId].cgpaSum += cgpa;
      }
    });

    const performanceRanges = [
      { _id: '<6.0', count: rangeCounts[0] },
      { _id: '6.0-7.5', count: rangeCounts[1] },
      { _id: '7.5-9.0', count: rangeCounts[2] },
      { _id: '>=9.0', count: rangeCounts[3] }
    ];

    const deptDistribution = Object.values(deptDistMap).map(d => ({
      _id: d._id,
      name: d.name,
      code: d.code,
      count: d.count,
      avgCgpa: d.count > 0 ? Number((d.cgpaSum / d.count).toFixed(2)) : 0
    }));

    res.status(200).json({
      success: true,
      stats: {
        totalStudents,
        totalFaculty,
        totalDepartments,
        totalSubjects,
        todayAttendancePct: Number(todayAttendancePct),
        lowAttendanceCount,
        feeStats: {
          totalRevenue,
          totalBilled: totalRevenue,
          totalPaid,
          totalPending,
          paidStudentsCount,
          unpaidStudentsCount
        },
        feesByCategory: Object.values(feeCatMap),
        attendanceTrends,
        performanceRanges,
        deptDistribution,
        placementStats: {
          totalDrives,
          placedStudents: selectedApplications,
          topPackages
        },
        recentAnnouncements
      }
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get Faculty Dashboard Analytics
// @route   GET /api/dashboard/faculty
// @access  Private (Faculty, Class Incharge, HOD)
exports.getFacultyDashboard = async (req, res, next) => {
  try {
    let faculty = await Faculty.findOne({ user: req.user._id })
      .populate('assignedSubjects')
      .populate('department');

    if (!faculty && req.user.facultyProfile) {
      const facId = extractId(req.user.facultyProfile);
      faculty = await Faculty.findById(facId)
        .populate('assignedSubjects')
        .populate('department');
    }

    if (!faculty) {
      return res.status(404).json({
        success: false,
        message: 'Faculty profile not found for this user.'
      });
    }

    const assignedSubjectIds = (faculty.assignedSubjects || []).map(s => s._id);

    // Today's classes from Timetable
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const currentDay = days[new Date().getDay()] === 'Sunday' ? 'Monday' : days[new Date().getDay()];

    const todaysTimetable = await Timetable.find({
      'slots.faculty': faculty._id,
      day: currentDay
    }).populate('department').populate('slots.subject');

    const todaysSchedule = [];
    todaysTimetable.forEach(tt => {
      (tt.slots || []).forEach(slot => {
        if (slot.faculty && extractId(slot.faculty) === extractId(faculty._id)) {
          todaysSchedule.push({
            period: slot.periodNumber,
            time: `${slot.startTime} - ${slot.endTime}`,
            subject: slot.subject?.name || 'Class',
            subjectCode: slot.subject?.code || '',
            department: tt.department?.name,
            semester: tt.semester,
            section: tt.section,
            classroom: slot.classroom,
            type: slot.type
          });
        }
      });
    });

    const deptId = extractId(faculty.department);
    const deptAttendance = await Attendance.find(deptId ? { department: deptId } : {})
      .populate('subject', 'name code')
      .populate('department', 'name code')
      .sort({ date: -1 });

    const recentAttendance = deptAttendance.slice(0, 8).map(log => {
      const obj = typeof log.toObject === 'function' ? log.toObject() : { ...log };
      const { present, total } = computeAttPresentTotal(obj);
      return { ...obj, presentCount: present, totalStudents: total };
    });

    // 7-day trend for faculty department
    const trendMap = {};
    let totalPres = 0;
    let totalRecs = 0;
    deptAttendance.slice(0, 40).forEach(log => {
      const { present, total } = computeAttPresentTotal(log);
      totalPres += present;
      totalRecs += total;
      const key = new Date(log.date).toISOString().split('T')[0];
      if (!trendMap[key]) trendMap[key] = { _id: key, present: 0, total: 0 };
      trendMap[key].present += present;
      trendMap[key].total += total;
    });
    const attendanceTrends = Object.values(trendMap).sort((a, b) => a._id.localeCompare(b._id)).slice(-10);
    const overallDeptAttendancePct = totalRecs > 0 ? Number(((totalPres / totalRecs) * 100).toFixed(1)) : 86.5;

    const totalStudentsInDept = await Student.countDocuments({ ...(deptId ? { department: deptId } : {}), status: 'Active' });

    const rawMarks = await Mark.find(assignedSubjectIds.length ? { subject: { $in: assignedSubjectIds } } : {}).lean();
    const gradeCounts = {};
    rawMarks.forEach(m => {
      const g = m.grade || 'A';
      gradeCounts[g] = (gradeCounts[g] || 0) + 1;
    });
    const marksSummary = Object.entries(gradeCounts).map(([_id, count]) => ({ _id, count }));

    res.status(200).json({
      success: true,
      faculty,
      stats: {
        assignedSubjectsCount: (faculty.assignedSubjects || []).length,
        totalStudentsInDept,
        overallDeptAttendancePct,
        todaysSchedule,
        recentAttendance,
        attendanceTrends,
        marksSummary
      }
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get Student Dashboard Analytics
// @route   GET /api/dashboard/student
// @access  Private (Student)
exports.getStudentDashboard = async (req, res, next) => {
  try {
    const student = await Student.findOne({ user: req.user._id })
      .populate('department')
      .populate('course');

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student profile not found.'
      });
    }

    const attendanceLogs = await Attendance.find({
      'records.student': student._id
    }).populate('subject', 'name code').sort({ date: -1 });

    let totalClasses = attendanceLogs.length;
    let attendedClasses = 0;
    const subjectWiseAttendance = {};

    attendanceLogs.forEach(log => {
      const rec = (log.records || []).find(r => extractId(r.student) === extractId(student._id));
      const subName = log.subject ? log.subject.name : 'Unknown Subject';
      const subCode = log.subject ? log.subject.code : 'SUB';

      if (!subjectWiseAttendance[subCode]) {
        subjectWiseAttendance[subCode] = { name: subName, total: 0, attended: 0 };
      }
      subjectWiseAttendance[subCode].total += 1;

      if (rec && (rec.status === 'Present' || rec.status === 'Late')) {
        attendedClasses += 1;
        subjectWiseAttendance[subCode].attended += 1;
      }
    });

    const calculatedAttendancePct = totalClasses > 0
      ? ((attendedClasses / totalClasses) * 100).toFixed(1)
      : student.academicProfile?.overallAttendance || 85;

    const studentFees = await Fee.find({ student: student._id });
    let totalFees = 0;
    let paidFees = 0;
    let pendingFees = 0;
    studentFees.forEach(f => {
      const tot = Number(f.totalAmount ?? f.amount ?? 0);
      const pd = Number(f.paidAmount || 0);
      const pend = f.pendingAmount !== undefined ? Number(f.pendingAmount) : Math.max(0, tot - pd);
      totalFees += tot;
      paidFees += pd;
      pendingFees += pend;
    });

    const studentMarks = await Mark.find({ student: student._id })
      .populate('subject', 'name code credits')
      .sort({ createdAt: -1 })
      .limit(6);

    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const currentDay = days[new Date().getDay()] === 'Sunday' ? 'Monday' : days[new Date().getDay()];

    let todayTimetable = null;
    if (student.course) {
      todayTimetable = await Timetable.findOne({
        department: extractId(student.department),
        course: extractId(student.course),
        semester: student.semester,
        section: student.section,
        day: currentDay
      }).populate('slots.subject').populate('slots.faculty', 'name');
    }
    if (!todayTimetable) {
      todayTimetable = await Timetable.findOne({
        department: extractId(student.department),
        semester: student.semester,
        section: student.section,
        day: currentDay
      }).populate('slots.subject').populate('slots.faculty', 'name');
    }

    const allActiveDrives = await PlacementDrive.find({
      status: { $in: ['Upcoming', 'Ongoing'] }
    }).populate('company', 'name logo location industry').lean();

    const eligibleDrives = allActiveDrives
      .map(d => {
        const crit = d.eligibilityCriteria || {};
        const okCgpa = (student.academicProfile?.cgpa || 0) >= (crit.minCgpa || 0);
        const okArrears = (student.academicProfile?.arrears || 0) <= (crit.maxArrears ?? 10);
        const okDept = !crit.allowedDepartments?.length || crit.allowedDepartments.map(extractId).includes(extractId(student.department));
        return { ...d, isCriteriaMatch: okCgpa && okArrears && okDept };
      })
      .sort((a, b) => Number(b.isCriteriaMatch) - Number(a.isCriteriaMatch))
      .slice(0, 6);

    const notifications = await Notification.find({
      $or: [
        { targetRole: { $in: ['all', 'student'] } },
        { recipientStudent: student._id },
        { recipientUser: req.user._id }
      ]
    }).sort({ createdAt: -1 }).limit(5);

    res.status(200).json({
      success: true,
      student,
      stats: {
        overallAttendance: Number(calculatedAttendancePct),
        totalClasses,
        attendedClasses,
        subjectWiseAttendance,
        feeSummary: {
          totalFees,
          paidFees,
          pendingFees
        },
        studentFees,
        recentMarks: studentMarks,
        todayTimetable: todayTimetable ? todayTimetable.slots : [],
        eligibleDrives,
        notifications
      }
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get Placement Officer Dashboard Analytics
// @route   GET /api/dashboard/placement
// @access  Private (Placement Officer / Admin)
exports.getPlacementDashboard = async (req, res, next) => {
  try {
    const [drives, applications, departments] = await Promise.all([
      PlacementDrive.find()
        .populate('company', 'name logo industry tier')
        .populate('eligibilityCriteria.allowedDepartments', 'name code')
        .sort({ driveDate: 1 })
        .lean(),
      Application.find()
        .populate({
          path: 'student',
          select: 'department name academicProfile',
          populate: { path: 'department', select: 'name code' }
        })
        .lean(),
      Department.find({ active: true }).lean()
    ]);

    const totalDrives = drives.length;
    const upcomingDrives = drives.filter(d => d.status === 'Upcoming').length;
    const ongoingDrives = drives.filter(d => d.status === 'Ongoing').length;
    const totalApplications = applications.length;
    const selectedApps = applications.filter(a => a.status === 'Selected');
    const selectedCount = selectedApps.length;

    const packages = drives.map(d => Number(d.salaryPackage || 0)).filter(p => p > 0);
    const avgPackage = packages.length > 0 ? Number((packages.reduce((a, b) => a + b, 0) / packages.length).toFixed(2)) : 7.8;
    const maxPackage = packages.length > 0 ? Math.max(...packages) : 24.0;

    const statusMap = {};
    applications.forEach(a => {
      statusMap[a.status] = (statusMap[a.status] || 0) + 1;
    });
    const applicationStatusCounts = Object.entries(statusMap).map(([_id, count]) => ({ _id, count }));

    const deptPlaceMap = {};
    departments.forEach(d => {
      deptPlaceMap[extractId(d._id)] = { _id: d._id, name: d.name, code: d.code, placedCount: 0 };
    });
    selectedApps.forEach(app => {
      const dId = extractId(app.student?.department);
      if (dId && deptPlaceMap[dId]) {
        deptPlaceMap[dId].placedCount += 1;
      }
    });
    const deptPlacements = Object.values(deptPlaceMap).filter(d => d.placedCount > 0);

    res.status(200).json({
      success: true,
      stats: {
        totalDrives,
        upcomingDrives,
        ongoingDrives,
        totalApplications,
        selectedCount,
        avgPackage,
        maxPackage,
        applicationStatusCounts,
        activeDrives: drives.slice(0, 6),
        deptPlacements
      }
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get HOD (Head of Department) Dashboard Analytics
// @route   GET /api/dashboard/hod
// @access  Private (HOD / Admin)
exports.getHODDashboard = async (req, res, next) => {
  try {
    let deptId = await resolveUserDepartmentId(req.user);

    if (!deptId) {
      const firstDept = await Department.findOne({ active: true });
      if (firstDept) deptId = extractId(firstDept._id);
    }

    const department = await Department.findById(deptId);
    if (!department) {
      return res.status(404).json({
        success: false,
        message: 'Department not found for this HOD.'
      });
    }

    const facultyList = await Faculty.find({ department: deptId, active: true })
      .populate('assignedSubjects', 'name code credits semester');

    const deptStudents = await Student.find({ department: deptId, status: 'Active' });
    const totalStudents = deptStudents.length;
    const gqStudents = deptStudents.filter(s => s.admissionQuota === 'GQ').length;
    const mqStudents = deptStudents.filter(s => s.admissionQuota === 'MQ').length;
    const res75Students = deptStudents.filter(s => s.admissionQuota === '7.5').length;
    const dayScholars = deptStudents.filter(s => s.residenceType === 'Day Scholar').length;
    const hostellers = deptStudents.filter(s => s.residenceType === 'Hosteller').length;

    const subjects = await Subject.find({ department: deptId, active: true });

    let totalAtt = 0;
    let totalCgpa = 0;
    const atRiskStudents = [];

    deptStudents.forEach(s => {
      const att = s.academicProfile?.overallAttendance || 85;
      const cgpa = s.academicProfile?.cgpa || 8.0;
      totalAtt += att;
      totalCgpa += cgpa;

      if (att < 75 || (s.academicProfile?.arrears || 0) > 0) {
        atRiskStudents.push({
          _id: s._id,
          studentId: s.studentId,
          name: s.name,
          email: s.email,
          phone: s.phone,
          year: s.year,
          semester: s.semester,
          section: s.section,
          admissionQuota: s.admissionQuota,
          residenceType: s.residenceType,
          overallAttendance: att,
          cgpa,
          arrears: s.academicProfile?.arrears || 0
        });
      }
    });

    const avgAttendance = deptStudents.length > 0 ? (totalAtt / deptStudents.length).toFixed(1) : 88.5;
    const avgCgpa = deptStudents.length > 0 ? (totalCgpa / deptStudents.length).toFixed(2) : 8.25;

    const timetables = await Timetable.find({ department: deptId })
      .populate('slots.subject', 'name code')
      .populate('slots.faculty', 'name');

    const announcements = await Notification.find({
      status: 'Active',
      $or: [{ targetRole: 'all' }, { targetRole: 'hod' }, { targetRole: 'faculty' }]
    }).sort({ createdAt: -1 }).limit(4);

    res.status(200).json({
      success: true,
      department,
      stats: {
        totalStudents,
        totalFaculty: facultyList.length,
        totalSubjects: subjects.length,
        avgAttendance: Number(avgAttendance),
        avgCgpa: Number(avgCgpa),
        quotaBreakdown: {
          GQ: gqStudents,
          MQ: mqStudents,
          '7.5': res75Students
        },
        accommodationBreakdown: {
          dayScholars,
          hostellers
        },
        facultyList,
        subjects,
        atRiskStudents,
        timetables,
        announcements
      }
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get Class Incharge Dashboard Analytics & Batch Overview
// @route   GET /api/dashboard/incharge
// @access  Private (Class Incharge / HOD / Admin)
exports.getClassInchargeDashboard = async (req, res, next) => {
  try {
    const scope = await resolveInchargeClassScope(req.user);
    const department = scope.department ? await Department.findById(scope.department) : null;

    const assignedClass = {
      year: scope.year,
      semester: scope.semester,
      section: scope.section,
      department: department ? { _id: department._id, name: department.name, code: department.code } : null
    };

    const studentQuery = {
      year: assignedClass.year,
      semester: assignedClass.semester,
      section: assignedClass.section,
      status: 'Active'
    };
    if (department) {
      studentQuery.department = department._id;
    }

    const classStudents = await Student.find(studentQuery)
      .populate('department', 'name code')
      .populate('course', 'name code');

    const totalStudents = classStudents.length;
    const gqStudents = classStudents.filter(s => s.admissionQuota === 'GQ').length;
    const mqStudents = classStudents.filter(s => s.admissionQuota === 'MQ').length;
    const res75Students = classStudents.filter(s => s.admissionQuota === '7.5').length;
    const dayScholars = classStudents.filter(s => s.residenceType === 'Day Scholar').length;
    const hostellers = classStudents.filter(s => s.residenceType === 'Hosteller').length;

    let totalAtt = 0;
    let totalCgpa = 0;
    const atRiskStudents = [];
    const highPerformers = [];

    classStudents.forEach(s => {
      const att = s.academicProfile?.overallAttendance || 85;
      const cgpa = s.academicProfile?.cgpa || 8.0;
      totalAtt += att;
      totalCgpa += cgpa;

      if (att < 75 || (s.academicProfile?.arrears || 0) > 0) {
        atRiskStudents.push({
          _id: s._id,
          studentId: s.studentId,
          name: s.name,
          email: s.email,
          phone: s.phone,
          admissionQuota: s.admissionQuota,
          residenceType: s.residenceType,
          overallAttendance: att,
          cgpa,
          arrears: s.academicProfile?.arrears || 0,
          parentPhone: s.parentDetails?.phone || s.phone
        });
      }

      if (cgpa >= 8.5 && att >= 85) {
        highPerformers.push({
          _id: s._id,
          studentId: s.studentId,
          name: s.name,
          cgpa,
          overallAttendance: att
        });
      }
    });

    const avgAttendance = totalStudents > 0 ? (totalAtt / totalStudents).toFixed(1) : 88.0;
    const avgCgpa = totalStudents > 0 ? (totalCgpa / totalStudents).toFixed(2) : 8.10;

    // Real Fee Summary for Class Students
    const classStudentIds = classStudents.map(s => s._id);
    const classFees = await Fee.find({ student: { $in: classStudentIds } });
    let feeTotal = 0;
    let feePaid = 0;
    let feePending = 0;
    classFees.forEach(f => {
      const t = Number(f.totalAmount ?? f.amount ?? 0);
      const p = Number(f.paidAmount || 0);
      const pend = f.pendingAmount !== undefined ? Number(f.pendingAmount) : Math.max(0, t - p);
      feeTotal += t;
      feePaid += p;
      feePending += pend;
    });

    const classSubjects = await Subject.find({
      semester: assignedClass.semester,
      active: true,
      ...(department ? { department: department._id } : {})
    });

    const classTimetables = await Timetable.find({
      semester: assignedClass.semester,
      section: assignedClass.section,
      ...(department ? { department: department._id } : {})
    })
      .populate('slots.subject', 'name code')
      .populate('slots.faculty', 'name');

    const announcements = await Notification.find({
      status: 'Active',
      $or: [{ targetRole: 'all' }, { targetRole: 'class_incharge' }, { targetRole: 'faculty' }]
    }).sort({ createdAt: -1 }).limit(4);

    // Daily & Monthly Attendance + Subject Marks + Semester Results + Leave Requests for Class Incharge
    const attLogQuery = {
      semester: assignedClass.semester,
      section: assignedClass.section,
      ...(department ? { department: department._id } : {})
    };
    const [classAttendanceLogs, classMarks, leaveRequests] = await Promise.all([
      Attendance.find(attLogQuery).sort({ date: -1 }),
      Mark.find({ student: { $in: classStudentIds } }).populate('subject', 'name code credits'),
      LeaveRequest.find({
        semester: assignedClass.semester,
        section: assignedClass.section,
        ...(department ? { department: department._id } : {})
      })
        .populate('student', 'name studentId semester section')
        .sort({ createdAt: -1 })
        .limit(12)
    ]);

    const todayKey = new Date().toISOString().split('T')[0];
    const nowMonthKey = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
    let dailyPresent = 0;
    let dailyTotal = 0;
    let monthlyPresent = 0;
    let monthlyTotal = 0;
    const monthlyTrendMap = {};

    const latestDayKey = classAttendanceLogs[0]?.date
      ? new Date(classAttendanceLogs[0].date).toISOString().split('T')[0]
      : todayKey;

    classAttendanceLogs.forEach((log) => {
      const dt = new Date(log.date);
      const dayK = dt.toISOString().split('T')[0];
      const monthKey = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const monthLabel = dt.toLocaleString('default', { month: 'short', year: 'numeric' });
      const { present, total } = computeAttPresentTotal(log);

      if (dayK === todayKey || dayK === latestDayKey) {
        dailyPresent += present;
        dailyTotal += total;
      }
      if (monthKey === nowMonthKey) {
        monthlyPresent += present;
        monthlyTotal += total;
      }
      if (!monthlyTrendMap[monthKey]) {
        monthlyTrendMap[monthKey] = { month: monthLabel, monthKey, sessions: 0, present: 0, total: 0 };
      }
      monthlyTrendMap[monthKey].sessions += 1;
      monthlyTrendMap[monthKey].present += present;
      monthlyTrendMap[monthKey].total += total;
    });

    const dailyAttendancePct = dailyTotal > 0 ? Number(((dailyPresent / dailyTotal) * 100).toFixed(1)) : Number(avgAttendance);
    const monthlyAttendancePct = monthlyTotal > 0 ? Number(((monthlyPresent / monthlyTotal) * 100).toFixed(1)) : Number(avgAttendance);
    const monthlyBreakdown = Object.values(monthlyTrendMap)
      .sort((a, b) => a.monthKey.localeCompare(b.monthKey))
      .map((m) => ({
        month: m.month,
        sessions: m.sessions,
        percentage: m.total > 0 ? Number(((m.present / m.total) * 100).toFixed(1)) : 0
      }));

    // Subject-wise marks & semester results summary for assigned class
    const subjectMarksMap = {};
    classMarks.forEach((m) => {
      const subId = extractId(m.subject) || 'SUB';
      if (!subjectMarksMap[subId]) {
        subjectMarksMap[subId] = {
          subjectId: subId,
          code: m.subject?.code || 'SUB',
          name: m.subject?.name || 'Subject',
          entries: 0,
          pctSum: 0,
          passCount: 0
        };
      }
      const pct = Number(m.percentage ?? ((m.marksObtained / (m.maxMarks || 100)) * 100));
      subjectMarksMap[subId].entries += 1;
      subjectMarksMap[subId].pctSum += pct;
      if (pct >= 40) subjectMarksMap[subId].passCount += 1;
    });
    const subjectMarksSummary = Object.values(subjectMarksMap).map((s) => ({
      ...s,
      avgPercentage: s.entries > 0 ? Number((s.pctSum / s.entries).toFixed(1)) : 0,
      passRate: s.entries > 0 ? Number(((s.passCount / s.entries) * 100).toFixed(1)) : 0
    }));

    const semesterResultsSummary = classStudents.map((st) => ({
      _id: st._id,
      studentId: st.studentId,
      name: st.name,
      semester: st.semester,
      cgpa: Number(st.academicProfile?.cgpa || 0),
      arrears: Number(st.academicProfile?.arrears || 0),
      resultStatus: Number(st.academicProfile?.arrears || 0) === 0 && Number(st.academicProfile?.cgpa || 0) >= 5.0 ? 'All Clear (Pass)' : 'Standing Arrears'
    }));

    const leaveStats = {
      total: leaveRequests.length,
      pending: leaveRequests.filter((l) => l.status === 'Pending').length,
      approved: leaveRequests.filter((l) => l.status === 'Approved').length,
      rejected: leaveRequests.filter((l) => l.status === 'Rejected').length
    };

    res.status(200).json({
      success: true,
      assignedClass,
      stats: {
        totalStudents,
        avgAttendance: Number(avgAttendance),
        dailyAttendancePct,
        monthlyAttendancePct,
        monthlyBreakdown,
        avgCgpa: Number(avgCgpa),
        quotaBreakdown: {
          GQ: gqStudents,
          MQ: mqStudents,
          '7.5': res75Students
        },
        accommodationBreakdown: {
          dayScholars,
          hostellers
        },
        feeSummary: {
          total: feeTotal,
          paid: feePaid,
          pending: feePending
        },
        atRiskStudents,
        highPerformers,
        classSubjects,
        classTimetables,
        subjectMarksSummary,
        semesterResultsSummary,
        leaveRequests,
        leaveStats,
        announcements
      }
    });
  } catch (err) {
    next(err);
  }
};
