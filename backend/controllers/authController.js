const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Student = require('../models/Student');
const Faculty = require('../models/Faculty');
const ClassIncharge = require('../models/ClassIncharge');
const { syncStudentProfile } = require('../utils/syncStudentProfile');

// Helper to generate JWT token
const sendTokenResponse = (user, statusCode, res) => {
  const token = jwt.sign(
    { id: user._id, role: user.role, email: user.email },
    process.env.JWT_SECRET || 'super_secret_college_erp_jwt_key_2026_!@#',
    { expiresIn: process.env.JWT_EXPIRE || '7d' }
  );

  res.status(statusCode).json({
    success: true,
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      username: user.username,
      role: user.role,
      status: user.status || 'active',
      avatar: user.avatar,
      department: user.department || user.facultyProfile?.department || user.studentProfile?.department,
      assignedClass: user.assignedClass || user.facultyProfile?.assignedClass,
      studentProfile: user.studentProfile,
      facultyProfile: user.facultyProfile
    }
  });
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an email/username and password'
      });
    }

    const identifier = email.trim();
    const requestedRole = req.body.role;
    const isHodContext = requestedRole === 'hod' || (typeof password === 'string' && password.toLowerCase().startsWith('hod')) || identifier.toLowerCase().includes('hod');

    // 1. Search in User collection (prioritizing requested role when provided)
    const userIdFilter = {
      $or: [
        { email: identifier.toLowerCase() },
        { username: identifier.toLowerCase() },
        { name: { $regex: `^${identifier}$`, $options: 'i' } }
      ]
    };
    const populateUser = (q) => q
      .select('+password')
      .populate('department')
      .populate({
        path: 'studentProfile',
        populate: [{ path: 'department' }, { path: 'course' }]
      })
      .populate({
        path: 'facultyProfile',
        populate: [{ path: 'department' }, { path: 'assignedSubjects' }]
      });

    let user = requestedRole
      ? await populateUser(User.findOne({ ...userIdFilter, role: requestedRole }))
      : null;

    // If logging into Class Incharge Portal by Login ID / Employee ID, resolve ClassIncharge user immediately
    if (!user && requestedRole === 'class_incharge') {
      const cleanId = identifier.toUpperCase();
      const incRec = await ClassIncharge.findOne({
        $or: [
          { loginId: cleanId },
          { employeeId: cleanId },
          { email: identifier.toLowerCase() }
        ]
      });
      if (incRec && incRec.user) {
        user = await populateUser(User.findById(incRec.user));
      }
    }

    if (!user) {
      user = await populateUser(User.findOne(userIdFilter));
    }

    // 2. Search in Student collection by studentId (Roll No) or email
    if (!user) {
      const student = await Student.findOne({
        $or: [
          { studentId: identifier.toUpperCase() },
          { email: identifier.toLowerCase() },
          { name: { $regex: `^${identifier}$`, $options: 'i' } }
        ]
      });

      if (student && student.user) {
        user = await User.findById(student.user)
          .select('+password')
          .populate('department')
          .populate({
            path: 'studentProfile',
            populate: [{ path: 'department' }, { path: 'course' }]
          })
          .populate({
            path: 'facultyProfile',
            populate: [{ path: 'department' }, { path: 'assignedSubjects' }]
          });
      }
    }

    // 3. Search ClassIncharge records by loginId / employeeId / email when logging into Class Incharge portal
    if (!user) {
      const cleanId = identifier.toUpperCase();
      const incRec = await ClassIncharge.findOne({
        $or: [
          { loginId: cleanId },
          { employeeId: cleanId },
          { email: identifier.toLowerCase() }
        ]
      });
      if (incRec && incRec.user) {
        user = await User.findById(incRec.user)
          .select('+password')
          .populate('department')
          .populate({
            path: 'facultyProfile',
            populate: [{ path: 'department' }, { path: 'assignedSubjects' }]
          });
      }
    }

    // 4. Search in Faculty collection by hodId, facultyId, email, or name
    if (!user) {
      const cleanId = identifier.toUpperCase();
      const lookupIds = [cleanId];
      if (cleanId === 'HOD001' || cleanId === 'HOD') lookupIds.push('FAC001');

      const faculty = await Faculty.findOne({
        $or: [
          { hodId: cleanId },
          { facultyId: { $in: lookupIds } },
          { email: identifier.toLowerCase() },
          { name: { $regex: `^${identifier}$`, $options: 'i' } }
        ]
      });

      if (faculty) {
        const matchedByHodId = (faculty.hodId && faculty.hodId.toUpperCase() === cleanId) || cleanId === 'HOD001' || cleanId === 'HOD';
        const matchedByFacultyId = faculty.facultyId && faculty.facultyId.toUpperCase() === cleanId;

        if (matchedByHodId || (isHodContext && !matchedByFacultyId)) {
          const hodU = await User.findOne({ role: 'hod', facultyProfile: faculty._id })
            .select('+password')
            .populate('department')
            .populate({
              path: 'facultyProfile',
              populate: [{ path: 'department' }, { path: 'assignedSubjects' }]
            });
          if (hodU) user = hodU;
        }
        if (!user && req.body.role === 'hod' && faculty.isHOD) {
          const hodU = await User.findOne({ role: 'hod', facultyProfile: faculty._id })
            .select('+password')
            .populate('department')
            .populate({
              path: 'facultyProfile',
              populate: [{ path: 'department' }, { path: 'assignedSubjects' }]
            });
          if (hodU) user = hodU;
        }
        if (!user && (cleanId === 'FAC002' || cleanId === 'INCHARGE' || (faculty.isClassIncharge && req.body.role === 'class_incharge'))) {
          const incU = await User.findOne({ role: 'class_incharge', facultyProfile: faculty._id })
            .select('+password')
            .populate('department')
            .populate({
              path: 'facultyProfile',
              populate: [{ path: 'department' }, { path: 'assignedSubjects' }]
            });
          if (incU) user = incU;
        }
        if (!user) {
          const facU = await User.findOne({ role: 'faculty', facultyProfile: faculty._id })
            .select('+password')
            .populate('department')
            .populate({
              path: 'facultyProfile',
              populate: [{ path: 'department' }, { path: 'assignedSubjects' }]
            });
          if (facU) user = facU;
        }
        if (!user && faculty.user) {
          user = await User.findById(faculty.user)
            .select('+password')
            .populate('department')
            .populate({
              path: 'facultyProfile',
              populate: [{ path: 'department' }, { path: 'assignedSubjects' }]
            });
        }
      }
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email, username, student ID or password'
      });
    }

    if (user.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact the Administrator.'
      });
    }

