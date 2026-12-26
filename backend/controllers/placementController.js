const PlacementDrive = require('../models/PlacementDrive');
const Company = require('../models/Company');
const Application = require('../models/Application');
const Student = require('../models/Student');
const Department = require('../models/Department');
const Notification = require('../models/Notification');
const { extractId, resolveUserDepartmentId, resolveInchargeClassScope, escapeRegex } = require('../utils/rbacScope');

// =================== COMPANY MANAGEMENT ===================

// @desc    Get all companies
// @route   GET /api/companies
// @access  Private
exports.getCompanies = async (req, res, next) => {
  try {
    const { search, industry, tier } = req.query;
    const query = { active: true };

    if (industry) query.industry = industry;
    if (tier) query.tier = tier;
    if (search) {
      const safeSearch = escapeRegex(search);
      query.$or = [
        { name: { $regex: safeSearch, $options: 'i' } },
        { location: { $regex: safeSearch, $options: 'i' } }
      ];
    }

    const companies = await Company.find(query).sort({ name: 1 });
    res.status(200).json({ success: true, count: companies.length, data: companies });
  } catch (err) {
    next(err);
  }
};

// @desc    Create company
// @route   POST /api/companies
// @access  Private (Placement Officer, Admin)
exports.createCompany = async (req, res, next) => {
  try {
    const company = await Company.create(req.body);
    res.status(201).json({ success: true, message: 'Company created successfully', data: company });
  } catch (err) {
    next(err);
  }
};

