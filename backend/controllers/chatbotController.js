const ChatMessage = require('../models/ChatMessage');
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const Timetable = require('../models/Timetable');
const Fee = require('../models/Fee');
const Mark = require('../models/Mark');
const PlacementDrive = require('../models/PlacementDrive');
const Application = require('../models/Application');
const Department = require('../models/Department');
const {
  extractId,
  resolveUserDepartmentId,
  resolveFacultyProfile,
  resolveStudentProfile,
  resolveInchargeClassScope
} = require('../utils/rbacScope');

/**
 * Compute attendance percentage across sessions for one student plus per-subject map.
 */
async function computeStudentSubjectAttendance(studentId, fallbackPct = 80) {
  const logs = await Attendance.find({ 'records.student': studentId }).populate('subject');
  const total = logs.length;
  let attended = 0;
  const subjectMap = new Map();

  logs.forEach((l) => {
    const rec = l.records.find((r) => extractId(r.student) === studentId.toString());
    if (!rec) return;
    const isPresent = rec.status === 'Present' || rec.status === 'Late';
    if (isPresent) attended += 1;

    const subjId = extractId(l.subject) || 'general';
    const subjName = l.subject?.name || l.subject?.code || 'Subject';
    const subjCode = l.subject?.code || '';
    if (!subjectMap.has(subjId)) {
      subjectMap.set(subjId, { name: subjName, code: subjCode, total: 0, attended: 0 });
    }
    const entry = subjectMap.get(subjId);
    entry.total += 1;
    if (isPresent) entry.attended += 1;
  });

  const overallPct = total > 0 ? Number(((attended / total) * 100).toFixed(1)) : Number(fallbackPct || 0);
  const subjects = Array.from(subjectMap.values()).map((s) => ({
    ...s,
    percentage: s.total > 0 ? Number(((s.attended / s.total) * 100).toFixed(1)) : 0
  }));

  return { total, attended, overallPct, subjects };
}

/**
 * Process authenticated student AI queries strictly for that student's records.
 */
