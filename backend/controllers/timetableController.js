const Timetable = require('../models/Timetable');
const Student = require('../models/Student');
const Faculty = require('../models/Faculty');
const Course = require('../models/Course');
const { extractId, resolveUserDepartmentId, semestersForYear } = require('../utils/rbacScope');

// @desc    Get timetable by query (dept, course, year, semester, section, day)
// @route   GET /api/timetable
// @access  Private
exports.getTimetable = async (req, res, next) => {
  try {
    const { department, course, year, semester, section = 'A', day } = req.query;
    const query = {};

    if (req.user.role === 'hod') {
      const hodDept = await resolveUserDepartmentId(req.user);
      if (hodDept) query.department = hodDept;
      else if (department) query.department = department;
    } else if (department) {
      query.department = department;
    }

    if (course) query.course = course;
    if (year && !semester) {
      const sems = semestersForYear(year);
      if (sems) query.semester = { $in: sems };
    } else if (semester) {
      query.semester = Number(semester);
    }
    if (section) query.section = section;
    if (day) query.day = day;

    const timetables = await Timetable.find(query)
      .populate('department', 'name code')
      .populate('course', 'name code')
      .populate('slots.subject', 'name code credits type semester')
      .populate('slots.faculty', 'name email designation')
      .sort({ day: 1 });

    res.status(200).json({
      success: true,
      count: timetables.length,
      data: timetables
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get complete weekly schedule for currently logged-in student
// @route   GET /api/timetable/student
// @access  Private (Student)
exports.getStudentWeeklyTimetable = async (req, res, next) => {
  try {
    const student = await Student.findOne({ user: req.user._id });
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student profile not found' });
    }

    let query = {
      department: student.department,
      semester: student.semester,
      section: student.section
    };

    if (student.course) {
      const matchWithCourse = await Timetable.find({
        ...query,
        course: student.course
      })
        .populate('department', 'name code')
        .populate('course', 'name code')
        .populate('slots.subject', 'name code credits type')
        .populate('slots.faculty', 'name email designation')
        .sort({ day: 1 });

      if (matchWithCourse.length > 0) {
        return res.status(200).json({
          success: true,
          studentClass: {
            semester: student.semester,
            section: student.section
          },
          data: matchWithCourse
        });
      }
    }

    const weekly = await Timetable.find(query)
      .populate('department', 'name code')
      .populate('course', 'name code')
      .populate('slots.subject', 'name code credits type')
      .populate('slots.faculty', 'name email designation')
      .sort({ day: 1 });

    res.status(200).json({
      success: true,
      studentClass: {
        semester: student.semester,
        section: student.section
      },
      data: weekly
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get complete weekly schedule for currently logged-in faculty
// @route   GET /api/timetable/faculty
// @access  Private (Faculty, Class Incharge, HOD)
exports.getFacultyWeeklyTimetable = async (req, res, next) => {
  try {
    let faculty = await Faculty.findOne({ user: req.user._id });
    if (!faculty && req.user.facultyProfile) {
      faculty = await Faculty.findById(extractId(req.user.facultyProfile));
    }
    if (!faculty) {
      return res.status(404).json({ success: false, message: 'Faculty profile not found' });
    }

    const allSchedules = await Timetable.find({
      'slots.faculty': faculty._id
    })
      .populate('department', 'name code')
      .populate('course', 'name code')
      .populate('slots.subject', 'name code')
      .populate('slots.faculty', 'name');

    res.status(200).json({
      success: true,
      faculty: {
        name: faculty.name,
        department: faculty.department
      },
      data: allSchedules
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Create or update daily timetable
// @route   POST /api/timetable
// @access  Private (Admin, HOD, Class Incharge, Faculty)
exports.saveTimetable = async (req, res, next) => {
  try {
    let {
      department,
      course,
      semester,
      section = 'A',
      day,
      slots,
      academicYear = '2025-2026'
    } = req.body;

    // Enforce department lock for non-admin roles
    if (req.user.role !== 'admin') {
      const userDept = await resolveUserDepartmentId(req.user);
      if (department && userDept && extractId(department) !== userDept) {
        return res.status(403).json({
          success: false,
          message: 'You can only schedule timetables within your own department.'
        });
      }
      if (!department) department = userDept;
    }

    // Auto-resolve course if missing
    if (!course && department) {
      const foundCourse = await Course.findOne({ department });
      if (foundCourse) course = foundCourse._id;
    }

    const query = {
      department,
      semester: Number(semester),
      section,
      day
    };
    if (course) query.course = course;

    let timetable = await Timetable.findOne(query);

    if (timetable) {
      timetable.slots = slots;
      timetable.academicYear = academicYear;
      if (course) timetable.course = course;
      await timetable.save();
    } else {
      timetable = await Timetable.create({
        department,
        course,
        semester: Number(semester),
        section,
        day,
        academicYear,
        slots
      });
    }

    const populated = await Timetable.findById(timetable._id)
      .populate('department')
      .populate('course')
      .populate('slots.subject')
      .populate('slots.faculty');

    res.status(200).json({
      success: true,
      message: 'Timetable saved successfully',
      data: populated
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete timetable entry
// @route   DELETE /api/timetable/:id
// @access  Private (Admin, HOD, Class Incharge, Faculty)
exports.deleteTimetable = async (req, res, next) => {
  try {
    const timetable = await Timetable.findById(req.params.id);
    if (!timetable) {
      return res.status(404).json({ success: false, message: 'Timetable entry not found' });
    }

    if (req.user.role !== 'admin') {
      const userDept = await resolveUserDepartmentId(req.user);
      if (userDept && extractId(timetable.department) !== userDept) {
        return res.status(403).json({
          success: false,
          message: 'You can only delete timetables within your own department.'
        });
      }
    }

    await Timetable.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Timetable deleted successfully' });
  } catch (err) {
    next(err);
  }
};
