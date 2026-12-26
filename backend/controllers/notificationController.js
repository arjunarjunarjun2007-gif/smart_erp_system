const Notification = require('../models/Notification');
const Student = require('../models/Student');
const { extractId, resolveUserDepartmentId } = require('../utils/rbacScope');

const ALLOWED_STATUSES = ['Draft', 'Scheduled', 'Active', 'Closed', 'Expired', 'Archived'];

function computeEffectiveStatus(note) {
  const raw = note.status || 'Active';
  if (raw === 'Draft' || raw === 'Closed' || raw === 'Archived' || raw === 'Expired') {
    return raw;
  }
  const now = new Date();
  if (note.expiryDate && new Date(note.expiryDate) < now) {
    return 'Expired';
  }
  if (raw === 'Scheduled') {
    if (note.startDate && new Date(note.startDate) <= now) {
      return 'Active';
    }
    return 'Scheduled';
  }
  if (note.startDate && new Date(note.startDate) > now) {
    return 'Scheduled';
  }
  return 'Active';
}

// @desc    Get notifications & announcements for currently logged in user
// @route   GET /api/notifications
// @access  Private
exports.getNotifications = async (req, res, next) => {
  try {
    const userRole = req.user.role;
    const userId = req.user._id;
    const { category, status, targetRole, targetDepartment, scope } = req.query;

    let studentId = null;
    let userDeptId = await resolveUserDepartmentId(req.user);

    if (userRole === 'student') {
      const student = await Student.findOne({ user: userId });
      if (student) {
        studentId = student._id;
        if (!userDeptId && student.department) userDeptId = extractId(student.department);
      }
    }

    let query = {};
    if (userRole !== 'admin') {
      query = {
        $or: [
          { targetRole: 'all' },
          { targetRole: userRole },
          { targetRoles: 'all' },
          { targetRoles: userRole },
          { recipientUser: userId },
          { createdBy: userId }
        ]
      };
      if (studentId) {
        query.$or.push({ recipientStudent: studentId });
      }
    }

    if (category) query.category = category;
    if (targetRole && userRole === 'admin') {
      query.$or = [{ targetRole }, { targetRoles: targetRole }];
    }
    if (targetDepartment && userRole === 'admin') {
      query.targetDepartment = targetDepartment;
    }

    let notifications = await Notification.find(query)
      .populate('targetDepartment', 'name code')
      .populate('createdBy', 'name role')
      .sort({ createdAt: -1 })
      .limit(120);

    // Sync & evaluate lifecycle status (Scheduled -> Active, Expiry -> Expired)
    notifications = notifications.map(n => {
      const obj = typeof n.toObject === 'function' ? n.toObject() : { ...n };
      const effectiveStatus = computeEffectiveStatus(obj);
      const readList = (obj.readBy || []).map(extractId);
      return {
        ...obj,
        announcementDate: obj.announcementDate || obj.startDate || obj.createdAt,
        status: effectiveStatus,
        scope: obj.targetDepartment ? 'department' : 'college',
        readCount: readList.length,
        isReadByMe: readList.includes(extractId(userId))
      };
    });

    if (status) {
      notifications = notifications.filter(n => n.status === status);
    }

    if (scope === 'college') {
      notifications = notifications.filter(n => !n.targetDepartment);
    } else if (scope === 'department') {
      notifications = notifications.filter(n => !!n.targetDepartment);
    }

    // Enforce visibility & department targeting for non-admin recipients
    if (userRole !== 'admin') {
      notifications = notifications.filter(n => {
        const isCreator = n.createdBy && extractId(n.createdBy) === extractId(userId);
        if (isCreator) return true;
        // Default view shows Open (Active) circulars; explicit status filter (e.g. Closed) lets roles view Open/Closed history
        if (!status && n.status !== 'Active') return false;
        if (n.recipientUser && extractId(n.recipientUser) === extractId(userId)) return true;
        if (studentId && n.recipientStudent && extractId(n.recipientStudent) === extractId(studentId)) return true;
        if (n.targetDepartment) {
          return userDeptId && extractId(n.targetDepartment) === userDeptId;
        }
        return true;
      });
    }

    const unreadCount = notifications.filter(n => !n.isReadByMe).length;

    res.status(200).json({
      success: true,
      unreadCount,
      count: notifications.length,
      data: notifications
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Mark a notification as read
// @route   PUT /api/notifications/:id/read
// @access  Private
exports.markAsRead = async (req, res, next) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }

    const readIds = (notification.readBy || []).map(extractId);
    if (!readIds.includes(extractId(req.user._id))) {
      if (!Array.isArray(notification.readBy)) notification.readBy = [];
      notification.readBy.push(req.user._id);
      await notification.save();
    }

    res.status(200).json({ success: true, message: 'Marked as read' });
  } catch (err) {
    next(err);
  }
};

// @desc    Mark all notifications as read for current user
// @route   PUT /api/notifications/read-all
// @access  Private
exports.markAllAsRead = async (req, res, next) => {
  try {
    const userId = req.user._id;
    await Notification.updateMany(
      { readBy: { $ne: userId } },
      { $addToSet: { readBy: userId } }
    );

    res.status(200).json({ success: true, message: 'All notifications marked as read' });
  } catch (err) {
    next(err);
  }
};

// @desc    Create / schedule / draft new announcement
// @route   POST /api/notifications
// @access  Private (Admin, HOD, Faculty, Class Incharge, Placement Officer)
exports.createAnnouncement = async (req, res, next) => {
  try {
    const {
      title,
      message,
      category = 'general',
      targetRole = 'all',
      targetRoles,
      targetDepartment = null,
      announcementDate,
      startDate,
      expiryDate,
      status = 'Active',
      priority = 'Normal',
      link
    } = req.body;

    if (!title || !title.trim() || !message || !message.trim()) {
      return res.status(400).json({ success: false, message: 'Announcement title and message are required' });
    }

    if (status && !ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid announcement status' });
    }

    if (startDate && expiryDate && new Date(expiryDate) < new Date(startDate)) {
      return res.status(400).json({ success: false, message: 'Expiry date cannot be earlier than start date' });
    }

    let resolvedDept = targetDepartment || null;
    if (['hod', 'faculty', 'class_incharge'].includes(req.user.role)) {
      const ownDept = await resolveUserDepartmentId(req.user);
      if (ownDept) resolvedDept = ownDept;
    }

    const normalizedRoles = Array.isArray(targetRoles) && targetRoles.length > 0
      ? targetRoles
      : [targetRole || 'all'];

    const primaryRole = normalizedRoles.includes('all') ? 'all' : normalizedRoles[0];

    const notification = await Notification.create({
      title: title.trim(),
      message: message.trim(),
      category,
      targetRole: primaryRole,
      targetRoles: normalizedRoles,
      targetDepartment: resolvedDept || null,
      announcementDate: announcementDate ? new Date(announcementDate) : (startDate ? new Date(startDate) : new Date()),
      startDate: startDate ? new Date(startDate) : null,
      expiryDate: expiryDate ? new Date(expiryDate) : null,
      status,
      priority,
      link,
      createdBy: req.user._id
    });

    const populated = await Notification.findById(notification._id)
      .populate('targetDepartment', 'name code')
      .populate('createdBy', 'name role');

    const out = typeof (populated || notification).toObject === 'function'
      ? (populated || notification).toObject()
      : { ...(populated || notification) };
    out.status = computeEffectiveStatus(out);

    res.status(201).json({
      success: true,
      message: 'Announcement saved successfully',
      data: out
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Edit announcement details
// @route   PUT /api/notifications/:id
// @access  Private (Admin, HOD)
exports.updateNotification = async (req, res, next) => {
  try {
    const existing = await Notification.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }

    if (req.user.role === 'hod') {
      const ownDept = await resolveUserDepartmentId(req.user);
      if (existing.createdBy && extractId(existing.createdBy) !== extractId(req.user._id)) {
        if (!existing.targetDepartment || extractId(existing.targetDepartment) !== ownDept) {
          return res.status(403).json({ success: false, message: 'Access denied for announcements outside your department' });
        }
      }
    } else if (req.user.role !== 'admin') {
      const isCreator = existing.createdBy && extractId(existing.createdBy) === extractId(req.user._id);
      if (!isCreator) {
        return res.status(403).json({ success: false, message: 'You can only edit announcements you created' });
      }
    }

    const {
      title,
      message,
      category,
      targetRole,
      targetRoles,
      targetDepartment,
      announcementDate,
      startDate,
      expiryDate,
      status,
      priority,
      link
    } = req.body;

    if (status && !ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid announcement status' });
    }

    if (title !== undefined) existing.title = String(title).trim();
    if (message !== undefined) existing.message = String(message).trim();
    if (category !== undefined) existing.category = category;
    if (priority !== undefined) existing.priority = priority;
    if (link !== undefined) existing.link = link;
    if (status !== undefined) existing.status = status;

    if (Array.isArray(targetRoles)) {
      existing.targetRoles = targetRoles.length ? targetRoles : ['all'];
      existing.targetRole = existing.targetRoles.includes('all') ? 'all' : existing.targetRoles[0];
    } else if (targetRole !== undefined) {
      existing.targetRole = targetRole;
      existing.targetRoles = [targetRole];
    }

    if (targetDepartment !== undefined && req.user.role === 'admin') {
      existing.targetDepartment = targetDepartment || null;
    }

    if (announcementDate !== undefined) existing.announcementDate = announcementDate ? new Date(announcementDate) : null;
    if (startDate !== undefined) existing.startDate = startDate ? new Date(startDate) : null;
    if (expiryDate !== undefined) existing.expiryDate = expiryDate ? new Date(expiryDate) : null;
    existing.updatedBy = req.user._id;

    await existing.save();

    const populated = await Notification.findById(existing._id)
      .populate('targetDepartment', 'name code')
      .populate('createdBy', 'name role');
    const out = typeof (populated || existing).toObject === 'function'
      ? (populated || existing).toObject()
      : { ...(populated || existing) };
    out.status = computeEffectiveStatus(out);

    res.status(200).json({
      success: true,
      message: 'Announcement updated successfully',
      data: out
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update announcement status (Draft / Scheduled / Active / Closed / Expired)
// @route   PUT /api/notifications/:id/status
// @access  Private (Admin, HOD)
exports.updateNotificationStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!status || !ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: 'Valid status is required' });
    }

    const existing = await Notification.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: 'Notification not found' });

    if (req.user.role === 'hod') {
      const ownDept = await resolveUserDepartmentId(req.user);
      if (existing.targetDepartment && ownDept && extractId(existing.targetDepartment) !== ownDept) {
        return res.status(403).json({ success: false, message: 'Access denied outside your department' });
      }
    } else if (req.user.role !== 'admin') {
      const isCreator = existing.createdBy && extractId(existing.createdBy) === extractId(req.user._id);
      if (!isCreator && existing.targetRole !== req.user.role && !(existing.targetRoles || []).includes(req.user.role)) {
        return res.status(403).json({ success: false, message: 'Access denied to modify this announcement status' });
      }
    }

    existing.status = status;
    // When re-opening/publishing an expired announcement, clear stale expiryDate
    if (status === 'Active' && existing.expiryDate && new Date(existing.expiryDate) < new Date()) {
      existing.expiryDate = null;
    }
    existing.updatedBy = req.user._id;
    await existing.save();

    const note = await Notification.findById(existing._id).populate('targetDepartment', 'name code');
    res.status(200).json({ success: true, data: note || existing });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete notification
// @route   DELETE /api/notifications/:id
// @access  Private (Admin, HOD, Creator)
exports.deleteNotification = async (req, res, next) => {
  try {
    const note = await Notification.findById(req.params.id);
    if (!note) return res.status(404).json({ success: false, message: 'Notification not found' });
    if (req.user.role === 'hod') {
      const ownDept = await resolveUserDepartmentId(req.user);
      if (note.createdBy && extractId(note.createdBy) !== extractId(req.user._id)) {
        if (!note.targetDepartment || extractId(note.targetDepartment) !== ownDept) {
          return res.status(403).json({ success: false, message: 'Access denied outside your department' });
        }
      }
    } else if (req.user.role !== 'admin') {
      const isCreator = note.createdBy && extractId(note.createdBy) === extractId(req.user._id);
      if (!isCreator) {
        return res.status(403).json({ success: false, message: 'You can only delete announcements you created' });
      }
    }
    await Notification.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Notification deleted successfully' });
  } catch (err) {
    next(err);
  }
};