async function processStudentQuery(queryText, student) {
  const q = queryText.toLowerCase().trim();
  let intent = 'general';
  let reply = '';
  let suggestedActions = [];
  let metadata = {};

  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const todayName = days[new Date().getDay()] === 'Sunday' ? 'Monday' : days[new Date().getDay()];

  if (q.includes('attendance') || q.includes('absent') || q.includes('present') || q.includes('missed class')) {
    intent = 'attendance';
    const attStats = await computeStudentSubjectAttendance(student._id, student.academicProfile?.overallAttendance);
    const isAtRisk = attStats.overallPct < 75;
    const subjectLines = attStats.subjects.slice(0, 6).map((s) =>
      `• **${s.code ? `${s.code} - ` : ''}${s.name}**: **${s.percentage}%** (${s.attended}/${s.total})${s.percentage < 75 ? ' ⚠️' : ''}`
    ).join('\n');

    reply = `📊 **Attendance Summary for ${student.name}**:\n\n` +
      `• **Overall Attendance:** **${attStats.overallPct}%** (${attStats.attended} / ${attStats.total} sessions attended)\n` +
      `• **Status:** ${isAtRisk ? '⚠️ **Below 75% Threshold!** You risk losing semester exam eligibility. Attend upcoming classes regularly.' : '✅ **Good Standing** (Above 75% requirement).'}\n` +
      (subjectLines ? `\n**Subject-wise Breakdown:**\n${subjectLines}\n` : '\n') +
      `\nCheck Daily, Weekly, Monthly & Subject-wise analytics inside your **Attendance Portal**.`;

    suggestedActions = [
      { label: 'Explain Performance & Attendance', query: 'Explain my academic performance and attendance' },
      { label: 'Study Suggestions', query: 'Give me personalized study suggestions' },
      { label: 'What is my timetable today?', query: 'What is my timetable today?' }
    ];
    metadata = { overallPercentage: attStats.overallPct, totalClasses: attStats.total, attendedClasses: attStats.attended };
  } else if (q.includes('timetable') || q.includes('schedule') || q.includes('classes') || q.includes('class today') || q.includes('next lecture')) {
    intent = 'timetable';
    const timetableDoc = await Timetable.findOne({
      department: extractId(student.department),
      semester: student.semester,
      section: student.section,
      day: todayName
    }).populate('slots.subject').populate('slots.faculty');

    if (timetableDoc && timetableDoc.slots && timetableDoc.slots.length > 0) {
      const slotList = timetableDoc.slots.map((s) =>
        `• **${s.startTime} - ${s.endTime}**: ${s.subject?.name || 'Class'} (${s.subject?.code || ''}) | 📍 ${s.classroom || 'Room TBD'} | 👨‍🏫 ${s.faculty?.name || 'Faculty'}`
      ).join('\n');
      reply = `📅 **Your Schedule for Today (${todayName})** (Sem ${student.semester} - Sec ${student.section}):\n\n${slotList}\n\n💡 *Tip: Labs and practicals require arriving 5 minutes in advance.*`;
    } else {
      reply = `📅 You have no scheduled classes found for **${todayName}**.\n\nYou can view the full 6-day timetable in your **Dashboard & Timetable** section.`;
    }

    suggestedActions = [
      { label: 'What is my attendance?', query: 'What is my attendance?' },
      { label: 'My Marks & CGPA', query: 'What are my marks and CGPA?' },
      { label: 'Placement Drives', query: 'What placement drives are available?' }
    ];
  } else if (q.includes('fee') || q.includes('dues') || q.includes('payment') || q.includes('pending fee') || q.includes('tuition') || q.includes('quota') || q.includes('7.5') || q.includes('scholarship') || q.includes('waiver') || q.includes('hostel') || q.includes('day scholar') || q.includes('bus')) {
    intent = 'fees';
    const is75Quota = student.admissionQuota === '7.5' || student.isFeeExempted;
    const isDayScholar = student.residenceType === 'Day Scholar';
    const quotaLabel = student.admissionQuota === '7.5'
      ? '7.5% Government School Reservation'
      : student.admissionQuota === 'MQ' ? 'Management Quota (MQ)' : 'Government Quota (GQ)';
    const firstGradLabel = student.isFirstGraduate ? 'Yes (₹25,000 Tuition Reduction Applied)' : 'No';
    const resLabel = isDayScholar
      ? `🚌 **Day Scholar** (${student.busRouteNumber || 'Campus Bus Transport'})`
      : `🏠 **Hosteller** (${student.hostelRoomNumber || 'Campus Hostel Residence'})`;

    const fees = await Fee.find({ student: student._id });
    const pendingFees = fees.filter((f) => Number(f.pendingAmount || 0) > 0 && !(f.isWaived && f.feeCategory !== 'Placement fee'));
    if (is75Quota) {
      const totalDue = pendingFees.reduce((s, f) => s + Number(f.pendingAmount || 0), 0);
      reply = `🎓 **Admission & Fee Status for ${student.name}**:\n\n` +
        `• **Admission Quota:** 🟢 **${quotaLabel}**\n` +
        `• **First Graduate:** ${firstGradLabel}\n` +
        `• **Accommodation:** ${resLabel}\n` +
        `• **Academic/Campus Fee Exemption:** ✅ **Tuition, Bus/Hostel & Exam Fees Waived**\n` +
        `• **Placement Fee Status:** ${totalDue > 0 ? `💳 ₹${totalDue.toLocaleString()} Placement Fee Payable` : '🎉 Placement Fee & All Dues Settled (₹0)'}`;
    } else {
      if (pendingFees.length === 0) {
        reply = `💳 **Fee Status for ${student.name}**:\n\n• **Admission Quota:** **${quotaLabel}** | **First Graduate:** ${firstGradLabel}\n• **Accommodation:** ${resLabel}\n• **Status:** 🎉 **All fees are cleared (₹0 pending).**`;
      } else {
        const totalDue = pendingFees.reduce((s, f) => s + Number(f.pendingAmount || 0), 0);
        const lines = pendingFees.map((f) => `• **${f.title || f.feeCategory}** (${f.billNo || 'BILL'}): ₹${Number(f.pendingAmount).toLocaleString()} (*${f.status}*)`).join('\n');
        reply = `💳 **Pending Fee Notice for ${student.name}** (First Graduate: ${firstGradLabel}):\n\n• **Outstanding Invoices (${pendingFees.length}):** **₹${totalDue.toLocaleString()}**\n\n${lines}`;
      }
    }
    suggestedActions = [
      { label: 'Check Attendance', query: 'What is my attendance?' },
      { label: 'View Marks & CGPA', query: 'What are my marks and CGPA?' },
      { label: 'Placement Drives', query: 'What placement drives are available?' }
    ];
  } else if (q.includes('explain') || q.includes('performance') || q.includes('analysis') || q.includes('improve') || q.includes('advice') || q.includes('study') || q.includes('tips') || q.includes('prepare')) {
    intent = 'advice';
    const cgpa = Number(student.academicProfile?.cgpa || 0);
    const arrears = Number(student.academicProfile?.arrears || 0);
    const attStats = await computeStudentSubjectAttendance(student._id, student.academicProfile?.overallAttendance);
    const marks = await Mark.find({ student: student._id }).populate('subject');
    const avgMarkPct = marks.length > 0
      ? Number((marks.reduce((s, m) => s + Number(m.percentage || (m.maxMarks ? (m.marksObtained / m.maxMarks) * 100 : 0)), 0) / marks.length).toFixed(1))
      : 0;

    const weakestSubj = [...attStats.subjects].sort((a, b) => a.percentage - b.percentage)[0];
    const lowestMark = [...marks].sort((a, b) => (a.percentage || 0) - (b.percentage || 0))[0];

    reply = `💡 **Personalized Performance & Study Guide for ${student.name}**:\n\n` +
      `• **Academic Standing:** CGPA **${cgpa.toFixed(2)}/10** | Standing Arrears: **${arrears}**` +
      (marks.length ? ` | Assessment Avg: **${avgMarkPct}%**\n` : '\n') +
      `• **Attendance Standing:** **${attStats.overallPct}%** (${attStats.overallPct >= 75 ? 'Exam Eligible ✅' : 'Below 75% Alert ⚠️'})\n\n` +
      `**Actionable Study Suggestions:**\n` +
      (weakestSubj && weakestSubj.percentage < 80 ? `1. **Priority Attendance Focus:** Boost **${weakestSubj.name}** (currently **${weakestSubj.percentage}%**) by attending the next 5 sessions consistently.\n` : `1. **Maintain Consistency:** Your attendance is steady at **${attStats.overallPct}%**—aim for 85%+ for internal mark weightage.\n`) +
      (lowestMark ? `2. **Targeted Subject Revision:** Allocate 45 mins daily to **${lowestMark.subject?.name || 'core theory'}** (recent score ${lowestMark.marksObtained}/${lowestMark.maxMarks}).\n` : `2. **Targeted Subject Revision:** Dedicate 45 mins/day to core CS/engineering fundamentals and past university question papers.\n`) +
      (arrears > 0 ? `3. **Arrear Clearance:** Clearing your ${arrears} backlog(s) will immediately unlock 80%+ of Tier-1 placement drives.\n` : `3. **Placement Edge:** With 0 arrears and CGPA ${cgpa.toFixed(2)}, reinforce DSA problem-solving & aptitude speed.\n`);

    suggestedActions = [
      { label: 'Subject-wise Attendance', query: 'Show my subject-wise attendance' },
      { label: 'Check Marks & CGPA', query: 'What are my marks and CGPA?' },
      { label: 'Check Placement Eligibility', query: 'Am I eligible for placement drives?' }
    ];
  } else if (q.includes('exam') || q.includes('marks') || q.includes('result') || q.includes('grade') || q.includes('cgpa') || q.includes('internal')) {
    intent = 'marks';
    const marks = await Mark.find({ student: student._id }).populate('subject').sort({ createdAt: -1 }).limit(8);
    const markList = marks.length > 0
      ? marks.map((m) => `• **${m.subject?.name || 'Subject'}** (${m.examType}, Sem ${m.semester}): **${m.marksObtained}/${m.maxMarks}** (${m.percentage}%) — Grade **${m.grade}**`).join('\n')
      : '• Assessments will appear once published by your subject faculty.';

    reply = `📝 **Your Marks & Semester Standing**:\n\n` +
      `• **Current CGPA:** **${Number(student.academicProfile?.cgpa || 0).toFixed(2)} / 10.0**\n` +
      `• **Standing Arrears:** **${student.academicProfile?.arrears || 0}**\n\n` +
      `**Recent Evaluations:**\n${markList}`;

    suggestedActions = [
      { label: 'Explain My Performance', query: 'Explain my academic performance and attendance' },
      { label: 'Study Suggestions', query: 'Give me study suggestions' },
      { label: 'Check Attendance', query: 'What is my attendance?' }
    ];
  } else if (q.includes('placement') || q.includes('job') || q.includes('drive') || q.includes('company') || q.includes('eligible') || q.includes('package')) {
    intent = 'placements';
    const drives = await PlacementDrive.find({ status: { $in: ['Upcoming', 'Ongoing'] } })
      .populate('company').sort({ driveDate: 1 }).limit(6);

    const cgpa = Number(student.academicProfile?.cgpa || 0);
    const arrears = Number(student.academicProfile?.arrears || 0);
    const att = Number(student.academicProfile?.overallAttendance || 0);
    const stuDept = extractId(student.department);

    const driveList = drives.map((d) => {
      const c = d.eligibilityCriteria || {};
      const allowedDepts = (c.allowedDepartments || []).map((x) => extractId(x));
      const deptOk = allowedDepts.length === 0 || allowedDepts.includes(stuDept);
      const isEligible = cgpa >= (c.minCgpa || 0) && arrears <= (c.maxArrears ?? 99) && att >= (c.minAttendance || 0) && deptOk;
      return `• **${d.company?.name || 'Company'}** — **${d.jobRole}** (${d.salaryPackage} LPA | ${d.status})\n  - Min CGPA ${c.minCgpa || 0}, Max Arrears ${c.maxArrears ?? 0}: ${isEligible ? '✅ **Eligible**' : '❌ Criteria not met'}`;
    }).join('\n\n');

    reply = `🚀 **Campus Placement Opportunities for ${student.name}**:\n\n` +
      `• Your Profile: **CGPA ${cgpa.toFixed(2)}** | **${arrears} Arrears** | **${att}% Attendance**\n` +
      `• Readiness: **${student.academicProfile?.latestPlacementReadiness || 'Moderate readiness'}**\n\n` +
      `${driveList || 'No upcoming drives listed at the moment.'}`;

    suggestedActions = [
      { label: 'Study & Prep Tips', query: 'Give me study suggestions' },
      { label: 'My Marks & CGPA', query: 'What are my marks and CGPA?' },
      { label: 'My Attendance', query: 'What is my attendance?' }
    ];
  } else {
    intent = q.includes('hi') || q.includes('hello') ? 'general' : 'unknown';
    reply = `👋 Hello **${student.name}**! I am your **Personal Academic AI Assistant**.\n\nAsk me about your **subject-wise attendance**, **marks & semester results**, **CGPA analysis**, **study suggestions**, **timetable**, **fees**, or **placement eligibility**.`;
    suggestedActions = [
      { label: 'Explain My Performance', query: 'Explain my academic performance and attendance' },
      { label: 'Subject-wise Attendance', query: 'Show my attendance' },
      { label: 'Study Suggestions', query: 'Give me study suggestions' },
      { label: 'Placement Eligibility', query: 'What placement drives are available?' }
    ];
  }

  return { reply, intent, suggestedActions, metadata };
}

