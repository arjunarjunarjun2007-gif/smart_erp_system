const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const Notification = require('../models/Notification');
const Faculty = require('../models/Faculty');
const { getPeriodTiming } = require('../utils/collegeSchedule');
const {
  extractId,
  resolveUserDepartmentId,
  resolveInchargeClassScope,
  resolveFacultyProfile,
  semestersForYear
} = require('../utils/rbacScope');

// @desc    Mark attendance for a class session
// @route   POST /api/attendance
// @access  Private (Faculty, Admin)
exports.markAttendance = async (req, res, next) => {
  try {
    const {
      department,
      course,
      semester,
      section = 'A',
      subject,
      date,
      periodNumber,
      timeSlot,
      topicCovered,
      records
    } = req.body;

    let facultyId = req.body.faculty;
    if (!facultyId && (req.user.role === 'faculty' || req.user.role === 'class_incharge' || req.user.role === 'hod')) {
      let fac = await Faculty.findOne({ user: req.user._id });
      if (!fac && req.user.facultyProfile) {
        const facId = req.user.facultyProfile._id || req.user.facultyProfile;
        fac = await Faculty.findById(facId);
      }
      if (fac) facultyId = fac._id;
    }

    if (!records || records.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide attendance records for students.'
      });
    }

    const attendanceDate = date ? new Date(date) : new Date();
    const periodNum = periodNumber ? Number(periodNumber) : 1;
    const resolvedTimeSlot = timeSlot || getPeriodTiming(periodNum).timeSlot;

    const attendance = new Attendance({
      department,
      course,
      semester,
      section,
      subject,
      faculty: facultyId,
      date: attendanceDate,
      periodNumber: periodNum,
      timeSlot: resolvedTimeSlot,
      topicCovered,
      records
    });

    await attendance.save();

    // Asynchronously recalculate overall attendance for affected students
    // and trigger low attendance notifications if <75%
    for (const record of records) {
      const studentId = record.student;
      const studentLogs = await Attendance.find({ 'records.student': studentId });
      let totalAtt = studentLogs.length;
      let presentAtt = 0;

      studentLogs.forEach(l => {
        const r = (l.records || []).find(item => extractId(item.student) === extractId(studentId));
        if (r && (r.status === 'Present' || r.status === 'Late')) {
          presentAtt += 1;
        }
      });

      const overallPct = totalAtt > 0 ? parseFloat(((presentAtt / totalAtt) * 100).toFixed(1)) : 80;
      await Student.findByIdAndUpdate(studentId, {
        'academicProfile.overallAttendance': overallPct
      });

      // Low attendance auto alert
      if (overallPct < 75) {
        const studentObj = await Student.findById(studentId);
        if (studentObj) {
          await Notification.create({
            title: '⚠️ Low Attendance Alert',
            message: `Your overall attendance is currently ${overallPct}%, which is below the mandatory 75% threshold. Please attend upcoming lectures to maintain exam eligibility.`,
            category: 'attendance',
            targetRole: 'student',
            recipientStudent: studentId,
            recipientUser: studentObj.user,
            priority: 'High'
          });
        }
      }
    }

    res.status(201).json({
      success: true,
      message: 'Attendance recorded successfully',
      data: attendance
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get attendance records for a specific class/filter (RBAC enforced)
// @route   GET /api/attendance
// @access  Private
exports.getAttendance = async (req, res, next) => {
  try {
    const { department, course, year, semester, section, subject, student, faculty, date, startDate, endDate } = req.query;
    const query = {};

    // Role-based access enforcement
    if (req.user.role === 'student') {
      const selfStudent = await Student.findOne({ user: req.user._id });
      if (!selfStudent) {
        return res.status(404).json({ success: false, message: 'Student profile not found' });
      }
      if (student && extractId(student) !== extractId(selfStudent._id)) {
        return res.status(403).json({ success: false, message: 'Students can only view their own attendance records.' });
      }
      query['records.student'] = selfStudent._id;
    } else if (req.user.role === 'hod') {
      const hodDept = await resolveUserDepartmentId(req.user);
      if (hodDept) query.department = hodDept;
      else if (department) query.department = department;
    } else if (req.user.role === 'class_incharge') {
      const scope = await resolveInchargeClassScope(req.user);
      if (scope.department) query.department = scope.department;
      if (!semester) query.semester = scope.semester;
      else query.semester = Number(semester);
      if (!section) query.section = scope.section;
      else query.section = section;
    } else if (req.user.role === 'faculty') {
      const facDept = await resolveUserDepartmentId(req.user);
      if (facDept) query.department = facDept;
      else if (department) query.department = department;
    } else {
      if (department) query.department = department;
    }

    if (course) query.course = course;
    if (year) {
      const sems = semestersForYear(year);
      if (sems) query.semester = semester ? Number(semester) : { $in: sems };
    } else if (semester && !query.semester) {
      query.semester = Number(semester);
    }
    if (section && !query.section) query.section = section;
    if (subject) query.subject = subject;
    if (faculty) query.faculty = faculty;
    if (student && req.user.role !== 'student') {
      query['records.student'] = student;
    }

    if (date) {
      const d = new Date(date);
      d.setHours(0, 0, 0, 0);
      const nextD = new Date(d);
      nextD.setDate(nextD.getDate() + 1);
      query.date = { $gte: d, $lt: nextD };
    } else if (startDate && endDate) {
      query.date = { $gte: new Date(startDate), $lte: new Date(endDate) };
    }

    let records = await Attendance.find(query)
      .populate('department', 'name code')
      .populate('course', 'name code')
      .populate('subject', 'name code semester')
      .populate('faculty', 'name')
      .populate('records.student', 'name studentId rollNo')
      .sort({ date: -1 });

    // Recompute counts cleanly and filter records for student privacy
    const filterStuId = req.user.role === 'student'
      ? extractId((await Student.findOne({ user: req.user._id }))?._id)
      : (student ? extractId(student) : null);

    records = records.map(log => {
      const obj = typeof log.toObject === 'function' ? log.toObject() : { ...log };
      const allRecs = obj.records || [];
      if (req.user.role === 'student' && filterStuId) {
        const own = allRecs.filter(r => extractId(r.student) === filterStuId);
        obj.records = own;
        obj.totalStudents = own.length;
        obj.presentCount = own.filter(r => r.status === 'Present' || r.status === 'Late').length;
        obj.absentCount = own.filter(r => r.status === 'Absent').length;
      } else {
        obj.totalStudents = obj.totalStudents ?? allRecs.length;
        obj.presentCount = obj.presentCount ?? allRecs.filter(r => r.status === 'Present' || r.status === 'Late').length;
        obj.absentCount = obj.absentCount ?? allRecs.filter(r => r.status === 'Absent').length;
      }
      return obj;
    });

    res.status(200).json({
      success: true,
      count: records.length,
      data: records
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get attendance analytics & aggregated stats (Admin, HOD, Faculty, Class Incharge)
// @route   GET /api/attendance/analytics
// @access  Private (Admin, HOD, Faculty, Class Incharge)
exports.getAttendanceAnalyticsSummary = async (req, res, next) => {
  try {
    const { department, year, semester, section, subject, student, date } = req.query;
    const logQuery = {};
    const stuQuery = { status: 'Active' };

    if (req.user.role === 'hod') {
      const hodDept = await resolveUserDepartmentId(req.user);
      if (hodDept) {
        logQuery.department = hodDept;
        stuQuery.department = hodDept;
      }
    } else if (req.user.role === 'class_incharge') {
      const scope = await resolveInchargeClassScope(req.user);
      if (scope.department) {
        logQuery.department = scope.department;
        stuQuery.department = scope.department;
      }
      logQuery.semester = scope.semester;
      stuQuery.semester = scope.semester;
      logQuery.section = scope.section;
      stuQuery.section = scope.section;
    } else if (req.user.role === 'faculty') {
      const fac = await resolveFacultyProfile(req.user);
      const facDept = extractId(fac?.department) || await resolveUserDepartmentId(req.user);
      if (facDept) {
        logQuery.department = facDept;
        stuQuery.department = facDept;
      }
    } else if (department) {
      logQuery.department = department;
      stuQuery.department = department;
    }

    if (year) {
      const sems = semestersForYear(year);
      if (sems) {
        logQuery.semester = { $in: sems };
        stuQuery.year = Number(year);
      }
    }
    if (semester && !logQuery.semester) {
      logQuery.semester = Number(semester);
      stuQuery.semester = Number(semester);
    }
    if (section && !logQuery.section) {
      logQuery.section = section;
      stuQuery.section = section;
    }
    if (subject) logQuery.subject = subject;
    if (student) {
      logQuery['records.student'] = student;
      stuQuery._id = student;
    }
    if (date) {
      const d = new Date(date);
      d.setHours(0, 0, 0, 0);
      const nextD = new Date(d);
      nextD.setDate(nextD.getDate() + 1);
      logQuery.date = { $gte: d, $lt: nextD };
    }

    const [logs, students] = await Promise.all([
      Attendance.find(logQuery)
        .populate('department', 'name code')
        .populate('subject', 'name code semester')
        .populate('faculty', 'name')
        .sort({ date: -1 }),
      Student.find(stuQuery).populate('department', 'name code')
    ]);

    const deptStatsMap = {};
    const subjectStatsMap = {};
    const dailyStatsMap = {};
    let totalPresentMarks = 0;
    let totalStudentMarks = 0;

    logs.forEach(log => {
      const recs = student
        ? (log.records || []).filter(r => extractId(r.student) === extractId(student))
        : (log.records || []);
      const total = recs.length || log.totalStudents || 0;
      const present = recs.length > 0
        ? recs.filter(r => r.status === 'Present' || r.status === 'Late').length
        : (log.presentCount || 0);

      totalPresentMarks += present;
      totalStudentMarks += total;

      const dCode = log.department?.code || 'DEPT';
      const dName = log.department?.name || 'Department';
      if (!deptStatsMap[dCode]) {
        deptStatsMap[dCode] = { code: dCode, name: dName, sessions: 0, present: 0, total: 0 };
      }
      deptStatsMap[dCode].sessions += 1;
      deptStatsMap[dCode].present += present;
      deptStatsMap[dCode].total += total;

      const subId = extractId(log.subject) || 'SUB';
      const subCode = log.subject?.code || 'SUB';
      const subName = log.subject?.name || 'Subject';
      if (!subjectStatsMap[subId]) {
        subjectStatsMap[subId] = { _id: subId, code: subCode, name: subName, sessions: 0, present: 0, total: 0 };
      }
      subjectStatsMap[subId].sessions += 1;
      subjectStatsMap[subId].present += present;
      subjectStatsMap[subId].total += total;

      const dayKey = new Date(log.date).toISOString().split('T')[0];
      if (!dailyStatsMap[dayKey]) {
        dailyStatsMap[dayKey] = { _id: dayKey, date: dayKey, present: 0, total: 0, sessions: 0 };
      }
      dailyStatsMap[dayKey].present += present;
      dailyStatsMap[dayKey].total += total;
      dailyStatsMap[dayKey].sessions += 1;
    });

    const overallRate = totalStudentMarks > 0
      ? parseFloat(((totalPresentMarks / totalStudentMarks) * 100).toFixed(1))
      : 0;

    const departmentBreakdown = Object.values(deptStatsMap).map(d => ({
      ...d,
      percentage: d.total > 0 ? parseFloat(((d.present / d.total) * 100).toFixed(1)) : 0
    }));

    const subjectBreakdown = Object.values(subjectStatsMap).map(s => {
      const pct = s.total > 0 ? parseFloat(((s.present / s.total) * 100).toFixed(1)) : 0;
      return {
        ...s,
        percentage: pct,
        rate: pct
      };
    });

    const dailyTrends = Object.values(dailyStatsMap)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14);

    const lowAttendanceStudents = students
      .filter(s => Number(s.academicProfile?.overallAttendance ?? 100) < 75)
      .map(s => ({
        _id: s._id,
        studentId: s.studentId,
        name: s.name,
        department: s.department?.name || 'Dept',
        semester: s.semester,
        section: s.section,
        overallAttendance: s.academicProfile?.overallAttendance || 0
      }));

    res.status(200).json({
      success: true,
      summary: {
        totalSessions: logs.length,
        totalStudents: students.length,
        totalPresent: totalPresentMarks,
        totalEntries: totalStudentMarks,
        overallRate,
        lowAttendanceCount: lowAttendanceStudents.length
      },
      departmentBreakdown,
      subjectBreakdown,
      dailyTrends,
      lowAttendanceStudents
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get attendance history & subject-wise metrics for a single student
// @route   GET /api/attendance/student/:studentId
// @access  Private
exports.getStudentAttendance = async (req, res, next) => {
  try {
    const { studentId } = req.params;
    const { startDate, endDate, subject: subjectFilter } = req.query;

    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    if (req.user.role === 'student') {
      const selfStudent = await Student.findOne({ user: req.user._id });
      if (!selfStudent || extractId(selfStudent._id) !== extractId(studentId)) {
        return res.status(403).json({ success: false, message: 'Access denied. You can only view your own attendance.' });
      }
    } else if (req.user.role === 'hod') {
      const hodDept = await resolveUserDepartmentId(req.user);
      if (hodDept && extractId(student.department) !== hodDept) {
        return res.status(403).json({ success: false, message: 'Access denied. Student belongs to another department.' });
      }
    }

    const attQuery = { 'records.student': studentId };
    if (subjectFilter) attQuery.subject = subjectFilter;
    if (startDate || endDate) {
      attQuery.date = {};
      if (startDate) {
        const s = new Date(startDate);
        s.setHours(0, 0, 0, 0);
        attQuery.date.$gte = s;
      }
      if (endDate) {
        const e = new Date(endDate);
        e.setHours(23, 59, 59, 999);
        attQuery.date.$lte = e;
      }
    }

    const attendanceLogs = await Attendance.find(attQuery)
      .populate('subject', 'name code credits')
      .populate('faculty', 'name designation')
      .sort({ date: -1, periodNumber: 1 });

    let totalClasses = attendanceLogs.length;
    let presentCount = 0;
    let absentCount = 0;
    let lateCount = 0;
    let excusedCount = 0;

    const subjectStats = {};
    const monthlyStats = {};

    const detailedHistory = attendanceLogs.map(log => {
      const rec = (log.records || []).find(r => extractId(r.student) === extractId(studentId));
      const subCode = log.subject ? log.subject.code : 'SUB';
      const subName = log.subject ? log.subject.name : 'Unknown Subject';

      if (!subjectStats[subCode]) {
        subjectStats[subCode] = {
          code: subCode,
          name: subName,
          total: 0,
          attended: 0,
          percentage: 0
        };
      }
      subjectStats[subCode].total += 1;

      // Month grouping
      const monthKey = new Date(log.date).toLocaleString('default', { month: 'short', year: 'numeric' });
      if (!monthlyStats[monthKey]) {
        monthlyStats[monthKey] = { total: 0, attended: 0 };
      }
      monthlyStats[monthKey].total += 1;

      let status = 'Absent';
      if (rec) {
        status = rec.status;
        if (rec.status === 'Present') {
          presentCount++;
          subjectStats[subCode].attended += 1;
          monthlyStats[monthKey].attended += 1;
        } else if (rec.status === 'Late') {
          lateCount++;
          subjectStats[subCode].attended += 1;
          monthlyStats[monthKey].attended += 1;
        } else if (rec.status === 'Excused') {
          excusedCount++;
        } else {
          absentCount++;
        }
      } else {
        absentCount++;
      }

      return {
        _id: log._id,
        date: log.date,
        periodNumber: log.periodNumber || 1,
        timeSlot: log.timeSlot,
        semester: log.semester,
        section: log.section,
        subject: log.subject,
        faculty: log.faculty,
        status,
        remarks: rec ? rec.remarks : '',
        topicCovered: log.topicCovered
      };
    });

    // Calculate percentage per subject
    Object.keys(subjectStats).forEach(key => {
      const s = subjectStats[key];
      s.percentage = s.total > 0 ? parseFloat(((s.attended / s.total) * 100).toFixed(1)) : 0;
    });

    // Calculate monthly percentage
    const monthlyTrends = Object.keys(monthlyStats).map(month => ({
      month,
      percentage: monthlyStats[month].total > 0
        ? parseFloat(((monthlyStats[month].attended / monthlyStats[month].total) * 100).toFixed(1))
        : 0,
      attended: monthlyStats[month].attended,
      total: monthlyStats[month].total
    }));

    const overallPercentage = totalClasses > 0
      ? parseFloat((((presentCount + lateCount) / totalClasses) * 100).toFixed(1))
      : 85;

    res.status(200).json({
      success: true,
      summary: {
        totalClasses,
        presentCount,
        absentCount,
        lateCount,
        excusedCount,
        overallPercentage,
        isAtRisk: overallPercentage < 75
      },
      subjectStats: Object.values(subjectStats),
      monthlyTrends,
      history: detailedHistory
    });
  } catch (err) {
    next(err);
  }
};
