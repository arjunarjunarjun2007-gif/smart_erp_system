const ClassIncharge = require('../models/ClassIncharge');
const User = require('../models/User');
const Faculty = require('../models/Faculty');
const Department = require('../models/Department');
const Student = require('../models/Student');
const { extractId } = require('../utils/rbacScope');

/**
 * Resolve & enrich ClassIncharge record with department, linked User, and class student counts.
 */
function buildInchargeResponse(record, userDoc, classStudents) {
  const obj = typeof record.toObject === 'function' ? record.toObject() : { ...record };
  const deptId = extractId(obj.department);
  const matchingByScope = classStudents.filter(
    (s) =>
      extractId(s.department) === deptId &&
      Number(s.semester) === Number(obj.semester) &&
      String(s.section || 'A').toUpperCase() === String(obj.section || 'A').toUpperCase()
  );

  const explicitIds = new Set((obj.assignedStudents || []).map((id) => extractId(id)));
  const assignedRoster = classStudents.filter((s) => explicitIds.has(extractId(s._id)));
  const roster = assignedRoster.length > 0 ? assignedRoster : matchingByScope;

  const isActive = obj.accountStatus !== 'Inactive' && (!userDoc || userDoc.status === 'active');

  return {
    ...obj,
    accountStatus: isActive ? 'Active' : 'Inactive',
    userStatus: userDoc?.status || (isActive ? 'active' : 'inactive'),
    lastLogin: userDoc?.lastLogin || null,
    assignedStudentsCount: roster.length,
    assignedStudentsPreview: roster.slice(0, 8).map((s) => ({
      _id: s._id,
      studentId: s.studentId,
      name: s.name,
      semester: s.semester,
      section: s.section
    }))
  };
}