/**
 * Compute authorized department summary and process HOD AI queries.
 */
async function buildHodStats(deptId) {
  const dept = await Department.findById(deptId);
  const students = await Student.find({ department: deptId, status: 'Active' });
  const stuIds = students.map((s) => s._id);
  const marks = stuIds.length ? await Mark.find({ student: { $in: stuIds } }).populate('subject') : [];
  const fees = stuIds.length ? await Fee.find({ student: { $in: stuIds } }) : [];
  const apps = stuIds.length ? await Application.find({ student: { $in: stuIds } }).populate({ path: 'drive', populate: { path: 'company' } }) : [];

  const totalStudents = students.length;
  const avgCgpa = totalStudents ? Number((students.reduce((s, st) => s + Number(st.academicProfile?.cgpa || 0), 0) / totalStudents).toFixed(2)) : 0;
  const avgAtt = totalStudents ? Number((students.reduce((s, st) => s + Number(st.academicProfile?.overallAttendance || 0), 0) / totalStudents).toFixed(1)) : 0;
  const lowAtt = students.filter((st) => Number(st.academicProfile?.overallAttendance || 0) < 75);
  const distinction = students.filter((st) => Number(st.academicProfile?.cgpa || 0) >= 8.5);
  const arrearsStudents = students.filter((st) => Number(st.academicProfile?.arrears || 0) > 0);
  const totalFeePending = fees.reduce((s, f) => s + Number(f.pendingAmount || 0), 0);
  const placedCount = new Set(apps.filter((a) => a.status === 'Selected').map((a) => extractId(a.student))).size;

  const subjectScores = new Map();
  marks.forEach((m) => {
    const key = m.subject?.name || 'Subject';
    if (!subjectScores.has(key)) subjectScores.set(key, { sum: 0, count: 0 });
    const entry = subjectScores.get(key);
    entry.sum += Number(m.percentage || 0);
    entry.count += 1;
  });
  const subjAvgs = Array.from(subjectScores.entries()).map(([name, v]) => ({ name, avg: Number((v.sum / v.count).toFixed(1)) })).sort((a, b) => a.avg - b.avg);

  return {
    deptName: dept ? `${dept.name} (${dept.code})` : 'Department',
    totalStudents, avgCgpa, avgAtt, lowAtt, distinction, arrearsStudents, totalFeePending, placedCount, subjAvgs, apps
  };
}