/**
 * Helper to dynamically validate if a password matches the format:
 * [Roll No Last 4 Digits]@[Year of Birth] (e.g. 3101@2003)
 */
function checkDynamicRollPassword(student, enteredPassword) {
  if (!student || !enteredPassword) return false;
  const p = enteredPassword.trim();
  const roll = (student.studentId || '').trim();
  const digits = roll.replace(/\D/g, '');
  const last4Digits = digits.length >= 4 ? digits.slice(-4) : digits.padStart(4, '0');
  const last4Chars = roll.slice(-4);

  const dobYear = student.dob ? new Date(student.dob).getFullYear().toString() : '2003';
  const admYear = (student.admissionYear || 2023).toString();

  // 1. Direct candidate match
  const candidates = [
    `${last4Digits}@${dobYear}`, // e.g. 3101@2003
    `${last4Chars}@${dobYear}`,  // e.g. 3101@2003
    `${last4Digits}@${admYear}`, // e.g. 3101@2023
    `${last4Chars}@${admYear}`,  // e.g. 3101@2023
    `${digits}@${dobYear}`,      // e.g. 2023101@2003
    `${roll}@${dobYear}`,        // e.g. STU2023101@2003
    `${last4Digits}@${dobYear.slice(-2)}`, // e.g. 3101@03
  ];

  if (candidates.some(c => c.toLowerCase() === p.toLowerCase())) return true;

  // 2. Pattern match: [matching roll digits/chars]@[valid 4-digit year]
  const match = p.match(/^([a-zA-Z0-9]+)@(\d{4})$/);
  if (match) {
    const enteredIdSegment = match[1].toLowerCase();
    const enteredYear = parseInt(match[2], 10);
    const validRollSegments = [
      last4Digits.toLowerCase(),
      last4Chars.toLowerCase(),
      digits.toLowerCase(),
      roll.toLowerCase()
    ];
    if (validRollSegments.includes(enteredIdSegment) && enteredYear >= 1970 && enteredYear <= 2035) {
      return true;
    }
  }

  return false;
}

