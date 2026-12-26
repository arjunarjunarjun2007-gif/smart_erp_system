const LeaveRequest = require('../models/LeaveRequest');
const Student = require('../models/Student');
const Notification = require('../models/Notification');
const { extractId, resolveUserDepartmentId, resolveInchargeClassScope } = require('../utils/rbacScope');

// @desc    Get leave requests scoped strictly by role
// @route   GET /api/leaves
// @access  Private (Admin, HOD, Class Incharge, Student)
exports.getLeaveRequests = async (req, res, next) => {
  try {
    const { status } = req.query;
    const query = {};
    if (status) query.status = status;

    if (req.user.role === 'student') {
      const selfStudent = await Student.findOne({ user: req.user._id });
      if (!selfStudent) return res.status(200).json({ success: true, count: 0, data: [] });
      query.student = selfStudent._id;
    } else if (req.user.role === 'class_incharge') {
      const scope = await resolveInchargeClassScope(req.user);
      if (scope.department) query.department = scope.department;
      query.semester = Number(scope.semester);
      query.section = scope.section;
    } else if (req.user.role === 'hod') {
      const hodDept = await resolveUserDepartmentId(req.user);
      if (hodDept) query.department = hodDept;
    } else if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to view leave requests.' });
    }

    const leaves = await LeaveRequest.find(query)
      .populate({
        path: 'student',
        select: 'name studentId email phone year semester section department',
        populate: { path: 'department', select: 'name code' }
      })
      .populate('department', 'name code')
      .sort({ createdAt: -1 });

    const summary = {
      total: leaves.length,
      pending: leaves.filter((l) => l.status === 'Pending').length,
      approved: leaves.filter((l) => l.status === 'Approved').length,
      rejected: leaves.filter((l) => l.status === 'Rejected').length
    };

    res.status(200).json({
      success: true,
      count: leaves.length,
      summary,
      data: leaves
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Student submits a leave request to their Class Incharge
// @route   POST /api/leaves
// @access  Private (Student)
exports.createLeaveRequest = async (req, res, next) => {
  try {
    const { leaveType = 'Personal', startDate, endDate, reason } = req.body;
    if (!startDate || !endDate || !reason || !String(reason).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Start date, end date, and leave reason are required.'
      });
    }

    const sDate = new Date(startDate);
    const eDate = new Date(endDate);
    if (Number.isNaN(sDate.getTime()) || Number.isNaN(eDate.getTime()) || eDate < sDate) {
      return res.status(400).json({
        success: false,
        message: 'Invalid leave date range provided.'
      });
    }

    const selfStudent = await Student.findOne({ user: req.user._id });
    if (!selfStudent) {
      return res.status(404).json({ success: false, message: 'Student profile not found.' });
    }

    const diffMs = Math.max(0, eDate.getTime() - sDate.getTime());
    const totalDays = Math.floor(diffMs / 86400000) + 1;

    const leave = await LeaveRequest.create({
      student: selfStudent._id,
      user: req.user._id,
      department: extractId(selfStudent.department),
      year: selfStudent.year || Math.ceil((selfStudent.semester || 5) / 2),
      semester: selfStudent.semester || 5,
      section: selfStudent.section || 'A',
      leaveType,
      startDate: sDate,
      endDate: eDate,
      totalDays,
      reason: String(reason).trim(),
      status: 'Pending'
    });

    await Notification.create({
      title: `📝 Leave Request: ${selfStudent.name} (${selfStudent.studentId})`,
      message: `${selfStudent.name} requested ${totalDays} day(s) ${leaveType} leave (${sDate.toLocaleDateString()} to ${eDate.toLocaleDateString()}): "${String(reason).trim()}"`,
      category: 'attendance',
      targetRole: 'class_incharge',
      targetRoles: ['class_incharge'],
      targetDepartment: extractId(selfStudent.department),
      status: 'Active',
      priority: 'Normal'
    });

    const populated = await LeaveRequest.findById(leave._id)
      .populate('student', 'name studentId email phone year semester section')
      .populate('department', 'name code');

    res.status(201).json({
      success: true,
      message: 'Leave request submitted to your Class Incharge.',
      data: populated
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Approve or Reject leave request (Class Incharge for own class / HOD / Admin)
// @route   PUT /api/leaves/:id/status
// @access  Private (Class Incharge, HOD, Admin)
exports.updateLeaveStatus = async (req, res, next) => {
  try {
    const { status, reviewRemarks = '' } = req.body;
    if (!['Approved', 'Rejected', 'Pending'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be Approved, Rejected, or Pending.' });
    }

    const leave = await LeaveRequest.findById(req.params.id).populate('student', 'name studentId user department year semester section');
    if (!leave) {
      return res.status(404).json({ success: false, message: 'Leave request not found.' });
    }

    if (req.user.role === 'class_incharge') {
      const scope = await resolveInchargeClassScope(req.user);
      const sameDept = !scope.department || extractId(leave.department) === scope.department;
      const sameSem = Number(leave.semester) === Number(scope.semester);
      const sameSec = String(leave.section || 'A').toUpperCase() === String(scope.section || 'A').toUpperCase();
      if (!sameDept || !sameSem || !sameSec) {
        return res.status(403).json({ success: false, message: 'Class Incharge can only review leave requests from their assigned class.' });
      }
    } else if (req.user.role === 'hod') {
      const hodDept = await resolveUserDepartmentId(req.user);
      if (hodDept && extractId(leave.department) !== hodDept) {
        return res.status(403).json({ success: false, message: 'HOD can only review leave requests in their department.' });
      }
    } else if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to update leave requests.' });
    }

    leave.status = status;
    leave.reviewedBy = req.user._id;
    leave.reviewedByName = req.user.name || req.user.email;
    leave.reviewedAt = new Date();
    leave.reviewRemarks = String(reviewRemarks || '').trim();
    await leave.save();

    if (leave.student) {
      await Notification.create({
        title: `Leave Request ${status}`,
        message: `Your ${leave.leaveType} leave (${new Date(leave.startDate).toLocaleDateString()} - ${new Date(leave.endDate).toLocaleDateString()}) was ${status.toLowerCase()} by ${leave.reviewedByName}.${leave.reviewRemarks ? ` Remarks: ${leave.reviewRemarks}` : ''}`,
        category: 'attendance',
        targetRole: 'student',
        targetRoles: ['student'],
        recipientStudent: leave.student._id,
        recipientUser: leave.student.user,
        status: 'Active',
        priority: status === 'Rejected' ? 'High' : 'Normal'
      });
    }

    res.status(200).json({
      success: true,
      message: `Leave request marked as ${status}.`,
      data: leave
    });
  } catch (err) {
    next(err);
  }
};
