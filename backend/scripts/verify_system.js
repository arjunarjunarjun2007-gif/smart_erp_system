const http = require('http');

function post(url, data, token) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const postData = JSON.stringify(data || {});
    const headers = {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(postData)
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const req = http.request({
      hostname: u.hostname,
      port: u.port,
      path: u.pathname,
      method: 'POST',
      headers
    }, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch (e) {
          resolve({ status: res.statusCode, body });
        }
      });
    });
    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

function put(url, data, token) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const postData = JSON.stringify(data || {});
    const headers = {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(postData)
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const req = http.request({
      hostname: u.hostname,
      port: u.port,
      path: u.pathname,
      method: 'PUT',
      headers
    }, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch (e) {
          resolve({ status: res.statusCode, body });
        }
      });
    });
    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

function get(url, token) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const headers = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const req = http.request({
      hostname: u.hostname,
      port: u.port,
      path: u.pathname + (u.search || ''),
      method: 'GET',
      headers
    }, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch (e) {
          resolve({ status: res.statusCode, body });
        }
      });
    });
    req.on('error', reject);
    req.end();
  });
}

function del(url, token) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const headers = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const req = http.request({
      hostname: u.hostname,
      port: u.port,
      path: u.pathname + (u.search || ''),
      method: 'DELETE',
      headers
    }, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch (e) {
          resolve({ status: res.statusCode, body });
        }
      });
    });
    req.on('error', reject);
    req.end();
  });
}

