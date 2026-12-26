const Department = require('../models/Department');
const Course = require('../models/Course');
const Subject = require('../models/Subject');
const Student = require('../models/Student');
const Faculty = require('../models/Faculty');
const User = require('../models/User');

// @desc    Get all departments
// @route   GET /api/departments
// @access  Public / Authenticated
exports.getDepartments = async (req, res, next) => {
  try {
    const departments = await Department.find({ active: true })
      .populate('hod', 'name email designation')
      .sort({ name: 1 });

    // Attach student & faculty counts dynamically
    const deptsWithCounts = await Promise.all(
      departments.map(async (dept) => {
        const studentCount = await Student.countDocuments({ department: dept._id, status: 'Active' });
        const facultyCount = await Faculty.countDocuments({ department: dept._id, active: true });
        const courseCount = await Course.countDocuments({ department: dept._id, active: true });
        return {
          ...dept.toObject(),
          studentCount,
          facultyCount,
          courseCount
        };
      })
    );

    res.status(200).json({
      success: true,
      count: deptsWithCounts.length,
      data: deptsWithCounts
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single department with its courses, subjects, faculty, and students
// @route   GET /api/departments/:id
// @access  Public / Authenticated
exports.getDepartmentById = async (req, res, next) => {
  try {
    const department = await Department.findById(req.params.id).populate('hod', 'name email designation');
    if (!department) {
      return res.status(404).json({ success: false, message: 'Department not found' });
    }

    const [courses, subjects, faculty, students] = await Promise.all([
      Course.find({ department: department._id, active: true }),
      Subject.find({ department: department._id, active: true }).populate('faculty', 'name'),
      Faculty.find({ department: department._id, active: true }),
      Student.find({ department: department._id, status: 'Active' }).select('name studentId semester section')
    ]);

    res.status(200).json({
      success: true,
      data: {
        department,
        courses,
        subjects,
        faculty,
        students
      }
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Create department
// @route   POST /api/departments
// @access  Private (Admin)
exports.createDepartment = async (req, res, next) => {
  try {
    const { code, name, description, hod, totalIntake, establishedYear } = req.body;
    if (!code || !code.trim() || !name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Department code and name are required.' });
    }

    const existing = await Department.findOne({ code: code.trim().toUpperCase() });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Department code already exists.' });
    }

    const dept = await Department.create({
      code: code.trim().toUpperCase(),
      name: name.trim(),
      description,
      hod: hod || undefined,
      totalIntake,
      establishedYear
    });

    res.status(201).json({
      success: true,
      message: 'Department created successfully',
      data: dept
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update department
// @route   PUT /api/departments/:id
// @access  Private (Admin)
exports.updateDepartment = async (req, res, next) => {
  try {
    const cleanUpdates = { ...req.body };
    if (cleanUpdates.code) cleanUpdates.code = String(cleanUpdates.code).trim().toUpperCase();
    const shouldUnsetHod = cleanUpdates.hod === '' || cleanUpdates.hod === null;
    if (shouldUnsetHod) delete cleanUpdates.hod;
    const updateQuery = shouldUnsetHod
      ? { $set: cleanUpdates, $unset: { hod: 1 } }
      : cleanUpdates;
    const dept = await Department.findByIdAndUpdate(req.params.id, updateQuery, {
      new: true,
      runValidators: true
    });

    if (!dept) {
      return res.status(404).json({ success: false, message: 'Department not found' });
    }

    res.status(200).json({
      success: true,
      message: 'Department updated successfully',
      data: dept
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Assign HOD, Faculty, and Students to a Department
// @route   PUT /api/departments/:id/assign
// @access  Private (Admin)
exports.assignMembersToDepartment = async (req, res, next) => {
  try {
    const dept = await Department.findById(req.params.id);
    if (!dept) {
      return res.status(404).json({ success: false, message: 'Department not found' });
    }

    const { hodId, facultyIds, studentIds } = req.body;
    let assignedFacultyCount = 0;
    let assignedStudentCount = 0;

    if (hodId) {
      dept.hod = hodId;
      await dept.save();
      const hodFac = await Faculty.findByIdAndUpdate(hodId, { department: dept._id }, { new: true });
      if (hodFac?.user) {
        await User.findByIdAndUpdate(hodFac.user, { department: dept._id });
      }
    }

    if (Array.isArray(facultyIds) && facultyIds.length > 0) {
      for (const fId of facultyIds) {
        const fac = await Faculty.findByIdAndUpdate(fId, { department: dept._id }, { new: true });
        if (fac) {
          assignedFacultyCount += 1;
          if (fac.user) {
            await User.findByIdAndUpdate(fac.user, { department: dept._id });
          }
        }
      }
    }

    if (Array.isArray(studentIds) && studentIds.length > 0) {
      const deptCourse = await Course.findOne({ department: dept._id, active: true });
      for (const sId of studentIds) {
        const stuUpdate = { department: dept._id };
        if (deptCourse) stuUpdate.course = deptCourse._id;
        const stu = await Student.findByIdAndUpdate(sId, stuUpdate, { new: true });
        if (stu) {
          assignedStudentCount += 1;
          if (stu.user) {
            await User.findByIdAndUpdate(stu.user, { department: dept._id });
          }
        }
      }
    }

    const [studentCount, facultyCount] = await Promise.all([
      Student.countDocuments({ department: dept._id, status: 'Active' }),
      Faculty.countDocuments({ department: dept._id, active: true })
    ]);

    const updatedDept = await Department.findById(dept._id).populate('hod', 'name email designation');

    res.status(200).json({
      success: true,
      message: `Assigned ${assignedFacultyCount} faculty and ${assignedStudentCount} students to ${dept.code}`,
      data: {
        ...(updatedDept ? updatedDept.toObject() : dept.toObject()),
        studentCount,
        facultyCount
      }
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete department
// @route   DELETE /api/departments/:id
// @access  Private (Admin)
exports.deleteDepartment = async (req, res, next) => {
  try {
    const dept = await Department.findById(req.params.id);
    if (!dept) {
      return res.status(404).json({ success: false, message: 'Department not found' });
    }

    await dept.deleteOne();
    res.status(200).json({ success: true, message: 'Department deleted successfully' });
  } catch (err) {
    next(err);
  }
};