async function processHodQuery(queryText, user) {
  const q = queryText.toLowerCase();
  const deptId = await resolveUserDepartmentId(user);
  if (!deptId) {
    return { reply: 'No department is assigned to your HOD profile yet.', intent: 'unknown', suggestedActions: [], metadata: {} };
  }
  const s = await buildHodStats(deptId);
  let intent = 'general';
  let reply = '';

  if (q.includes('attendance') || q.includes('absent') || q.includes('risk') || q.includes('low')) {
    intent = 'attendance';
    const riskList = s.lowAtt.slice(0, 6).map((st) => `• **${st.name}** (${st.studentId || st.registerNumber || 'N/A'}, Sem ${st.semester}-${st.section}): **${st.academicProfile?.overallAttendance || 0}%**`).join('\n');
    reply = `📊 **${s.deptName} Attendance Insights**:\n\n` +
      `• **Department Avg Attendance:** **${s.avgAtt}%** across **${s.totalStudents}** students\n` +
      `• **Below 75% Threshold:** **${s.lowAtt.length}** student(s)\n\n` +
      (riskList ? `**Priority Follow-up Students:**\n${riskList}` : '✅ All students are currently at or above 75% attendance.');
  } else if (q.includes('fee') || q.includes('due') || q.includes('pending')) {
    intent = 'fees';
    reply = `💳 **${s.deptName} Fee Summary**:\n\n` +
      `• **Total Outstanding Balance:** **₹${s.totalFeePending.toLocaleString()}**\n` +
      `• Open **Dept Fees & Dues** to search by student, semester, or section and send payment reminders.`;
  } else if (q.includes('placement') || q.includes('placed') || q.includes('company')) {
    intent = 'placements';
    const pct = s.totalStudents ? ((s.placedCount / s.totalStudents) * 100).toFixed(1) : '0.0';
    reply = `💼 **${s.deptName} Placement Analytics**:\n\n` +
      `• **Unique Students Placed:** **${s.placedCount} / ${s.totalStudents}** (**${pct}%**)\n` +
      `• **Distinction Pool (CGPA ≥ 8.5):** **${s.distinction.length}** students\n` +
      `• **Total Applications Tracked:** **${s.apps.length}**`;
  } else {
    intent = 'marks';
    const weakSub = s.subjAvgs[0];
    const strongSub = s.subjAvgs[s.subjAvgs.length - 1];
    reply = `🏛️ **${s.deptName} AI Academic Executive Summary**:\n\n` +
      `• **Active Strength:** **${s.totalStudents}** students | **Avg CGPA:** **${s.avgCgpa}/10** | **Avg Attendance:** **${s.avgAtt}%**\n` +
      `• **High Achievers (CGPA ≥ 8.5):** **${s.distinction.length}** (${s.totalStudents ? ((s.distinction.length / s.totalStudents) * 100).toFixed(0) : 0}%)\n` +
      `• **Students with Arrears / Low Att (<75%):** **${s.arrearsStudents.length}** arrears | **${s.lowAtt.length}** low-attendance alerts\n` +
      (weakSub && strongSub ? `• **Subject Spectrum:** Highest avg in **${strongSub.name}** (**${strongSub.avg}%**); focus intervention on **${weakSub.name}** (**${weakSub.avg}%**).\n` : '') +
      `• **Placements & Fees:** **${s.placedCount}** placed | **₹${s.totalFeePending.toLocaleString()}** pending fees.`;
  }

  return {
    reply,
    intent,
    suggestedActions: [
      { label: 'Department Summary', query: 'Generate department performance summary' },
      { label: 'Low Attendance Alerts', query: 'Show department low attendance insights' },
      { label: 'Placement & Eligibility Status', query: 'How is department placement performance?' },
      { label: 'Fee Collection Summary', query: 'What is department pending fee status?' }
    ],
    metadata: { department: s.deptName, avgCgpa: s.avgCgpa, avgAtt: s.avgAtt }
  };
}

/**
 * Compute authorized Class Incharge summary and process class AI queries.
 */
async function buildInchargeStats(user) {
  const scope = await resolveInchargeClassScope(user);
  const dept = scope.department ? await Department.findById(scope.department) : null;
  const students = await Student.find({
    department: scope.department,
    semester: scope.semester,
    section: scope.section,
    status: 'Active'
  });
  const stuIds = students.map((s) => s._id);
  const logs = await Attendance.find({
    department: scope.department,
    semester: scope.semester,
    section: scope.section
  }).populate('subject');
  const marks = stuIds.length ? await Mark.find({ student: { $in: stuIds }, semester: scope.semester }).populate('subject') : [];

  const totalStudents = students.length;
  const avgCgpa = totalStudents ? Number((students.reduce((s, st) => s + Number(st.academicProfile?.cgpa || 0), 0) / totalStudents).toFixed(2)) : 0;
  const avgAtt = totalStudents ? Number((students.reduce((s, st) => s + Number(st.academicProfile?.overallAttendance || 0), 0) / totalStudents).toFixed(1)) : 0;
  const lowAtt = students.filter((st) => Number(st.academicProfile?.overallAttendance || 0) < 75);
  const toppers = [...students].sort((a, b) => (b.academicProfile?.cgpa || 0) - (a.academicProfile?.cgpa || 0)).slice(0, 3);
  const avgMarkPct = marks.length
    ? Number((marks.reduce((s, m) => s + Number(m.percentage || 0), 0) / marks.length).toFixed(1))
    : 0;

  return {
    classLabel: `${dept?.code || 'DEPT'} • Year ${scope.year} Sem ${scope.semester} - Sec ${scope.section}`,
    scope,
    totalStudents,
    avgCgpa,
    avgAtt,
    lowAtt,
    toppers,
    sessionCount: logs.length,
    marksCount: marks.length,
    avgMarkPct
  };
}

async function processInchargeQuery(queryText, user) {
  const q = queryText.toLowerCase();
  const s = await buildInchargeStats(user);
  let intent = 'general';
  let reply = '';

  if (q.includes('attendance') || q.includes('absent') || q.includes('period') || q.includes('risk') || q.includes('low')) {
    intent = 'attendance';
    const riskLines = s.lowAtt.slice(0, 6).map((st) => `• **${st.name}** (${st.studentId || st.registerNumber || 'N/A'}): **${st.academicProfile?.overallAttendance || 0}%**`).join('\n');
    reply = `📊 **${s.classLabel} — Attendance Insights**:\n\n` +
      `• **Class Average Attendance:** **${s.avgAtt}%** across **${s.sessionCount}** recorded sessions\n` +
      `• **Students Below 75%:** **${s.lowAtt.length} / ${s.totalStudents}**\n\n` +
      (riskLines ? `**Students Requiring Counseling:**\n${riskLines}` : '✅ Excellent! Zero students are below 75% attendance in your class.');
  } else {
    intent = 'marks';
    const topperLines = s.toppers.map((st, idx) => `${idx + 1}. **${st.name}** — CGPA **${Number(st.academicProfile?.cgpa || 0).toFixed(2)}**`).join('\n');
    reply = `🎯 **${s.classLabel} — AI Class Performance Summary**:\n\n` +
      `• **Class Strength:** **${s.totalStudents}** students\n` +
      `• **Class Avg CGPA:** **${s.avgCgpa} / 10** | **Assessment Avg:** **${s.avgMarkPct}%** (${s.marksCount} entries)\n` +
      `• **Class Attendance Rate:** **${s.avgAtt}%** (**${s.lowAtt.length}** below 75%)\n\n` +
      (topperLines ? `**Class Academic Leaders:**\n${topperLines}` : '');
  }

  return {
    reply,
    intent,
    suggestedActions: [
      { label: 'Class Performance Summary', query: 'Generate class performance summary' },
      { label: 'Class Attendance Insights', query: 'Show attendance insights for my class' },
      { label: 'Students Below 75%', query: 'Which students have low attendance?' }
    ],
    metadata: { classLabel: s.classLabel, avgCgpa: s.avgCgpa, avgAtt: s.avgAtt }
  };
}

