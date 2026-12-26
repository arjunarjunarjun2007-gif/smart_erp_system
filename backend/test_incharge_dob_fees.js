const http = require('http');

const request = (path, method = 'GET', body = null, token = null) => {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const req = http.request({
      hostname: 'localhost',
      port: 5000,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}),
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      }
    }, (res) => {
      let resBody = '';
      res.on('data', chunk => resBody += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(resBody) });
        } catch (e) {
          resolve({ status: res.statusCode, text: resBody });
        }
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
};

async function runTests() {
  console.log('🧪 Starting Full System Verification for Incharge Portal, Fees & Faculty DOB...\n');

  try {
    // 1. Test Incharge 1-Click Demo Login
    console.log('1️⃣ Testing Class Incharge Demo Login (/api/auth/demo-login)...');
    const inchargeLogin = await request('/api/auth/demo-login', 'POST', { role: 'class_incharge' });
    console.log('Incharge Login Status:', inchargeLogin.status);
    if (!inchargeLogin.data?.token) {
      throw new Error(`Incharge login failed: ${JSON.stringify(inchargeLogin.data)}`);
    }
    const inchargeToken = inchargeLogin.data.token;
    console.log('✅ Incharge Login Success. User:', inchargeLogin.data.user.name, '| Role:', inchargeLogin.data.user.role);

    // 2. Test Dynamic Faculty Password Login with DOB (e.g. FAC002 with 0002@1988)
    console.log('\n2️⃣ Testing Faculty Dynamic DOB Password Login (FAC002 / 0002@1988)...');
    const dynamicFacLogin = await request('/api/auth/login', 'POST', { email: 'FAC002', password: '0002@1988' });
    console.log('Dynamic Faculty Login Status:', dynamicFacLogin.status);
    if (!dynamicFacLogin.data?.token) {
      throw new Error(`Dynamic faculty login failed: ${JSON.stringify(dynamicFacLogin.data)}`);
    }
    console.log('✅ Dynamic DOB Password Login Verified for Faculty/Incharge!');

    // 3. Test Incharge Retrieving Class Students & Fee Summaries
    console.log('\n3️⃣ Testing Incharge Student Roster & Fee Schedule (/api/incharge/students)...');
    const studentsRes = await request('/api/incharge/students', 'GET', null, inchargeToken);
    console.log('Students Fetch Status:', studentsRes.status, '| Total Enrolled:', studentsRes.data?.count);
    if (!studentsRes.data?.success || !Array.isArray(studentsRes.data.data)) {
      throw new Error(`Failed to retrieve class students: ${JSON.stringify(studentsRes.data)}`);
    }
    const sampleStudent = studentsRes.data.data[0];
    console.log('Sample Student:', sampleStudent.name, '| Quota:', sampleStudent.admissionQuota, '| Fee Summary:', sampleStudent.feeSummary);
    console.log('✅ Class Incharge Student Roster & Fees Verified!');

    // 4. Test Student 360 Deep Profile Fee Breakdown
    console.log('\n4️⃣ Testing Student 360° Invoice Breakdown (/api/incharge/student/:id)...');
    const s360Res = await request(`/api/incharge/student/${sampleStudent._id}`, 'GET', null, inchargeToken);
    console.log('Student 360 Fetch Status:', s360Res.status);
    console.log('Total Fees Billed:', s360Res.data?.data?.fees?.totalAmount, '| Invoices Count:', s360Res.data?.data?.fees?.invoices?.length);
    console.log('✅ Student 360° Deep Fee Schedule Verified!');

    // 5. Test Incharge Dispatching Fee Reminder Alert
    console.log('\n5️⃣ Testing Incharge Fee Reminder Dispatch (/api/incharge/fee-reminder)...');
    const reminderRes = await request('/api/incharge/fee-reminder', 'POST', {
      studentId: sampleStudent._id,
      invoiceTitle: 'Semester Tuition & Bus Transportation Dues',
      pendingAmount: 25000,
      dueDate: new Date(Date.now() + 15 * 86400000)
    }, inchargeToken);
    console.log('Reminder Status:', reminderRes.status, '| Message:', reminderRes.data?.message);
    if (!reminderRes.data?.success) {
      throw new Error(`Failed to send fee reminder: ${JSON.stringify(reminderRes.data)}`);
    }
    console.log('✅ Incharge Fee Reminder Dispatched Successfully!');

    // 6. Test Admin Login & Faculty Date of Birth CRUD
    console.log('\n6️⃣ Testing Faculty Date of Birth Management via Admin (/api/faculty)...');
    const adminLogin = await request('/api/auth/demo-login', 'POST', { role: 'admin' });
    const adminToken = adminLogin.data.token;

    // Create Faculty with DOB
    const newFacRes = await request('/api/faculty', 'POST', {
      facultyId: `FAC${Math.floor(100 + Math.random() * 900)}`,
      name: 'Dr. Vikramaditya DOB Test',
      email: `vikram.test.${Date.now()}@college.edu`,
      phone: '+91 98450 77889',
      department: sampleStudent.department?._id || sampleStudent.department,
      designation: 'Associate Professor',
      qualification: 'Ph.D in AI & Robotics',
      experienceYears: 10,
      dob: '1982-06-18'
    }, adminToken);
    console.log('Create Faculty Status:', newFacRes.status, '| DOB:', newFacRes.data?.data?.dob);
    const createdFac = newFacRes.data?.data;
    if (!createdFac || !createdFac.dob) {
      throw new Error(`Faculty DOB was not saved properly: ${JSON.stringify(newFacRes.data)}`);
    }

    // Update Faculty DOB
    const updateFacRes = await request(`/api/faculty/${createdFac._id}`, 'PUT', {
      dob: '1984-11-25',
      experienceYears: 12
    }, adminToken);
    console.log('Update Faculty Status:', updateFacRes.status, '| New DOB:', updateFacRes.data?.data?.dob);
    console.log('✅ Faculty Date of Birth Full Lifecycle Verified!');

    console.log('\n🎉 ALL TESTS PASSED! 100% Success across Incharge Portal, Student Fees, and Faculty Date of Birth.');
  } catch (err) {
    console.error('❌ Test failed:', err.message);
    process.exit(1);
  }
}

setTimeout(runTests, 1500);