// @desc    Get all Class Incharge accounts with search, filters & summary metrics
// @route   GET /api/class-incharges
// @access  Private (Admin)
exports.getClassIncharges = async (req, res, next) => {
  try {
    const { search, department, academicYear, year, semester, section, status } = req.query;

    const query = {};
    if (department) query.department = department;
    if (academicYear) query.academicYear = academicYear;
    if (year) query.year = Number(year);
    if (semester) query.semester = Number(semester);
    if (section) query.section = String(section).toUpperCase();
    if (status) query.accountStatus = status;

    const [records, users, allStudents, departments, faculty] = await Promise.all([
      ClassIncharge.find(query)
        .populate('department', 'name code')
        .populate('faculty', 'facultyId name designation')
        .sort({ createdAt: -1 }),
      User.find({ role: 'class_incharge' }).select('username email status lastLogin assignedClass facultyProfile'),
      Student.find({ status: 'Active' }).select('name studentId department year semester section academicProfile'),
      Department.find({ active: true }).select('name code').sort({ name: 1 }),
      Faculty.find({ active: true }).select('facultyId name email phone department designation').sort({ name: 1 })
    ]);

    const userMap = new Map(users.map((u) => [extractId(u._id), u]));

    let enriched = records.map((rec) => {
      const u = userMap.get(extractId(rec.user)) || users.find((usr) => usr.username === rec.loginId?.toLowerCase());
      return buildInchargeResponse(rec, u, allStudents);
    });

    if (search) {
      const q = String(search).trim().toLowerCase();
      enriched = enriched.filter(
        (c) =>
          c.name?.toLowerCase().includes(q) ||
          c.employeeId?.toLowerCase().includes(q) ||
          c.loginId?.toLowerCase().includes(q) ||
          c.email?.toLowerCase().includes(q) ||
          c.className?.toLowerCase().includes(q) ||
          c.department?.name?.toLowerCase().includes(q)
      );
    }

    const activeCount = enriched.filter((c) => c.accountStatus === 'Active').length;
    const inactiveCount = enriched.filter((c) => c.accountStatus === 'Inactive').length;
    const totalAssignedStudents = enriched.reduce((sum, c) => sum + Number(c.assignedStudentsCount || 0), 0);

    res.status(200).json({
      success: true,
      count: enriched.length,
      summary: {
        totalIncharges: enriched.length,
        activeCount,
        inactiveCount,
        totalAssignedStudents,
        departmentsCount: departments.length
      },
      data: enriched,
      departments,
      faculty,
      students: allStudents
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single Class Incharge detailed profile + assigned students
// @route   GET /api/class-incharges/:id
// @access  Private (Admin)
exports.getClassInchargeById = async (req, res, next) => {
  try {
    const record = await ClassIncharge.findById(req.params.id)
      .populate('department', 'name code')
      .populate('faculty', 'facultyId name designation qualification');

    if (!record) {
      return res.status(404).json({ success: false, message: 'Class Incharge record not found.' });
    }

    const [userDoc, allStudents] = await Promise.all([
      record.user ? User.findById(record.user).select('username email status lastLogin assignedClass') : null,
      Student.find({ status: 'Active' })
        .populate('department', 'name code')
        .select('name studentId email phone department year semester section academicProfile')
    ]);

    const summary = buildInchargeResponse(record, userDoc, allStudents);
    const deptId = extractId(record.department);
    const classRoster = allStudents.filter((s) => {
      const explicit = (record.assignedStudents || []).some((sid) => extractId(sid) === extractId(s._id));
      const scopeMatch =
        extractId(s.department) === deptId &&
        Number(s.semester) === Number(record.semester) &&
        String(s.section || 'A').toUpperCase() === String(record.section || 'A').toUpperCase();
      return explicit || scopeMatch;
    });

    res.status(200).json({
      success: true,
      data: {
        ...summary,
        classRoster
      }
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Create a new Class Incharge with unique Login ID & hashed password
// @route   POST /api/class-incharges
// @access  Private (Admin)
exports.createClassIncharge = async (req, res, next) => {
  try {
    const {
      name,
      employeeId,
      loginId,
      email,
      phone,
      department,
      academicYear = '2025-2026',
      year,
      semester = 5,
      className,
      section = 'A',
      password,
      accountStatus = 'Active',
      existingFacultyId,
      studentIds = []
    } = req.body;

    if (!name || !email || !phone || !department || !employeeId) {
      return res.status(400).json({
        success: false,
        message: 'Name, Employee ID, Email, Phone Number, and Department are required.'
      });
    }

    if (!password || String(password).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Initial password must be at least 6 characters.'
      });
    }

    const dept = await Department.findById(department);
    if (!dept) {
      return res.status(404).json({ success: false, message: 'Selected department not found.' });
    }

    const normEmpId = String(employeeId).trim().toUpperCase();
    const fallbackNum = Math.floor(100 + Math.random() * 899);
    const normLoginId = String(loginId || `INC${normEmpId.replace(/\D/g, '') || fallbackNum}`).trim().toUpperCase();
    const normEmail = String(email).trim().toLowerCase();
    const normUsername = normLoginId.toLowerCase();
    const normSection = String(section || 'A').trim().toUpperCase();
    const semNum = Number(semester) || 5;
    const yearNum = Number(year || Math.ceil(semNum / 2)) || 3;
    const resolvedClassName = String(className || `${dept.code} Year ${yearNum} - Sec ${normSection}`).trim();

    // Prevent duplicates
    const dupIncharge = await ClassIncharge.findOne({
      $or: [{ loginId: normLoginId }, { employeeId: normEmpId }, { email: normEmail }]
    });
    if (dupIncharge) {
      return res.status(400).json({
        success: false,
        message: `Duplicate Class Incharge record: Login ID "${normLoginId}", Employee ID "${normEmpId}", or Email "${normEmail}" already exists.`
      });
    }

    const dupUser = await User.findOne({
      $or: [{ username: normUsername }, { email: normEmail }]
    });
    if (dupUser) {
      return res.status(400).json({
        success: false,
        message: `An account with Login ID "${normLoginId}" or Email "${normEmail}" already exists.`
      });
    }

    // Link existing Faculty profile or create a Faculty profile reference
    let facDoc = existingFacultyId ? await Faculty.findById(existingFacultyId) : await Faculty.findOne({ facultyId: normEmpId });
    if (facDoc) {
      facDoc.isClassIncharge = true;
      facDoc.department = dept._id;
      facDoc.assignedClass = {
        year: yearNum,
        semester: semNum,
        section: normSection,
        academicYear,
        className: resolvedClassName
      };
      await facDoc.save();
    } else {
      facDoc = await Faculty.create({
        facultyId: normEmpId,
        name: String(name).trim(),
        email: normEmail,
        phone: String(phone).trim(),
        department: dept._id,
        designation: 'Assistant Professor',
        isClassIncharge: true,
        assignedClass: {
          year: yearNum,
          semester: semNum,
          section: normSection,
          academicYear,
          className: resolvedClassName
        }
      });
    }

    const userStatus = accountStatus === 'Inactive' ? 'inactive' : 'active';

    // Password is automatically salted + bcrypt-hashed inside User pre-save hook
    const newUser = await User.create({
      username: normUsername,
      email: normEmail,
      password: String(password),
      name: String(name).trim(),
      phone: String(phone).trim(),
      designation: 'Class Incharge',
      role: 'class_incharge',
      department: dept._id,
      facultyProfile: facDoc._id,
      assignedClass: {
        year: yearNum,
        semester: semNum,
        section: normSection,
        academicYear,
        className: resolvedClassName,
        department: dept._id
      },
      status: userStatus,
      isCustomCredentials: true
    });

    if (!facDoc.user) {
      facDoc.user = newUser._id;
      await facDoc.save();
    }

    // Optionally assign selected students directly into this class
    const cleanStudentIds = Array.isArray(studentIds) ? studentIds.filter(Boolean) : [];
    if (cleanStudentIds.length > 0) {
      await Student.updateMany(
        { _id: { $in: cleanStudentIds } },
        {
          $set: {
            department: dept._id,
            year: yearNum,
            semester: semNum,
            section: normSection
          }
        }
      );
    }

    const classIncharge = await ClassIncharge.create({
      user: newUser._id,
      faculty: facDoc._id,
      employeeId: normEmpId,
      loginId: normLoginId,
      name: String(name).trim(),
      email: normEmail,
      phone: String(phone).trim(),
      department: dept._id,
      academicYear,
      year: yearNum,
      semester: semNum,
      className: resolvedClassName,
      section: normSection,
      assignedStudents: cleanStudentIds,
      accountStatus: accountStatus === 'Inactive' ? 'Inactive' : 'Active',
      credentialsUpdatedAt: new Date()
    });

    const populated = await ClassIncharge.findById(classIncharge._id).populate('department', 'name code');

    res.status(201).json({
      success: true,
      message: `Class Incharge "${name}" created successfully with Login ID "${normLoginId}".`,
      data: populated
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update Class Incharge profile, assigned class/section & student roster
// @route   PUT /api/class-incharges/:id
// @access  Private (Admin)
exports.updateClassIncharge = async (req, res, next) => {
  try {
    const existing = await ClassIncharge.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Class Incharge record not found.' });
    }

    const {
      name,
      employeeId,
      loginId,
      email,
      phone,
      department,
      academicYear,
      year,
      semester,
      className,
      section,
      accountStatus,
      studentIds
    } = req.body;

    const normEmpId = employeeId ? String(employeeId).trim().toUpperCase() : existing.employeeId;
    const normLoginId = loginId ? String(loginId).trim().toUpperCase() : existing.loginId;
    const normEmail = email ? String(email).trim().toLowerCase() : existing.email;
    const targetDeptId = department || existing.department;

    // Duplicate check excluding current record
    const dup = await ClassIncharge.findOne({
      _id: { $ne: existing._id },
      $or: [{ loginId: normLoginId }, { employeeId: normEmpId }, { email: normEmail }]
    });
    if (dup) {
      return res.status(400).json({
        success: false,
        message: 'Another Class Incharge already uses that Login ID, Employee ID, or Email.'
      });
    }

    if (name) existing.name = String(name).trim();
    existing.employeeId = normEmpId;
    existing.loginId = normLoginId;
    existing.email = normEmail;
    if (phone) existing.phone = String(phone).trim();
    existing.department = targetDeptId;
    if (academicYear) existing.academicYear = String(academicYear).trim();
    if (semester !== undefined && semester !== '') existing.semester = Number(semester);
    if (year !== undefined && year !== '') existing.year = Number(year);
    else if (semester) existing.year = Math.ceil(Number(semester) / 2);
    if (section) existing.section = String(section).trim().toUpperCase();
    if (className) existing.className = String(className).trim();
    if (accountStatus) existing.accountStatus = accountStatus === 'Inactive' ? 'Inactive' : 'Active';

    if (Array.isArray(studentIds)) {
      existing.assignedStudents = studentIds.filter(Boolean);
      if (existing.assignedStudents.length > 0) {
        await Student.updateMany(
          { _id: { $in: existing.assignedStudents } },
          {
            $set: {
              department: existing.department,
              year: existing.year,
              semester: existing.semester,
              section: existing.section
            }
          }
        );
      }
    }

    await existing.save();

    // Sync linked User account
    if (existing.user) {
      await User.findByIdAndUpdate(existing.user, {
        name: existing.name,
        username: existing.loginId.toLowerCase(),
        email: existing.email,
        phone: existing.phone,
        department: existing.department,
        status: existing.accountStatus === 'Inactive' ? 'inactive' : 'active',
        assignedClass: {
          year: existing.year,
          semester: existing.semester,
          section: existing.section,
          academicYear: existing.academicYear,
          className: existing.className,
          department: existing.department
        }
      });
    }

    // Sync linked Faculty profile
    if (existing.faculty) {
      await Faculty.findByIdAndUpdate(existing.faculty, {
        name: existing.name,
        phone: existing.phone,
        department: existing.department,
        isClassIncharge: existing.accountStatus === 'Active',
        assignedClass: {
          year: existing.year,
          semester: existing.semester,
          section: existing.section,
          academicYear: existing.academicYear,
          className: existing.className
        }
      });
    }

    const updated = await ClassIncharge.findById(existing._id).populate('department', 'name code');
    res.status(200).json({
      success: true,
      message: `Class Incharge "${existing.name}" updated successfully.`,
      data: updated
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Activate or deactivate a Class Incharge account
// @route   PUT /api/class-incharges/:id/status
// @access  Private (Admin)
exports.toggleInchargeStatus = async (req, res, next) => {
  try {
    const existing = await ClassIncharge.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Class Incharge record not found.' });
    }

    const nextStatus = req.body.accountStatus || (existing.accountStatus === 'Active' ? 'Inactive' : 'Active');
    existing.accountStatus = nextStatus === 'Inactive' ? 'Inactive' : 'Active';
    await existing.save();

    if (existing.user) {
      await User.findByIdAndUpdate(existing.user, {
        status: existing.accountStatus === 'Inactive' ? 'inactive' : 'active'
      });
    }
    if (existing.faculty) {
      await Faculty.findByIdAndUpdate(existing.faculty, {
        isClassIncharge: existing.accountStatus === 'Active'
      });
    }

    res.status(200).json({
      success: true,
      message: `Class Incharge account is now ${existing.accountStatus}.`,
      data: existing
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Securely reset Class Incharge Login ID / hashed password
// @route   PUT /api/class-incharges/:id/reset-credentials
// @access  Private (Admin)
exports.resetInchargeCredentials = async (req, res, next) => {
  try {
    const { loginId, newPassword } = req.body;
    const existing = await ClassIncharge.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Class Incharge record not found.' });
    }

    if (!newPassword || String(newPassword).length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters.' });
    }

    let nextLoginId = existing.loginId;
    if (loginId && String(loginId).trim()) {
      nextLoginId = String(loginId).trim().toUpperCase();
      const dup = await ClassIncharge.findOne({ _id: { $ne: existing._id }, loginId: nextLoginId });
      if (dup) {
        return res.status(400).json({ success: false, message: `Login ID "${nextLoginId}" is already taken.` });
      }
      const dupUser = await User.findOne({ _id: { $ne: existing.user }, username: nextLoginId.toLowerCase() });
      if (dupUser) {
        return res.status(400).json({ success: false, message: `Username "${nextLoginId}" is already taken.` });
      }
      existing.loginId = nextLoginId;
    }

    existing.credentialsUpdatedAt = new Date();
    await existing.save();

    const userDoc = existing.user
      ? await User.findById(existing.user).select('+password')
      : await User.findOne({ role: 'class_incharge', email: existing.email }).select('+password');

    if (userDoc) {
      userDoc.username = nextLoginId.toLowerCase();
      userDoc.password = String(newPassword);
      userDoc.isCustomCredentials = true;
      await userDoc.save();
    } else {
      const createdUser = await User.create({
        username: nextLoginId.toLowerCase(),
        email: existing.email,
        password: String(newPassword),
        name: existing.name,
        phone: existing.phone,
        designation: 'Class Incharge',
        role: 'class_incharge',
        department: existing.department,
        facultyProfile: existing.faculty,
        assignedClass: {
          year: existing.year,
          semester: existing.semester,
          section: existing.section,
          academicYear: existing.academicYear,
          className: existing.className,
          department: existing.department
        },
        status: existing.accountStatus === 'Inactive' ? 'inactive' : 'active',
        isCustomCredentials: true
      });
      existing.user = createdUser._id;
      await existing.save();
    }

    res.status(200).json({
      success: true,
      message: `Login credentials securely updated for ${existing.name} (Login ID: ${nextLoginId}).`
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Assign students to a Class Incharge's class
// @route   PUT /api/class-incharges/:id/assign-students
// @access  Private (Admin)
exports.assignStudentsToClass = async (req, res, next) => {
  try {
    const { studentIds = [] } = req.body;
    const existing = await ClassIncharge.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Class Incharge record not found.' });
    }

    const cleanIds = Array.isArray(studentIds) ? studentIds.filter(Boolean) : [];
    existing.assignedStudents = cleanIds;
    await existing.save();

    if (cleanIds.length > 0) {
      await Student.updateMany(
        { _id: { $in: cleanIds } },
        {
          $set: {
            department: existing.department,
            year: existing.year,
            semester: existing.semester,
            section: existing.section
          }
        }
      );
    }

    res.status(200).json({
      success: true,
      message: `Assigned ${cleanIds.length} student(s) to ${existing.className}.`,
      data: existing
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Remove a Class Incharge account & profile
// @route   DELETE /api/class-incharges/:id
// @access  Private (Admin)
exports.deleteClassIncharge = async (req, res, next) => {
  try {
    const existing = await ClassIncharge.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Class Incharge record not found.' });
    }

    if (existing.user) {
      await User.findByIdAndDelete(existing.user);
    }
    if (existing.faculty) {
      await Faculty.findByIdAndUpdate(existing.faculty, { isClassIncharge: false });
    }
    await ClassIncharge.findByIdAndDelete(existing._id);

    res.status(200).json({
      success: true,
      message: `Class Incharge "${existing.name}" removed successfully.`
    });
  } catch (err) {
    next(err);
  }
};
