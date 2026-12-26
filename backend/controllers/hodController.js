const Department = require('../models/Department');
const Faculty = require('../models/Faculty');
const User = require('../models/User');
const Subject = require('../models/Subject');
const Student = require('../models/Student');
const Course = require('../models/Course');
const Application = require('../models/Application');
const { extractId } = require('../utils/rbacScope');

/**
 * Helper to resolve and compute rich department supervision stats for a HOD Faculty document.
 */
async function buildHodSummary(fac, deptMap, allUsers, allSubjects, allFaculty, allStudents, selectedAppStudentIds) {
  const facId = extractId(fac._id);
  const deptId = extractId(fac.department);

  // Match department either by fac.department or by Department.hod === fac._id
  let dept = null;
  for (const d of deptMap.values()) {
    if (extractId(d.hod) === facId) {
      dept = d;
      break;
    }
  }
  if (!dept && deptId) {
    dept = deptMap.get(deptId) || null;
  }

  const effectiveDeptId = dept ? extractId(dept._id) : deptId;

  const deptStudents = effectiveDeptId
    ? allStudents.filter((s) => extractId(s.department) === effectiveDeptId && s.status === 'Active')
    : [];
  const deptFaculty = effectiveDeptId
    ? allFaculty.filter((f) => extractId(f.department) === effectiveDeptId && f.active !== false)
    : [];
  const deptSubjects = effectiveDeptId
    ? allSubjects.filter((s) => extractId(s.department) === effectiveDeptId && s.active !== false)
    : [];

  const avgDeptCgpa = deptStudents.length
    ? Number((deptStudents.reduce((sum, s) => sum + Number(s.academicProfile?.cgpa || 0), 0) / deptStudents.length).toFixed(2))
    : 0;
  const avgDeptAttendance = deptStudents.length
    ? Number((deptStudents.reduce((sum, s) => sum + Number(s.academicProfile?.overallAttendance || 0), 0) / deptStudents.length).toFixed(1))
    : 0;
  const placedCount = deptStudents.filter((s) => selectedAppStudentIds.has(extractId(s._id))).length;

  // Match linked HOD user and Faculty user
  const hodUser =
    allUsers.find((u) => u.role === 'hod' && extractId(u.facultyProfile) === facId) ||
    allUsers.find((u) => u.role === 'hod' && u.email && fac.email && u.email.toLowerCase() === fac.email.toLowerCase()) ||
    null;

  const facultyUser =
    allUsers.find((u) => u.role === 'faculty' && extractId(u.facultyProfile) === facId) ||
    allUsers.find((u) => u.role === 'faculty' && extractId(u._id) === extractId(fac.user)) ||
    null;

  const isDepartmentChair = dept ? extractId(dept.hod) === facId : false;
  const hasFacultyAccount = Boolean(facultyUser);

  return {
    _id: fac._id,
    facultyId: fac.facultyId,
    hodId: fac.hodId || hodUser?.username?.toUpperCase() || '',
    name: fac.name,
    email: fac.email,
    phone: fac.phone,
    designation: fac.designation,
    qualification: fac.qualification,
    experienceYears: fac.experienceYears || 0,
    dob: fac.dob,
    joiningDate: fac.joiningDate || fac.createdAt,
    avatar: fac.avatar || '',
    isHOD: Boolean(fac.isHOD || fac.designation === 'Head of Department' || isDepartmentChair),
    isDepartmentChair,
    hasFacultyAccount,
    department: dept
      ? {
          _id: dept._id,
          name: dept.name,
          code: dept.code,
          totalIntake: dept.totalIntake,
          establishedYear: dept.establishedYear,
        }
      : typeof fac.department === 'object' && fac.department
      ? { _id: fac.department._id, name: fac.department.name, code: fac.department.code }
      : null,
    assignedSubjects: fac.assignedSubjects || [],
    hodAccount: hodUser
      ? {
          _id: hodUser._id,
          username: hodUser.username,
          email: hodUser.email,
          role: hodUser.role,
          status: hodUser.status,
          lastLogin: hodUser.lastLogin || null,
        }
      : null,
    facultyAccount: facultyUser
      ? {
          _id: facultyUser._id,
          username: facultyUser.username,
          email: facultyUser.email,
          role: facultyUser.role,
          status: facultyUser.status,
          lastLogin: facultyUser.lastLogin || null,
        }
      : null,
    departmentStats: {
      studentCount: deptStudents.length,
      facultyCount: deptFaculty.length,
      subjectCount: deptSubjects.length,
      avgCgpa: avgDeptCgpa,
      avgAttendance: avgDeptAttendance,
      placedCount,
    },
  };
}