/**
 * Process Placement Officer AI Assistant queries (Resume, Interview, Aptitude, Skills, Analytics).
 */
async function processPlacementQuery(queryText) {
  const q = queryText.toLowerCase();
  let intent = 'placements';
  let reply = '';

  if (q.includes('resume') || q.includes('cv') || q.includes('ats')) {
    intent = 'advice';
    reply = `📄 **AI Placement Resume Guidance**:\n\n` +
      `1. **ATS Structure:** Keep to 1 page cleanly divided into Education, Technical Skills, 2–3 Impactful Projects, Internships, and Certifications.\n` +
      `2. **Action-Result Bullets:** Quantify outcomes (e.g., *"Reduced API latency by 35% using Redis caching"* instead of generic descriptions).\n` +
      `3. **Role Tailoring:** Match keywords from target recruiter JDs (e.g., Zoho/TCS/Google) in the Skills & Project summary.\n` +
      `4. **Proofreading:** Ensure GitHub/LinkedIn links work and zero formatting tables break ATS parsers.`;
  } else if (q.includes('interview') || q.includes('hr') || q.includes('mock')) {
    intent = 'advice';
    reply = `🎤 **AI Interview Preparation Framework**:\n\n` +
      `1. **Technical Round (45 min):** Cover Core CS (OOP, DBMS normalization/joins, OS processes/threads, Computer Networks) + live coding on arrays, trees, and hash maps.\n` +
      `2. **Project Deep-Dive:** Prepare 2-minute STAR explanations covering architecture trade-offs, security, and bottlenecks solved.\n` +
      `3. **HR Behavioral Questions:** Prepare crisp answers for *"Tell me about yourself"*, strengths/growth areas, conflict resolution, and why the company.`;
  } else if (q.includes('aptitude') || q.includes('quant') || q.includes('logical') || q.includes('verbal')) {
    intent = 'advice';
    reply = `🧮 **AI Aptitude Test Preparation Plan**:\n\n` +
      `• **Quantitative (40%):** Percentages, Profit & Loss, Time-Speed-Distance, Time & Work, Permutations & Probability.\n` +
      `• **Logical Reasoning (35%):** Seating arrangements, syllogisms, data interpretation, blood relations, number series.\n` +
      `• **Verbal Ability (25%):** Reading comprehension, sentence correction, para-jumbles.\n` +
      `💡 *Speed Benchmark:* Target 45–55 seconds per question using daily 30-minute timed mock tests.`;
  } else if (q.includes('skill') || q.includes('dsa') || q.includes('coding') || q.includes('tech')) {
    intent = 'advice';
    reply = `🛠️ **High-ROI Skill Development Roadmap**:\n\n` +
      `1. **DSA Mastery:** Arrays, Strings, Two Pointers, Sliding Window, Trees/Graphs, and Dynamic Programming (150 structured problems).\n` +
      `2. **Full-Stack / Cloud:** Build 1 deployed production project (React/Node or Spring + REST/SQL + Docker/Cloud).\n` +
      `3. **SQL & System Basics:** Complex Joins, indexing, API design, and Git workflows.`;
  } else {
    const [students, drives, apps] = await Promise.all([
      Student.find({ status: 'Active' }),
      PlacementDrive.find().populate('company'),
      Application.find()
    ]);
    const placed = new Set(apps.filter((a) => a.status === 'Selected').map((a) => extractId(a.student))).size;
    const eligiblePool = students.filter((st) => Number(st.academicProfile?.cgpa || 0) >= 7.0 && Number(st.academicProfile?.arrears || 0) === 0).length;
    const activeDrives = drives.filter((d) => ['Upcoming', 'Ongoing'].includes(d.status)).length;

    reply = `💼 **AI Placement Officer Copilot — Live Cohort Readiness**:\n\n` +
      `• **Eligible Talent Pool (CGPA ≥ 7.0, 0 Arrears):** **${eligiblePool} / ${students.length}** students\n` +
      `• **Unique Placed Students:** **${placed}** across **${drives.length}** drives (**${activeDrives}** active)\n` +
      `• **Applications Processed:** **${apps.length}**\n\n` +
      `Ask me for **AI Resume Guidance**, **Interview Preparation**, **Aptitude Study Plans**, or **Skill Development Roadmaps** to coach your candidates.`;
  }

  return {
    reply,
    intent,
    suggestedActions: [
      { label: 'AI Resume Guidance', query: 'Give me AI resume guidance guidelines for students' },
      { label: 'Interview Prep Framework', query: 'How should students prepare for technical and HR interviews?' },
      { label: 'Aptitude Prep Plan', query: 'Provide an aptitude preparation plan' },
      { label: 'Skill Development Advice', query: 'What skill development roadmap is recommended?' }
    ],
    metadata: {}
  };
}

/**
 * Build live authorized Admin college-wide telemetry across Attendance, CGPA, and Placements.
 */
async function buildAdminOverview() {
  const [depts, students, apps, drives, logs] = await Promise.all([
    Department.find({ active: true }),
    Student.find({ status: 'Active' }).populate('department', 'name code'),
    Application.find().populate({ path: 'drive', populate: { path: 'company' } }),
    PlacementDrive.find().populate('company'),
    Attendance.find().populate('department', 'name code')
  ]);

  const totalStudents = students.length;
  const avgCgpa = totalStudents ? Number((students.reduce((s, st) => s + Number(st.academicProfile?.cgpa || 0), 0) / totalStudents).toFixed(2)) : 0;
  const avgAtt = totalStudents ? Number((students.reduce((s, st) => s + Number(st.academicProfile?.overallAttendance || 0), 0) / totalStudents).toFixed(1)) : 0;
  const lowAtt = students.filter(st => Number(st.academicProfile?.overallAttendance || 0) < 75);
  const distinction = students.filter(st => Number(st.academicProfile?.cgpa || 0) >= 9.0);
  const needsSupport = students.filter(st => Number(st.academicProfile?.cgpa || 0) < 6.0);
  const selectedApps = apps.filter(a => a.status === 'Selected');
  const uniquePlacedIds = new Set(selectedApps.map(a => extractId(a.student)));
  const maxCtc = selectedApps.length
    ? Math.max(...selectedApps.map(a => Number(a.offeredPackage || a.drive?.salaryPackage || 0)))
    : Math.max(0, ...drives.map(d => Number(d.salaryPackage || 0)));

  const deptStats = depts.map(d => {
    const dId = extractId(d._id);
    const dStudents = students.filter(st => extractId(st.department) === dId);
    const dCgpa = dStudents.length ? Number((dStudents.reduce((s, st) => s + Number(st.academicProfile?.cgpa || 0), 0) / dStudents.length).toFixed(2)) : 0;
    const dAtt = dStudents.length ? Number((dStudents.reduce((s, st) => s + Number(st.academicProfile?.overallAttendance || 0), 0) / dStudents.length).toFixed(1)) : 0;
    const dPlaced = dStudents.filter(st => uniquePlacedIds.has(extractId(st._id))).length;
    const dRate = dStudents.length ? Number(((dPlaced / dStudents.length) * 100).toFixed(1)) : 0;
    return { code: d.code, name: d.name, count: dStudents.length, avgCgpa: dCgpa, avgAtt: dAtt, placed: dPlaced, placementPct: dRate };
  });

  return {
    totalDepartments: depts.length,
    totalStudents,
    avgCgpa,
    avgAtt,
    lowAttCount: lowAtt.length,
    distinctionCount: distinction.length,
    needsSupportCount: needsSupport.length,
    placedCount: uniquePlacedIds.size,
    totalDrives: drives.length,
    totalSessions: logs.length,
    maxCtc,
    deptStats
  };
}