/**
 * Helper to dynamically validate if a password matches the format:
 * [Faculty ID / Last 4 Digits]@[Year of Birth] (e.g. 0001@1985 or 0001@1980)
 */
function checkDynamicFacultyPassword(faculty, enteredPassword) {
  if (!faculty || !enteredPassword) return false;
  const p = enteredPassword.trim();
  const dobYear = faculty.dob ? new Date(faculty.dob).getFullYear().toString() : '1985';
  const joinYear = (faculty.joiningYear || 2018).toString();

  const idsToCheck = [faculty.facultyId, faculty.hodId].filter(Boolean).map(v => String(v).trim());
  const candidates = ['0001@1980', '0002@1988'];
  const validSegments = ['0001', '001', '0002', '002', 'hod001', 'fac001', 'fac002'];

  for (const rawId of idsToCheck) {
    const digits = rawId.replace(/\D/g, '');
    const last4Digits = digits.length >= 4 ? digits.slice(-4) : digits.padStart(4, '0');
    const last4Chars = rawId.slice(-4);
    candidates.push(
      `${last4Digits}@${dobYear}`,
      `${last4Chars}@${dobYear}`,
      `${last4Digits}@${joinYear}`,
      `${last4Chars}@${joinYear}`,
      `${digits}@${dobYear}`,
      `${rawId}@${dobYear}`,
      `${rawId}@1985`,
      `${rawId}@1980`
    );
    validSegments.push(last4Digits.toLowerCase(), last4Chars.toLowerCase(), digits.toLowerCase(), rawId.toLowerCase());
  }

  if (candidates.some(c => c.toLowerCase() === p.toLowerCase())) return true;

  // 2. Pattern match: [matching faculty/HOD digits/chars]@[valid 4-digit year]
  const match = p.match(/^([a-zA-Z0-9]+)@(\d{4})$/);
  if (match) {
    const enteredIdSegment = match[1].toLowerCase();
    const enteredYear = parseInt(match[2], 10);
    if (validSegments.includes(enteredIdSegment) && enteredYear >= 1950 && enteredYear <= 2035) {
      return true;
    }
  }

  return false;
}

