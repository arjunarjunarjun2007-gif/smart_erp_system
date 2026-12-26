const Subject = require('../models/Subject');
const Faculty = require('../models/Faculty');
const { escapeRegex } = require('../utils/rbacScope');

// @desc    Get all subjects with filters
// @route   GET /api/subjects
// @access  Public / Authenticated
exports.getSubjects = async (req, res, next) => {
  try {
    const { department, semester, search } = req.query;
    const query = { active: true };

    if (department) query.department = department;
    if (semester) query.semester = Number(semester);
    if (search) {
      const safeSearch = escapeRegex(search);
      query.$or = [
        { name: { $regex: safeSearch, $options: 'i' } },
        { code: { $regex: safeSearch, $options: 'i' } }
      ];
    }

    const subjects = await Subject.find(query)
      .populate('department', 'name code')
      .populate('faculty', 'name email designation')
      .sort({ semester: 1, name: 1 });

    res.status(200).json({
      success: true,
      count: subjects.length,
      data: subjects
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Create new subject
// @route   POST /api/subjects
// @access  Private (Admin)
exports.createSubject = async (req, res, next) => {
  try {
    const { code, name, department, semester, credits, type, faculty, syllabusUrl } = req.body;
    if (!code || !name || !department) {
      return res.status(400).json({
        success: false,
        message: 'Subject code, name, and department are required.'
      });
    }

    const existing = await Subject.findOne({ code: String(code).trim().toUpperCase() });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Subject code already exists.' });
    }

    const subject = await Subject.create({
      code: code.toUpperCase(),
      name,
      department,
      semester,
      credits,
      type,
      faculty,
      syllabusUrl
    });

    if (faculty) {
      await Faculty.findByIdAndUpdate(faculty, {
        $addToSet: { assignedSubjects: subject._id }
      });
    }

    res.status(201).json({
      success: true,
      message: 'Subject created successfully',
      data: subject
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update subject
// @route   PUT /api/subjects/:id
// @access  Private (Admin)
exports.updateSubject = async (req, res, next) => {
  try {
    const oldSubject = await Subject.findById(req.params.id);
    if (!oldSubject) {
      return res.status(404).json({ success: false, message: 'Subject not found' });
    }

    const subject = await Subject.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    }).populate('department').populate('faculty');

    // Handle faculty reassignment or clearing
    const prevFacId = oldSubject.faculty ? oldSubject.faculty.toString() : '';
    const nextFacId = req.body.faculty ? req.body.faculty.toString() : '';
    if (req.body.faculty !== undefined && nextFacId !== prevFacId) {
      if (oldSubject.faculty) {
        await Faculty.findByIdAndUpdate(oldSubject.faculty, {
          $pull: { assignedSubjects: subject._id }
        });
      }
      if (nextFacId) {
        await Faculty.findByIdAndUpdate(nextFacId, {
          $addToSet: { assignedSubjects: subject._id }
        });
      } else {
        await Subject.findByIdAndUpdate(subject._id, { $unset: { faculty: 1 } });
        subject.faculty = null;
      }
    }

    res.status(200).json({
      success: true,
      message: 'Subject updated successfully',
      data: subject
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete subject
// @route   DELETE /api/subjects/:id
// @access  Private (Admin)
exports.deleteSubject = async (req, res, next) => {
  try {
    const subject = await Subject.findById(req.params.id);
    if (!subject) {
      return res.status(404).json({ success: false, message: 'Subject not found' });
    }

    if (subject.faculty) {
      await Faculty.findByIdAndUpdate(subject.faculty, {
        $pull: { assignedSubjects: subject._id }
      });
    }

    await subject.deleteOne();
    res.status(200).json({ success: true, message: 'Subject deleted successfully' });
  } catch (err) {
    next(err);
  }
};