/**
 * Admin AI Assistant (ERP Q&A, Attendance, CGPA, Placement Summaries - authorized admin only).
 */
async function processAdminQuery(queryText) {
  const q = queryText.toLowerCase();
  const s = await buildAdminOverview();
  let intent = 'general';
  let reply = '';

  if (q.includes('attendance') || q.includes('absent') || q.includes('low')) {
    intent = 'attendance';
    const deptLines = s.deptStats.map(d => `• **${d.code}**: **${d.avgAtt}%** avg attendance (${d.count} students)`).join('\n');
    reply = `📊 **College-Wide Attendance Analysis (Admin Scope)**:\n\n` +
      `• **Institutional Attendance Avg:** **${s.avgAtt}%** across **${s.totalSessions}** logged sessions\n` +
      `• **Below 75% Threshold Alerts:** **${s.lowAttCount} / ${s.totalStudents}** students\n\n` +
      `**Department-Wise Breakdown:**\n${deptLines}`;
  } else if (q.includes('cgpa') || q.includes('academic') || q.includes('marks') || q.includes('grade') || q.includes('result')) {
    intent = 'marks';
    const deptLines = s.deptStats.map(d => `• **${d.code}**: Avg CGPA **${d.avgCgpa}/10** (${d.count} scholars)`).join('\n');
    reply = `🎓 **Institutional CGPA & Academic Analysis (Admin Scope)**:\n\n` +
      `• **College Avg CGPA:** **${s.avgCgpa} / 10.0** across **${s.totalStudents}** students\n` +
      `• **Distinction (≥9.0 CGPA):** **${s.distinctionCount}** | **Needs Support (<6.0 CGPA):** **${s.needsSupportCount}**\n\n` +
      `**Department CGPA Benchmarks:**\n${deptLines}`;
  } else if (q.includes('placement') || q.includes('placed') || q.includes('company') || q.includes('ctc') || q.includes('package')) {
    intent = 'placements';
    const deptLines = s.deptStats.map(d => `• **${d.code}**: **${d.placed}/${d.count}** placed (**${d.placementPct}%**)`).join('\n');
    const overallPct = s.totalStudents ? ((s.placedCount / s.totalStudents) * 100).toFixed(1) : '0.0';
    reply = `💼 **Institutional Placement Summary (Admin Scope)**:\n\n` +
      `• **Placed Students:** **${s.placedCount} / ${s.totalStudents}** (**${overallPct}%** campus placement rate)\n` +
      `• **Drives Tracked:** **${s.totalDrives}** | **Peak Package:** **${s.maxCtc} LPA**\n\n` +
      `**Department Placement Breakdown:**\n${deptLines}`;
  } else {
    reply = `👑 **Admin ERP Executive Intelligence**:\n\n` +
      `• **Campus Roster:** **${s.totalStudents}** active students across **${s.totalDepartments}** departments\n` +
      `• **Academic & Attendance:** Avg CGPA **${s.avgCgpa}/10** | Avg Attendance **${s.avgAtt}%** (**${s.lowAttCount}** <75% alerts)\n` +
      `• **Placements:** **${s.placedCount}** placed scholars across **${s.totalDrives}** drives (Peak **${s.maxCtc} LPA**)\n\n` +
      `Ask me to drill into **department-wise attendance**, **CGPA distribution**, or **placement percentages**.`;
  }

  return {
    reply,
    intent,
    suggestedActions: [
      { label: 'Attendance Analysis', query: 'Analyze department-wise student attendance' },
      { label: 'CGPA Analysis', query: 'Show department-wise CGPA analysis' },
      { label: 'Placement Summary', query: 'Summarize department-wise placement statistics' }
    ],
    metadata: { totalStudents: s.totalStudents, avgCgpa: s.avgCgpa, avgAtt: s.avgAtt, placedCount: s.placedCount }
  };
}

/**
 * Handle AI queries for Fees Management Officer (`fee_manager`).
 */
async function processFeeManagerQuery(queryText) {
  const fees = await Fee.find();
  const totalBilled = fees.reduce((s, f) => s + Number(f.totalAmount ?? f.amount ?? 0), 0);
  const totalCollected = fees.reduce((s, f) => s + Number(f.paidAmount || 0), 0);
  const totalPending = Math.max(0, totalBilled - totalCollected);
  const overdueCount = fees.filter((f) => Number(f.pendingAmount || 0) > 0 && f.dueDate && new Date(f.dueDate) < new Date()).length;

  return {
    reply: `💳 **Fees Management AI Assistant**:\n\n` +
      `• **Total Billed:** **₹${totalBilled.toLocaleString()}** across **${fees.length}** invoice(s)\n` +
      `• **Total Collected:** **₹${totalCollected.toLocaleString()}**\n` +
      `• **Total Pending / Overdue:** **₹${totalPending.toLocaleString()}** (${overdueCount} overdue item(s))\n\n` +
      `Tip: You can export fee ledgers to Excel/CSV, download verified PDF receipts, or issue student reminders directly from your Fees Portal.`,
    intent: 'fees',
    suggestedActions: [
      { label: 'Show fee collection status', query: 'Summarize fee collection and overdue invoices' }
    ],
    metadata: { totalBilled, totalCollected, totalPending, overdueCount }
  };
}