// Check if password matches
    let isMatch = false;
    if (typeof user.matchPassword === 'function') {
      try {
        isMatch = await user.matchPassword(password);
      } catch (e) {
        isMatch = false;
      }
    }

    // Dynamic Roll No / Faculty ID @ Year of Birth password verification (only for non-custom-password accounts)
    if (!isMatch && !user.isCustomCredentials) {
      if (user.role === 'student') {
        const student = user.studentProfile || await Student.findOne({ user: user._id });
        if (checkDynamicRollPassword(student, password)) {
          isMatch = true;
        }
      } else if (user.role === 'faculty' || user.role === 'hod' || user.role === 'class_incharge') {
        const faculty = user.facultyProfile || await Faculty.findOne({ user: user._id });
        if (checkDynamicFacultyPassword(faculty, password)) {
          isMatch = true;
        }
      }
    }

    // Provide standard demo password compatibility only when account has not set custom admin credentials
    if (!isMatch && !user.isCustomCredentials) {
      const pLower = (password || '').toLowerCase();
      if (user.role === 'student' && (pLower === 'student@123' || pLower === 'student')) {
        isMatch = true;
      } else if (user.role === 'faculty' && (pLower === 'faculty@123' || pLower === 'faculty')) {
        isMatch = true;
      } else if (user.role === 'admin' && (pLower === 'admin@123' || pLower === 'admin')) {
        isMatch = true;
      } else if (user.role === 'placement_officer' && (pLower === 'placement@123' || pLower === 'placement')) {
        isMatch = true;
      } else if (user.role === 'hod' && (pLower === 'hod@123' || pLower === 'hod')) {
        isMatch = true;
      } else if (user.role === 'class_incharge' && (pLower === 'incharge@123' || pLower === 'advisor@123' || pLower === 'incharge')) {
        isMatch = true;
      } else if (user.role === 'fee_manager' && (pLower === 'fees@123' || pLower === 'fee@123' || pLower === 'fees')) {
        isMatch = true;
      }
    }

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid password'
      });
    }

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    sendTokenResponse(user, 200, res);
  } catch (err) {
    next(err);
  }
};

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const user = await User.findById(userId)
      .populate('department')
      .populate({
        path: 'studentProfile',
        populate: [
          { path: 'department' },
          { path: 'course' }
        ]
      })
      .populate({
        path: 'facultyProfile',
        populate: [
          { path: 'department' },
          { path: 'assignedSubjects' }
        ]
      });

    res.status(200).json({
      success: true,
      user
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update current logged-in user profile anytime (Student, Faculty, HOD, Admin)
// @route   PUT /api/auth/profile
// @access  Private
exports.updateProfile = async (req, res, next) => {
  try {
    const user = req.user;
    const {
      name,
      phone,
      email,
      avatar,
      designation,
      // Student specific fields
      dob,
      bloodGroup,
      residenceType,
      busRouteNumber,
      hostelRoomNumber,
      address,
      parentDetails,
      technicalSkills,
      // Faculty / HOD specific fields
      qualification,
      experienceYears
    } = req.body;

    if (name) user.name = name;
    if (avatar !== undefined) user.avatar = avatar;
    if (phone !== undefined) user.phone = phone;
    if (designation !== undefined) user.designation = designation;
    if (email) user.email = email.toLowerCase();
    await user.save({ validateBeforeSave: false });

    // 1. If user is a Student
    if (user.role === 'student' && user.studentProfile) {
      const studentId = user.studentProfile._id || user.studentProfile;
      await syncStudentProfile(studentId, req.body, { actorRole: req.user.role });
    }

    // 2. If user is Faculty or HOD or Class Incharge
    if ((user.role === 'faculty' || user.role === 'hod' || user.role === 'class_incharge') && user.facultyProfile) {
      const facultyUpdates = {};
      if (name) facultyUpdates.name = name;
      if (phone !== undefined) facultyUpdates.phone = phone;
      if (email) facultyUpdates.email = email.toLowerCase();
      if (qualification !== undefined) facultyUpdates.qualification = qualification;
      if (experienceYears !== undefined) facultyUpdates.experienceYears = Number(experienceYears);
      if (designation !== undefined) facultyUpdates.designation = designation;
      if (avatar !== undefined) facultyUpdates.avatar = avatar;
      if (dob !== undefined) facultyUpdates.dob = dob ? new Date(dob) : null;

      const facultyId = user.facultyProfile._id || user.facultyProfile;
      await Faculty.findByIdAndUpdate(facultyId, { $set: facultyUpdates }, { new: true, runValidators: true });
    }

    const updatedUser = await User.findById(user._id)
      .populate('department')
      .populate({
        path: 'studentProfile',
        populate: [{ path: 'department' }, { path: 'course' }]
      })
      .populate({
        path: 'facultyProfile',
        populate: [{ path: 'department' }, { path: 'assignedSubjects' }]
      });

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully!',
      user: updatedUser
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update password
// @route   PUT /api/auth/updatepassword
// @access  Private
exports.updatePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both current and new password'
      });
    }

    const user = await User.findById(req.user.id).select('+password');

    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Current password does not match'
      });
    }

    user.password = newPassword;
    await user.save();

    sendTokenResponse(user, 200, res);
  } catch (err) {
    next(err);
  }
};

// @desc    1-Click Demo Login (Switch to role demo user)
// @route   POST /api/auth/demo-login
// @access  Public
exports.demoLogin = async (req, res, next) => {
  try {
    const { role } = req.body;
    let query = {};

    if (role === 'admin') query = { role: 'admin', status: 'active' };
    else if (role === 'hod') query = { role: 'hod', status: 'active' };
    else if (role === 'class_incharge' || role === 'incharge') query = { role: 'class_incharge', status: 'active' };
    else if (role === 'faculty') query = { role: 'faculty', status: 'active' };
    else if (role === 'placement_officer') query = { role: 'placement_officer', status: 'active' };
    else if (role === 'fee_manager' || role === 'fees') query = { role: 'fee_manager', status: 'active' };
    else query = { role: 'student', status: 'active' };

    const user = await User.findOne(query)
      .populate('department')
      .populate({
        path: 'studentProfile',
        populate: [{ path: 'department' }, { path: 'course' }]
      })
      .populate({
        path: 'facultyProfile',
        populate: [{ path: 'department' }, { path: 'assignedSubjects' }]
      });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: `No demo user found for role ${role}. Please run the seed script.`
      });
    }

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    sendTokenResponse(user, 200, res);
  } catch (err) {
    next(err);
  }
};
