const Mark = require('../models/Mark');
const Student = require('../models/Student');
const Department = require('../models/Department');
const Subject = require('../models/Subject');
const Faculty = require('../models/Faculty');
const {
  extractId,
  resolveUserDepartmentId,
  resolveInchargeClassScope,
  semestersForYear
} = require('../utils/rbacScope');

function computeMarkMetrics(markObj) {
  const m = typeof markObj.toObject === 'function' ? markObj.toObject() : { ...markObj };
  const maxM = Number(m.maxMarks || 100);
  const obt = Number(m.marksObtained || 0);
  const pct = m.percentage !== undefined && m.percentage !== null
    ? Number(m.percentage)
    : (maxM > 0 ? parseFloat(((obt / maxM) * 100).toFixed(2)) : 0);

  let grade = m.grade;
  if (!grade) {
    if (pct >= 90) grade = 'O';
    else if (pct >= 80) grade = 'A+';
    else if (pct >= 70) grade = 'A';
    else if (pct >= 60) grade = 'B+';
    else if (pct >= 50) grade = 'B';
    else if (pct >= 45) grade = 'C';
    else if (pct >= 40) grade = 'P';
    else grade = 'F';
  }

  return {
    ...m,
    maxMarks: maxM,
    marksObtained: obt,
    percentage: pct,
    grade,
    academicYear: m.academicYear || '2025-2026'
  };
}

