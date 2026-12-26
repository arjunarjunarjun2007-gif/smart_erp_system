const Faculty = require('../models/Faculty');
const User = require('../models/User');
const Subject = require('../models/Subject');
const { escapeRegex } = require('../utils/rbacScope');

// @desc    Get all faculty members
// @route   GET /api/faculty
// @access  Private (Admin, Faculty, Student)
exports.getFaculty = async (req, res, next) => {
  try {
    const { department, search } = req.query;
    const query = { active: true };

    if (req.user && req.user.role === 'hod') {
      const hodDept = req.user.department?._id || req.user.department || req.user.facultyProfile?.department?._id || req.user.facultyProfile?.department;
      if (hodDept) query.department = hodDept;
      else if (department) query.department = department;
    } else if (department) {
      query.department = department;
    }
    if (search) {
      const safeSearch = escapeRegex(search);
      query.$or = [
        { name: { $regex: safeSearch, $options: 'i' } },
        { facultyId: { $regex: safeSearch, $options: 'i' } },
        { email: { $regex: safeSearch, $options: 'i' } },
        { designation: { $regex: safeSearch, $options: 'i' } }
      ];
    }

    const facultyList = await Faculty.find(query)
      .populate('department', 'name code')
      .populate('assignedSubjects', 'name code semester credits type')
      .sort({ name: 1 });

    res.status(200).json({
      success: true,
      count: facultyList.length,
      data: facultyList
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single faculty details
// @route   GET /api/faculty/:id
// @access  Private
exports.getFacultyById = async (req, res, next) => {
  try {
    const faculty = await Faculty.findById(req.params.id)
      .populate('department')
      .populate('assignedSubjects')
      .populate('user', 'email username avatar');

    if (!faculty) {
      return res.status(404).json({
        success: false,
        message: 'Faculty not found'
      });
    }

    res.status(200).json({
      success: true,
      data: faculty
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Create new faculty member
// @route   POST /api/faculty
// @access  Private (Admin, HOD)
exports.createFaculty = async (req, res, next) => {
  try {
    const {
      facultyId,
      name,
      email,
      phone,
      department,
      designation = 'Assistant Professor',
      qualification = 'M.Tech / Ph.D',
      experienceYears = 5,
      assignedSubjects = [],
      createAccount = true,
      dob = null
    } = req.body;

    if (!facultyId || !name || !email || !phone) {
      return res.status(400).json({
        success: false,
        message: 'Faculty ID, name, email, and phone are required.'
      });
    }

    let targetDepartment = department;
    if (req.user && req.user.role === 'hod') {
      const hodDept = req.user.department?._id || req.user.department || req.user.facultyProfile?.department?._id || req.user.facultyProfile?.department;
      if (hodDept) targetDepartment = hodDept;
    }

    if (!targetDepartment) {
      return res.status(400).json({
        success: false,
        message: 'Department is required to create a faculty member.'
      });
    }

    const existing = await Faculty.findOne({
      $or: [{ facultyId: facultyId.toUpperCase() }, { email: email.toLowerCase() }]
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'Faculty ID or Email already exists.'
      });
    }

    const faculty = new Faculty({
      facultyId: facultyId.toUpperCase(),
      name,
      email: email.toLowerCase(),
      phone,
      department: targetDepartment,
      designation,
      qualification,
      experienceYears: Number(experienceYears) || 0,
      assignedSubjects,
      dob: dob ? new Date(dob) : null
    });

    if (createAccount) {
      const user = new User({
        username: facultyId.toLowerCase(),
        email: email.toLowerCase(),
        name,
        phone,
        designation,
        department: targetDepartment,
        password: 'Faculty@123',
        role: 'faculty',
        facultyProfile: faculty._id
      });
      await user.save();
      faculty.user = user._id;
    }

    await faculty.save();

    // Also update subjects with this faculty
    if (Array.isArray(assignedSubjects) && assignedSubjects.length > 0) {
      await Subject.updateMany(
        { _id: { $in: assignedSubjects } },
        { faculty: faculty._id }
      );
    }

    const populatedFaculty = await Faculty.findById(faculty._id)
      .populate('department', 'name code')
      .populate('assignedSubjects', 'name code semester credits type');

    res.status(201).json({
      success: true,
      message: 'Faculty created successfully',
      data: populatedFaculty
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update faculty member
// @route   PUT /api/faculty/:id
// @access  Private (Admin, HOD, Faculty)
exports.updateFaculty = async (req, res, next) => {
  try {
    let faculty = await Faculty.findById(req.params.id);

    if (!faculty) {
      return res.status(404).json({
        success: false,
        message: 'Faculty not found.'
      });
    }

    // Role-based authorization check:
    if (req.user.role === 'faculty' || req.user.role === 'class_incharge') {
      const isOwnProfile = faculty.user?.toString() === req.user._id.toString() ||
        faculty._id.toString() === req.user.facultyProfile?._id?.toString() ||
        faculty._id.toString() === req.user.facultyProfile?.toString();
      if (!isOwnProfile) {
        return res.status(403).json({ success: false, message: 'You can only update your own faculty profile.' });
      }
    } else if (req.user.role === 'hod') {
      const hodDept = (req.user.department?._id || req.user.department || req.user.facultyProfile?.department?._id || req.user.facultyProfile?.department || '').toString();
      const facDept = (faculty.department?._id || faculty.department || '').toString();
      const isOwnProfile = faculty.user?.toString() === req.user._id.toString() ||
        faculty._id.toString() === req.user.facultyProfile?._id?.toString() ||
        faculty._id.toString() === req.user.facultyProfile?.toString();

      if (!isOwnProfile && hodDept && facDept && hodDept !== facDept) {
        return res.status(403).json({ success: false, message: 'HOD can only update faculty within their department.' });
      }
    }

    // Determine updatable fields based on role
    const updates = { ...req.body };
    if (req.user.role === 'faculty' || req.user.role === 'class_incharge') {
      const allowed = ['name', 'email', 'phone', 'qualification', 'experienceYears', 'avatar', 'dob'];
      Object.keys(updates).forEach(k => {
        if (!allowed.includes(k)) delete updates[k];
      });
    }

    if (updates.experienceYears !== undefined) {
      updates.experienceYears = Number(updates.experienceYears) || 0;
    }

    if (updates.dob !== undefined) {
      updates.dob = updates.dob ? new Date(updates.dob) : null;
    }

    faculty = await Faculty.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true
    });

    if (faculty.user && (updates.name || updates.email || updates.phone || updates.avatar || updates.designation)) {
      await User.findByIdAndUpdate(faculty.user, {
        ...(updates.name ? { name: updates.name } : {}),
        ...(updates.email ? { email: updates.email.toLowerCase() } : {}),
        ...(updates.phone ? { phone: updates.phone } : {}),
        ...(updates.avatar !== undefined ? { avatar: updates.avatar } : {}),
        ...(updates.designation ? { designation: updates.designation } : {})
      });
    }

    // Also update assigned subjects if subjects were updated
    if (Array.isArray(updates.assignedSubjects)) {
      await Subject.updateMany(
        { faculty: faculty._id, _id: { $nin: updates.assignedSubjects } },
        { $unset: { faculty: "" } }
      );
      if (updates.assignedSubjects.length > 0) {
        await Subject.updateMany(
          { _id: { $in: updates.assignedSubjects } },
          { faculty: faculty._id }
        );
      }
    }

    const updated = await Faculty.findById(faculty._id)
      .populate('department', 'name code')
      .populate('assignedSubjects', 'name code semester credits type');

    res.status(200).json({
      success: true,
      message: 'Faculty updated successfully',
      data: updated
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete faculty member
// @route   DELETE /api/faculty/:id
// @access  Private (Admin, HOD)
exports.deleteFaculty = async (req, res, next) => {
  try {
    const faculty = await Faculty.findById(req.params.id);

    if (!faculty) {
      return res.status(404).json({
        success: false,
        message: 'Faculty not found.'
      });
    }

    if (req.user.role === 'hod') {
      const hodDept = (req.user.department?._id || req.user.department || req.user.facultyProfile?.department?._id || req.user.facultyProfile?.department || '').toString();
      const facDept = (faculty.department?._id || faculty.department || '').toString();
      if (hodDept && facDept && hodDept !== facDept) {
        return res.status(403).json({ success: false, message: 'HOD can only remove faculty from their department.' });
      }
    }

    if (faculty.user) {
      await User.findByIdAndDelete(faculty.user);
    }

    // Unassign from any subjects
    await Subject.updateMany({ faculty: faculty._id }, { $unset: { faculty: "" } });

    await Faculty.findByIdAndDelete(faculty._id);

    res.status(200).json({
      success: true,
      message: 'Faculty deleted successfully'
    });
  } catch (err) {
    next(err);
  }
};