/**
 * Fallback processor for Faculty queries.
 */
async function processStaffQuery(queryText, user) {
  const deptId = user.role === 'faculty' ? await resolveUserDepartmentId(user) : null;
  const fac = user.role === 'faculty' ? await resolveFacultyProfile(user) : null;
  const students = await Student.find(deptId ? { department: deptId, status: 'Active' } : { status: 'Active' });
  const avgCgpa = students.length ? Number((students.reduce((s, st) => s + Number(st.academicProfile?.cgpa || 0), 0) / students.length).toFixed(2)) : 0;
  const avgAtt = students.length ? Number((students.reduce((s, st) => s + Number(st.academicProfile?.overallAttendance || 0), 0) / students.length).toFixed(1)) : 0;

  return {
    reply: `🤖 **ERP AI Insights (${user.role.toUpperCase()})**:\n\n` +
      `• **Authorized Student Scope:** **${students.length}** students\n` +
      `• **Average CGPA:** **${avgCgpa}/10** | **Average Attendance:** **${avgAtt}%**\n` +
      (fac?.assignedSubjects?.length ? `• **Assigned Subjects:** ${fac.assignedSubjects.map((sub) => sub.code || sub.name).join(', ')}` : ''),
    intent: 'general',
    suggestedActions: [
      { label: 'Cohort Overview', query: 'Show academic and attendance overview' }
    ],
    metadata: { avgCgpa, avgAtt, totalStudents: students.length }
  };
}

// @desc    Send message to Role-Aware AI Assistant
// @route   POST /api/chatbot/message
// @access  Private (Authenticated roles)
exports.sendMessage = async (req, res, next) => {
  try {
    const { message } = req.body;
    if (!message || message.trim() === '') {
      return res.status(400).json({ success: false, message: 'Message content cannot be empty' });
    }

    let studentDoc = null;
    let aiResult;

    if (req.user.role === 'student') {
      studentDoc = await resolveStudentProfile(req.user);
      if (!studentDoc) {
        return res.status(404).json({ success: false, message: 'Student profile not found.' });
      }
      aiResult = await processStudentQuery(message, studentDoc);
    } else if (req.user.role === 'hod') {
      aiResult = await processHodQuery(message, req.user);
    } else if (req.user.role === 'class_incharge') {
      aiResult = await processInchargeQuery(message, req.user);
    } else if (req.user.role === 'placement_officer') {
      aiResult = await processPlacementQuery(message);
    } else if (req.user.role === 'fee_manager') {
      aiResult = await processFeeManagerQuery(message);
    } else if (req.user.role === 'admin') {
      aiResult = await processAdminQuery(message);
    } else {
      aiResult = await processStaffQuery(message, req.user);
    }

    await ChatMessage.create({
      user: req.user._id,
      student: studentDoc?._id,
      sender: 'user',
      text: message
    });

    const aiMessage = await ChatMessage.create({
      user: req.user._id,
      student: studentDoc?._id,
      sender: 'ai',
      text: aiResult.reply,
      intent: aiResult.intent || 'general',
      suggestedActions: aiResult.suggestedActions || [],
      metadata: aiResult.metadata || {}
    });

    res.status(200).json({ success: true, message: aiMessage });
  } catch (err) {
    next(err);
  }
};