// @desc    Update company
// @route   PUT /api/companies/:id
// @access  Private (Placement Officer, Admin)
exports.updateCompany = async (req, res, next) => {
  try {
    const company = await Company.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!company) return res.status(404).json({ success: false, message: 'Company not found' });
    res.status(200).json({ success: true, message: 'Company updated successfully', data: company });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete company
// @route   DELETE /api/companies/:id
// @access  Private (Placement Officer, Admin)
exports.deleteCompany = async (req, res, next) => {
  try {
    const company = await Company.findById(req.params.id);
    if (!company) return res.status(404).json({ success: false, message: 'Company not found' });
    await company.deleteOne();
    res.status(200).json({ success: true, message: 'Company deleted successfully' });
  } catch (err) {
    next(err);
  }
};

// =================== PLACEMENT DRIVES ===================

// @desc    Get all placement drives with filter
// @route   GET /api/placements/drives
// @access  Private
exports.getDrives = async (req, res, next) => {
  try {
    const { status, company, search } = req.query;
    const query = {};

    if (status) query.status = status;
    if (company) query.company = company;
    if (search) {
      const safeSearch = escapeRegex(search);
      query.$or = [
        { title: { $regex: safeSearch, $options: 'i' } },
        { jobRole: { $regex: safeSearch, $options: 'i' } }
      ];
    }

    const drives = await PlacementDrive.find(query)
      .populate('company')
      .populate('eligibilityCriteria.allowedDepartments', 'name code')
      .sort({ driveDate: -1 });

    res.status(200).json({ success: true, count: drives.length, data: drives });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single placement drive with applicant stats
// @route   GET /api/placements/drives/:id
// @access  Private
exports.getDriveById = async (req, res, next) => {
  try {
    const drive = await PlacementDrive.findById(req.params.id)
      .populate('company')
      .populate('eligibilityCriteria.allowedDepartments');

    if (!drive) return res.status(404).json({ success: false, message: 'Drive not found' });

    if (req.user.role === 'student') {
      const selfStudent = await Student.findOne({ user: req.user._id });
      const ownApps = selfStudent
        ? await Application.find({ drive: drive._id, student: selfStudent._id }).sort({ appliedDate: -1 })
        : [];
      return res.status(200).json({
        success: true,
        data: drive,
        applications: ownApps
      });
    }

    const applications = await Application.find({ drive: drive._id })
      .populate({
        path: 'student',
        select: 'name studentId email phone department academicProfile',
        populate: { path: 'department', select: 'name code' }
      })
      .sort({ appliedDate: -1 });

    res.status(200).json({
      success: true,
      data: drive,
      applications
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Create placement drive
// @route   POST /api/placements/drives
// @access  Private (Placement Officer, Admin)
exports.createDrive = async (req, res, next) => {
  try {
    const payload = { ...req.body };
    const announceFlag = payload.announceNotification !== false;
    const customNotice = payload.announcementMessage;
    const targetDepartment = payload.targetDepartment || null;
    delete payload.announceNotification;
    delete payload.announcementMessage;
    delete payload.targetDepartment;

    const drive = await PlacementDrive.create(payload);
    const populated = await PlacementDrive.findById(drive._id).populate('company');

    if (announceFlag) {
      const compName = populated?.company?.name || 'Partner Recruiter';
      const visitStr = drive.visitDate
        ? ` Company Visit: ${new Date(drive.visitDate).toLocaleDateString()} at ${drive.reportingTime || '09:30 AM'} (${drive.venue || 'Campus'}).`
        : '';
      await Notification.create({
        title: `🚀 New Placement Drive: ${compName} (${drive.jobRole})`,
        message: customNotice || `${compName} is hiring for ${drive.jobRole} at ${drive.salaryPackage} LPA. Min CGPA: ${drive.eligibilityCriteria?.minCgpa ?? 7.0}, Max Arrears: ${drive.eligibilityCriteria?.maxArrears ?? 0}. Apply by ${new Date(drive.applicationDeadline).toLocaleDateString()}.${visitStr}`,
        category: 'placement',
        targetRole: 'student',
        targetRoles: ['student', 'hod'],
        targetDepartment: targetDepartment || null,
        status: 'Active',
        priority: 'High',
        createdBy: req.user?._id
      });
    }

    res.status(201).json({
      success: true,
      message: 'Placement drive announced successfully',
      data: populated
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update placement drive
// @route   PUT /api/placements/drives/:id
// @access  Private (Placement Officer, Admin)
exports.updateDrive = async (req, res, next) => {
  try {
    const drive = await PlacementDrive.findByIdAndUpdate(req.params.id, req.body, { new: true })
      .populate('company')
      .populate('eligibilityCriteria.allowedDepartments');

    if (!drive) return res.status(404).json({ success: false, message: 'Drive not found' });
    res.status(200).json({ success: true, message: 'Drive updated successfully', data: drive });
  } catch (err) {
    next(err);
  }
};

// @desc    Get eligible students for a drive
// @route   GET /api/placements/drives/:id/eligible-students
// @access  Private (Placement Officer, Admin)
exports.getEligibleStudentsForDrive = async (req, res, next) => {
  try {
    const drive = await PlacementDrive.findById(req.params.id);
    if (!drive) return res.status(404).json({ success: false, message: 'Drive not found' });

    const crit = drive.eligibilityCriteria;
    const query = {
      status: 'Active',
      'academicProfile.cgpa': { $gte: crit.minCgpa },
      'academicProfile.arrears': { $lte: crit.maxArrears },
      'academicProfile.overallAttendance': { $gte: crit.minAttendance }
    };

    if (crit.allowedDepartments && crit.allowedDepartments.length > 0) {
      query.department = { $in: crit.allowedDepartments };
    }

    const students = await Student.find(query)
      .populate('department', 'name code')
      .populate('course', 'name code')
      .sort({ 'academicProfile.cgpa': -1 });

    // Check which ones have already applied
    const appliedIds = (await Application.find({ drive: drive._id }).select('student')).map(a => a.student.toString());

    const studentData = students.map(s => ({
      ...s.toObject(),
      hasApplied: appliedIds.includes(s._id.toString())
    }));

    res.status(200).json({
      success: true,
      count: studentData.length,
      data: studentData
    });
  } catch (err) {
    next(err);
  }
};

// =================== STUDENT APPLICATIONS ===================

// @desc    Apply for a placement drive
// @route   POST /api/placements/apply
// @access  Private (Student)
exports.applyForDrive = async (req, res, next) => {
  try {
    const { driveId, companyId } = req.body;
    const student = await Student.findOne({ user: req.user._id });

    if (!student) return res.status(404).json({ success: false, message: 'Student profile not found' });

    let drive = null;
    if (driveId) {
      drive = await PlacementDrive.findById(driveId).populate('company');
    } else if (companyId) {
      drive = await PlacementDrive.findOne({
        company: companyId,
        status: { $in: ['Upcoming', 'Ongoing', 'Completed'] }
      }).sort({ driveDate: -1 }).populate('company');

      // If partner company has no drive yet, auto-create an open campus drive so student can apply
      if (!drive) {
        const company = await Company.findById(companyId);
        if (!company) return res.status(404).json({ success: false, message: 'Company not found' });
        drive = await PlacementDrive.create({
          company: company._id,
          title: `${company.name} Open Campus Drive`,
          jobRole: 'Software / Graduate Engineer',
          jobDescription: `Open campus placement application for ${company.name}.`,
          salaryPackage: 7.5,
          driveDate: new Date(Date.now() + 21 * 86400000),
          applicationDeadline: new Date(Date.now() + 18 * 86400000),
          jobLocation: company.location || 'Bengaluru / Hyderabad / Chennai',
          status: 'Upcoming',
          eligibilityCriteria: { minCgpa: 0, maxArrears: 10, minAttendance: 0 }
        });
        await drive.populate('company');
      }
    }

    if (!drive) return res.status(404).json({ success: false, message: 'Drive or Company not found' });
    if (drive.status === 'Cancelled') {
      return res.status(400).json({ success: false, message: 'This placement drive has been cancelled.' });
    }

    // Check duplicate
    const existing = await Application.findOne({ drive: drive._id, student: student._id });
    if (existing) {
      return res.status(400).json({ success: false, message: 'You have already applied for this company drive.' });
    }

    // Record advisory eligibility note instead of blocking students from applying to any company
    const crit = drive.eligibilityCriteria || {};
    const notes = [];
    if ((student.academicProfile?.cgpa || 0) < (crit.minCgpa || 0)) {
      notes.push(`CGPA ${student.academicProfile?.cgpa || 0} < criteria ${crit.minCgpa}`);
    }
    if ((student.academicProfile?.arrears || 0) > (crit.maxArrears ?? 10)) {
      notes.push(`Arrears ${student.academicProfile?.arrears || 0} > max ${crit.maxArrears}`);
    }

    const application = await Application.create({
      drive: drive._id,
      student: student._id,
      status: 'Applied',
      currentRound: notes.length ? `Applied (Advisory: ${notes.join('; ')})` : 'Resume Screening'
    });

    drive.totalApplicants = (drive.totalApplicants || 0) + 1;
    await drive.save();

    res.status(201).json({
      success: true,
      message: `Successfully applied to ${drive.company.name} (${drive.jobRole})`,
      data: application
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update application status (Placement Officer / Admin)
// @route   PUT /api/placements/applications/:id
// @access  Private (Placement Officer, Admin)
exports.updateApplicationStatus = async (req, res, next) => {
  try {
    const { status, currentRound, interviewFeedback, offeredPackage } = req.body;

    const application = await Application.findById(req.params.id)
      .populate('student')
      .populate({ path: 'drive', populate: { path: 'company' } });

    if (!application) return res.status(404).json({ success: false, message: 'Application not found' });

    const prevStatus = application.status;
    application.status = status || application.status;
    if (currentRound) application.currentRound = currentRound;
    if (interviewFeedback) application.interviewFeedback = interviewFeedback;
    if (offeredPackage) application.offeredPackage = offeredPackage;

    await application.save();

    // Update drive selectedCount only on transition into/out of Selected
    if (status === 'Selected' && prevStatus !== 'Selected' && application.drive) {
      await PlacementDrive.findByIdAndUpdate(application.drive._id, { $inc: { selectedCount: 1 } });
    } else if (prevStatus === 'Selected' && status && status !== 'Selected' && application.drive) {
      await PlacementDrive.findByIdAndUpdate(application.drive._id, { $inc: { selectedCount: -1 } });
    }

    // Notification to student
    if (application.student && application.drive) {
      const companyName = application.drive.company?.name || 'Hiring Company';
      let noteTitle = `💼 Placement Update: ${companyName}`;
      let noteMsg = `Your application status for ${application.drive.jobRole} at ${companyName} is now "${status}".`;

      if (status === 'Selected') {
        noteTitle = `🎉 Congratulations! Selected at ${companyName}`;
        noteMsg = `You have been selected for the position of ${application.drive.jobRole} with package of ${offeredPackage || application.drive.salaryPackage} LPA!`;
      }

      await Notification.create({
        title: noteTitle,
        message: noteMsg,
        category: 'placement',
        targetRole: 'student',
        recipientStudent: application.student._id,
        recipientUser: application.student.user,
        priority: status === 'Selected' ? 'Urgent' : 'High'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Application updated successfully',
      data: application
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get student's placement applications
// @route   GET /api/placements/my-applications
// @access  Private (Student)
exports.getMyApplications = async (req, res, next) => {
  try {
    const student = await Student.findOne({ user: req.user._id });
    if (!student) return res.status(404).json({ success: false, message: 'Student profile not found' });

    const applications = await Application.find({ student: student._id })
      .populate({
        path: 'drive',
        populate: { path: 'company' }
      })
      .sort({ appliedDate: -1 });

    res.status(200).json({ success: true, count: applications.length, data: applications });
  } catch (err) {
    next(err);
  }
};

// @desc    Get comprehensive department-wise & company-wise placement overview (RBAC enforced)
// @route   GET /api/placements/overview
// @access  Private (Placement Officer, Admin, HOD, Class Incharge)
exports.getPlacementOverview = async (req, res, next) => {
  try {
    let { department } = req.query;
    if (req.user.role === 'hod') {
      department = await resolveUserDepartmentId(req.user);
    } else if (req.user.role === 'class_incharge') {
      const scope = await resolveInchargeClassScope(req.user);
      if (scope.department) department = scope.department;
    }
    const departments = await Department.find().lean();
    const students = await Student.find({ status: 'Active' })
      .populate('department', 'name code')
      .lean();
    const drives = await PlacementDrive.find()
      .populate('company', 'name industry tier location')
      .lean();
    const selectedApps = await Application.find({ status: 'Selected' })
      .populate({ path: 'student', populate: { path: 'department', select: 'name code' } })
      .populate({ path: 'drive', populate: { path: 'company', select: 'name industry tier' } })
      .lean();

    const deptMap = {};
    departments.forEach((d) => {
      deptMap[d._id.toString()] = {
        departmentId: d._id,
        name: d.name,
        code: d.code,
        totalStudents: 0,
        cgpaSum: 0,
        cgpaCount: 0,
        avgCgpa: 0,
        placedStudentIds: new Set(),
        placedCount: 0,
        placementRate: 0,
        packages: [],
        avgPackage: 0,
        maxPackage: 0,
        placedStudents: []
      };
    });

    students.forEach((s) => {
      const dId = s.department?._id?.toString() || s.department?.toString();
      if (dId && deptMap[dId]) {
        deptMap[dId].totalStudents += 1;
        const cgpa = Number(s.academicProfile?.cgpa || 0);
        if (cgpa > 0) {
          deptMap[dId].cgpaSum += cgpa;
          deptMap[dId].cgpaCount += 1;
        }
      }
    });

    const companyMap = {};
    drives.forEach((dr) => {
      if (!dr.company) return;
      const cId = dr.company._id.toString();
      if (!companyMap[cId]) {
        companyMap[cId] = {
          companyId: dr.company._id,
          name: dr.company.name,
          industry: dr.company.industry || 'Technology',
          tier: dr.company.tier || 'Tier 1',
          totalDrives: 0,
          packages: [],
          avgPackage: 0,
          maxPackage: 0,
          placedCount: 0,
          placedStudents: []
        };
      }
      companyMap[cId].totalDrives += 1;
      if (dr.salaryPackage) companyMap[cId].packages.push(Number(dr.salaryPackage));
    });

    const placedStudents = [];
    selectedApps.forEach((app) => {
      const stu = app.student;
      const dr = app.drive;
      const comp = dr?.company;
      if (!stu || !dr || !comp) return;

      const dId = stu.department?._id?.toString() || stu.department?.toString();
      const cId = comp._id.toString();
      const pkg = Number(app.offeredPackage || dr.salaryPackage || 0);
      const stuEntry = {
        _id: stu._id,
        studentId: stu.studentId,
        name: stu.name,
        email: stu.email,
        cgpa: stu.academicProfile?.cgpa || 0,
        departmentId: dId,
        departmentName: stu.department?.name || 'Department',
        departmentCode: stu.department?.code || 'DEPT',
        companyId: cId,
        companyName: comp.name,
        industry: comp.industry || 'Technology',
        jobRole: dr.jobRole,
        packageLpa: pkg,
        driveTitle: dr.title
      };

      if (!department || dId === department) {
        placedStudents.push(stuEntry);
      }

      if (dId && deptMap[dId]) {
        deptMap[dId].placedStudentIds.add(stu._id.toString());
        deptMap[dId].packages.push(pkg);
        deptMap[dId].placedStudents.push(stuEntry);
      }

      if (companyMap[cId]) {
        companyMap[cId].placedCount += 1;
        companyMap[cId].packages.push(pkg);
        companyMap[cId].placedStudents.push(stuEntry);
      }
    });

    let departmentStats = Object.values(deptMap).map((d) => {
      const placedCount = d.placedStudentIds.size;
      const avgCgpa = d.cgpaCount > 0 ? Number((d.cgpaSum / d.cgpaCount).toFixed(2)) : 0;
      const placementRate = d.totalStudents > 0 ? Number(((placedCount / d.totalStudents) * 100).toFixed(1)) : 0;
      const avgPackage = d.packages.length > 0 ? Number((d.packages.reduce((a, b) => a + b, 0) / d.packages.length).toFixed(2)) : 0;
      const maxPackage = d.packages.length > 0 ? Math.max(...d.packages) : 0;
      return {
        departmentId: d.departmentId,
        name: d.name,
        code: d.code,
        totalStudents: d.totalStudents,
        avgCgpa,
        placedCount,
        placementRate,
        avgPackage,
        maxPackage,
        placedStudents: d.placedStudents
      };
    });

    if (department) {
      departmentStats = departmentStats.filter((d) => d.departmentId.toString() === department.toString());
    }

    const companyStats = Object.values(companyMap).map((c) => {
      const filteredStudents = department
        ? c.placedStudents.filter((s) => s.departmentId === department.toString())
        : c.placedStudents;
      const avgPackage = c.packages.length > 0 ? Number((c.packages.reduce((a, b) => a + b, 0) / c.packages.length).toFixed(2)) : 0;
      const maxPackage = c.packages.length > 0 ? Math.max(...c.packages) : 0;
      return {
        companyId: c.companyId,
        name: c.name,
        industry: c.industry,
        tier: c.tier,
        totalDrives: c.totalDrives,
        avgPackage,
        maxPackage,
        placedCount: filteredStudents.length,
        placedStudents: filteredStudents
      };
    });

    res.status(200).json({
      success: true,
      departmentStats,
      companyStats,
      placedStudents
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get filterable placement application records across all drives (dept, year, company, status)
// @route   GET /api/placements/records
// @access  Private (Placement Officer, Admin, HOD, Class Incharge)
exports.getPlacementRecords = async (req, res, next) => {
  try {
    let { department, academicYear, company, status, search } = req.query;

    if (req.user.role === 'hod') {
      department = await resolveUserDepartmentId(req.user);
    } else if (req.user.role === 'class_incharge') {
      const scope = await resolveInchargeClassScope(req.user);
      if (scope.department) department = scope.department;
    }

    const appQuery = {};
    if (status) appQuery.status = status;

    const rawApps = await Application.find(appQuery)
      .populate({
        path: 'student',
        select: 'name studentId email phone department semester section admissionYear academicProfile',
        populate: { path: 'department', select: 'name code' }
      })
      .populate({
        path: 'drive',
        populate: { path: 'company', select: 'name industry tier location' }
      })
      .sort({ appliedDate: -1 })
      .lean();

    let records = rawApps.map(app => {
      const stu = app.student || {};
      const dr = app.drive || {};
      const comp = dr.company || {};
      const dId = extractId(stu.department);
      const cId = extractId(comp);
      const driveYear = dr.eligibilityCriteria?.passingOutYear
        ? `${dr.eligibilityCriteria.passingOutYear - 1}-${dr.eligibilityCriteria.passingOutYear}`
        : (app.academicYear || '2025-2026');

      const packageVal = Number(app.offeredPackage || dr.salaryPackage || 0);
      return {
        _id: app._id,
        studentObjectId: stu._id,
        studentId: stu.studentId || '',
        studentName: stu.name || 'Student',
        email: stu.email || '',
        cgpa: stu.academicProfile?.cgpa || 0,
        departmentId: dId,
        departmentName: stu.department?.name || 'Department',
        departmentCode: stu.department?.code || 'DEPT',
        semester: stu.semester,
        section: stu.section,
        driveId: dr._id,
        driveTitle: dr.title || '',
        jobRole: dr.jobRole || '',
        companyId: cId,
        companyName: comp.name || 'Company',
        companyTier: comp.tier || 'Tier 1',
        industry: comp.industry || 'Software',
        packageLpa: packageVal,
        status: app.status || 'Applied',
        currentRound: app.currentRound || '',
        interviewFeedback: app.interviewFeedback || '',
        appliedDate: app.appliedDate,
        academicYear: app.academicYear || driveYear,
        student: {
          _id: stu._id,
          studentId: stu.studentId || '',
          name: stu.name || 'Student',
          departmentName: stu.department?.name || 'Department',
          departmentCode: stu.department?.code || 'DEPT',
          cgpa: stu.academicProfile?.cgpa || 0
        },
        company: {
          _id: comp._id,
          name: comp.name || 'Company',
          tier: comp.tier || 'Tier 1',
          industry: comp.industry || 'Software',
          location: comp.location || ''
        },
        drive: {
          _id: dr._id,
          title: dr.title || '',
          jobRole: dr.jobRole || '',
          salaryPackage: packageVal
        }
      };
    });

    if (department) {
      records = records.filter(r => r.departmentId === department.toString());
    }
    if (company) {
      records = records.filter(r => r.companyId === company.toString());
    }
    if (academicYear) {
      records = records.filter(r => r.academicYear === academicYear);
    }
    if (search) {
      const q = search.toLowerCase();
      records = records.filter(r =>
        r.studentName.toLowerCase().includes(q) ||
        r.studentId.toLowerCase().includes(q) ||
        r.departmentName.toLowerCase().includes(q) ||
        r.departmentCode.toLowerCase().includes(q) ||
        r.companyName.toLowerCase().includes(q) ||
        r.jobRole.toLowerCase().includes(q)
      );
    }

    res.status(200).json({
      success: true,
      count: records.length,
      data: records
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Apply to all active/open partner companies & placement drives in one click
// @route   POST /api/placements/apply-all
// @access  Private (Student)
exports.applyToAllDrives = async (req, res, next) => {
  try {
    const student = await Student.findOne({ user: req.user._id });
    if (!student) return res.status(404).json({ success: false, message: 'Student profile not found' });

    const allCompanies = await Company.find({});
    let activeDrives = await PlacementDrive.find({
      status: { $in: ['Upcoming', 'Ongoing'] }
    }).populate('company');

    const companyIdsWithOpenDrive = new Set(
      activeDrives.map(d => (d.company?._id || d.company || '').toString()).filter(Boolean)
    );

    // Ensure every partner company has an open campus drive so students can apply to ALL companies
    for (const comp of allCompanies) {
      if (!companyIdsWithOpenDrive.has(comp._id.toString())) {
        const newDrive = await PlacementDrive.create({
          company: comp._id,
          title: `${comp.name} Open Campus Drive`,
          jobRole: 'Software / Graduate Engineer',
          jobDescription: `Open campus placement opportunity with ${comp.name}.`,
          salaryPackage: 8.0,
          jobLocation: comp.location || 'Bengaluru / Hyderabad / Chennai',
          driveDate: new Date(Date.now() + 21 * 86400000),
          applicationDeadline: new Date(Date.now() + 18 * 86400000),
          status: 'Upcoming',
          eligibilityCriteria: { minCgpa: 0, maxArrears: 10, minAttendance: 0 }
        });
        await newDrive.populate('company');
        activeDrives.push(newDrive);
        companyIdsWithOpenDrive.add(comp._id.toString());
      }
    }

    const existingApps = await Application.find({ student: student._id });
    const appliedDriveIds = new Set(existingApps.map(a => (a.drive?._id || a.drive || '').toString()));

    const createdApplications = [];
    for (const drive of activeDrives) {
      if (appliedDriveIds.has(drive._id.toString())) continue;
      const crit = drive.eligibilityCriteria || {};
      const notes = [];
      if ((student.academicProfile?.cgpa || 0) < (crit.minCgpa || 0)) {
        notes.push(`CGPA ${student.academicProfile?.cgpa || 0} < criteria ${crit.minCgpa}`);
      }
      if ((student.academicProfile?.arrears || 0) > (crit.maxArrears ?? 10)) {
        notes.push(`Arrears ${student.academicProfile?.arrears || 0} > max ${crit.maxArrears}`);
      }

      const app = await Application.create({
        drive: drive._id,
        student: student._id,
        status: 'Applied',
        currentRound: notes.length ? `Applied (Advisory: ${notes.join('; ')})` : 'Resume Screening'
      });
      drive.totalApplicants = (drive.totalApplicants || 0) + 1;
      await drive.save();
      createdApplications.push(app);
      appliedDriveIds.add(drive._id.toString());
    }

    res.status(200).json({
      success: true,
      message: createdApplications.length > 0
        ? `Successfully applied to ${createdApplications.length} new company drive(s) (${activeDrives.length} total open drives covered).`
        : 'You have already applied to all open company drives.',
      appliedCount: createdApplications.length,
      totalOpenDrives: activeDrives.length,
      data: createdApplications
    });
  } catch (err) {
    next(err);
  }
};
