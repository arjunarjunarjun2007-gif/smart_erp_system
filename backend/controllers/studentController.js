const Student = require('../models/Student');
const User = require('../models/User');
const Course = require('../models/Course');
const Attendance = require('../models/Attendance');
const Mark = require('../models/Mark');
const Fee = require('../models/Fee');
const Application = require('../models/Application');
const AIPrediction = require('../models/AIPrediction');
const { extractId, resolveUserDepartmentId, resolveInchargeClassScope, escapeRegex } = require('../utils/rbacScope');
const { calculateNetFeeAmount, generateBillNo, PLACEMENT_FEE_DEFAULT } = require('../utils/feeRules');
const { syncStudentProfile } = require('../utils/syncStudentProfile');

// @desc    Get all students with filter, search, pagination
// @route   GET /api/students
// @access  Private (Admin, Faculty, Placement Officer)
exports.getStudents = async (req, res, next) => {
  try {
    const {
      search,
      department,
      course,
      year,
      semester,
      section,
      status,
      quota,
      residence,
      lowAttendance,
      minCgpa,
      maxCgpa,
      page = 1,
      limit = 20,
      sortBy = 'name',
      sortOrder = 'asc'
    } = req.query;

    const query = {};

    if (search) {
      const safeSearch = escapeRegex(search);
      query.$or = [
        { name: { $regex: safeSearch, $options: 'i' } },
        { studentId: { $regex: safeSearch, $options: 'i' } },
        { email: { $regex: safeSearch, $options: 'i' } },
        { phone: { $regex: safeSearch, $options: 'i' } }
      ];
    }

    if (req.user && req.user.role === 'hod') {
      const hodDept = await resolveUserDepartmentId(req.user);
      if (hodDept) query.department = hodDept;
      else if (department) query.department = department;
    } else if (req.user && req.user.role === 'faculty') {
      const facDept = await resolveUserDepartmentId(req.user);
      if (facDept) query.department = facDept;
      else if (department) query.department = department;
    } else if (department) {
      query.department = department;
    }
    if (course) query.course = course;
    if (year) query.year = Number(year);
    if (semester) query.semester = Number(semester);
    if (section) query.section = section;
    if (status) query.status = status;
    if (quota) query.admissionQuota = quota;
    if (residence) query.residenceType = residence;
    if (lowAttendance === 'true') {
      query['academicProfile.overallAttendance'] = { $lt: 75 };
    }
    if (minCgpa !== undefined && minCgpa !== '' || maxCgpa !== undefined && maxCgpa !== '') {
      query['academicProfile.cgpa'] = {};
      if (minCgpa !== undefined && minCgpa !== '') query['academicProfile.cgpa'].$gte = Number(minCgpa);
      if (maxCgpa !== undefined && maxCgpa !== '') query['academicProfile.cgpa'].$lte = Number(maxCgpa);
    }

    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const total = await Student.countDocuments(query);
    const students = await Student.find(query)
      .populate('department', 'name code')
      .populate('course', 'name code degreeType')
      .sort(sortOptions)
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.status(200).json({
      success: true,
      count: students.length,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: Number(page),
      data: students
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single student details with 360 overview
// @route   GET /api/students/:id
// @access  Private
exports.getStudentById = async (req, res, next) => {
  try {
    // Fees Officers only have read access to student directory & fee records, not full academic dossiers
    if (req.user.role === 'fee_manager') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Fees Management role cannot access individual academic/attendance dossiers.'
      });
    }

    // If role is student, ensure they only view their own profile unless admin/faculty
    if (req.user.role === 'student') {
      const selfStudent = await Student.findOne({ user: req.user._id });
      if (!selfStudent || selfStudent._id.toString() !== req.params.id) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. You can only view your own student profile.'
        });
      }
    }

    const student = await Student.findById(req.params.id)
      .populate('department')
      .populate('course')
      .populate('user', 'email username avatar');

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found.'
      });
    }

    if (req.user.role === 'hod') {
      const hodDept = await resolveUserDepartmentId(req.user);
      const stuDept = extractId(student.department);
      if (hodDept && stuDept && hodDept !== stuDept) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. You can only view students from your own department.'
        });
      }
    } else if (req.user.role === 'class_incharge') {
      const scope = await resolveInchargeClassScope(req.user);
      const stuDept = extractId(student.department);
      if (scope.department && stuDept && scope.department !== stuDept) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. Student is outside your assigned department.'
        });
      }
    }

    // Fetch related records
    const attendanceRecords = await Attendance.find({
      'records.student': student._id
    }).populate('subject', 'name code credits').sort({ date: -1 });

    const marks = await Mark.find({ student: student._id })
      .populate('subject', 'name code credits')
      .populate('evaluatedBy', 'name')
      .sort({ semester: 1, examType: 1 });

    const fees = await Fee.find({ student: student._id }).sort({ dueDate: 1 });

    const applications = await Application.find({ student: student._id })
      .populate({
        path: 'drive',
        populate: { path: 'company', select: 'name logo' }
      })
      .sort({ appliedDate: -1 });

    const aiPredictions = await AIPrediction.find({ student: student._id })
      .sort({ generatedAt: -1 })
      .limit(3);

    res.status(200).json({
      success: true,
      student,
      attendanceRecords,
      marks,
      fees,
      applications,
      aiPredictions
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Create new student
// @route   POST /api/students
// @access  Private (Admin)
exports.createStudent = async (req, res, next) => {
  try {
    const {
      studentId,
      name,
      dob,
      gender,
      email,
      phone,
      department,
      course,
      year,
      semester,
      section,
      admissionYear,
      admissionQuota = 'GQ',
      isFirstGraduate = false,
      residenceType = 'Day Scholar',
      busRouteNumber = '',
      hostelRoomNumber = '',
      address,
      parentDetails,
      academicProfile,
      createAccount = true
    } = req.body;

    // HOD auto-sets department to their own department
    let resolvedDept = department;
    if (req.user.role === 'hod') {
      resolvedDept = await resolveUserDepartmentId(req.user) || department;
    }

    let resolvedCourse = course;
    if (!resolvedCourse && resolvedDept) {
      const foundCourse = await Course.findOne({ department: resolvedDept });
      if (foundCourse) resolvedCourse = foundCourse._id;
    }

    if (!studentId || !email || !req.body.name) {
      return res.status(400).json({
        success: false,
        message: 'Student ID, Name, and Email are required fields.'
      });
    }

    // Check if ID or email already exists
    const existing = await Student.findOne({
      $or: [{ studentId: String(studentId).trim().toUpperCase() }, { email: String(email).trim().toLowerCase() }]
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'Student ID or Email already exists.'
      });
    }

    const student = new Student({
      studentId: studentId.toUpperCase(),
      name,
      dob,
      gender,
      email: email.toLowerCase(),
      phone,
      department: resolvedDept,
      course: resolvedCourse,
      year,
      semester,
      section,
      admissionYear,
      admissionQuota,
      isFeeExempted: admissionQuota === '7.5',
      isFirstGraduate: Boolean(isFirstGraduate),
      residenceType,
      busRouteNumber: residenceType === 'Day Scholar' ? busRouteNumber : '',
      hostelRoomNumber: residenceType === 'Hosteller' ? hostelRoomNumber : '',
      address,
      parentDetails,
      academicProfile
    });

    if (createAccount) {
      // Dynamic password: last 4 digits of studentId + @ + birth year
      const last4 = studentId.slice(-4);
      const birthYear = dob ? new Date(dob).getFullYear() : '2003';
      const dynamicPassword = `${last4}@${birthYear}`;

      const user = new User({
        username: studentId.toLowerCase(),
        email: email.toLowerCase(),
        name,
        password: dynamicPassword,
        role: 'student',
        department: resolvedDept,
        studentProfile: student._id
      });
      await user.save();
      student.user = user._id;
    }

    await student.save();

    // Auto-create Tuition fee invoice (applying 7.5% exemption or First Graduate ₹25,000 reduction)
    const rawTuition = admissionQuota === 'MQ' ? 85000 : 45000;
    const tuitionCalc = calculateNetFeeAmount({
      baseAmount: rawTuition,
      feeCategory: 'Tuition fee',
      student
    });
    const tuitionBillNo = generateBillNo();
    await Fee.create({
      billNo: tuitionBillNo,
      student: student._id,
      registerNumber: student.studentId,
      department: student.department,
      year: student.year || 1,
      semester: semester || 1,
      feeCategory: 'Tuition fee',
      feeType: 'Tuition',
      title: `Semester ${semester || 1} Tuition & Academic Fee`,
      academicYear: '2025-2026',
      originalAmount: tuitionCalc.originalAmount,
      concessionAmount: tuitionCalc.concessionAmount,
      concessionLabel: tuitionCalc.concessionLabel,
      totalAmount: tuitionCalc.finalAmount,
      amount: tuitionCalc.finalAmount,
      paidAmount: 0,
      pendingAmount: tuitionCalc.finalAmount,
      isWaived: tuitionCalc.isWaived,
      waiverReason: tuitionCalc.waiverReason,
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      status: tuitionCalc.isWaived ? 'Paid' : 'Pending',
      remarks: tuitionCalc.isWaived
        ? '7.5% Govt Scheme — Tuition Waived (Placement Fee Payable)'
        : tuitionCalc.concessionLabel || `Semester ${semester || 1} Tuition Fee`
    });

    // Always generate Placement Fee (including 7.5% Govt Reservation students)
    const placementCalc = calculateNetFeeAmount({
      baseAmount: admissionQuota === 'MQ' ? 8000 : PLACEMENT_FEE_DEFAULT,
      feeCategory: 'Placement fee',
      student
    });
    await Fee.create({
      billNo: generateBillNo(),
      student: student._id,
      registerNumber: student.studentId,
      department: student.department,
      year: student.year || 1,
      semester: semester || 1,
      feeCategory: 'Placement fee',
      feeType: 'Placement fee',
      title: 'Placement Training, Soft Skills & Career Development Fee',
      academicYear: '2025-2026',
      originalAmount: placementCalc.originalAmount,
      concessionAmount: 0,
      concessionLabel: '',
      totalAmount: placementCalc.finalAmount,
      amount: placementCalc.finalAmount,
      paidAmount: 0,
      pendingAmount: placementCalc.finalAmount,
      isWaived: false,
      dueDate: new Date(Date.now() + 40 * 24 * 60 * 60 * 1000),
      status: 'Pending',
      remarks: admissionQuota === '7.5' ? 'Placement Fee payable by 7.5% Government Reservation student.' : 'Campus Placement Readiness Fee'
    });

    res.status(201).json({
      success: true,
      message: 'Student created successfully',
      data: student
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update student
// @route   PUT /api/students/:id
// @access  Private (Admin, Faculty)
exports.updateStudent = async (req, res, next) => {
  try {
    let student = await Student.findById(req.params.id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found.'
      });
    }

    if (req.user.role === 'student' && student.user?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You can only update your own student profile.' });
    }

    if (req.user.role === 'hod') {
      const hodDept = await resolveUserDepartmentId(req.user);
      const stuDept = extractId(student.department);
      if (hodDept && stuDept && hodDept !== stuDept) {
        return res.status(403).json({ success: false, message: 'HOD can only update students within their own department.' });
      }
    }

    const updates = req.user.role === 'student'
      ? ['name', 'email', 'phone', 'address', 'parentDetails'].reduce((acc, key) => {
          if (req.body[key] !== undefined) acc[key] = req.body[key];
          return acc;
        }, {})
      : { ...req.body };

    if (updates.course === '') delete updates.course;
    if (updates.department === '') delete updates.department;
    const { student: syncedStudent } = await syncStudentProfile(req.params.id, updates, { actorRole: req.user.role });
    // Also apply any direct non-sync fields like academicProfile fields or status safely
    const extraFields = {};
    if (updates.status) extraFields.status = updates.status;
    if (updates.bloodGroup) extraFields.bloodGroup = updates.bloodGroup;
    if (Object.keys(extraFields).length > 0) {
      await Student.findByIdAndUpdate(req.params.id, extraFields);
    }

    student = await Student.findById(syncedStudent._id || req.params.id).populate('department').populate('course');

    res.status(200).json({
      success: true,
      message: 'Student updated successfully',
      data: student
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete student
// @route   DELETE /api/students/:id
// @access  Private (Admin, HOD)
exports.deleteStudent = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found.'
      });
    }

    // HOD can only delete students in their own department
    if (req.user.role === 'hod') {
      const hodDept = (req.user.department?._id || req.user.department || req.user.facultyProfile?.department?._id || req.user.facultyProfile?.department)?.toString();
      const studentDept = (student.department?._id || student.department)?.toString();
      console.log('deleteStudent check - HOD Dept:', hodDept, 'Student Dept:', studentDept);
      if (hodDept && studentDept && hodDept !== studentDept) {
        return res.status(403).json({
          success: false,
          message: 'You can only delete students from your own department.'
        });
      }
    }

    // Cascade cleanup — remove related records
    if (student.user) {
      await User.findByIdAndDelete(student.user);
    }
    await Fee.deleteMany({ student: student._id });
    await Attendance.updateMany(
      { 'records.student': student._id },
      { $pull: { records: { student: student._id } } }
    );
    await Mark.deleteMany({ student: student._id });

    await Student.findByIdAndDelete(student._id);

    res.status(200).json({
      success: true,
      message: 'Student deleted successfully.'
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Export students as CSV / Excel / JSON
// @route   GET /api/students/export
// @access  Private (Admin, Faculty, HOD, Class Incharge, Placement Officer)
exports.exportStudents = async (req, res, next) => {
  try {
    const {
      format = 'json',
      search,
      department,
      year,
      semester,
      section,
      quota,
      residence,
      lowAttendance,
      minCgpa,
      maxCgpa
    } = req.query;

    const query = { status: 'Active' };
    if (req.user && req.user.role === 'hod') {
      const hodDept = await resolveUserDepartmentId(req.user);
      if (hodDept) query.department = hodDept;
    } else if (req.user && req.user.role === 'class_incharge') {
      const scope = await resolveInchargeClassScope(req.user);
      if (scope.department) query.department = scope.department;
      query.year = scope.year;
      query.semester = scope.semester;
      query.section = scope.section;
    } else if (department) {
      query.department = department;
    }

    if (search) {
      const safeSearch = escapeRegex(search);
      query.$or = [
        { name: { $regex: safeSearch, $options: 'i' } },
        { studentId: { $regex: safeSearch, $options: 'i' } },
        { email: { $regex: safeSearch, $options: 'i' } },
        { phone: { $regex: safeSearch, $options: 'i' } }
      ];
    }
    if (year) query.year = Number(year);
    if (semester) query.semester = Number(semester);
    if (section) query.section = section;
    if (quota) query.admissionQuota = quota;
    if (residence) query.residenceType = residence;
    if (lowAttendance === 'true') {
      query['academicProfile.overallAttendance'] = { $lt: 75 };
    }
    if ((minCgpa !== undefined && minCgpa !== '') || (maxCgpa !== undefined && maxCgpa !== '')) {
      query['academicProfile.cgpa'] = {};
      if (minCgpa !== undefined && minCgpa !== '') query['academicProfile.cgpa'].$gte = Number(minCgpa);
      if (maxCgpa !== undefined && maxCgpa !== '') query['academicProfile.cgpa'].$lte = Number(maxCgpa);
    }

    const students = await Student.find(query)
      .populate('department', 'name code')
      .populate('course', 'name code')
      .lean();

    const headers = ['Student ID', 'Name', 'Email', 'Phone', 'Department', 'Course', 'Year', 'Semester', 'Section', 'Admission Quota', 'Accommodation', 'Route/Room', 'Fee Exemption', 'CGPA', 'Attendance %'];
    const mapRow = (s) => [
      s.studentId || '',
      s.name || '',
      s.email || '',
      s.phone || '',
      s.department?.name || '',
      s.course?.name || '',
      s.year ?? '',
      s.semester ?? '',
      s.section || '',
      s.admissionQuota === '7.5' ? '7.5% Govt School Reservation' : s.admissionQuota === 'MQ' ? 'Management Quota (MQ)' : 'Government Quota (GQ)',
      s.residenceType || 'Day Scholar',
      s.residenceType === 'Hosteller' ? (s.hostelRoomNumber || 'Hostel Room') : (s.busRouteNumber || 'Bus Route'),
      s.admissionQuota === '7.5' || s.isFeeExempted ? '100% Free / Govt Scheme' : 'Standard Fee',
      s.academicProfile?.cgpa ?? '',
      s.academicProfile?.overallAttendance ?? ''
    ];

    if (format === 'csv') {
      const rows = students.map(s => mapRow(s).map((val, idx) => (
        [1, 4, 5, 11].includes(idx) ? `"${String(val).replace(/"/g, '""')}"` : val
      )).join(','));

      const csvContent = [headers.join(','), ...rows].join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="students_export.csv"');
      return res.status(200).send(csvContent);
    }

    if (format === 'excel' || format === 'xlsx') {
      const escXml = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      const headerXml = `<Row>${headers.map(h => `<Cell ss:StyleID="Header"><Data ss:Type="String">${escXml(h)}</Data></Cell>`).join('')}</Row>`;
      const dataXml = students.map(s => {
        const vals = mapRow(s);
        return `<Row>${vals.map((val, idx) => {
          const isNum = [6, 7, 13, 14].includes(idx) && val !== '' && !isNaN(Number(val));
          return `<Cell><Data ss:Type="${isNum ? 'Number' : 'String'}">${escXml(val)}</Data></Cell>`;
        }).join('')}</Row>`;
      }).join('');

      const xml = `<?xml version="1.0"?>\n<?mso-application progid="Excel.Sheet"?>\n<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">\n<Styles><Style ss:ID="Header"><Font ss:Bold="1"/></Style></Styles>\n<Worksheet ss:Name="Students"><Table>${headerXml}${dataXml}</Table></Worksheet>\n</Workbook>`;
      res.setHeader('Content-Type', 'application/vnd.ms-excel');
      res.setHeader('Content-Disposition', 'attachment; filename="students_export.xls"');
      return res.status(200).send(xml);
    }

    res.status(200).json({
      success: true,
      data: students
    });
  } catch (err) {
    next(err);
  }
};