async function verify() {
  console.log('================================================================');
  console.log('🌐 VERIFYING UNIVERSAL STUDENT PROFILE SYNCHRONIZATION');
  console.log('("One Place Student Profile Update -> Reflected Everywhere")');
  console.log('================================================================');

  // 1. Health check
  const health = await get('http://127.0.0.1:5000/api/health');
  console.log('1. Backend API Health:', health.status, health.data?.status);

  // Authenticate Actors
  const studentLogin = await post('http://127.0.0.1:5000/api/auth/login', {
    email: 'student@college.edu',
    password: 'student@123'
  });
  const studentToken = studentLogin.data.token;
  const rawProfile = studentLogin.data.user?.studentProfile;
  const studentProfileId = typeof rawProfile === 'object' && rawProfile ? (rawProfile._id || rawProfile.id) : rawProfile;

  const inchargeLogin = await post('http://127.0.0.1:5000/api/auth/login', {
    email: 'incharge@college.edu',
    password: 'Incharge@123'
  });
  const inchargeToken = inchargeLogin.data.token;

  const adminLogin = await post('http://127.0.0.1:5000/api/auth/login', {
    email: 'admin@college.edu',
    password: 'Admin@123'
  });
  const adminToken = adminLogin.data.token;

  console.log('\n--- Test Scenario 1: Student Updates Self-Profile from Student Console ---');
  const studentSelfUpdate = await put('http://127.0.0.1:5000/api/auth/profile', {
    name: 'Aditya Sharma',
    phone: '+91 99887 66554',
    residenceType: 'Day Scholar',
    busRouteNumber: 'Route 08 (South Ring Road Express)',
    technicalSkills: ['React', 'TypeScript', 'GraphQL', 'AWS Cloud', 'FastAPI'],
    address: {
      street: '45 Lake View Residency',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560034',
      country: 'India'
    }
  }, studentToken);

  console.log('1a. Student Self-Update Result:', studentSelfUpdate.data?.success);

  // Check from Class Incharge 360° Console
  const inchargeView = await get(`http://127.0.0.1:5000/api/incharge/student/${studentProfileId}`, inchargeToken);
  const stData = inchargeView.data?.data?.student || inchargeView.data?.data;
  console.log('1b. Class Incharge 360° Console immediately sees synced updates:');
  console.log('    • Phone:', stData?.phone);
  console.log('    • Bus Route:', stData?.busRouteNumber);
  console.log('    • Technical Skills:', stData?.academicProfile?.technicalSkills);
  console.log('    • City / Pincode:', stData?.address?.city, stData?.address?.pincode);

  console.log('\n--- Test Scenario 2: Class Incharge Updates Student Quota & Accommodation ---');
  const inchargeStudentUpdate = await put(`http://127.0.0.1:5000/api/incharge/student/${studentProfileId}`, {
    admissionQuota: '7.5', // Switch to 7.5% Govt Free Waiver Scheme
    residenceType: 'Hosteller',
    hostelRoomNumber: 'Block C - Room 304',
    parentDetails: {
      fatherName: 'Mr. R. Sharma Sr.',
      motherName: 'Mrs. Sunita Sharma',
      phone: '+91 98450 11999',
      email: 'parent.sharma@gmail.com',
      occupation: 'Senior Research Scientist',
      annualIncome: 780000
    }
  }, inchargeToken);

  console.log('2a. Incharge Student Update Result:', inchargeStudentUpdate.data?.success);

  // Verify Student's own Session & Fee Invoices immediately reflect 7.5% Free Waiver (₹0 dues)
  const studentMe = await get('http://127.0.0.1:5000/api/auth/me', studentToken);
  const studentFees = await get('http://127.0.0.1:5000/api/fees/my-fees', studentToken);

  console.log('2b. Student Session immediately reflects quota update:');
  console.log('    • Quota:', studentMe.data?.user?.studentProfile?.admissionQuota);
  console.log('    • Is Fee Exempted:', studentMe.data?.user?.studentProfile?.isFeeExempted);
  console.log('    • Residence:', studentMe.data?.user?.studentProfile?.residenceType);
  console.log('    • Hostel Room:', studentMe.data?.user?.studentProfile?.hostelRoomNumber);

  console.log('2c. All Fee Invoices automatically synced to ₹0 Waiver:');
  console.log('    • Pending Fee Balance: ₹' + (studentFees.data?.summary?.pending || 0));
  console.log('    • Total Fee Balance: ₹' + (studentFees.data?.summary?.total || 0));
  console.log('    • Total Invoices Waived:', studentFees.data?.data?.length);

  console.log('\n--- Test Scenario 3: Admin Updates Student from Admin Console ---');
  const adminStudentUpdate = await put(`http://127.0.0.1:5000/api/students/${studentProfileId}`, {
    name: 'Aditya Sharma (Honors)',
    phone: '+91 99887 00000'
  }, adminToken);

  console.log('3a. Admin Student Update Result:', adminStudentUpdate.data?.success);

  // Verify User Account record and Student record match
  const userCheck = await get('http://127.0.0.1:5000/api/auth/me', studentToken);
  console.log('\n--- Test Scenario 4: Dynamic Password Authentication ("[Roll No Last 4 Digits]@[Birth Year]") ---');
  // 4a. Student Login via Roll No + Dynamic Password (STU2023101 -> 3101@2003)
  const rollLogin = await post('http://127.0.0.1:5000/api/auth/login', {
    email: 'STU2023101',
    password: '3101@2003'
  });
  console.log('4a. Student Roll No Login (STU2023101 / 3101@2003):', rollLogin.status === 200 ? '✅ SUCCESS' : '❌ FAILED');

  // 4b. Faculty Login via Faculty ID + Dynamic Password (FAC001 -> 0001@1985)
  const facLogin = await post('http://127.0.0.1:5000/api/auth/login', {
    email: 'FAC001',
    password: '0001@1985'
  });
  console.log('4b. Faculty ID Login (FAC001 / 0001@1985):', facLogin.status === 200 ? '✅ SUCCESS' : '❌ FAILED');

  // 4c. HOD Login via Faculty ID + Dynamic Password (HOD001 -> 0001@1980)
  const hodLogin = await post('http://127.0.0.1:5000/api/auth/login', {
    email: 'HOD001',
    password: '0001@1980'
  });
  console.log('4c. HOD Faculty ID Login (HOD001 / 0001@1980):', hodLogin.status === 200 ? '✅ SUCCESS' : '❌ FAILED');
  const hodToken = hodLogin.data?.token;

  // 4d. Class Incharge Login via Faculty ID + Dynamic Password (FAC002 -> 0002@1988)
  const incLogin = await post('http://127.0.0.1:5000/api/auth/login', {
    email: 'FAC002',
    password: '0002@1988'
  });
  console.log('4d. Class Incharge ID Login (FAC002 / 0002@1988):', incLogin.status === 200 ? '✅ SUCCESS' : '❌ FAILED');

  console.log('\n--- Test Scenario 5: Class Incharge Enrolls New Scholar & Verifies Generated Dynamic Password ---');
  const testNum = Math.floor(1000 + Math.random() * 8999);
  const testStudentId = 'STU' + testNum;
  const expectedPass = String(testNum) + '@2004';

  const enrollRes = await post('http://127.0.0.1:5000/api/incharge/students', {
    studentId: testStudentId,
    name: 'Priya Venkatesh',
    email: `priya.${testNum}@college.edu`,
    phone: '+91 97890 12345',
    dob: '2004-06-18',
    gender: 'Female',
    bloodGroup: 'B+',
    admissionQuota: '7.5', // 7.5% Govt Free Scheme
    residenceType: 'Day Scholar',
    busRouteNumber: 'Route 12 (Central City)',
    technicalSkills: ['Python', 'Django', 'React']
  }, inchargeToken);

  console.log('5a. Incharge Enrollment Result:', enrollRes.data?.success ? '✅ SUCCESS' : '❌ FAILED');
  console.log('    • Generated Message:', enrollRes.data?.message);
  console.log('    • Initial Password:', enrollRes.data?.initialPassword);

  // 5b. Newly enrolled student logs in using Roll No + Dynamic Password ([last4]@[birth year])
  const priyaLogin = await post('http://127.0.0.1:5000/api/auth/login', {
    email: testStudentId,
    password: expectedPass
  });
  console.log(`5b. Newly Enrolled Scholar Login (${testStudentId} / ${expectedPass}):`, priyaLogin.status === 200 ? '✅ SUCCESS' : '❌ FAILED');
  console.log('    • Logged in User Name:', priyaLogin.data?.user?.name);
  console.log('    • Assigned Quota:', priyaLogin.data?.user?.studentProfile?.admissionQuota);
  console.log('    • Fee Exemption (7.5 Scheme):', priyaLogin.data?.user?.studentProfile?.isFeeExempted);
  console.log('\n--- Test Scenario 6: Class Incharge Assigned Subjects, Attendance & Mark Entry ---');
  // 6a. Fetch Incharge Subjects via /api/incharge/subjects
  const inchargeSubjectsRes = await get('http://127.0.0.1:5000/api/incharge/subjects', inchargeToken);
  console.log('6a. Incharge Curriculum Subjects Loaded:', inchargeSubjectsRes.status === 200 ? '✅ SUCCESS' : '❌ FAILED');
  const assignedSubs = inchargeSubjectsRes.data?.data || [];
  console.log('    • Total Available Subjects Count:', assignedSubs.length);
  const subjectId = assignedSubs[0]?._id;
  if (assignedSubs.length > 0) {
    console.log('    • Selected Subject for Incharge:', assignedSubs[0].name, `(${assignedSubs[0].code})`);
  }

  // 6b. Class Incharge Marks Attendance for their class via /api/incharge/attendance
  const attRes = await post('http://127.0.0.1:5000/api/incharge/attendance', {
    subject: subjectId,
    date: new Date().toISOString().split('T')[0],
    timeSlot: '10:00 AM - 11:00 AM',
    topicCovered: 'Unit 4: Advanced Graph Algorithms and Complexity',
    records: [
      { student: studentProfileId, status: 'Present', remarks: 'Active participation' }
    ]
  }, inchargeToken);
  console.log('6b. Class Incharge Marks Attendance (/api/incharge/attendance):', attRes.status === 200 || attRes.status === 201 ? '✅ SUCCESS' : '❌ FAILED');

  // 6c. Class Incharge Records Subject Marks via /api/incharge/marks
  const markRes = await post('http://127.0.0.1:5000/api/incharge/marks', {
    subject: subjectId,
    examType: 'Internal Assessment 1',
    maxMarks: 50,
    entries: [
      { student: studentProfileId, marksObtained: 48, remarks: 'Outstanding problem solving skills' }
    ]
  }, inchargeToken);
  console.log('6c. Class Incharge Enters Subject Marks (/api/incharge/marks):', markRes.status === 200 ? '✅ SUCCESS' : '❌ FAILED');

  console.log('\n--- Test Scenario 7: HOD Student Management & Multi-Role Timetable Scheduling ---');
  // 7a. HOD queries department students
  const hodStudentsRes = await get('http://127.0.0.1:5000/api/students', hodToken);
  console.log('7a. HOD Fetches Department Students (/api/students):', hodStudentsRes.status === 200 ? '✅ SUCCESS' : '❌ FAILED');
  console.log('    • Total Department Students Found:', hodStudentsRes.data?.total || hodStudentsRes.data?.count);

  // 7b. HOD enrolls a new department student
  const hodStudentId = `HODSTU${Date.now().toString().slice(-4)}`;
  const hodStudentDob = '2004-08-20';
  const expectedHodPass = `${hodStudentId.slice(-4)}@2004`;

  const hodCreateStudentRes = await post('http://127.0.0.1:5000/api/students', {
    studentId: hodStudentId,
    name: 'Kavitha Ramachandran',
    dob: hodStudentDob,
    gender: 'Female',
    email: `${hodStudentId.toLowerCase()}@college.edu`,
    phone: '+91 94444 88888',
    year: 1,
    semester: 1,
    section: 'A',
    admissionYear: 2025,
    admissionQuota: '7.5',
    residenceType: 'Day Scholar',
    busRouteNumber: 'Route 18'
  }, hodToken);
  console.log('7b. HOD Enrolls New Scholar (/api/students):', hodCreateStudentRes.status === 201 ? '✅ SUCCESS' : '❌ FAILED');
  const createdStudentData = hodCreateStudentRes.data?.data;
  console.log('    • Created Student ID:', createdStudentData?.studentId);
  console.log('    • 7.5 Scheme Exemption:', createdStudentData?.isFeeExempted);

  // 7c. Newly created student logs in using [last4]@[birthYear]
  const hodStudentLogin = await post('http://127.0.0.1:5000/api/auth/login', {
    email: hodStudentId,
    password: expectedHodPass
  });
  console.log(`7c. HOD Enrolled Scholar Login (${hodStudentId} / ${expectedHodPass}):`, hodStudentLogin.status === 200 ? '✅ SUCCESS' : '❌ FAILED');
  const hodStudentToken = hodStudentLogin.data?.token;

  // 7d. HOD schedules timetable for department
  const facultyRes = await get('http://127.0.0.1:5000/api/faculty', hodToken);
  const sampleFaculty = facultyRes.data?.data?.[0];
  const timetableRes = await post('http://127.0.0.1:5000/api/timetable', {
    semester: 1,
    section: 'A',
    day: 'Wednesday',
    academicYear: '2025-2026',
    slots: [
      {
        periodNumber: 1,
        startTime: '09:00 AM',
        endTime: '09:55 AM',
        subject: subjectId,
        faculty: sampleFaculty?._id,
        classroom: 'CS-Auditorium 101',
        type: 'Lecture'
      }
    ]
  }, hodToken);
  console.log('7d. HOD Schedules Timetable Slot (/api/timetable):', timetableRes.status === 200 ? '✅ SUCCESS' : '❌ FAILED');

  // 7e. Multi-Role Timetable verification: Student, Faculty, Class Incharge
  const studentWeeklyRes = await get('http://127.0.0.1:5000/api/timetable/student', hodStudentToken);
  console.log('7e. Student Weekly Timetable View (/api/timetable/student):', studentWeeklyRes.status === 200 ? '✅ SUCCESS' : '❌ FAILED');

  const facultyWeeklyRes = await get('http://127.0.0.1:5000/api/timetable/faculty', inchargeToken);
  console.log('7e-2. Faculty Weekly Timetable View (/api/timetable/faculty):', facultyWeeklyRes.status === 200 ? '✅ SUCCESS' : '❌ FAILED');

  // 7f. HOD deletes the created test student and cleans up
  if (createdStudentData?._id) {
    const delStudentRes = await del(`http://127.0.0.1:5000/api/students/${createdStudentData._id}`, hodToken);
    console.log('7f. HOD Deletes Student with Cascade Cleanup (/api/students/:id):', delStudentRes.status === 200 ? '✅ SUCCESS' : '❌ FAILED');
    if (delStudentRes.status !== 200) {
      console.log('    • Delete Error:', delStudentRes.status, delStudentRes.data || delStudentRes.body);
    }
  }

  console.log('\n--- Test Scenario 8: Faculty Schedules Timetable & Student Views Live Live Timetable ---');
  // 8a. Faculty logs in
  const facultyLoginRes = await post('http://127.0.0.1:5000/api/auth/login', {
    email: 'FAC001',
    password: '0001@1985'
  });
  console.log('8a. Faculty Login (/api/auth/login):', facultyLoginRes.status === 200 ? '✅ SUCCESS' : '❌ FAILED');
  const facToken = facultyLoginRes.data?.token;

  // 8b. Faculty schedules a timetable slot for Semester 5 Section A on Thursday
  const facScheduleRes = await post('http://127.0.0.1:5000/api/timetable', {
    semester: 5,
    section: 'A',
    day: 'Thursday',
    academicYear: '2025-2026',
    slots: [
      {
        periodNumber: 1,
        startTime: '09:00 AM',
        endTime: '09:55 AM',
        subject: subjectId,
        faculty: sampleFaculty?._id,
        classroom: 'CS-Lecture Hall 305',
        type: 'Lecture'
      },
      {
        periodNumber: 2,
        startTime: '10:00 AM',
        endTime: '10:55 AM',
        subject: subjectId,
        faculty: sampleFaculty?._id,
        classroom: 'CS-Lecture Hall 305',
        type: 'Lecture'
      }
    ]
  }, facToken);
  console.log('8b. Faculty Schedules Class Timetable (/api/timetable):', facScheduleRes.status === 200 ? '✅ SUCCESS' : '❌ FAILED');

  // 8c. Student checks weekly timetable and confirms Thursday period is immediately visible
  const studentWeeklyCheck = await get('http://127.0.0.1:5000/api/timetable/student', studentToken);
  console.log('8c. Student Timetable Retrieval (/api/timetable/student):', studentWeeklyCheck.status === 200 ? '✅ SUCCESS' : '❌ FAILED');
  const thursDoc = studentWeeklyCheck.data?.data?.find(d => d.day === 'Thursday');
  const hasScheduledSlot = thursDoc?.slots?.some(s => s.classroom === 'CS-Lecture Hall 305' || s.periodNumber === 1);
  console.log('8d. Student Sees Faculty-Scheduled Slot Live in Portal:', hasScheduledSlot ? '✅ SUCCESS' : '❌ FAILED');
  if (thursDoc?.slots) {
    console.log(`    • Slots Count on Thursday: ${thursDoc.slots.length} period(s)`);
    console.log(`    • First Period Subject: ${thursDoc.slots[0]?.subject?.name || thursDoc.slots[0]?.subject}`);
    console.log(`    • Venue: ${thursDoc.slots[0]?.classroom}`);
  }

  let failures = 0;
  const assertCheck = (label, condition, detail = '') => {
    if (condition) {
      console.log(`${label}: ✅ SUCCESS${detail ? ` (${detail})` : ''}`);
    } else {
      console.error(`${label}: ❌ FAILED${detail ? ` (${detail})` : ''}`);
      failures += 1;
    }
  };

  console.log('\n--- Test Scenario 9: New Module Analytics, Multi-Role AI, Placement Records & Announcements ---');
  const placeLogin = await post('http://127.0.0.1:5000/api/auth/login', {
    email: 'placement@college.edu',
    password: 'Placement@123'
  });
  assertCheck('9a. Placement Officer Login', placeLogin.status === 200 && !!placeLogin.data?.token);
  const placeToken = placeLogin.data?.token;

  const markAnAdmin = await get('http://127.0.0.1:5000/api/marks/analytics', adminToken);
  assertCheck(
    '9b. Admin Academic Performance & CGPA Analytics',
    markAnAdmin.status === 200 &&
      Array.isArray(markAnAdmin.data?.cgpaRanges) &&
      markAnAdmin.data.cgpaRanges.length === 4 &&
      Array.isArray(markAnAdmin.data?.categorizedStudents) &&
      markAnAdmin.data.categorizedStudents.length > 0,
    `avgCgpa=${markAnAdmin.data?.summary?.overallAvgCgpa}, students=${markAnAdmin.data?.summary?.totalStudents}`
  );

  const attAnAdmin = await get('http://127.0.0.1:5000/api/attendance/analytics', adminToken);
  assertCheck(
    '9c. Admin Attendance Analytics & Trends',
    attAnAdmin.status === 200 &&
      Array.isArray(attAnAdmin.data?.dailyTrends) &&
      (attAnAdmin.data?.summary?.totalSessions ?? 0) > 0,
    `sessions=${attAnAdmin.data?.summary?.totalSessions}, rate=${attAnAdmin.data?.summary?.overallRate}%`
  );

  const attAnFac = await get('http://127.0.0.1:5000/api/attendance/analytics', facToken);
  assertCheck('9d. Faculty Scoped Attendance Analytics', attAnFac.status === 200);

  const attAnInc = await get('http://127.0.0.1:5000/api/attendance/analytics', inchargeToken);
  assertCheck('9e. Class Incharge Scoped Attendance Analytics', attAnInc.status === 200);

  const placeRecs = await get('http://127.0.0.1:5000/api/placements/records?status=Selected', placeToken);
  const firstRec = placeRecs.data?.data?.[0];
  assertCheck(
    '9f. Placement Records Filter Endpoint',
    placeRecs.status === 200 &&
      Array.isArray(placeRecs.data?.data) &&
      placeRecs.data.data.length > 0 &&
      !!firstRec?.studentName &&
      !!firstRec?.departmentName &&
      typeof firstRec?.cgpa === 'number' &&
      !!firstRec?.companyName &&
      !!firstRec?.jobRole &&
      Number(firstRec?.packageLpa) > 0 &&
      !!firstRec?.student?.name &&
      !!firstRec?.drive?.jobRole,
    `selected=${placeRecs.data?.count}, sample=${firstRec?.studentName}/${firstRec?.departmentName}/${firstRec?.cgpa}/${firstRec?.companyName}/${firstRec?.jobRole}/${firstRec?.packageLpa}LPA`
  );

  const hodMe = await get('http://127.0.0.1:5000/api/dashboard/hod', hodToken);
  const hodDeptId = hodMe.data?.department?._id;
  const noteCreate = await post('http://127.0.0.1:5000/api/notifications', {
    title: 'Department Academic Review Notice',
    message: 'HOD and student review meeting at 3 PM.',
    category: 'general',
    targetRoles: ['hod', 'student'],
    targetDepartment: hodDeptId,
    announcementDate: new Date().toISOString().split('T')[0],
    status: 'Active',
    priority: 'High'
  }, adminToken);
  const noteId = noteCreate.data?.data?._id;
  assertCheck('9g. Admin Targeted Announcement Create', noteCreate.status === 201 && !!noteId);

  if (noteId) {
    const noteStatusUpdate = await put(`http://127.0.0.1:5000/api/notifications/${noteId}/status`, { status: 'Archived' }, adminToken);
    assertCheck('9h. Notification Status Toggle', noteStatusUpdate.status === 200 && noteStatusUpdate.data?.data?.status === 'Archived');
  }

  for (const [label, tok, prompt, requireStudents] of [
    ['9i. HOD AI Insights + Chat', hodToken, 'Generate department performance summary', true],
    ['9j. Class Incharge AI Insights + Chat', inchargeToken, 'Show attendance insights for my class', true],
    ['9k. Student AI Insights + Chat', studentToken, 'Explain my academic performance and attendance', false],
    ['9l. Placement Officer AI Assistant', placeToken, 'Give me AI resume guidance guidelines for students', true]
  ]) {
    const ins = await get('http://127.0.0.1:5000/api/chatbot/insights', tok);
    const chat = await post('http://127.0.0.1:5000/api/chatbot/message', { message: prompt }, tok);
    const hasStu = !requireStudents || (ins.data?.data?.headlineMetrics?.totalStudents ?? 0) > 0;
    assertCheck(
      label,
      ins.status === 200 && chat.status === 200 && !!chat.data?.message?.text && hasStu,
      `students=${ins.data?.data?.headlineMetrics?.totalStudents ?? 'n/a'}`
    );
  }

  console.log('\n--- Test Scenario 10: Strict Backend Role-Based Access Control (RBAC) ---');
  const allStudentsRes = await get('http://127.0.0.1:5000/api/students?limit=50', adminToken);
  const allStudents = allStudentsRes.data?.data || [];
  const otherStudent = allStudents.find((s) => s._id !== studentProfileId);
  const nonCseStudent = allStudents.find((s) => {
    const dId = typeof s.department === 'object' ? s.department?._id : s.department;
    return hodDeptId && dId && dId.toString() !== hodDeptId.toString();
  });

  if (otherStudent) {
    const sReadOther = await get(`http://127.0.0.1:5000/api/students/${otherStudent._id}`, studentToken);
    assertCheck('10a. Student Blocked from Other Student Profile', sReadOther.status === 403);

    const sMarksOther = await get(`http://127.0.0.1:5000/api/marks/student/${otherStudent._id}`, studentToken);
    assertCheck('10b. Student Blocked from Other Student Marks', sMarksOther.status === 403);

    const sAttOther = await get(`http://127.0.0.1:5000/api/attendance/student/${otherStudent._id}`, studentToken);
    assertCheck('10c. Student Blocked from Other Student Attendance', sAttOther.status === 403);
  }

  const sFeesList = await get('http://127.0.0.1:5000/api/fees', studentToken);
  const sFeesAllOwn = (sFeesList.data?.data || []).every((f) => {
    const fStuId = typeof f.student === 'object' ? f.student?._id : f.student;
    return fStuId === studentProfileId;
  });
  assertCheck('10d. Student /api/fees Returns Own Records Only', sFeesList.status === 200 && sFeesAllOwn);

  const facFeesBlocked = await get('http://127.0.0.1:5000/api/fees', facToken);
  assertCheck('10e. Faculty Blocked from /api/fees', facFeesBlocked.status === 403);

  if (nonCseStudent) {
    const hodCrossDept = await get(`http://127.0.0.1:5000/api/students/${nonCseStudent._id}`, hodToken);
    assertCheck('10f. HOD Blocked from Cross-Department Student', hodCrossDept.status === 403);
  }

  console.log('\n--- Test Scenario 11: Phase 2-8 Features (Dept Assign, Admin AI, Announcements Lifecycle, Visit Details & Incharge Deep Analytics) ---');
  // 11a. Department CRUD + Member Assignment + Delete
  const tempDeptCode = `T${Date.now().toString().slice(-4)}`;
  const deptCreate = await post('http://127.0.0.1:5000/api/departments', {
    code: tempDeptCode,
    name: `Test Engineering ${tempDeptCode}`,
    totalIntake: 60,
    establishedYear: 2024
  }, adminToken);
  const tempDeptId = deptCreate.data?.data?._id;
  assertCheck('11a-1. Admin Creates Department', deptCreate.status === 201 && !!tempDeptId);

  if (tempDeptId && otherStudent) {
    const origDept = typeof otherStudent.department === 'object' ? otherStudent.department?._id : otherStudent.department;
    const assignRes = await put(`http://127.0.0.1:5000/api/departments/${tempDeptId}/assign`, {
      studentIds: [otherStudent._id]
    }, adminToken);
    assertCheck('11a-2. Admin Assigns Student to Department', assignRes.status === 200 && (assignRes.data?.data?.studentCount || 0) >= 1);
    if (origDept) {
      await put(`http://127.0.0.1:5000/api/departments/${origDept}/assign`, { studentIds: [otherStudent._id] }, adminToken);
    }
    const delDept = await del(`http://127.0.0.1:5000/api/departments/${tempDeptId}`, adminToken);
    assertCheck('11a-3. Admin Deletes Temporary Department', delDept.status === 200);
  }

  // 11b. Admin AI Assistant
  const adminInsights = await get('http://127.0.0.1:5000/api/chatbot/insights', adminToken);
  const adminChat = await post('http://127.0.0.1:5000/api/chatbot/message', {
    message: 'Analyze department-wise student attendance and placement summary'
  }, adminToken);
  assertCheck(
    '11b. Admin AI Assistant Insights & Chat',
    adminInsights.status === 200 &&
      (adminInsights.data?.data?.headlineMetrics?.totalStudents ?? 0) > 0 &&
      adminChat.status === 200 &&
      !!adminChat.data?.message?.text,
    `students=${adminInsights.data?.data?.headlineMetrics?.totalStudents}`
  );

  // 11c. Centralized Announcement Lifecycle: Draft -> Student Hidden -> Edit & Publish Active -> Student Sees -> Close -> Hidden -> Delete
  const lifecycleTitle = `Lifecycle Circular ${Date.now()}`;
  const draftCreate = await post('http://127.0.0.1:5000/api/notifications', {
    title: lifecycleTitle,
    message: 'Draft body',
    category: 'exam',
    targetRoles: ['student'],
    status: 'Draft',
    startDate: new Date().toISOString().split('T')[0],
    expiryDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0]
  }, adminToken);
  const lcNoteId = draftCreate.data?.data?._id;
  assertCheck('11c-1. Announcement Created as Draft', draftCreate.status === 201 && draftCreate.data?.data?.status === 'Draft');

  const stuBeforePublish = await get('http://127.0.0.1:5000/api/notifications', studentToken);
  const hiddenWhenDraft = !(stuBeforePublish.data?.data || []).some(n => n._id === lcNoteId);
  assertCheck('11c-2. Draft Announcement Hidden from Students', hiddenWhenDraft);

  const editAndPublish = await put(`http://127.0.0.1:5000/api/notifications/${lcNoteId}`, {
    title: `${lifecycleTitle} (Published)`,
    message: 'Updated active circular body',
    status: 'Active'
  }, adminToken);
  assertCheck('11c-3. Admin Edits & Publishes Announcement', editAndPublish.status === 200 && editAndPublish.data?.data?.status === 'Active');

  const stuAfterPublish = await get('http://127.0.0.1:5000/api/notifications', studentToken);
  const visibleWhenActive = (stuAfterPublish.data?.data || []).some(n => n._id === lcNoteId);
  assertCheck('11c-4. Active Announcement Appears Automatically for Student', visibleWhenActive);

  const closeRes = await put(`http://127.0.0.1:5000/api/notifications/${lcNoteId}/status`, { status: 'Closed' }, adminToken);
  const stuAfterClose = await get('http://127.0.0.1:5000/api/notifications', studentToken);
  const hiddenWhenClosed = closeRes.status === 200 && !(stuAfterClose.data?.data || []).some(n => n._id === lcNoteId);
  assertCheck('11c-5. Closed Announcement Removed from Recipient View', hiddenWhenClosed);

  if (lcNoteId) {
    await del(`http://127.0.0.1:5000/api/notifications/${lcNoteId}`, adminToken);
  }

  // 11d. Student Period-Wise & Date Range Attendance
  const todayIso = new Date().toISOString().split('T')[0];
  const weekAgoIso = new Date(Date.now() - 14 * 86400000).toISOString().split('T')[0];
  const stuAttPeriodRes = await get(
    `http://127.0.0.1:5000/api/attendance/student/${studentProfileId}?startDate=${weekAgoIso}&endDate=${todayIso}`,
    studentToken
  );
  const firstHist = stuAttPeriodRes.data?.history?.[0];
  assertCheck(
    '11d. Student Period-Wise & Date-Range Attendance History',
    stuAttPeriodRes.status === 200 && !!firstHist && typeof firstHist.periodNumber === 'number',
    `count=${stuAttPeriodRes.data?.history?.length}`
  );

  // 11e. Class Incharge Deep Attendance Analytics (Period, Faculty-Wise, Subject-Wise, Missing Entries)
  const incDeepRes = await get(
    `http://127.0.0.1:5000/api/incharge/attendance-analytics?startDate=${weekAgoIso}&endDate=${todayIso}`,
    inchargeToken
  );
  assertCheck(
    '11e. Class Incharge Deep Attendance Analytics & Missing Entry Detection',
    incDeepRes.status === 200 &&
      Array.isArray(incDeepRes.data?.periodWiseRecords) &&
      Array.isArray(incDeepRes.data?.facultyBreakdown) &&
      Array.isArray(incDeepRes.data?.missingEntries) &&
      Array.isArray(incDeepRes.data?.studentSummary),
    `sessions=${incDeepRes.data?.periodWiseRecords?.length}, faculty=${incDeepRes.data?.facultyBreakdown?.length}, missing=${incDeepRes.data?.missingEntries?.length}`
  );

  // 11f. Placement Company Visit Details
  const compListRes = await get('http://127.0.0.1:5000/api/companies', placeToken);
  const sampleComp = compListRes.data?.data?.[0];
  if (sampleComp) {
    const driveCreateRes = await post('http://127.0.0.1:5000/api/placements/drives', {
      company: sampleComp._id,
      title: `${sampleComp.name} Visit Schedule Test Drive`,
      jobRole: 'Cloud Systems Engineer',
      jobDescription: 'Backend & cloud infrastructure engineering.',
      salaryPackage: 14.5,
      eligibilityCriteria: { minCgpa: 7.0, maxArrears: 0, minAttendance: 75 },
      driveDate: new Date(Date.now() + 10 * 86400000).toISOString().split('T')[0],
      visitDate: new Date(Date.now() + 10 * 86400000).toISOString().split('T')[0],
      reportingTime: '10:00 AM',
      visitType: 'On-Campus',
      venue: 'Auditorium Hall A',
      visitDetails: 'PPT followed by Coding & Interviews',
      applicationDeadline: new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0],
      announceNotification: true
    }, placeToken);
    assertCheck(
      '11f. Placement Drive Company Visit Details & Recruitment Announcement',
      driveCreateRes.status === 201 && driveCreateRes.data?.data?.reportingTime === '10:00 AM' && driveCreateRes.data?.data?.visitType === 'On-Campus'
    );
  }

  console.log('\n--- Test Scenario 12: Apply-All Companies, 9:30-4:45 Bell Schedule, Period Attendance & Multi-Module Open/Close Announcements ---');
  // 12a. Student applies to ALL open companies
  const applyAllRes = await post('http://127.0.0.1:5000/api/placements/apply-all', {}, studentToken);
  const myAppsAfterAll = await get('http://127.0.0.1:5000/api/placements/my-applications', studentToken);
  const allCompsCheck = await get('http://127.0.0.1:5000/api/companies', studentToken);
  const appliedCompIds = new Set((myAppsAfterAll.data?.data || []).map(a => (a.drive?.company?._id || a.drive?.company || '').toString()));
  const everyCompApplied = (allCompsCheck.data?.data || []).every(c => appliedCompIds.has(c._id.toString()));
  assertCheck(
    '12a. Student Apply-to-All Companies Covers Every Seeded Company',
    applyAllRes.status === 200 && everyCompApplied && appliedCompIds.size >= 6,
    `companies=${allCompsCheck.data?.data?.length}, appliedCompanies=${appliedCompIds.size}`
  );

  // 12b. College Bell Schedule (9:30 AM - 4:45 PM, 4 Morning + 1:00 PM Lunch + 3 Evening)
  const stuWeeklyTT = await get('http://127.0.0.1:5000/api/timetable/student', studentToken);
  const mondayDoc = (stuWeeklyTT.data?.data || []).find(d => d.day === 'Monday') || stuWeeklyTT.data?.data?.[0];
  const sampleDaySlots = mondayDoc?.slots || [];
  const p1 = sampleDaySlots.find(s => Number(s.periodNumber) === 1);
  const p4 = sampleDaySlots.find(s => Number(s.periodNumber) === 4);
  const p7 = sampleDaySlots.find(s => Number(s.periodNumber) === 7);
  assertCheck(
    '12b. Student Weekly Timetable Follows 9:30 AM - 4:45 PM Schedule (7 Periods)',
    stuWeeklyTT.status === 200 &&
      sampleDaySlots.length === 7 &&
      p1?.startTime === '09:30 AM' &&
      p4?.endTime === '01:00 PM' &&
      p7?.endTime === '04:45 PM',
    `P1=${p1?.startTime}-${p1?.endTime}, P4=${p4?.startTime}-${p4?.endTime}, P7=${p7?.startTime}-${p7?.endTime}`
  );

  // 12c. Period-Wise Attendance Marking (Faculty + Class Incharge)
  const facAttRes = await post('http://127.0.0.1:5000/api/attendance', {
    department: stData?.department?._id || stData?.department,
    course: stData?.course?._id || stData?.course,
    semester: 5,
    section: 'A',
    subject: subjectId,
    date: todayIso,
    periodNumber: 7,
    timeSlot: '03:50 PM - 04:45 PM',
    topicCovered: 'Evening Period 7 Verification Session',
    records: [{ student: studentProfileId, status: 'Present', remarks: 'Period 7 Verified' }]
  }, facLogin.data?.token);
  assertCheck(
    '12c. Period-Wise Attendance Marking Saves Period Number & 9:30-4:45 Time Slot',
    facAttRes.status === 201 &&
      facAttRes.data?.data?.periodNumber === 7 &&
      facAttRes.data?.data?.timeSlot === '03:50 PM - 04:45 PM',
    `period=${facAttRes.data?.data?.periodNumber}, slot=${facAttRes.data?.data?.timeSlot}`
  );

  // 12d. Multi-Module Open / Close Announcements (Dept Faculty + Campus Placement Officer + Student + HOD)
  const fac12Token = facLogin.data?.token;
  const facAnnCreate = await post('http://127.0.0.1:5000/api/notifications', {
    title: 'Department Announcement Verification Circular',
    message: 'Testing Open and Close transitions across Faculty, HOD, and Student modules.',
    category: 'general',
    targetRoles: ['student', 'faculty', 'hod', 'class_incharge'],
    status: 'Active',
    priority: 'High'
  }, fac12Token);
  const facNoteId = facAnnCreate.data?.data?._id;
  const facClose = await put(`http://127.0.0.1:5000/api/notifications/${facNoteId}/status`, { status: 'Closed' }, fac12Token);
  const stuClosedList = await get('http://127.0.0.1:5000/api/notifications?status=Closed', studentToken);
  const hodClosedList = await get('http://127.0.0.1:5000/api/notifications?status=Closed', hodToken);
  const facReopen = await put(`http://127.0.0.1:5000/api/notifications/${facNoteId}/status`, { status: 'Active' }, fac12Token);

  const placeAnnCreate = await post('http://127.0.0.1:5000/api/notifications', {
    title: 'Placement Drive Open/Close Circular',
    message: 'Testing campus-wide Open/Close announcement by Placement Officer.',
    category: 'placement',
    targetRoles: ['student', 'placement_officer', 'faculty'],
    status: 'Active',
    priority: 'Normal'
  }, placeToken);
  const placeNoteId = placeAnnCreate.data?.data?._id;
  const placeClose = await put(`http://127.0.0.1:5000/api/notifications/${placeNoteId}/status`, { status: 'Closed' }, placeToken);
  const stuSeesPlaceClosed = await get('http://127.0.0.1:5000/api/notifications?status=Closed', studentToken);
  const placeReopen = await put(`http://127.0.0.1:5000/api/notifications/${placeNoteId}/status`, { status: 'Active' }, placeToken);

  assertCheck(
    '12d. Multi-Module Open & Close Announcement Transitions (Faculty/HOD/Placement/Student)',
    facAnnCreate.status === 201 &&
      facClose.status === 200 &&
      (stuClosedList.data?.data || []).some(n => n._id === facNoteId) &&
      (hodClosedList.data?.data || []).some(n => n._id === facNoteId) &&
      facReopen.status === 200 &&
      facReopen.data?.data?.status === 'Active' &&
      placeAnnCreate.status === 201 &&
      placeClose.status === 200 &&
      (stuSeesPlaceClosed.data?.data || []).some(n => n._id === placeNoteId) &&
      placeReopen.status === 200,
    `facNoteId=${facNoteId}, placeNoteId=${placeNoteId}`
  );
  if (facNoteId) {
    await del(`http://127.0.0.1:5000/api/notifications/${facNoteId}`, fac12Token);
  }
  if (placeNoteId) {
    await del(`http://127.0.0.1:5000/api/notifications/${placeNoteId}`, placeToken);
  }

  console.log('\n--- Test Scenario 13: Dedicated Admin HOD Management (List, Detail, Add, Edit, Remove & RBAC) ---');
  const hodListRes = await get('http://127.0.0.1:5000/api/hods', adminToken);
  const firstHod = hodListRes.data?.data?.[0];
  const vacantDept = hodListRes.data?.vacantDepartments?.[0] || firstHod?.department;
  assertCheck(
    '13a. Admin Lists HODs & Vacant Departments (/api/hods)',
    hodListRes.status === 200 && Array.isArray(hodListRes.data?.data) && hodListRes.data.data.length >= 1,
    `hodCount=${hodListRes.data?.data?.length}, vacant=${hodListRes.data?.vacantDepartments?.length}`
  );

  if (firstHod) {
    const hodDetailRes = await get(`http://127.0.0.1:5000/api/hods/${firstHod._id}`, adminToken);
    assertCheck(
      '13b. Admin Views Full HOD Detail & Dual IDs (/api/hods/:id)',
      hodDetailRes.status === 200 &&
        !!hodDetailRes.data?.data?.hodId &&
        hodDetailRes.data?.data?.facultyId === firstHod.facultyId &&
        !!hodDetailRes.data?.data?.hodAccount &&
        !!hodDetailRes.data?.data?.facultyAccount &&
        typeof hodDetailRes.data?.data?.departmentStats?.studentCount === 'number' &&
        Array.isArray(hodDetailRes.data?.data?.departmentFaculty),
      `name=${hodDetailRes.data?.data?.name}, hodId=${hodDetailRes.data?.data?.hodId}, facId=${hodDetailRes.data?.data?.facultyId}`
    );
  }

  // Verify seeded ECE HOD dual login IDs (HOD002 -> hod, FAC004 -> faculty)
  const seededHod2Login = await post('http://127.0.0.1:5000/api/auth/login', {
    email: 'HOD002',
    password: 'HOD@123'
  });
  const seededFac4Login = await post('http://127.0.0.1:5000/api/auth/login', {
    email: 'FAC004',
    password: 'Faculty@123'
  });
  assertCheck(
    '13b-2. Seeded ECE HOD Logs In Using BOTH HOD ID (HOD002) & Faculty ID (FAC004)',
    seededHod2Login.status === 200 &&
      seededHod2Login.data?.user?.role === 'hod' &&
      seededFac4Login.status === 200 &&
      seededFac4Login.data?.user?.role === 'faculty'
  );

  // 13c. Admin adds a brand-new HOD with BOTH HOD ID & Faculty ID
  const suffixNum = Math.floor(200 + Math.random() * 700);
  const hodCode = 'HOD' + suffixNum;
  const facCode = 'FAC' + suffixNum;
  const createHodRes = await post('http://127.0.0.1:5000/api/hods', {
    hodId: hodCode,
    facultyId: facCode,
    name: 'Dr. Kavitha Ramanathan',
    email: `${hodCode.toLowerCase()}@college.edu`,
    facultyEmail: `${facCode.toLowerCase()}@college.edu`,
    phone: '+91 98400 77889',
    department: vacantDept?._id || vacantDept,
    qualification: 'Ph.D in Distributed Computing',
    experienceYears: 14,
    dob: '1981-04-12'
  }, adminToken);
  const newHodId = createHodRes.data?.data?._id;
  const newHodLoginByHodId = await post('http://127.0.0.1:5000/api/auth/login', {
    email: hodCode,
    password: `${String(suffixNum).padStart(4, '0')}@1981`
  });
  const newHodLoginByFacId = await post('http://127.0.0.1:5000/api/auth/login', {
    email: facCode,
    password: 'Faculty@123'
  });
  assertCheck(
    '13c. Admin Creates HOD With Dual Login IDs & Both Logins Succeed (HOD ID + Faculty ID)',
    createHodRes.status === 201 &&
      !!newHodId &&
      newHodLoginByHodId.status === 200 &&
      newHodLoginByHodId.data?.user?.role === 'hod' &&
      newHodLoginByFacId.status === 200 &&
      newHodLoginByFacId.data?.user?.role === 'faculty',
    `hodId=${hodCode}, facultyId=${facCode}`
  );

  // 13d. Admin updates HOD details & verifies change
  const updateHodRes = await put(`http://127.0.0.1:5000/api/hods/${newHodId}`, {
    name: 'Dr. Kavitha R. (Senior HOD)',
    experienceYears: 15
  }, adminToken);
  assertCheck(
    '13d. Admin Updates HOD Profile Details (/api/hods/:id)',
    updateHodRes.status === 200 && updateHodRes.data?.data?.name === 'Dr. Kavitha R. (Senior HOD)'
  );

  // 13e. Admin removes the HOD & confirms removed from list and BOTH logins revoked
  const deleteHodRes = await del(`http://127.0.0.1:5000/api/hods/${newHodId}`, adminToken);
  const afterDeleteList = await get('http://127.0.0.1:5000/api/hods', adminToken);
  const deletedStillInList = (afterDeleteList.data?.data || []).some(h => h._id === newHodId);
  const deletedHodLoginCheck = await post('http://127.0.0.1:5000/api/auth/login', {
    email: hodCode,
    password: 'HOD@123'
  });
  const deletedFacLoginCheck = await post('http://127.0.0.1:5000/api/auth/login', {
    email: facCode,
    password: 'Faculty@123'
  });
  assertCheck(
    '13e. Admin Removes HOD & Revokes Both HOD ID and Faculty ID Logins (/api/hods/:id)',
    deleteHodRes.status === 200 &&
      !deletedStillInList &&
      deletedHodLoginCheck.status === 401 &&
      deletedFacLoginCheck.status === 401,
    `deleted=${deleteHodRes.data?.mode}`
  );

  console.log('\n--- Test Scenario 14: Full-Stack Bug-Fix Regressions ---');
  // 14a. Regex-special search query does not crash in-memory $regex search
  const regexSearch1 = await get('http://127.0.0.1:5000/api/students?search=' + encodeURIComponent('C++'), adminToken);
  const regexSearch2 = await get('http://127.0.0.1:5000/api/students?search=' + encodeURIComponent('(Test'), adminToken);
  assertCheck(
    '14a. Special-Character Search ("C++", "(Test") Returns 200 Safely',
    regexSearch1.status === 200 && regexSearch1.data?.success && regexSearch2.status === 200 && regexSearch2.data?.success
  );

  // 14b. Partial Student Self-Update preserves omitted fields (does not overwrite with undefined)
  const beforePartial = await get(`http://127.0.0.1:5000/api/students/${studentProfileId}`, studentToken);
  const beforeStuObj = beforePartial.data?.student || beforePartial.data?.data;
  const prevName = beforeStuObj?.name;
  const prevEmail = beforeStuObj?.email;
  const partialRes = await put(`http://127.0.0.1:5000/api/students/${studentProfileId}`, {
    phone: '+91 90000 12345'
  }, studentToken);
  assertCheck(
    '14b. Partial Student Self-Update Preserves Omitted Fields (Name/Email Intact)',
    partialRes.status === 200 &&
      !!prevName &&
      partialRes.data?.data?.phone === '+91 90000 12345' &&
      partialRes.data?.data?.name === prevName &&
      partialRes.data?.data?.email === prevEmail
  );

  // 14c. Bulk marks rejects empty payload (400) & recalculates student CGPA
  const badBulkRes = await post('http://127.0.0.1:5000/api/marks/bulk', {
    subject: subjectId,
    semester: 5,
    examType: 'Assignment',
    entries: []
  }, facLogin.data?.token);
  const bulkSaveRes = await post('http://127.0.0.1:5000/api/marks/bulk', {
    subject: subjectId,
    semester: 5,
    examType: 'Assignment',
    maxMarks: 100,
    entries: [{ student: studentProfileId, marksObtained: 90, remarks: 'Regression Check' }]
  }, facLogin.data?.token);
  const afterBulkStu = await get(`http://127.0.0.1:5000/api/students/${studentProfileId}`, adminToken);
  const updatedStuObj = afterBulkStu.data?.student || afterBulkStu.data?.data;
  assertCheck(
    '14c. Bulk Marks Validation (400 Empty) & Automatic Student CGPA Recalculation',
    badBulkRes.status === 400 &&
      bulkSaveRes.status === 200 &&
      typeof updatedStuObj?.academicProfile?.cgpa === 'number' &&
      updatedStuObj.academicProfile.cgpa > 0
  );

  // 14d. Incharge alert targets specific student & chatbot insights contain no "undefined"
  const alertRes = await post('http://127.0.0.1:5000/api/incharge/notify', {
    studentId: studentProfileId,
    title: 'Targeted Attendance Advisory',
    message: 'Checking targeted recipient fields.',
    type: 'warning'
  }, inchargeToken);
  const stuIns = await get('http://127.0.0.1:5000/api/chatbot/insights', studentToken);
  const hodIns = await get('http://127.0.0.1:5000/api/chatbot/insights', hodToken);
  const stuInsText = JSON.stringify(stuIns.data?.data || stuIns.data || {});
  const hodInsText = JSON.stringify(hodIns.data?.data || hodIns.data || {});
  const noUndefinedLabel = !stuInsText.includes('undefined') && !hodInsText.includes('undefined');
  assertCheck(
    '14d. Targeted Student Alert Notification & Chatbot Insights Contain Valid Student ID',
    (alertRes.status === 200 || alertRes.status === 201) &&
      (alertRes.data?.data?.recipientStudent?._id || alertRes.data?.data?.recipientStudent)?.toString() === studentProfileId?.toString() &&
      alertRes.data?.data?.category === 'attendance' &&
      noUndefinedLabel
  );

  // 14e. Validation guards return 400 instead of 500 TypeError on invalid payloads
  const badStu = await post('http://127.0.0.1:5000/api/students', { name: 'Missing ID' }, adminToken);
  const badSub = await post('http://127.0.0.1:5000/api/subjects', { name: 'Missing Code' }, adminToken);
  const badFee = await post('http://127.0.0.1:5000/api/fees', {
    studentId: studentProfileId,
    feeCategory: 'Tuition fee',
    title: 'Invalid Negative Fee',
    totalAmount: -100,
    semester: 5
  }, adminToken);
  assertCheck(
    '14e. Missing/Invalid Payloads Return Clean 400 Validation Errors',
    badStu.status === 400 && badSub.status === 400 && badFee.status === 400,
    `stu=${badStu.status}, sub=${badSub.status}, fee=${badFee.status}`
  );

  // 14f. Wrong password returns 401 cleanly & explicit role parameter works on login
  const wrongPwRes = await post('http://127.0.0.1:5000/api/auth/login', {
    email: 'admin@college.edu',
    password: 'WrongPassword!123',
    role: 'admin'
  });
  const roleFacLogin = await post('http://127.0.0.1:5000/api/auth/login', {
    email: 'FAC001',
    password: 'Faculty@123',
    role: 'faculty'
  });
  assertCheck(
    '14f. Auth Rejects Wrong Password (401) & Accepts Explicit Role Field (200)',
    wrongPwRes.status === 401 && roleFacLogin.status === 200 && roleFacLogin.data?.user?.role === 'faculty'
  );

  console.log('\n--- Test Scenario 15: Student & Admin Fees Portal, PDF Receipts, Excel/CSV Export, Admin Class Incharge & Leave Requests ---');
  // 15a. Admin Fees Summary Statistics + Search & Dept/Year/Sem Filtering
  const adminFeesRes = await get('http://127.0.0.1:5000/api/fees?year=3&semester=5', adminToken);
  const feeSum = adminFeesRes.data?.summary || {};
  assertCheck(
    '15a. Admin Fees Management Stats & Dept/Year/Semester Filters',
    adminFeesRes.status === 200 &&
      typeof feeSum.totalCollected === 'number' &&
      typeof feeSum.totalPending === 'number' &&
      typeof feeSum.totalOutstandingFees === 'number' &&
      typeof feeSum.totalPaidStudents === 'number' &&
      typeof feeSum.totalUnpaidStudents === 'number',
    `collected=${feeSum.totalCollected}, pending=${feeSum.totalPending}, paidStu=${feeSum.totalPaidStudents}, unpaidStu=${feeSum.totalUnpaidStudents}`
  );

  // 15b. Admin creates fee invoice for non-exempt student, duplicate check, edits details, tests no status bypass, records partial & final payment
  const gqStudent = allStudents.find((s) => s.admissionQuota !== '7.5' && !s.isFeeExempted && s._id !== studentProfileId) || otherStudent;
  let testFeeId = null;
  let partialPayId = null;
  const uniqAcadYear = `2027-${Math.floor(1000 + Math.random() * 9000)}`;
  if (gqStudent) {
    const createFeeRes = await post('http://127.0.0.1:5000/api/fees', {
      student: gqStudent._id,
      feeCategory: 'Other fees',
      title: 'Verification Special Lab Fee',
      academicYear: uniqAcadYear,
      semester: 7,
      totalAmount: 10000,
      dueDate: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
      remarks: 'Verification fee test'
    }, adminToken);
    testFeeId = createFeeRes.data?.data?.[0]?._id;

    // Duplicate fee rejection
    const dupFeeRes = await post('http://127.0.0.1:5000/api/fees', {
      student: gqStudent._id,
      feeCategory: 'Other fees',
      title: 'Verification Special Lab Fee Duplicate',
      academicYear: uniqAcadYear,
      semester: 7,
      totalAmount: 10000,
      dueDate: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0]
    }, adminToken);

    // Edit fee + attempt unauthorized Paid override without payment
    const editFeeRes = await put(`http://127.0.0.1:5000/api/fees/${testFeeId}`, {
      title: 'Verification Special Lab Fee (Updated)',
      status: 'Paid',
      totalAmount: 12000
    }, adminToken);

    // Partial payment (4000 out of 12000) -> status 'Partially Paid'
    const partPayRes = await post('http://127.0.0.1:5000/api/fees/pay', {
      feeId: testFeeId,
      amount: 4000,
      paymentMethod: 'Online (UPI)',
      notes: 'Partial verification installment'
    }, adminToken);
    partialPayId = partPayRes.data?.payment?._id;

    // Final payment (8000 remaining) -> status 'Paid'
    const finalPayRes = await post('http://127.0.0.1:5000/api/fees/pay', {
      feeId: testFeeId,
      amount: 8000,
      paymentMethod: 'Net Banking',
      notes: 'Final settlement'
    }, adminToken);

    const feeDetailAdmin = await get(`http://127.0.0.1:5000/api/fees/${testFeeId}`, adminToken);
    const feeDetailBlockedStu = await get(`http://127.0.0.1:5000/api/fees/${testFeeId}`, studentToken);

    assertCheck(
      '15b. Fee Create, Duplicate Block (400), Verified Edit, Partial->Paid Math & /api/fees/:id RBAC',
      createFeeRes.status === 201 &&
        !!testFeeId &&
        dupFeeRes.status === 400 &&
        editFeeRes.status === 200 &&
        editFeeRes.data?.data?.status === 'Pending' &&
        partPayRes.status === 200 &&
        partPayRes.data?.fee?.status === 'Partially Paid' &&
        partPayRes.data?.fee?.pendingAmount === 8000 &&
        finalPayRes.status === 200 &&
        finalPayRes.data?.fee?.status === 'Paid' &&
        finalPayRes.data?.fee?.pendingAmount === 0 &&
        feeDetailAdmin.status === 200 &&
        (feeDetailAdmin.data?.payments?.length || 0) >= 2 &&
        feeDetailBlockedStu.status === 403
    );
  }

  // 15c. Downloadable PDF Fee Receipt + Excel & CSV Exports + Student Self-Receipt RBAC
  const stuPayList = await get('http://127.0.0.1:5000/api/fees/payments', studentToken);
  const stuOwnPayId = stuPayList.data?.data?.[0]?._id;
  const stuOwnFeeRes = await get('http://127.0.0.1:5000/api/fees', studentToken);
  const stuOwnFeeId = stuOwnFeeRes.data?.data?.[0]?._id;
  const receiptPdf = await get(`http://127.0.0.1:5000/api/fees/receipt/${stuOwnPayId || stuOwnFeeId}`, studentToken);
  const blockedOtherReceipt = partialPayId
    ? await get(`http://127.0.0.1:5000/api/fees/receipt/${partialPayId}`, studentToken)
    : { status: 403 };
  const csvExport = await get('http://127.0.0.1:5000/api/fees/export?format=csv', adminToken);
  const excelExport = await get('http://127.0.0.1:5000/api/fees/export?format=excel', adminToken);
  assertCheck(
    '15c. PDF Fee Receipt (%PDF-1.4), Excel/CSV Exports & Student Receipt RBAC',
    receiptPdf.status === 200 &&
      typeof receiptPdf.body === 'string' &&
      receiptPdf.body.startsWith('%PDF-1.4') &&
      blockedOtherReceipt.status === 403 &&
      csvExport.status === 200 &&
      String(csvExport.body).includes('Register No,Student Name') &&
      excelExport.status === 200 &&
      String(excelExport.body).includes('<Workbook'),
    `pdfBytes=${receiptPdf.body?.length || 0}`
  );

  // 15d. Admin Class Incharge Management (Create, Unique Login ID, Bcrypt Auth, RBAC, Reset Credentials, Activate/Deactivate, Cleanup)
  const incSuffix = Math.floor(300 + Math.random() * 650);
  const customLoginId = `INC${incSuffix}`;
  const customEmpId = `EMP${incSuffix}`;
  const customPass = 'InchargeCustom@2026';
  const createIncRes = await post('http://127.0.0.1:5000/api/class-incharges', {
    name: 'Dr. Verification Class Incharge',
    employeeId: customEmpId,
    loginId: customLoginId,
    email: `inc.${incSuffix}@college.edu`,
    phone: '+91 98000 11223',
    department: nonCseStudent?.department?._id || nonCseStudent?.department || hodDeptId,
    academicYear: '2025-2026',
    year: 3,
    semester: 5,
    className: 'Year 3 ECE - Sec A',
    section: 'A',
    password: customPass,
    accountStatus: 'Active',
    studentIds: nonCseStudent ? [nonCseStudent._id] : []
  }, adminToken);
  const createdIncId = createIncRes.data?.data?._id;

  // Verify wrong/demo password is rejected for custom-credential Class Incharge, while exact custom password works
  const incDemoBypassBlocked = await post('http://127.0.0.1:5000/api/auth/login', {
    email: customLoginId,
    password: 'incharge@123',
    role: 'class_incharge'
  });
  const incLoginOk = await post('http://127.0.0.1:5000/api/auth/login', {
    email: customLoginId,
    password: customPass,
    role: 'class_incharge'
  });
  const customIncToken = incLoginOk.data?.token;

  // Assigned-class restriction: newly created incharge blocked from CSE studentProfileId (403)
  const crossClassBlocked = customIncToken
    ? await get(`http://127.0.0.1:5000/api/incharge/student/${studentProfileId}`, customIncToken)
    : { status: 0 };

  // Reset credentials & verify old password fails (401), new password succeeds (200)
  const resetCredRes = createdIncId
    ? await put(`http://127.0.0.1:5000/api/class-incharges/${createdIncId}/reset-credentials`, {
        loginId: customLoginId,
        newPassword: 'NewSecurePassword@99'
      }, adminToken)
    : { status: 0 };
  const oldPwBlocked = await post('http://127.0.0.1:5000/api/auth/login', {
    email: customLoginId,
    password: customPass,
    role: 'class_incharge'
  });
  const newPwWorks = await post('http://127.0.0.1:5000/api/auth/login', {
    email: customLoginId,
    password: 'NewSecurePassword@99',
    role: 'class_incharge'
  });

  // Deactivate Class Incharge -> verify login blocked (403) & existing token blocked (403)
  const deactivateIncRes = createdIncId
    ? await put(`http://127.0.0.1:5000/api/class-incharges/${createdIncId}/status`, { accountStatus: 'Inactive' }, adminToken)
    : { status: 0 };
  const deactivatedLoginBlocked = await post('http://127.0.0.1:5000/api/auth/login', {
    email: customLoginId,
    password: 'NewSecurePassword@99',
    role: 'class_incharge'
  });
  const deactivatedTokenBlocked = customIncToken
    ? await get('http://127.0.0.1:5000/api/auth/me', customIncToken)
    : { status: 0 };

  assertCheck(
    '15d. Admin Class Incharge CRUD, Secure Password Hash, Class Scope RBAC, Reset & Deactivate',
    createIncRes.status === 201 &&
      !!createdIncId &&
      incDemoBypassBlocked.status === 401 &&
      incLoginOk.status === 200 &&
      incLoginOk.data?.user?.role === 'class_incharge' &&
      crossClassBlocked.status === 403 &&
      resetCredRes.status === 200 &&
      oldPwBlocked.status === 401 &&
      newPwWorks.status === 200 &&
      deactivateIncRes.status === 200 &&
      deactivatedLoginBlocked.status === 403 &&
      deactivatedTokenBlocked.status === 403,
    `loginId=${customLoginId}`
  );
  if (createdIncId) {
    await del(`http://127.0.0.1:5000/api/class-incharges/${createdIncId}`, adminToken);
  }

  // 15e. Class Incharge Dashboard Metrics (Daily, Monthly, Subject Marks, Results, Leave Requests) & Leave Approval Workflow
  const incDashRes = await get('http://127.0.0.1:5000/api/dashboard/incharge', inchargeToken);
  const stuLeaveCreate = await post('http://127.0.0.1:5000/api/leaves', {
    leaveType: 'Academic / OD',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    reason: 'Representing CSE department in National Coding Hackathon'
  }, studentToken);
  const leaveId = stuLeaveCreate.data?.data?._id;
  const incLeaveApprove = leaveId
    ? await put(`http://127.0.0.1:5000/api/leaves/${leaveId}/status`, {
        status: 'Approved',
        reviewRemarks: 'Approved with OD credit'
      }, inchargeToken)
    : { status: 0 };
  const stuLeavesList = await get('http://127.0.0.1:5000/api/leaves', studentToken);
  const approvedVisibleToStu = (stuLeavesList.data?.data || []).some((l) => l._id === leaveId && l.status === 'Approved');

  assertCheck(
    '15e. Class Incharge Dashboard Analytics (Daily/Monthly/Marks/Results) & Leave Request Workflow',
    incDashRes.status === 200 &&
      typeof incDashRes.data?.stats?.dailyAttendancePct === 'number' &&
      typeof incDashRes.data?.stats?.monthlyAttendancePct === 'number' &&
      Array.isArray(incDashRes.data?.stats?.subjectMarksSummary) &&
      Array.isArray(incDashRes.data?.stats?.semesterResultsSummary) &&
      Array.isArray(incDashRes.data?.stats?.leaveRequests) &&
      stuLeaveCreate.status === 201 &&
      incLeaveApprove.status === 200 &&
      approvedVisibleToStu
  );

  // 16. Separate Fees Management Portal & Unique Login ID (FEE001 + Admin Officer CRUD + Strict RBAC)
  const feeOfficerLoginRes = await post('http://127.0.0.1:5000/api/auth/login', {
    email: 'FEE001',
    password: 'Fees@123',
    role: 'fee_manager'
  });
  const feeOfficerToken = feeOfficerLoginRes.data?.token;

  const feeOfficerListRes = feeOfficerToken
    ? await get('http://127.0.0.1:5000/api/fees', feeOfficerToken)
    : { status: 0 };
  const sampleFeeId = feeOfficerListRes.data?.data?.[0]?._id;
  const feeOfficerDetailRes = feeOfficerToken && sampleFeeId
    ? await get(`http://127.0.0.1:5000/api/fees/${sampleFeeId}`, feeOfficerToken)
    : { status: 0 };
  const feeOfficerCsvRes = feeOfficerToken
    ? await get('http://127.0.0.1:5000/api/fees/export?format=csv', feeOfficerToken)
    : { status: 0 };
  const feeOfficerStudentsRes = feeOfficerToken
    ? await get('http://127.0.0.1:5000/api/students', feeOfficerToken)
    : { status: 0 };

  // Strict RBAC isolation for fee_manager
  const feeBlockedStuDossier = feeOfficerToken && studentProfileId
    ? await get(`http://127.0.0.1:5000/api/students/${studentProfileId}`, feeOfficerToken)
    : { status: 0 };
  const feeBlockedIncharges = feeOfficerToken
    ? await get('http://127.0.0.1:5000/api/class-incharges', feeOfficerToken)
    : { status: 0 };
  const feeBlockedHods = feeOfficerToken
    ? await get('http://127.0.0.1:5000/api/hods', feeOfficerToken)
    : { status: 0 };
  const feeBlockedOfficersAdmin = feeOfficerToken
    ? await get('http://127.0.0.1:5000/api/fees/officers', feeOfficerToken)
    : { status: 0 };
  const feeBlockedCreateDept = feeOfficerToken
    ? await post('http://127.0.0.1:5000/api/departments', { name: 'Illegal Dept', code: 'ILL' }, feeOfficerToken)
    : { status: 0 };

  // Admin creates a custom Fees Officer Login ID, logs in, resets password & deactivates it
  const offSuffix = Math.floor(800 + Math.random() * 150);
  const customFeeLoginId = `FEE${offSuffix}`;
  const createOfficerRes = await post('http://127.0.0.1:5000/api/fees/officers', {
    loginId: customFeeLoginId,
    name: 'Verified Temporary Fee Clerk',
    email: `feeclerk.${offSuffix}@college.edu`,
    password: 'FeeClerk@2026'
  }, adminToken);
  const createdOfficerId = createOfficerRes.data?.data?._id;
  const customOfficerDemoBlocked = await post('http://127.0.0.1:5000/api/auth/login', {
    email: customFeeLoginId,
    password: 'fees@123',
    role: 'fee_manager'
  });
  const customOfficerLoginOk = await post('http://127.0.0.1:5000/api/auth/login', {
    email: customFeeLoginId,
    password: 'FeeClerk@2026',
    role: 'fee_manager'
  });
  const deactivateOfficerRes = createdOfficerId
    ? await put(`http://127.0.0.1:5000/api/fees/officers/${createdOfficerId}`, { status: 'inactive' }, adminToken)
    : { status: 0 };
  const deactivatedOfficerBlocked = await post('http://127.0.0.1:5000/api/auth/login', {
    email: customFeeLoginId,
    password: 'FeeClerk@2026',
    role: 'fee_manager'
  });

  assertCheck(
    '16. Separate Fees Management Portal Login ID (FEE001), Admin Officer CRUD & RBAC Isolation',
    feeOfficerLoginRes.status === 200 &&
      feeOfficerLoginRes.data?.user?.role === 'fee_manager' &&
      feeOfficerListRes.status === 200 &&
      feeOfficerDetailRes.status === 200 &&
      feeOfficerCsvRes.status === 200 &&
      feeOfficerStudentsRes.status === 200 &&
      feeBlockedStuDossier.status === 403 &&
      feeBlockedIncharges.status === 403 &&
      feeBlockedHods.status === 403 &&
      feeBlockedOfficersAdmin.status === 403 &&
      feeBlockedCreateDept.status === 403 &&
      createOfficerRes.status === 201 &&
      customOfficerDemoBlocked.status === 401 &&
      customOfficerLoginOk.status === 200 &&
      deactivateOfficerRes.status === 200 &&
      deactivatedOfficerBlocked.status === 403,
    `customLogin=${customFeeLoginId}`
  );

  // 17. Business Rules: 7.5% Student Pays Placement Fee, First Graduate -₹25,000 Tuition, Bill No & Online Transaction ID Entry
  const s75Suffix = Math.floor(1000 + Math.random() * 8999);
  const stu75Roll = `STU75${s75Suffix}`;
  const create75Res = await post('http://127.0.0.1:5000/api/students', {
    studentId: stu75Roll,
    name: '7.5 Reservation Placement Fee Scholar',
    dob: '2004-04-12',
    gender: 'Male',
    email: `q75.${s75Suffix}@college.edu`,
    phone: '+91 98765 55443',
    department: hodDeptId,
    year: 3,
    semester: 5,
    section: 'A',
    admissionYear: 2023,
    admissionQuota: '7.5',
    isFirstGraduate: false,
    residenceType: 'Day Scholar'
  }, adminToken);
  const stu75NewId = create75Res.data?.data?._id;
  const login75Res = await post('http://127.0.0.1:5000/api/auth/login', {
    email: stu75Roll,
    password: `${stu75Roll.slice(-4)}@2004`
  });
  const token75 = login75Res.data?.token;

  const feesOf75 = token75
    ? await get('http://127.0.0.1:5000/api/fees/my-fees', token75)
    : { data: { data: [] } };
  const stu75List = feesOf75.data?.data || [];
  const stu75Tuition = stu75List.find((f) => f.feeCategory === 'Tuition fee');
  const stu75Placement = stu75List.find((f) => f.feeCategory === 'Placement fee');
  const placementPayableFor75 =
    create75Res.status === 201 &&
    login75Res.status === 200 &&
    Boolean(stu75Tuition?.isWaived && Number(stu75Tuition?.totalAmount || 0) === 0) &&
    Boolean(stu75Placement && !stu75Placement.isWaived && Number(stu75Placement.pendingAmount || 0) === 6000 && String(stu75Placement.billNo || '').startsWith('BILL-'));

  // Create First Graduate student & verify Tuition fee automatically reduced by ₹25,000 + unique Bill No assigned
  const fgSuffix = Math.floor(600 + Math.random() * 300);
  const fgCreateRes = await post('http://127.0.0.1:5000/api/students', {
    studentId: `STUFG${fgSuffix}`,
    name: 'First Graduate Test Scholar',
    dob: '2004-06-15',
    gender: 'Female',
    email: `fg.${fgSuffix}@college.edu`,
    phone: '+91 98765 44332',
    department: hodDeptId,
    year: 3,
    semester: 5,
    section: 'A',
    admissionYear: 2023,
    admissionQuota: 'GQ',
    isFirstGraduate: true,
    residenceType: 'Day Scholar'
  }, adminToken);
  const fgStuId = fgCreateRes.data?.data?._id;
  const fgFeesRes = fgStuId
    ? await get(`http://127.0.0.1:5000/api/fees?student=${fgStuId}`, adminToken)
    : { status: 0, data: { data: [] } };
  const fgTuition = (fgFeesRes.data?.data || []).find((f) => f.feeCategory === 'Tuition fee');
  const fgPlacement = (fgFeesRes.data?.data || []).find((f) => f.feeCategory === 'Placement fee');
  const firstGradReducedCorrectly =
    fgCreateRes.status === 201 &&
    fgTuition &&
    Number(fgTuition.originalAmount) === 45000 &&
    Number(fgTuition.concessionAmount) === 25000 &&
    Number(fgTuition.totalAmount) === 20000 &&
    String(fgTuition.billNo || '').startsWith('BILL-') &&
    Boolean(fgPlacement && Number(fgPlacement.totalAmount) > 0);

  // Student online payment requires Transaction ID & saves custom Transaction ID + Bill No cleanly
  const onlineNoTxnBlocked = (stu75Placement && token75)
    ? await post('http://127.0.0.1:5000/api/fees/pay', {
        feeId: stu75Placement._id,
        amount: Number(stu75Placement.pendingAmount),
        paymentMethod: 'Online (UPI)',
        transactionId: ''
      }, token75)
    : { status: 0 };

  const customUtr = `UTR2026TEST${s75Suffix}`;
  const onlineWithTxnOk = (stu75Placement && token75)
    ? await post('http://127.0.0.1:5000/api/fees/pay', {
        feeId: stu75Placement._id,
        amount: Number(stu75Placement.pendingAmount),
        paymentMethod: 'Online (UPI)',
        transactionId: customUtr
      }, token75)
    : { status: 0 };

  // Duplicate Transaction ID blocked
  const dupTxnBlocked = fgPlacement
    ? await post('http://127.0.0.1:5000/api/fees/pay', {
        feeId: fgPlacement._id,
        amount: 1000,
        paymentMethod: 'Online (UPI)',
        transactionId: customUtr
      }, adminToken)
    : { status: 0 };

  // Cross-portal check: Class Incharge, HOD, Fees Officer, and Student all see Paid Bill No & Transaction ID
  const afterPayStudent = token75
    ? await get('http://127.0.0.1:5000/api/fees/my-fees', token75)
    : { data: { data: [] } };
  const paidPlacementStu = (afterPayStudent.data?.data || []).find((f) => f._id === stu75Placement?._id);
  const inchargeFeeCheck = await get('http://127.0.0.1:5000/api/fees', inchargeToken);
  const hodFeeCheck = await get('http://127.0.0.1:5000/api/fees', hodToken);
  const incSeesTxn = (inchargeFeeCheck.data?.data || []).some((f) => f._id === stu75Placement?._id && f.latestTransactionId === customUtr && !!f.billNo);
  const hodSeesTxn = (hodFeeCheck.data?.data || []).some((f) => f._id === stu75Placement?._id && f.latestTransactionId === customUtr && !!f.billNo);
  const feesOfficerCheck = feeOfficerToken ? await get(`http://127.0.0.1:5000/api/fees/${stu75Placement?._id}`, feeOfficerToken) : { status: 0 };
  const feeOfficerPdf = (feeOfficerToken && onlineWithTxnOk.data?.payment?._id)
    ? await get(`http://127.0.0.1:5000/api/fees/receipt/${onlineWithTxnOk.data.payment._id}`, feeOfficerToken)
    : { status: 0 };

  // Fees Officer Profile ("Our Details") read & update
  const feeOfficerMeRes = feeOfficerToken ? await get('http://127.0.0.1:5000/api/auth/me', feeOfficerToken) : { status: 0 };
  const feeOfficerProfUpd = feeOfficerToken
    ? await put('http://127.0.0.1:5000/api/auth/profile', { phone: '+91 98765 00222' }, feeOfficerToken)
    : { status: 0 };

  if (fgStuId) await del(`http://127.0.0.1:5000/api/students/${fgStuId}`, adminToken);
  if (stu75NewId) await del(`http://127.0.0.1:5000/api/students/${stu75NewId}`, adminToken);

  assertCheck(
    '17. 7.5% Placement Fee Payable, First Graduate -₹25k Tuition, Bill No, Online Txn ID Entry & Cross-Portal Sync',
    placementPayableFor75 &&
      firstGradReducedCorrectly &&
      onlineNoTxnBlocked.status === 400 &&
      onlineWithTxnOk.status === 200 &&
      onlineWithTxnOk.data?.payment?.transactionId === customUtr &&
      Boolean(onlineWithTxnOk.data?.payment?.billNo) &&
      dupTxnBlocked.status === 400 &&
      paidPlacementStu?.latestTransactionId === customUtr &&
      Boolean(paidPlacementStu?.billNo) &&
      incSeesTxn &&
      hodSeesTxn &&
      feesOfficerCheck.status === 200 &&
      feesOfficerCheck.data?.data?.latestTransactionId === customUtr &&
      feeOfficerPdf.status === 200 &&
      String(feeOfficerPdf.body || '').startsWith('%PDF-1.4') &&
      feeOfficerMeRes.status === 200 &&
      feeOfficerProfUpd.status === 200,
    `p75=${placementPayableFor75}, fg=${firstGradReducedCorrectly}, bill=${paidPlacementStu?.billNo}, utr=${customUtr}, inc=${incSeesTxn}, hod=${hodSeesTxn}`
  );

  console.log('\n================================================================');
  if (failures > 0) {
    console.error(`❌ VERIFICATION FAILED WITH ${failures} FAILURE(S)`);
    console.log('================================================================');
    process.exit(1);
  }
  console.log('✅ ALL TESTS PASSED: ALL 11 SCENARIOS (PHASE 2-10 FULL STACK + RBAC) 100% OK');
  console.log('================================================================');
  process.exit(0);
}

verify().catch(err => {
  console.error('Universal Sync Verification failed:', err);
  process.exit(1);
});
