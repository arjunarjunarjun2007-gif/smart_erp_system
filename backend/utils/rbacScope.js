const Department = require('../models/Department');
const Faculty = require('../models/Faculty');
const Student = require('../models/Student');

function extractId(val) {
  if (!val) return null;
  if (typeof val === 'object' && val._id) return val._id.toString();
  return val.toString ? val.toString() : String(val);
}

/**
 * Resolve department ObjectId string for HOD or Faculty users.
 */
async function resolveUserDepartmentId(user) {
  if (!user) return null;
  const direct =
    extractId(user.department) ||
    extractId(user.facultyProfile?.department) ||
    extractId(user.assignedClass?.department);
  if (direct) return direct;

  const fac = await Faculty.findOne({ user: user._id });
  if (fac && fac.department) return extractId(fac.department);

  if (user.role === 'hod') {
    const firstDept = await Department.findOne({ active: true });
    if (firstDept) return extractId(firstDept._id);
  }
  return null;
}

/**
 * Resolve faculty profile document for the authenticated user.
 */
async function resolveFacultyProfile(user) {
  if (!user) return null;
  let fac = await Faculty.findOne({ user: user._id })
    .populate('department')
    .populate('assignedSubjects');
  if (!fac && user.facultyProfile) {
    const facId = extractId(user.facultyProfile);
    fac = await Faculty.findById(facId)
      .populate('department')
      .populate('assignedSubjects');
  }
  return fac;
}

/**
 * Resolve student profile document for the authenticated user.
 */
async function resolveStudentProfile(user) {
  if (!user) return null;
  let stu = await Student.findOne({ user: user._id })
    .populate('department')
    .populate('course');
  if (!stu && user.studentProfile) {
    const stuId = extractId(user.studentProfile);
    stu = await Student.findById(stuId)
      .populate('department')
      .populate('course');
  }
  return stu;
}

/**
 * Resolve Class Incharge assigned class scope { year, semester, section, department }.
 */
async function resolveInchargeClassScope(user) {
  let deptId = await resolveUserDepartmentId(user);
  if (!deptId) {
    const firstDept = await Department.findOne({ active: true });
    if (firstDept) deptId = extractId(firstDept._id);
  }

  let assigned = user?.assignedClass;
  if ((!assigned || !assigned.semester) && user?.facultyProfile) {
    const fac = await resolveFacultyProfile(user);
    if (fac?.assignedClass) assigned = fac.assignedClass;
  }

  return {
    year: assigned?.year || 3,
    semester: assigned?.semester || 5,
    section: assigned?.section || 'A',
    department: deptId
  };
}

/**
 * Expand academic year (1..4) into semester numbers ([1,2], [3,4], [5,6], [7,8]).
 */
function semestersForYear(year) {
  const y = Number(year);
  if (!y || y < 1 || y > 4) return null;
  return [(y * 2) - 1, y * 2];
}

/**
 * Escape special regex metacharacters so user search queries work safely with MongoDB $regex.
 */
function escapeRegex(value) {
  return String(value ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = {
  extractId,
  resolveUserDepartmentId,
  resolveFacultyProfile,
  resolveStudentProfile,
  resolveInchargeClassScope,
  semestersForYear,
  escapeRegex
};