// @desc    Get structured AI summary & insights for current user's authorized scope
// @route   GET /api/chatbot/insights
// @access  Private (Authenticated roles)
exports.getRoleInsights = async (req, res, next) => {
  try {
    const role = req.user.role;
    let payload = {
      role,
      scopeLabel: 'Authorized Scope',
      summary: '',
      insights: [],
      suggestedPrompts: []
    };

    if (role === 'hod') {
      const deptId = await resolveUserDepartmentId(req.user);
      if (deptId) {
        const s = await buildHodStats(deptId);
        payload = {
          role,
          scopeLabel: s.deptName,
          headlineMetrics: {
            totalStudents: s.totalStudents,
            avgCgpa: s.avgCgpa,
            avgAttendance: s.avgAtt,
            lowAttendanceCount: s.lowAtt.length,
            placedCount: s.placedCount,
            pendingFees: s.totalFeePending
          },
          summary: `${s.deptName} has ${s.totalStudents} active students maintaining an average CGPA of ${s.avgCgpa} and ${s.avgAtt}% attendance, with ${s.placedCount} placed student(s).`,
          insights: [
            s.lowAtt.length > 0
              ? `⚠️ ${s.lowAtt.length} student(s) are below the 75% attendance threshold and need mentor counseling.`
              : '✅ 100% of department students meet the 75% attendance requirement.',
            `🎓 ${s.distinction.length} students hold Distinction-level CGPA (≥ 8.5).`,
            s.subjAvgs.length > 0
              ? `📘 Lowest average score observed in ${s.subjAvgs[0].name} (${s.subjAvgs[0].avg}%); strongest in ${s.subjAvgs[s.subjAvgs.length - 1].name} (${s.subjAvgs[s.subjAvgs.length - 1].avg}%).`
              : '📘 Subject performance metrics will update as marks are entered.',
            `💳 Pending departmental fees total ₹${s.totalFeePending.toLocaleString()}.`
          ],
          suggestedPrompts: [
            'Generate department performance summary',
            'Show department low attendance insights',
            'How is department placement performance?',
            'What is department pending fee status?'
          ]
        };
      }
    } else if (role === 'class_incharge') {
      const s = await buildInchargeStats(req.user);
      payload = {
        role,
        scopeLabel: s.classLabel,
        headlineMetrics: {
          totalStudents: s.totalStudents,
          avgCgpa: s.avgCgpa,
          avgAttendance: s.avgAtt,
          lowAttendanceCount: s.lowAtt.length,
          avgMarkPct: s.avgMarkPct
        },
        summary: `${s.classLabel} tracks ${s.totalStudents} students with a class average CGPA of ${s.avgCgpa}, assessment average of ${s.avgMarkPct}%, and ${s.avgAtt}% attendance.`,
        insights: [
          s.lowAtt.length > 0
            ? `⚠️ ${s.lowAtt.length} student(s) in your section have attendance below 75%.`
            : '✅ Every student in your assigned class is above 75% attendance.',
          s.toppers.length > 0
            ? `🏆 Top performer: ${s.toppers[0].name} (CGPA ${Number(s.toppers[0].academicProfile?.cgpa || 0).toFixed(2)}).`
            : '🏆 Class academic ranking available once student profiles populate.',
          `📅 ${s.sessionCount} period attendance sessions recorded for your class.`
        ],
        suggestedPrompts: [
          'Generate class performance summary',
          'Show attendance insights for my class',
          'Which students have low attendance?'
        ]
      };
    } else if (role === 'placement_officer') {
      const [students, drives, apps] = await Promise.all([
        Student.find({ status: 'Active' }),
        PlacementDrive.find(),
        Application.find()
      ]);
      const placed = new Set(apps.filter((a) => a.status === 'Selected').map((a) => extractId(a.student))).size;
      const eligible = students.filter((st) => Number(st.academicProfile?.cgpa || 0) >= 7.0 && Number(st.academicProfile?.arrears || 0) === 0).length;
      payload = {
        role,
        scopeLabel: 'Placement & Career Cell',
        headlineMetrics: { totalStudents: students.length, eligiblePool: eligible, placedCount: placed, driveCount: drives.length },
        summary: `${eligible} out of ${students.length} students meet baseline Tier-1 eligibility (CGPA ≥ 7.0, 0 Arrears), with ${placed} selected so far.`,
        insights: [
          '📄 Prioritize ATS-friendly single-page resume audits for final-year batches.',
          '🧮 Run timed quantitative + DSA problem-solving bootcamps before upcoming drives.',
          `🚀 ${drives.filter((d) => ['Upcoming', 'Ongoing'].includes(d.status)).length} active drive(s) open for student applications.`
        ],
        suggestedPrompts: [
          'Give me AI resume guidance guidelines for students',
          'How should students prepare for technical and HR interviews?',
          'Provide an aptitude preparation plan',
          'What skill development roadmap is recommended?'
        ]
      };
    } else if (role === 'student') {
      const studentDoc = await resolveStudentProfile(req.user);
      if (studentDoc) {
        const attStats = await computeStudentSubjectAttendance(studentDoc._id, studentDoc.academicProfile?.overallAttendance);
        const cgpa = Number(studentDoc.academicProfile?.cgpa || 0);
        const arrears = Number(studentDoc.academicProfile?.arrears || 0);
        payload = {
          role,
          scopeLabel: `${studentDoc.name} (${studentDoc.studentId || studentDoc.registerNumber || 'N/A'})`,
          headlineMetrics: { cgpa, arrears, overallAttendance: attStats.overallPct },
          summary: `Your current CGPA is ${cgpa.toFixed(2)}/10 with ${arrears} arrears and ${attStats.overallPct}% overall attendance.`,
          insights: [
            attStats.overallPct < 75
              ? `⚠️ Attendance is ${attStats.overallPct}% — attend upcoming sessions to cross 75%.`
              : `✅ Good attendance standing at ${attStats.overallPct}%.`,
            cgpa >= 8.0 ? '🎓 Strong CGPA places you in the eligible bracket for major Tier-1 drives.' : '💡 Consistent internal assessment scores can raise your CGPA above 8.0.'
          ],
          suggestedPrompts: [
            'Explain my academic performance and attendance',
            'Give me personalized study suggestions',
            'Show my subject-wise attendance',
            'What placement drives am I eligible for?'
          ]
        };
      }
    } else if (role === 'fee_manager') {
      const fStats = await processFeeManagerQuery('overview');
      payload = {
        role,
        scopeLabel: 'Institutional Fees Management Portal',
        headlineMetrics: fStats.metadata,
        summary: `Institutional fees ledger: ₹${fStats.metadata.totalCollected.toLocaleString()} collected, ₹${fStats.metadata.totalPending.toLocaleString()} pending (${fStats.metadata.overdueCount} overdue).`,
        insights: [
          `💰 Total Billed: ₹${fStats.metadata.totalBilled.toLocaleString()} | Collected: ₹${fStats.metadata.totalCollected.toLocaleString()}`,
          `⏳ Pending Balance: ₹${fStats.metadata.totalPending.toLocaleString()} (${fStats.metadata.overdueCount} overdue item(s))`
        ],
        suggestedPrompts: ['Summarize fee collection and overdue invoices']
      };
    } else if (role === 'admin') {
      const s = await buildAdminOverview();
      payload = {
        role,
        scopeLabel: 'College-Wide Admin ERP Copilot',
        headlineMetrics: {
          totalDepartments: s.totalDepartments,
          totalStudents: s.totalStudents,
          avgCgpa: s.avgCgpa,
          avgAttendance: s.avgAtt,
          lowAttendanceCount: s.lowAttCount,
          placedCount: s.placedCount,
          maxCtc: s.maxCtc
        },
        summary: `Campus manages ${s.totalStudents} active students across ${s.totalDepartments} departments with ${s.avgCgpa} avg CGPA, ${s.avgAtt}% attendance, and ${s.placedCount} placed scholars.`,
        insights: [
          `📊 Institutional attendance stands at ${s.avgAtt}% (${s.lowAttCount} student(s) below 75%).`,
          `🎓 Campus avg CGPA is ${s.avgCgpa}/10 with ${s.distinctionCount} Distinction (≥9.0) scholars.`,
          `💼 ${s.placedCount} student(s) placed across ${s.totalDrives} drives (Peak ${s.maxCtc} LPA).`
        ],
        suggestedPrompts: [
          'Analyze department-wise student attendance',
          'Show department-wise CGPA analysis',
          'Summarize department-wise placement statistics'
        ]
      };
    } else {
      const staffRes = await processStaffQuery('overview', req.user);
      payload = {
        role,
        scopeLabel: req.user.role.toUpperCase(),
        summary: staffRes.reply,
        insights: ['Use the AI chat to explore authorized cohort analytics.'],
        suggestedPrompts: ['Show academic and attendance overview']
      };
    }

    res.status(200).json({ success: true, data: payload });
  } catch (err) {
    next(err);
  }
};

// @desc    Get chat message history
// @route   GET /api/chatbot/history
// @access  Private (Authenticated roles)
exports.getChatHistory = async (req, res, next) => {
  try {
    const messages = await ChatMessage.find({ user: req.user._id })
      .sort({ createdAt: 1 })
      .limit(50);

    res.status(200).json({
      success: true,
      count: messages.length,
      data: messages
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Clear chat history
// @route   DELETE /api/chatbot/history
// @access  Private (Authenticated roles)
exports.clearChatHistory = async (req, res, next) => {
  try {
    await ChatMessage.deleteMany({ user: req.user._id });
    res.status(200).json({ success: true, message: 'Chat history cleared successfully' });
  } catch (err) {
    next(err);
  }
};