// @desc    Get all Heads of Department (with department metrics & vacant dept summary)
// @route   GET /api/hods
// @access  Private (Admin, HOD)
exports.getHods = async (req, res, next) => {
  try {
    const { department, search } = req.query;

    const [departments, allFaculty, allUsers, allSubjects, allStudents, selectedApps] = await Promise.all([
      Department.find({ active: true }).sort({ name: 1 }),
      Faculty.find({ active: true })
        .populate('department', 'name code totalIntake establishedYear')
        .populate('assignedSubjects', 'name code semester credits type')
        .sort({ name: 1 }),
      User.find({ role: { $in: ['hod', 'faculty'] } }).select('username email role status facultyProfile department lastLogin'),
      Subject.find({ active: true }),
      Student.find({ status: 'Active' }).select('name studentId department academicProfile status semester section'),
      Application.find({ status: 'Selected' }).select('student'),
    ]);

    const deptMap = new Map(departments.map((d) => [extractId(d._id), d]));
    const selectedAppStudentIds = new Set(selectedApps.map((a) => extractId(a.student)).filter(Boolean));
    const chairFacultyIds = new Set(departments.map((d) => extractId(d.hod)).filter(Boolean));
    const hodLinkedFacultyIds = new Set(
      allUsers.filter((u) => u.role === 'hod' && u.facultyProfile).map((u) => extractId(u.facultyProfile))
    );

    const hodFacultyList = allFaculty.filter((f) => {
      const fid = extractId(f._id);
      return (
        f.isHOD === true ||
        f.designation === 'Head of Department' ||
        chairFacultyIds.has(fid) ||
        hodLinkedFacultyIds.has(fid)
      );
    });

    let records = await Promise.all(
      hodFacultyList.map((f) =>
        buildHodSummary(f, deptMap, allUsers, allSubjects, allFaculty, allStudents, selectedAppStudentIds)
      )
    );

    if (department) {
      records = records.filter((r) => extractId(r.department?._id) === String(department));
    }

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      records = records.filter(
        (r) =>
          (r.name || '').toLowerCase().includes(q) ||
          (r.hodId || '').toLowerCase().includes(q) ||
          (r.facultyId || '').toLowerCase().includes(q) ||
          (r.email || '').toLowerCase().includes(q) ||
          (r.qualification || '').toLowerCase().includes(q) ||
          (r.department?.name || '').toLowerCase().includes(q) ||
          (r.department?.code || '').toLowerCase().includes(q) ||
          (r.hodAccount?.email || '').toLowerCase().includes(q) ||
          (r.facultyAccount?.email || '').toLowerCase().includes(q)
      );
    }

    const coveredDeptIds = new Set(records.map((r) => extractId(r.department?._id)).filter(Boolean));
    const vacantDepartments = departments
      .filter((d) => !d.hod || !coveredDeptIds.has(extractId(d._id)))
      .map((d) => ({ _id: d._id, name: d.name, code: d.code }));

    const totalStudentsSupervised = records.reduce((s, r) => s + (r.departmentStats?.studentCount || 0), 0);

    res.status(200).json({
      success: true,
      count: records.length,
      summary: {
        totalHods: records.length,
        totalDepartments: departments.length,
        coveredDepartments: coveredDeptIds.size,
        vacantDepartmentsCount: vacantDepartments.length,
        totalStudentsSupervised,
      },
      vacantDepartments,
      data: records,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get full HOD profile & managed department details
// @route   GET /api/hods/:id
// @access  Private (Admin, HOD)
exports.getHodById = async (req, res, next) => {
  try {
    let faculty = await Faculty.findById(req.params.id)
      .populate('department', 'name code description totalIntake establishedYear')
      .populate('assignedSubjects', 'name code semester credits type');

    if (!faculty) {
      const hodUser = await User.findById(req.params.id);
      if (hodUser?.facultyProfile) {
        faculty = await Faculty.findById(hodUser.facultyProfile)
          .populate('department', 'name code description totalIntake establishedYear')
          .populate('assignedSubjects', 'name code semester credits type');
      }
    }

    if (!faculty) {
      return res.status(404).json({ success: false, message: 'HOD profile not found' });
    }

    const [departments, allFaculty, allUsers, allSubjects, allStudents, selectedApps, courses] = await Promise.all([
      Department.find({ active: true }),
      Faculty.find({ active: true }).select('name facultyId designation qualification experienceYears email phone department active isHOD'),
      User.find({ role: { $in: ['hod', 'faculty'] } }).select('username email role status facultyProfile department lastLogin'),
      Subject.find({ active: true }).select('name code semester credits type department faculty'),
      Student.find({ status: 'Active' }).select('name studentId email semester section academicProfile department status'),
      Application.find({ status: 'Selected' }).select('student'),
      Course.find({ active: true }).select('name code degree durationYears department'),
    ]);

    const deptMap = new Map(departments.map((d) => [extractId(d._id), d]));
    const selectedAppStudentIds = new Set(selectedApps.map((a) => extractId(a.student)).filter(Boolean));

    const summaryObj = await buildHodSummary(
      faculty,
      deptMap,
      allUsers,
      allSubjects,
      allFaculty,
      allStudents,
      selectedAppStudentIds
    );

    const effDeptId = extractId(summaryObj.department?._id);
    const deptFacultyList = effDeptId
      ? allFaculty
          .filter((f) => extractId(f.department) === effDeptId)
          .map((f) => ({
            _id: f._id,
            facultyId: f.facultyId,
            name: f.name,
            designation: f.designation,
            qualification: f.qualification,
            experienceYears: f.experienceYears,
            isHOD: f.isHOD,
          }))
      : [];

    const deptSubjectsList = effDeptId
      ? allSubjects.filter((s) => extractId(s.department) === effDeptId)
      : [];

    const deptCoursesList = effDeptId
      ? courses.filter((c) => extractId(c.department) === effDeptId)
      : [];

    const deptStudentsPreview = effDeptId
      ? allStudents
          .filter((s) => extractId(s.department) === effDeptId)
          .sort((a, b) => (b.academicProfile?.cgpa || 0) - (a.academicProfile?.cgpa || 0))
          .slice(0, 8)
          .map((s) => ({
            _id: s._id,
            studentId: s.studentId,
            name: s.name,
            semester: s.semester,
            section: s.section,
            cgpa: s.academicProfile?.cgpa || 0,
            overallAttendance: s.academicProfile?.overallAttendance || 0,
          }))
      : [];

    res.status(200).json({
      success: true,
      data: {
        ...summaryObj,
        departmentDescription:
          (effDeptId && deptMap.get(effDeptId)?.description) ||
          'Academic department supervised by the Head of Department.',
        courses: deptCoursesList,
        departmentSubjects: deptSubjectsList,
        departmentFaculty: deptFacultyList,
        topStudents: deptStudentsPreview,
      },
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Add new HOD OR promote an existing Faculty member to HOD (Dual IDs: HOD ID + Faculty ID)
// @route   POST /api/hods
// @access  Private (Admin)
exports.createHod = async (req, res, next) => {
  try {
    const {
      existingFacultyId,
      hodId,
      facultyId,
      name,
      email,
      facultyEmail,
      phone,
      department,
      qualification = 'Ph.D / M.Tech',
      experienceYears = 10,
      dob = null,
      password,
      assignedSubjects = [],
    } = req.body;

    if (!department) {
      return res.status(400).json({
        success: false,
        message: 'Department is required to assign an HOD.',
      });
    }

    const dept = await Department.findById(department);
    if (!dept) {
      return res.status(404).json({ success: false, message: 'Selected department not found.' });
    }

    // Clear previous HOD flag if department currently had another chair
    if (dept.hod && extractId(dept.hod) !== String(existingFacultyId || '')) {
      await Faculty.findByIdAndUpdate(dept.hod, { isHOD: false });
    }

    let hodFaculty = null;

    if (existingFacultyId) {
      // Promote / appoint existing faculty as HOD with a dedicated HOD Login ID
      hodFaculty = await Faculty.findById(existingFacultyId);
      if (!hodFaculty) {
        return res.status(404).json({ success: false, message: 'Selected faculty member not found.' });
      }

      const fallbackSuffix = (hodFaculty.facultyId || '').replace(/\D/g, '') || Math.floor(100 + Math.random() * 899);
      const normHodId = String(hodId || `HOD${fallbackSuffix}`).trim().toUpperCase();
      if (normHodId === hodFaculty.facultyId.toUpperCase()) {
        return res.status(400).json({ success: false, message: 'HOD ID and Faculty ID must be different.' });
      }

      const dupHod = await Faculty.findOne({
        _id: { $ne: hodFaculty._id },
        $or: [{ hodId: normHodId }, { facultyId: normHodId }],
      });
      if (dupHod) {
        return res.status(400).json({ success: false, message: `HOD ID "${normHodId}" is already assigned.` });
      }

      hodFaculty.hodId = normHodId;
      hodFaculty.department = dept._id;
      hodFaculty.isHOD = true;
      hodFaculty.designation = 'Head of Department';
      if (qualification) hodFaculty.qualification = qualification;
      if (experienceYears !== undefined && experienceYears !== '') {
        hodFaculty.experienceYears = Number(experienceYears) || hodFaculty.experienceYears;
      }
      if (dob) hodFaculty.dob = new Date(dob);

      // Ensure BOTH a role: 'faculty' user and a role: 'hod' user exist for this person
      let facUser = await User.findOne({ role: 'faculty', facultyProfile: hodFaculty._id });
      if (!facUser && hodFaculty.user) {
        const primaryU = await User.findById(hodFaculty.user);
        if (primaryU && primaryU.role === 'faculty') facUser = primaryU;
      }
      if (!facUser) {
        facUser = await User.create({
          username: hodFaculty.facultyId.toLowerCase(),
          email: hodFaculty.email.toLowerCase(),
          password: 'Faculty@123',
          name: hodFaculty.name,
          phone: hodFaculty.phone,
          designation: 'Professor',
          role: 'faculty',
          department: dept._id,
          facultyProfile: hodFaculty._id,
        });
        hodFaculty.user = facUser._id;
      }

      let hodUser = await User.findOne({ role: 'hod', facultyProfile: hodFaculty._id });
      const resolvedHodEmail = email && email.toLowerCase() !== facUser.email
        ? email.toLowerCase()
        : `${normHodId.toLowerCase()}@college.edu`;

      if (!hodUser) {
        hodUser = await User.create({
          username: normHodId.toLowerCase(),
          email: resolvedHodEmail,
          password: password && password.length >= 6 ? password : 'HOD@123',
          name: `${hodFaculty.name} (HOD)`,
          phone: hodFaculty.phone,
          designation: 'Head of Department',
          role: 'hod',
          department: dept._id,
          facultyProfile: hodFaculty._id,
        });
      } else {
        hodUser.username = normHodId.toLowerCase();
        hodUser.department = dept._id;
        hodUser.status = 'active';
        if (password && password.length >= 6) hodUser.password = password;
        await hodUser.save();
      }

      await hodFaculty.save();
      dept.hod = hodFaculty._id;
      await dept.save();
    } else {
      // Create brand new HOD with BOTH a Faculty ID & HOD ID and dual portal accounts
      if (!name || !email || !phone || (!facultyId && !hodId)) {
        return res.status(400).json({
          success: false,
          message: 'HOD ID, Faculty ID, full name, email, and phone are required.',
        });
      }

      const rawNum = String(hodId || facultyId).replace(/\D/g, '') || String(Math.floor(100 + Math.random() * 899));
      const normHodId = String(hodId || `HOD${rawNum}`).trim().toUpperCase();
      const normFacId = String(facultyId || `FAC${rawNum}`).trim().toUpperCase();

      if (normHodId === normFacId) {
        return res.status(400).json({
          success: false,
          message: 'HOD Login ID and Faculty Login ID must be distinct identifiers.',
        });
      }

      const normEmail = String(email).trim().toLowerCase();
      const normFacEmail = String(facultyEmail || `${normFacId.toLowerCase()}@college.edu`).trim().toLowerCase();

      const dupFac = await Faculty.findOne({
        $or: [
          { facultyId: { $in: [normFacId, normHodId] } },
          { hodId: { $in: [normFacId, normHodId] } },
          { email: { $in: [normEmail, normFacEmail] } },
        ],
      });
      if (dupFac) {
        return res.status(400).json({
          success: false,
          message: 'An HOD or Faculty with this HOD ID, Faculty ID, or email already exists.',
        });
      }

      const dupUser = await User.findOne({
        $or: [
          { email: { $in: [normEmail, normFacEmail] } },
          { username: { $in: [normHodId.toLowerCase(), normFacId.toLowerCase()] } },
        ],
      });
      if (dupUser) {
        return res.status(400).json({
          success: false,
          message: 'A user account with this HOD ID, Faculty ID, or email already exists.',
        });
      }

      hodFaculty = new Faculty({
        facultyId: normFacId,
        hodId: normHodId,
        name: String(name).trim(),
        email: normFacEmail,
        phone: String(phone).trim(),
        department: dept._id,
        designation: 'Head of Department',
        qualification: qualification || 'Ph.D / M.Tech',
        experienceYears: Number(experienceYears) || 10,
        assignedSubjects: Array.isArray(assignedSubjects) ? assignedSubjects : [],
        dob: dob ? new Date(dob) : new Date('1980-05-14'),
        isHOD: true,
        active: true,
      });

      // Account 1: Faculty Portal Login (Faculty ID)
      const facUser = await User.create({
        username: normFacId.toLowerCase(),
        email: normFacEmail,
        password: password && password.length >= 6 ? password : 'Faculty@123',
        name: String(name).trim(),
        phone: String(phone).trim(),
        designation: 'Head of Department',
        role: 'faculty',
        department: dept._id,
        facultyProfile: hodFaculty._id,
      });

      // Account 2: HOD Portal Login (HOD ID)
      await User.create({
        username: normHodId.toLowerCase(),
        email: normEmail,
        password: password && password.length >= 6 ? password : 'HOD@123',
        name: `${String(name).trim()} (HOD)`,
        phone: String(phone).trim(),
        designation: 'Head of Department',
        role: 'hod',
        department: dept._id,
        facultyProfile: hodFaculty._id,
      });

      hodFaculty.user = facUser._id;
      await hodFaculty.save();

      dept.hod = hodFaculty._id;
      await dept.save();
    }

    const createdPop = await Faculty.findById(hodFaculty._id)
      .populate('department', 'name code')
      .populate('assignedSubjects', 'name code semester');

    res.status(201).json({
      success: true,
      message: `${hodFaculty.name} assigned as HOD of ${dept.name} (HOD ID: ${hodFaculty.hodId} | Faculty ID: ${hodFaculty.facultyId})`,
      data: createdPop || hodFaculty,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update HOD details, dual login IDs, and department assignment
// @route   PUT /api/hods/:id
// @access  Private (Admin)
exports.updateHod = async (req, res, next) => {
  try {
    const existing = await Faculty.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'HOD record not found.' });
    }

    const {
      hodId,
      facultyId,
      name,
      email,
      phone,
      department,
      qualification,
      experienceYears,
      dob,
      password,
      assignedSubjects,
    } = req.body;

    const oldDeptId = extractId(existing.department);

    const nextHodId = hodId ? String(hodId).trim().toUpperCase() : existing.hodId;
    const nextFacId = facultyId ? String(facultyId).trim().toUpperCase() : existing.facultyId;
    if (nextHodId && nextFacId && nextHodId === nextFacId) {
      return res.status(400).json({ success: false, message: 'HOD Login ID and Faculty Login ID must be distinct.' });
    }

    if (hodId) existing.hodId = nextHodId;
    if (facultyId) existing.facultyId = nextFacId;
    if (name) existing.name = String(name).trim();
    if (email) existing.email = String(email).trim().toLowerCase();
    if (phone) existing.phone = String(phone).trim();
    if (qualification !== undefined) existing.qualification = qualification;
    if (experienceYears !== undefined) existing.experienceYears = Number(experienceYears) || 0;
    if (dob !== undefined) existing.dob = dob ? new Date(dob) : null;
    if (Array.isArray(assignedSubjects)) existing.assignedSubjects = assignedSubjects;
    existing.isHOD = true;
    existing.designation = 'Head of Department';

    if (department && String(department) !== oldDeptId) {
      await Department.updateMany({ hod: existing._id }, { $unset: { hod: '' } });
      const newDept = await Department.findById(department);
      if (!newDept) {
        return res.status(404).json({ success: false, message: 'Target department not found.' });
      }
      if (newDept.hod && extractId(newDept.hod) !== extractId(existing._id)) {
        await Faculty.findByIdAndUpdate(newDept.hod, { isHOD: false });
      }
      newDept.hod = existing._id;
      await newDept.save();
      existing.department = newDept._id;
    } else if (existing.department) {
      await Department.findByIdAndUpdate(existing.department, { hod: existing._id });
    }

    await existing.save();

    // Sync linked Faculty User & HOD User accounts
    const linkedFacUsers = await User.find({ role: 'faculty', facultyProfile: existing._id }).select('+password');
    for (const fu of linkedFacUsers) {
      if (nextFacId) fu.username = nextFacId.toLowerCase();
      if (name) fu.name = existing.name;
      if (phone) fu.phone = existing.phone;
      if (existing.department) fu.department = existing.department;
      if (password && password.length >= 6) fu.password = password;
      await fu.save();
    }

    const linkedHodUsers = await User.find({ role: 'hod', facultyProfile: existing._id }).select('+password');
    for (const hu of linkedHodUsers) {
      if (nextHodId) hu.username = nextHodId.toLowerCase();
      if (existing.department) hu.department = existing.department;
      if (name) hu.name = existing.name;
      if (phone) hu.phone = existing.phone;
      if (password && password.length >= 6) hu.password = password;
      await hu.save();
    }

    const updated = await Faculty.findById(existing._id)
      .populate('department', 'name code')
      .populate('assignedSubjects', 'name code semester');

    res.status(200).json({
      success: true,
      message: `HOD profile "${existing.name}" updated successfully.`,
      data: updated,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Remove HOD (revokes HOD role/login, unassigns department, optionally deletes dual accounts completely)
// @route   DELETE /api/hods/:id
// @access  Private (Admin)
exports.deleteHod = async (req, res, next) => {
  try {
    let faculty = await Faculty.findById(req.params.id);
    if (!faculty) {
      const u = await User.findById(req.params.id);
      if (u?.facultyProfile) {
        faculty = await Faculty.findById(u.facultyProfile);
      }
    }

    if (!faculty) {
      return res.status(404).json({ success: false, message: 'HOD record not found.' });
    }

    const { keepFaculty } = req.query;

    // 1. Unlink as Department HOD chair
    await Department.updateMany({ hod: faculty._id }, { $unset: { hod: '' } });

    // Remove dedicated HOD role User account(s)
    await User.deleteMany({ role: 'hod', facultyProfile: faculty._id });

    if (keepFaculty === 'true') {
      // Demote cleanly to regular Faculty Professor while keeping Faculty ID login intact
      faculty.isHOD = false;
      faculty.hodId = undefined;
      if (faculty.designation === 'Head of Department') {
        faculty.designation = 'Professor';
      }
      await faculty.save();

      return res.status(200).json({
        success: true,
        mode: 'demoted',
        message: `${faculty.name} removed from HOD position and kept in Faculty directory (${faculty.facultyId}).`,
      });
    }

    // Complete removal: delete BOTH HOD and Faculty login accounts, subject links, and Faculty profile
    await User.deleteMany({ facultyProfile: faculty._id });
    if (faculty.user) {
      await User.findByIdAndDelete(faculty.user);
    }
    await Subject.updateMany({ faculty: faculty._id }, { $unset: { faculty: '' } });
    await Faculty.findByIdAndDelete(faculty._id);

    res.status(200).json({
      success: true,
      mode: 'deleted',
      message: `HOD "${faculty.name}" and dual login accounts removed completely.`,
    });
  } catch (err) {
    next(err);
  }
};