// @desc    Record or update mark for a student
// @route   POST /api/marks
// @access  Private (Faculty, Admin, Class Incharge, HOD)
exports.saveMark = async (req, res, next) => {
  try {
    const {
      student,
      subject,
      semester,
      academicYear = '2025-2026',
      examType,
      maxMarks = 100,
      marksObtained,
      remarks
    } = req.body;

    let evaluatedBy = req.body.evaluatedBy;
    if (!evaluatedBy && (req.user.role === 'faculty' || req.user.role === 'class_incharge' || req.user.role === 'hod')) {
      let fac = await Faculty.findOne({ user: req.user._id });
      if (!fac && req.user.facultyProfile) {
        const facId = extractId(req.user.facultyProfile);
        fac = await Faculty.findById(facId);
      }
      if (fac) evaluatedBy = fac._id;
    }

    let mark = await Mark.findOne({ student, subject, examType });

    if (mark) {
      mark.marksObtained = marksObtained;
      mark.maxMarks = maxMarks;
      mark.semester = semester;
      mark.academicYear = academicYear;
      mark.remarks = remarks || mark.remarks;
      mark.evaluatedBy = evaluatedBy || mark.evaluatedBy;
      await mark.save();
    } else {
      mark = new Mark({
        student,
        subject,
        semester,
        academicYear,
        examType,
        maxMarks,
        marksObtained,
        evaluatedBy,
        remarks
      });
      await mark.save();
    }

    // Recalculate student CGPA estimate based on semester marks
    const studentMarks = await Mark.find({ student });
    if (studentMarks.length > 0) {
      const normalized = studentMarks.map(computeMarkMetrics);
      const avgPercentage = normalized.reduce((acc, m) => acc + m.percentage, 0) / normalized.length;
      const estimatedCgpa = parseFloat(((avgPercentage / 100) * 10).toFixed(2));
      await Student.findByIdAndUpdate(student, { 'academicProfile.cgpa': estimatedCgpa });
    }

    res.status(200).json({
      success: true,
      message: 'Mark recorded successfully',
      data: computeMarkMetrics(mark)
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Bulk save marks for a class
// @route   POST /api/marks/bulk
// @access  Private (Faculty, Admin, Class Incharge, HOD)
exports.bulkSaveMarks = async (req, res, next) => {
  try {
    const { subject, semester, academicYear = '2025-2026', examType, maxMarks = 100, entries } = req.body;

    let evaluatedBy = req.body.evaluatedBy;
    if (!evaluatedBy && (req.user.role === 'faculty' || req.user.role === 'class_incharge' || req.user.role === 'hod')) {
      let fac = await Faculty.findOne({ user: req.user._id });
      if (!fac && req.user.facultyProfile) {
        const facId = extractId(req.user.facultyProfile);
        fac = await Faculty.findById(facId);
      }
      if (fac) evaluatedBy = fac._id;
    }

    if (!Array.isArray(entries) || entries.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'entries array with at least one mark entry is required.'
      });
    }

    const validEntries = entries.filter(
      (entry) => entry && entry.student && entry.marksObtained !== undefined && entry.marksObtained !== null && !Number.isNaN(Number(entry.marksObtained))
    );
    if (validEntries.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid student mark entries were provided.'
      });
    }

    const savedRecords = [];
    for (const entry of validEntries) {
      const { student, marksObtained, remarks } = entry;
      let mark = await Mark.findOne({ student, subject, examType });
      if (mark) {
        mark.marksObtained = marksObtained;
        mark.maxMarks = maxMarks;
        mark.semester = semester;
        mark.academicYear = academicYear;
        mark.remarks = remarks || mark.remarks;
        mark.evaluatedBy = evaluatedBy || mark.evaluatedBy;
        await mark.save();
        savedRecords.push(computeMarkMetrics(mark));
      } else {
        mark = await Mark.create({
          student,
          subject,
          semester,
          academicYear,
          examType,
          maxMarks,
          marksObtained,
          evaluatedBy,
          remarks
        });
        savedRecords.push(computeMarkMetrics(mark));
      }
    }

    const uniqueStudentIds = [...new Set(savedRecords.map((m) => (m.student?._id || m.student)?.toString()).filter(Boolean))];
    for (const sId of uniqueStudentIds) {
      const allStudentMarks = await Mark.find({ student: sId });
      if (allStudentMarks.length > 0) {
        const avgPercentage =
          allStudentMarks.reduce((acc, m) => acc + Number(m.percentage ?? ((m.marksObtained / (m.maxMarks || 100)) * 100)), 0) /
          allStudentMarks.length;
        const estimatedCgpa = parseFloat(((avgPercentage / 100) * 10).toFixed(2));
        await Student.findByIdAndUpdate(sId, { 'academicProfile.cgpa': estimatedCgpa });
      }
    }

    res.status(200).json({
      success: true,
      message: `Successfully saved ${savedRecords.length} mark entries`,
      data: savedRecords
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get marks list with filters & RBAC enforcement
// @route   GET /api/marks
// @access  Private
exports.getMarks = async (req, res, next) => {
  try {
    const { student, department, semester, section, academicYear, subject, examType } = req.query;
    const query = {};

    if (subject) query.subject = subject;
    if (semester) query.semester = Number(semester);
    if (examType) query.examType = examType;

    if (req.user.role === 'student') {
      const selfStudent = await Student.findOne({ user: req.user._id });
      if (!selfStudent) {
        return res.status(404).json({ success: false, message: 'Student profile not found' });
      }
      if (student && extractId(student) !== extractId(selfStudent._id)) {
        return res.status(403).json({ success: false, message: 'Access denied. You can only view your own marks.' });
      }
      query.student = selfStudent._id;
    } else if (req.user.role === 'hod') {
      const hodDept = await resolveUserDepartmentId(req.user);
      const stuQuery = {};
      if (hodDept) stuQuery.department = hodDept;
      if (section) stuQuery.section = section;
      const deptStudents = await Student.find(stuQuery).select('_id');
      const allowedIds = deptStudents.map(s => extractId(s._id));
      if (student && !allowedIds.includes(extractId(student))) {
        return res.status(403).json({ success: false, message: 'HOD can only view marks for students in their own department.' });
      }
      query.student = student ? student : { $in: allowedIds };
    } else if (req.user.role === 'class_incharge') {
      const scope = await resolveInchargeClassScope(req.user);
      const stuQuery = {
        semester: semester ? Number(semester) : scope.semester,
        section: section || scope.section
      };
      if (scope.department) stuQuery.department = scope.department;
      const classStudents = await Student.find(stuQuery).select('_id');
      const allowedIds = classStudents.map(s => extractId(s._id));
      if (student && !allowedIds.includes(extractId(student))) {
        return res.status(403).json({ success: false, message: 'Class Incharge can only view marks for assigned class students.' });
      }
      query.student = student ? student : { $in: allowedIds };
    } else if (req.user.role === 'faculty') {
      const facDept = await resolveUserDepartmentId(req.user);
      if (student) {
        query.student = student;
      } else if (facDept) {
        const deptStudents = await Student.find({ department: facDept }).select('_id');
        query.student = { $in: deptStudents.map(s => s._id) };
      }
    } else {
      // Admin / Placement Officer
      if (student) {
        query.student = student;
      } else if (department || section) {
        const stuQuery = {};
        if (department) stuQuery.department = department;
        if (section) stuQuery.section = section;
        const matching = await Student.find(stuQuery).select('_id');
        query.student = { $in: matching.map(s => s._id) };
      }
    }

    const rawMarks = await Mark.find(query)
      .populate({
        path: 'student',
        select: 'name studentId rollNo department semester section',
        populate: { path: 'department', select: 'name code' }
      })
      .populate('subject', 'name code credits semester')
      .populate('evaluatedBy', 'name')
      .sort({ createdAt: -1 });

    let marks = rawMarks.map(computeMarkMetrics);
    if (academicYear) {
      marks = marks.filter(m => (m.academicYear || '2025-2026') === academicYear);
    }

    res.status(200).json({
      success: true,
      count: marks.length,
      data: marks
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get student full report card & subject performance (RBAC enforced)
// @route   GET /api/marks/student/:studentId
// @access  Private
exports.getStudentReportCard = async (req, res, next) => {
  try {
    const { studentId } = req.params;

    const student = await Student.findById(studentId).populate('department').populate('course');
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    if (req.user.role === 'student') {
      const selfStudent = await Student.findOne({ user: req.user._id });
      if (!selfStudent || extractId(selfStudent._id) !== extractId(studentId)) {
        return res.status(403).json({ success: false, message: 'Access denied. You can only view your own report card.' });
      }
    } else if (req.user.role === 'hod') {
      const hodDept = await resolveUserDepartmentId(req.user);
      if (hodDept && extractId(student.department) !== hodDept) {
        return res.status(403).json({ success: false, message: 'Access denied. Student is outside your department.' });
      }
    }

    const rawMarks = await Mark.find({ student: studentId })
      .populate('subject', 'name code credits semester type')
      .populate('evaluatedBy', 'name')
      .sort({ semester: 1 });

    const marks = rawMarks.map(computeMarkMetrics);

    // Group marks by semester & subject with semester summary metrics
    const semesterGroups = {};
    marks.forEach(mark => {
      const sem = mark.semester || 1;
      if (!semesterGroups[sem]) {
        semesterGroups[sem] = {
          semester: sem,
          marks: [],
          avgPercentage: 0,
          estimatedGpa: 0,
          subjectsCount: 0,
          passedCount: 0
        };
      }
      semesterGroups[sem].marks.push(mark);
    });

    Object.values(semesterGroups).forEach(group => {
      const totalPct = group.marks.reduce((acc, m) => acc + m.percentage, 0);
      group.avgPercentage = group.marks.length > 0 ? parseFloat((totalPct / group.marks.length).toFixed(1)) : 0;
      group.estimatedGpa = parseFloat(((group.avgPercentage / 100) * 10).toFixed(2));
      group.subjectsCount = new Set(group.marks.map(m => extractId(m.subject))).size;
      group.passedCount = group.marks.filter(m => m.grade !== 'F').length;
    });

    res.status(200).json({
      success: true,
      student,
      cgpa: student.academicProfile?.cgpa || 8.0,
      totalSubjectsEvaluated: marks.length,
      semesterGroups,
      marks
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get academic performance & CGPA analytics (Admin, HOD, Class Incharge, Faculty)
// @route   GET /api/marks/analytics
// @access  Private (Admin, HOD, Class Incharge, Faculty)
exports.getAcademicAnalytics = async (req, res, next) => {
  try {
    const { department, year, semester, section, academicYear, category } = req.query;
    const stuQuery = { status: 'Active' };

    if (req.user.role === 'hod') {
      const hodDept = await resolveUserDepartmentId(req.user);
      if (hodDept) stuQuery.department = hodDept;
    } else if (req.user.role === 'class_incharge') {
      const scope = await resolveInchargeClassScope(req.user);
      if (scope.department) stuQuery.department = scope.department;
      stuQuery.semester = scope.semester;
      stuQuery.section = scope.section;
    } else if (req.user.role === 'faculty') {
      const facDept = await resolveUserDepartmentId(req.user);
      if (facDept) stuQuery.department = facDept;
    } else if (department) {
      stuQuery.department = department;
    }

    if (year && req.user.role !== 'class_incharge') stuQuery.year = Number(year);
    if (semester && req.user.role !== 'class_incharge') stuQuery.semester = Number(semester);
    if (section && req.user.role !== 'class_incharge') stuQuery.section = section;

    const [departments, students] = await Promise.all([
      Department.find({ active: true }).lean(),
      Student.find(stuQuery).populate('department', 'name code').lean()
    ]);

    const rawMarks = await Mark.find({ student: { $in: students.map(s => s._id) } })
      .populate('subject', 'name code semester')
      .lean();

    let marks = rawMarks.map(computeMarkMetrics);
    if (year) {
      const sems = semestersForYear(year);
      if (sems) marks = marks.filter(m => sems.includes(Number(m.semester)));
    }
    if (semester) {
      marks = marks.filter(m => Number(m.semester) === Number(semester));
    }
    if (academicYear) {
      marks = marks.filter(m => (m.academicYear || '2025-2026') === academicYear);
    }

    // Categorize students based on CGPA ranges
    const ranges = [
      { key: 'distinction', category: 'Distinction', label: 'Distinction (9.0 - 10.0)', min: 9.0, max: 10.1, count: 0, students: [] },
      { key: 'firstClass', category: 'First Class', label: 'First Class (7.5 - 8.99)', min: 7.5, max: 9.0, count: 0, students: [] },
      { key: 'secondClass', category: 'Second Class', label: 'Second Class (6.0 - 7.49)', min: 6.0, max: 7.5, count: 0, students: [] },
      { key: 'needsSupport', category: 'Needs Support', label: 'Needs Support (< 6.0)', min: 0, max: 6.0, count: 0, students: [] }
    ];

    const deptPerfMap = {};
    departments.forEach(d => {
      deptPerfMap[extractId(d._id)] = {
        departmentId: d._id,
        name: d.name,
        code: d.code,
        studentCount: 0,
        cgpaSum: 0,
        maxCgpa: 0,
        minCgpa: 10,
        distinctionCount: 0,
        atRiskCount: 0,
        arrearStudents: 0,
        arrearsCount: 0,
        avgCgpa: 0
      };
    });

    const categorizedStudentsAll = [];
    students.forEach(s => {
      const cgpa = Number(s.academicProfile?.cgpa || 0);
      const arrears = Number(s.academicProfile?.arrears || 0);
      const att = Number(s.academicProfile?.overallAttendance || 0);
      const dId = extractId(s.department);

      const cat = ranges.find(r => cgpa >= r.min && cgpa < r.max) || ranges[3];
      cat.count += 1;
      const entry = {
        _id: s._id,
        studentId: s.studentId,
        name: s.name,
        department: s.department?.name || 'Dept',
        departmentCode: s.department?.code || 'DEPT',
        semester: s.semester,
        section: s.section,
        cgpa,
        overallAttendance: att,
        arrears,
        cgpaCategory: cat.category,
        category: cat.label
      };
      cat.students.push(entry);
      categorizedStudentsAll.push(entry);

      if (dId && deptPerfMap[dId]) {
        const dp = deptPerfMap[dId];
        dp.studentCount += 1;
        dp.cgpaSum += cgpa;
        if (cgpa > dp.maxCgpa) dp.maxCgpa = cgpa;
        if (cgpa < dp.minCgpa) dp.minCgpa = cgpa;
        if (cgpa >= 8.5) dp.distinctionCount += 1;
        if (cgpa < 6.5 || arrears > 0) dp.atRiskCount += 1;
        if (arrears > 0) dp.arrearStudents += 1;
        dp.arrearsCount += arrears;
      }
    });

    const deptPerformance = Object.values(deptPerfMap)
      .filter(d => d.studentCount > 0)
      .map(d => ({
        ...d,
        avgCgpa: parseFloat((d.cgpaSum / d.studentCount).toFixed(2)),
        minCgpa: d.studentCount > 0 ? d.minCgpa : 0
      }));

    // Semester-wise trends across marks
    const semTrendMap = {};
    const subjectMap = {};
    marks.forEach(m => {
      const sem = m.semester || 1;
      if (!semTrendMap[sem]) {
        semTrendMap[sem] = { semester: sem, label: `Sem ${sem}`, totalPct: 0, count: 0, passCount: 0 };
      }
      semTrendMap[sem].totalPct += m.percentage;
      semTrendMap[sem].count += 1;
      if (m.grade !== 'F') semTrendMap[sem].passCount += 1;

      const subId = extractId(m.subject) || 'SUB';
      if (!subjectMap[subId]) {
        subjectMap[subId] = {
          subjectId: subId,
          name: m.subject?.name || 'Subject',
          code: m.subject?.code || 'SUB',
          totalPct: 0,
          count: 0,
          passCount: 0
        };
      }
      subjectMap[subId].totalPct += m.percentage;
      subjectMap[subId].count += 1;
      if (m.grade !== 'F') subjectMap[subId].passCount += 1;
    });

    const semesterTrends = Object.values(semTrendMap)
      .sort((a, b) => a.semester - b.semester)
      .map(t => ({
        semester: t.semester,
        label: t.label,
        avgPercentage: parseFloat((t.totalPct / t.count).toFixed(1)),
        passRate: parseFloat(((t.passCount / t.count) * 100).toFixed(1)),
        evaluations: t.count
      }));

    const subjectAverages = Object.values(subjectMap).map(s => ({
      ...s,
      avgPercentage: parseFloat((s.totalPct / s.count).toFixed(1)),
      passRate: parseFloat(((s.passCount / s.count) * 100).toFixed(1))
    }));

    const overallAvgCgpa = students.length > 0
      ? parseFloat((students.reduce((acc, s) => acc + Number(s.academicProfile?.cgpa || 0), 0) / students.length).toFixed(2))
      : 0;

    const avgMarkPct = marks.length > 0
      ? parseFloat((marks.reduce((acc, m) => acc + m.percentage, 0) / marks.length).toFixed(1))
      : 0;

    const passRate = marks.length > 0
      ? parseFloat(((marks.filter(m => m.grade !== 'F').length / marks.length) * 100).toFixed(1))
      : 100;

    const filteredCategorized = category
      ? categorizedStudentsAll.filter(s => s.cgpaCategory.toLowerCase() === category.toLowerCase())
      : categorizedStudentsAll;

    res.status(200).json({
      success: true,
      summary: {
        totalStudents: students.length,
        overallAvgCgpa,
        avgCgpa: overallAvgCgpa,
        avgMarkPct,
        passRate,
        distinctionCount: students.filter(s => (s.academicProfile?.cgpa || 0) >= 9.0).length,
        studentsWithArrears: students.filter(s => Number(s.academicProfile?.arrears || 0) > 0).length,
        totalEvaluations: marks.length,
        totalMarksEntries: marks.length
      },
      cgpaRanges: ranges.map(r => ({
        key: r.key,
        category: r.category,
        label: r.label,
        count: r.count
      })),
      categorizedStudents: filteredCategorized,
      categorizedBuckets: ranges,
      deptPerformance,
      semesterTrends,
      subjectAverages
    });
  } catch (err) {
    next(err);
  }
};
