const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

const User = require('../models/User');
const Department = require('../models/Department');
const Course = require('../models/Course');
const Subject = require('../models/Subject');
const Faculty = require('../models/Faculty');
const ClassIncharge = require('../models/ClassIncharge');
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const Mark = require('../models/Mark');
const Fee = require('../models/Fee');
const Payment = require('../models/Payment');
const LeaveRequest = require('../models/LeaveRequest');
const Timetable = require('../models/Timetable');
const Company = require('../models/Company');
const PlacementDrive = require('../models/PlacementDrive');
const Application = require('../models/Application');
const Notification = require('../models/Notification');
const AIPrediction = require('../models/AIPrediction');
const { COLLEGE_PERIODS } = require('../utils/collegeSchedule');
const { calculateNetFeeAmount, generateBillNo } = require('../utils/feeRules');

const runSeed = async () => {
  console.log('🔄 Seeding Smart College ERP database with realistic demo records...');

  // Clear existing collections
  await Promise.all([
    User.deleteMany({}),
    Department.deleteMany({}),
    Course.deleteMany({}),
    Subject.deleteMany({}),
    Faculty.deleteMany({}),
    ClassIncharge.deleteMany({}),
    Student.deleteMany({}),
    Attendance.deleteMany({}),
    Mark.deleteMany({}),
    Fee.deleteMany({}),
    Payment.deleteMany({}),
    LeaveRequest.deleteMany({}),
    Timetable.deleteMany({}),
    Company.deleteMany({}),
    PlacementDrive.deleteMany({}),
    Application.deleteMany({}),
    Notification.deleteMany({}),
    AIPrediction.deleteMany({})
  ]);

  // 1. Create Departments
  const departmentsData = [
    { code: 'CSE', name: 'Computer Science & Engineering', description: 'Department of Computer Science, Software Engineering & AI', totalIntake: 180, establishedYear: 2002 },
    { code: 'ECE', name: 'Electronics & Communication Engineering', description: 'Department of VLSI, Embedded Systems and Telecom', totalIntake: 120, establishedYear: 2004 },
    { code: 'IT', name: 'Information Technology', description: 'Department of Cloud Computing, Cybersecurity & Networking', totalIntake: 120, establishedYear: 2006 },
    { code: 'MECH', name: 'Mechanical Engineering', description: 'Department of Thermal, Robotics and Automated Manufacturing', totalIntake: 90, establishedYear: 2000 },
    { code: 'CIVIL', name: 'Civil Engineering', description: 'Department of Structural & Environmental Engineering', totalIntake: 60, establishedYear: 2000 }
  ];
  const departments = await Department.insertMany(departmentsData);
  const [cseDept, eceDept, itDept, mechDept, civilDept] = departments;

  // 2. Create Courses
  const coursesData = [
    { code: 'BTECH-CSE', name: 'B.Tech in Computer Science & Engineering', department: cseDept._id, degreeType: 'B.Tech', durationYears: 4, totalSemesters: 8 },
    { code: 'BTECH-ECE', name: 'B.Tech in Electronics & Communication', department: eceDept._id, degreeType: 'B.Tech', durationYears: 4, totalSemesters: 8 },
    { code: 'BTECH-IT', name: 'B.Tech in Information Technology', department: itDept._id, degreeType: 'B.Tech', durationYears: 4, totalSemesters: 8 },
    { code: 'BTECH-MECH', name: 'B.Tech in Mechanical Engineering', department: mechDept._id, degreeType: 'B.Tech', durationYears: 4, totalSemesters: 8 },
    { code: 'BTECH-CIVIL', name: 'B.Tech in Civil Engineering', department: civilDept._id, degreeType: 'B.Tech', durationYears: 4, totalSemesters: 8 }
  ];
  const courses = await Course.insertMany(coursesData);
  const [cseCourse, eceCourse, itCourse, mechCourse, civilCourse] = courses;

  // 3. Create Core Subjects
  const subjectsData = [
    // CSE Sem 5 & 6
    { code: 'CS501', name: 'Design and Analysis of Algorithms', department: cseDept._id, semester: 5, credits: 4, type: 'Theory' },
    { code: 'CS502', name: 'Database Management Systems', department: cseDept._id, semester: 5, credits: 4, type: 'Theory' },
    { code: 'CS503', name: 'Operating Systems', department: cseDept._id, semester: 5, credits: 3, type: 'Theory' },
    { code: 'CS504', name: 'Computer Networks', department: cseDept._id, semester: 5, credits: 3, type: 'Theory' },
    { code: 'CS505', name: 'Machine Learning & AI', department: cseDept._id, semester: 5, credits: 3, type: 'Theory' },
    { code: 'CS508', name: 'DBMS and Algorithms Laboratory', department: cseDept._id, semester: 5, credits: 2, type: 'Practical' },
    // ECE
    { code: 'EC501', name: 'Digital Signal Processing', department: eceDept._id, semester: 5, credits: 4, type: 'Theory' },
    { code: 'EC502', name: 'Microcontrollers & Embedded Systems', department: eceDept._id, semester: 5, credits: 4, type: 'Theory' },
    { code: 'EC508', name: 'Embedded Systems Laboratory', department: eceDept._id, semester: 5, credits: 2, type: 'Practical' },
    // IT
    { code: 'IT501', name: 'Cloud Computing Architecture', department: itDept._id, semester: 5, credits: 4, type: 'Theory' },
    { code: 'IT502', name: 'Information and Cyber Security', department: itDept._id, semester: 5, credits: 3, type: 'Theory' },
    // MECH
    { code: 'ME501', name: 'Applied Thermodynamics', department: mechDept._id, semester: 5, credits: 4, type: 'Theory' },
    { code: 'ME502', name: 'Robotics & Automation', department: mechDept._id, semester: 5, credits: 3, type: 'Theory' },
    // CIVIL
    { code: 'CE501', name: 'Structural Analysis II', department: civilDept._id, semester: 5, credits: 4, type: 'Theory' }
  ];
  const subjects = await Subject.insertMany(subjectsData);
  const [algoSub, dbmsSub, osSub, cnSub, mlSub, labSub] = subjects;

  // 4. Create Faculty Members (HODs hold BOTH a Faculty ID and a dedicated HOD Login ID)
  const facultyNames = [
    { id: 'FAC001', hodId: 'HOD001', hodEmail: 'hod@college.edu', name: 'Dr. Robert Vance', email: 'faculty@college.edu', phone: '+91 98765 43210', dept: cseDept._id, desig: 'Head of Department', qual: 'Ph.D in AI & Algorithms', exp: 16, dob: '1980-05-14' },
    { id: 'FAC002', name: 'Prof. Sarah Jenkins', email: 'sarah.jenkins@college.edu', phone: '+91 98765 43211', dept: cseDept._id, desig: 'Associate Professor', qual: 'Ph.D in Cloud & Distributed Systems', exp: 11, dob: '1988-08-22' },
    { id: 'FAC003', name: 'Dr. Arvind Sharma', email: 'arvind.sharma@college.edu', phone: '+91 98765 43212', dept: cseDept._id, desig: 'Professor', qual: 'Ph.D in Machine Learning', exp: 14, dob: '1983-11-10' },
    { id: 'FAC004', hodId: 'HOD002', hodEmail: 'hod.ece@college.edu', name: 'Prof. Emily Chen', email: 'emily.chen@college.edu', phone: '+91 98765 43213', dept: eceDept._id, desig: 'Head of Department', qual: 'Ph.D in VLSI Architecture', exp: 15, dob: '1982-03-30' },
    { id: 'FAC005', name: 'Dr. Michael Taylor', email: 'michael.taylor@college.edu', phone: '+91 98765 43214', dept: itDept._id, desig: 'Assistant Professor', qual: 'M.Tech, Ph.D (Cybersecurity)', exp: 8, dob: '1989-07-19' },
    { id: 'FAC006', name: 'Prof. David Rajesh', email: 'david.rajesh@college.edu', phone: '+91 98765 43215', dept: mechDept._id, desig: 'Professor', qual: 'Ph.D in Robotics', exp: 18, dob: '1978-12-05' },
    { id: 'FAC007', hodId: 'HOD003', hodEmail: 'hod.civil@college.edu', name: 'Dr. Priya Sundaram', email: 'priya.sundaram@college.edu', phone: '+91 98765 43216', dept: civilDept._id, desig: 'Head of Department', qual: 'Ph.D in Structural Engg', exp: 12, dob: '1985-09-15' }
  ];

  const facultyDocs = [];
  for (const f of facultyNames) {
    const isHodRole = f.desig === 'Head of Department';
    const fac = new Faculty({
      facultyId: f.id,
      ...(f.hodId ? { hodId: f.hodId } : {}),
      name: f.name,
      email: f.email,
      phone: f.phone,
      department: f.dept,
      designation: f.desig,
      qualification: f.qual,
      experienceYears: f.exp,
      isHOD: isHodRole,
      dob: new Date(f.dob),
      assignedSubjects: [algoSub._id, dbmsSub._id, mlSub._id]
    });
    await fac.save();

    // Create User account for faculty (Login 1: Faculty ID / faculty email)
    const user = await User.create({
      username: f.id.toLowerCase(),
      email: f.email,
      password: 'Faculty@123',
      name: f.name,
      role: 'faculty',
      department: f.dept,
      facultyProfile: fac._id
    });
    fac.user = user._id;
    await fac.save();

    // If faculty is also HOD, create second dedicated HOD login account (Login 2: HOD ID)
    if (isHodRole && f.hodId) {
      await User.create({
        username: f.hodId.toLowerCase(),
        email: f.hodEmail || `${f.hodId.toLowerCase()}@college.edu`,
        password: 'HOD@123',
        name: `${f.name} (HOD)`,
        role: 'hod',
        department: f.dept,
        facultyProfile: fac._id
      });
    }

    facultyDocs.push(fac);
  }

  // Update HOD reference for departments
  await Department.findByIdAndUpdate(cseDept._id, { hod: facultyDocs[0]._id });
  await Department.findByIdAndUpdate(eceDept._id, { hod: facultyDocs[3]._id });
  await Department.findByIdAndUpdate(civilDept._id, { hod: facultyDocs[6]._id });

  // 5b. Create Dedicated Class Incharge User (Prof. Sarah Jenkins - CSE Year 3 / Sem 5 / Sec A)
  if (facultyDocs[1]) {
    facultyDocs[1].isClassIncharge = true;
    facultyDocs[1].assignedClass = { year: 3, semester: 5, section: 'A' };
    await facultyDocs[1].save();
  }

  const inchargeUser = await User.create({
    username: 'incharge',
    email: 'incharge@college.edu',
    password: 'Incharge@123',
    name: 'Prof. Sarah Jenkins (Class Incharge - CSE 3rd Year A)',
    role: 'class_incharge',
    department: cseDept._id,
    assignedClass: {
      year: 3,
      semester: 5,
      section: 'A',
      department: cseDept._id
    },
    facultyProfile: facultyDocs[1] ? facultyDocs[1]._id : facultyDocs[0]._id
  });

  // 5c. Seed Class Incharge Profile records (Admin Class Incharge Management)
  await ClassIncharge.create({
    user: inchargeUser._id,
    faculty: facultyDocs[1] ? facultyDocs[1]._id : facultyDocs[0]._id,
    employeeId: 'FAC002',
    loginId: 'FAC002',
    name: 'Prof. Sarah Jenkins',
    email: 'incharge@college.edu',
    phone: '+91 98765 43211',
    department: cseDept._id,
    academicYear: '2025-2026',
    year: 3,
    semester: 5,
    className: 'III Year B.Tech CSE - Section A',
    section: 'A',
    accountStatus: 'Active'
  });

  // Secondary Class Incharge for CSE Section B (Dr. Arvind Sharma)
  const inc2User = await User.create({
    username: 'inc002',
    email: 'incharge.b@college.edu',
    password: 'Incharge@123',
    name: 'Dr. Arvind Sharma (Class Incharge - CSE B)',
    role: 'class_incharge',
    department: cseDept._id,
    assignedClass: {
      year: 3,
      semester: 5,
      section: 'B',
      academicYear: '2025-2026',
      className: 'III Year B.Tech CSE - Section B',
      department: cseDept._id
    },
    facultyProfile: facultyDocs[2] ? facultyDocs[2]._id : facultyDocs[0]._id
  });
  await ClassIncharge.create({
    user: inc2User._id,
    faculty: facultyDocs[2] ? facultyDocs[2]._id : facultyDocs[0]._id,
    employeeId: 'FAC003',
    loginId: 'INC002',
    name: 'Dr. Arvind Sharma',
    email: 'incharge.b@college.edu',
    phone: '+91 98765 43212',
    department: cseDept._id,
    academicYear: '2025-2026',
    year: 3,
    semester: 5,
    className: 'III Year B.Tech CSE - Section B',
    section: 'B',
    accountStatus: 'Active'
  });

  // 6. Create Admin & Placement Officer Users
  const adminUser = await User.create({
    username: 'admin',
    email: 'admin@college.edu',
    password: 'Admin@123',
    name: 'College Dean / Chief Administrator',
    role: 'admin'
  });

  const placementUser = await User.create({
    username: 'placement',
    email: 'placement@college.edu',
    password: 'Placement@123',
    name: 'Dr. Marcus Sterling (Head - Corporate Relations)',
    role: 'placement_officer'
  });

  const feeManagerUser = await User.create({
    username: 'fee001',
    email: 'fees@college.edu',
    password: 'Fees@123',
    name: 'Mr. Ramesh Kulkarni (Fees Management Officer)',
    role: 'fee_manager',
    designation: 'Chief Accounts & Fee Officer'
  });

  // 6. Create 55 Realistic Students (Distributed across CSE, ECE, IT, MECH, CIVIL)
  const indianNames = [
    { name: 'Aditya Sharma', gender: 'Male', email: 'student@college.edu', cgpa: 8.75, att: 89, skills: ['React', 'Node.js', 'Python', 'MongoDB', 'AWS'], arrears: 0, apt: 85, comm: 88, certs: 3, proj: 3 },
    { name: 'Ananya Iyer', gender: 'Female', email: 'ananya.iyer@college.edu', cgpa: 9.40, att: 96, skills: ['Python', 'PyTorch', 'TensorFlow', 'NLP', 'Docker'], arrears: 0, apt: 92, comm: 94, certs: 4, proj: 4 },
    { name: 'Rohan Deshmukh', gender: 'Male', email: 'rohan.d@college.edu', cgpa: 7.60, att: 82, skills: ['Java', 'Spring Boot', 'SQL', 'Git'], arrears: 0, apt: 74, comm: 78, certs: 2, proj: 2 },
    { name: 'Kavya Nair', gender: 'Female', email: 'kavya.nair@college.edu', cgpa: 8.90, att: 91, skills: ['JavaScript', 'TypeScript', 'Next.js', 'Tailwind', 'GraphQL'], arrears: 0, apt: 88, comm: 90, certs: 3, proj: 3 },
    { name: 'Vikram Malhotra', gender: 'Male', email: 'vikram.m@college.edu', cgpa: 6.45, att: 68, skills: ['C++', 'Python basics'], arrears: 2, apt: 58, comm: 64, certs: 0, proj: 1 }, // Low attendance test case
    { name: 'Sneha Patel', gender: 'Female', email: 'sneha.p@college.edu', cgpa: 8.15, att: 86, skills: ['Data Analysis', 'Tableau', 'SQL', 'Python'], arrears: 0, apt: 80, comm: 82, certs: 2, proj: 2 },
    { name: 'Rahul Sen', gender: 'Male', email: 'rahul.sen@college.edu', cgpa: 7.20, att: 72, skills: ['HTML', 'CSS', 'JavaScript', 'PHP'], arrears: 1, apt: 65, comm: 70, certs: 1, proj: 1 }, // Borderline test case
    { name: 'Meera Krishnan', gender: 'Female', email: 'meera.k@college.edu', cgpa: 9.10, att: 94, skills: ['Go', 'Kubernetes', 'Microservices', 'PostgreSQL'], arrears: 0, apt: 90, comm: 92, certs: 3, proj: 3 },
    { name: 'Siddharth Verma', gender: 'Male', email: 'sid.verma@college.edu', cgpa: 8.40, att: 88, skills: ['Flutter', 'Firebase', 'Dart', 'Android'], arrears: 0, apt: 82, comm: 84, certs: 2, proj: 3 },
    { name: 'Pooja Hegde', gender: 'Female', email: 'pooja.h@college.edu', cgpa: 7.85, att: 84, skills: ['Java', 'Selenium', 'Automation Testing', 'Jira'], arrears: 0, apt: 76, comm: 80, certs: 2, proj: 2 },
    { name: 'Karthik Raja', gender: 'Male', email: 'karthik.r@college.edu', cgpa: 6.90, att: 64, skills: ['Python', 'Django'], arrears: 2, apt: 60, comm: 66, certs: 1, proj: 1 }, // Low attendance
    { name: 'Divya Joshi', gender: 'Female', email: 'divya.j@college.edu', cgpa: 8.65, att: 90, skills: ['Cybersecurity', 'Ethical Hacking', 'Linux', 'Wireshark'], arrears: 0, apt: 86, comm: 85, certs: 3, proj: 2 },
    { name: 'Arjun Nambiar', gender: 'Male', email: 'arjun.n@college.edu', cgpa: 8.30, att: 87, skills: ['React Native', 'Node.js', 'Express', 'Redis'], arrears: 0, apt: 81, comm: 83, certs: 2, proj: 2 },
    { name: 'Nandini Gupta', gender: 'Female', email: 'nandini.g@college.edu', cgpa: 9.25, att: 95, skills: ['Big Data', 'Spark', 'Hadoop', 'Scala', 'AWS'], arrears: 0, apt: 94, comm: 91, certs: 4, proj: 4 },
    { name: 'Varun Reddy', gender: 'Male', email: 'varun.reddy@college.edu', cgpa: 7.45, att: 79, skills: ['Embedded C', 'Arduino', 'IoT', 'Python'], arrears: 0, apt: 72, comm: 75, certs: 1, proj: 2 }
  ];

  // Extend with 40 more dynamically generated realistic student records
  const firstNamesM = ['Aarav', 'Dev', 'Manish', 'Harish', 'Nikhil', 'Tanmay', 'Sameer', 'Ashwin', 'Yash', 'Abhinav', 'Kunal', 'Suresh', 'Deepak', 'Gautam', 'Kishan', 'Pranav', 'Ritesh', 'Sanjay', 'Tarun', 'Vishal'];
  const firstNamesF = ['Ishita', 'Tanvi', 'Shreya', 'Rhea', 'Anushka', 'Swati', 'Priya', 'Deepika', 'Akshara', 'Bhavna', 'Gargi', 'Harini', 'Janhavi', 'Lavanya', 'Manasi', 'Nikita', 'Pavithra', 'Rashmi', 'Sanjana', 'Tejaswini'];
  const lastNames = ['Kapoor', 'Chatterjee', 'Reddy', 'Patil', 'Bhat', 'Menon', 'Kulkarni', 'Jain', 'Saxena', 'Choudhury', 'Banerjee', 'Rao', 'Shetty', 'Pillai', 'Singhania', 'Gowda', 'Tripathi', 'Mahajan', 'Pandey', 'Mishra'];

  for (let i = 0; i < 40; i++) {
    const isMale = i % 2 === 0;
    const fName = isMale ? firstNamesM[i % firstNamesM.length] : firstNamesF[i % firstNamesF.length];
    const lName = lastNames[i % lastNames.length];
    const cgpa = parseFloat((6.2 + (Math.random() * 3.6)).toFixed(2));
    const att = Math.floor(62 + Math.random() * 36); // Mix from 62% to 98%
    const arrears = cgpa < 6.8 ? Math.floor(1 + Math.random() * 3) : 0;

    indianNames.push({
      name: `${fName} ${lName}`,
      gender: isMale ? 'Male' : 'Female',
      email: `${fName.toLowerCase()}.${lName.toLowerCase()}${i + 1}@college.edu`,
      cgpa,
      att,
      skills: ['Python', 'SQL', 'C++', 'Java', 'Git'].slice(0, Math.floor(2 + Math.random() * 3)),
      arrears,
      apt: Math.floor(55 + (cgpa / 10) * 40),
      comm: Math.floor(60 + Math.random() * 35),
      certs: Math.floor(1 + Math.random() * 3),
      proj: Math.floor(1 + Math.random() * 3)
    });
  }

  const createdStudents = [];
  const deptList = [cseDept, eceDept, itDept, mechDept, civilDept];
  const courseList = [cseCourse, eceCourse, itCourse, mechCourse, civilCourse];

  for (let i = 0; i < indianNames.length; i++) {
    const item = indianNames[i];
    const rollId = `STU2023${(i + 101).toString()}`;
    const deptIdx = i % deptList.length;
    const dept = deptList[deptIdx];
    const crs = courseList[deptIdx];

    const quotaType = (i === 0) ? 'GQ' : (i % 4 === 0) ? '7.5' : (i % 3 === 0) ? 'MQ' : 'GQ';
    const is75 = quotaType === '7.5';
    const isFirstGrad = !is75 && (i === 1 || i % 5 === 2);
    const isDayScholar = i % 2 === 0;
    const resType = isDayScholar ? 'Day Scholar' : 'Hosteller';

    const student = new Student({
      studentId: rollId,
      name: item.name,
      dob: new Date(2003, (i % 12), (i % 28) + 1),
      gender: item.gender,
      email: item.email,
      phone: `+91 9${Math.floor(100000000 + Math.random() * 900000000)}`,
      department: dept._id,
      course: crs._id,
      year: 3,
      semester: 5,
      section: i % 2 === 0 ? 'A' : 'B',
      admissionYear: 2023,
      admissionQuota: quotaType,
      isFeeExempted: is75,
      isFirstGraduate: isFirstGrad,
      residenceType: resType,
      busRouteNumber: isDayScholar ? ['Route 12 (North Express)', 'Route 05 (East Metro Hub)', 'Route 08 (South Ring Road)', 'Route 15 (Central Station)'][i % 4] : '',
      hostelRoomNumber: !isDayScholar ? ['Block A - Room 204', 'Block B - Room 312', 'Block C - Room 108', 'Block D - Room 405'][i % 4] : '',
      bloodGroup: ['A+', 'B+', 'O+', 'AB+', 'O-'][i % 5],
      address: {
        street: `${i + 12}, Tech Residency, Avenue ${((i % 10) + 1)}`,
        city: ['Bengaluru', 'Hyderabad', 'Chennai', 'Pune', 'Mumbai', 'Delhi'][i % 6],
        state: ['Karnataka', 'Telangana', 'Tamil Nadu', 'Maharashtra', 'Maharashtra', 'Delhi'][i % 6],
        pincode: `5600${((i % 90) + 10)}`,
        country: 'India'
      },
      parentDetails: {
        fatherName: `Mr. ${item.name.split(' ')[1]} Sr.`,
        motherName: `Mrs. Sunita ${item.name.split(' ')[1]}`,
        phone: `+91 9${Math.floor(200000000 + Math.random() * 800000000)}`,
        email: `parent.${item.name.split(' ')[0].toLowerCase()}@gmail.com`,
        occupation: ['Software Architect', 'Senior Engineer', 'Professor', 'Business Executive', 'Government Officer'][i % 5],
        annualIncome: 650000 + (i * 25000)
      },
      academicProfile: {
        cgpa: item.cgpa,
        overallAttendance: item.att,
        arrears: item.arrears,
        technicalSkills: item.skills,
        certificationsCount: item.certs,
        projectsCount: item.proj,
        internshipsCount: item.cgpa >= 8.5 ? 1 : 0,
        aptitudeScore: item.apt,
        communicationScore: item.comm,
        latestPerformanceCategory: item.cgpa >= 8.5 ? 'Excellent' : item.cgpa >= 7.5 ? 'Good' : item.cgpa >= 6.5 ? 'Average' : 'Needs Improvement',
        latestPlacementReadiness: item.cgpa >= 8.0 && item.arrears === 0 ? 'High readiness' : item.cgpa >= 7.0 ? 'Moderate readiness' : 'Needs preparation'
      },
      status: 'Active'
    });

    await student.save();

    // Create linked User account for student
    const user = await User.create({
      username: item.email === 'student@college.edu' ? 'student' : rollId.toLowerCase(),
      email: item.email,
      password: 'student@123',
      name: item.name,
      role: 'student',
      studentProfile: student._id
    });
    student.user = user._id;
    await student.save();

    createdStudents.push(student);
  }

  const primeStudent = createdStudents[0]; // Student with email student@college.edu

  // 7. Create 30 Days of Class Attendance Records
  console.log('📅 Generating attendance logs for subjects and students...');
  const baseDate = new Date();
  baseDate.setDate(baseDate.getDate() - 30);

  for (let d = 0; d < 30; d++) {
    const curDate = new Date(baseDate);
    curDate.setDate(curDate.getDate() + d);
    if (curDate.getDay() === 0) continue; // Skip Sundays

    // Generate CSE 5th Sem Section A attendance across 9:30 AM - 4:45 PM periods for CS501, CS502, CS505
    const collegePeriodSlots = [
      COLLEGE_PERIODS[0],
      COLLEGE_PERIODS[1],
      COLLEGE_PERIODS[4]
    ];
    const sessionSubs = [algoSub, dbmsSub, mlSub];
    for (let subIdx = 0; subIdx < sessionSubs.length; subIdx++) {
      const sub = sessionSubs[subIdx];
      const periodMeta = collegePeriodSlots[subIdx] || collegePeriodSlots[0];
      const records = createdStudents.filter(s => s.semester === 5 && s.section === 'A').map(s => {
        const studentAttTarget = s.academicProfile.overallAttendance;
        const isPresent = (Math.random() * 100) <= studentAttTarget;
        return {
          student: s._id,
          status: isPresent ? (Math.random() > 0.9 ? 'Late' : 'Present') : 'Absent',
          remarks: isPresent ? '' : 'Medical / Absent'
        };
      });

      const attRecord = new Attendance({
        department: cseDept._id,
        course: cseCourse._id,
        semester: 5,
        section: 'A',
        subject: sub._id,
        faculty: facultyDocs[subIdx % facultyDocs.length]._id,
        date: curDate,
        periodNumber: periodMeta.periodNumber,
        timeSlot: periodMeta.timeSlot,
        topicCovered: `Unit ${((d % 5) + 1)}: Core Principles and Applications of ${sub.name}`,
        records
      });
      await attRecord.save();
    }
  }

  // 8. Create Internal Marks & Exam Records
  console.log('📝 Generating marks for internal assessments and assignments...');
  const examTypes = ['Internal Assessment 1', 'Internal Assessment 2', 'Assignment', 'Model Exam'];
  for (const stud of createdStudents.slice(0, 25)) {
    for (const sub of [algoSub, dbmsSub, osSub, cnSub, mlSub]) {
      for (const exam of examTypes) {
        const maxMarks = exam.includes('Assignment') ? 25 : 50;
        const baseline = (stud.academicProfile.cgpa / 10) * maxMarks;
        const variance = (Math.random() * 6) - 3;
        const marksObtained = Math.min(maxMarks, Math.max(12, Math.round(baseline + variance)));

        await Mark.create({
          student: stud._id,
          subject: sub._id,
          semester: 5,
          examType: exam,
          maxMarks,
          marksObtained,
          evaluatedBy: facultyDocs[0]._id,
          remarks: marksObtained >= (maxMarks * 0.8) ? 'Outstanding conceptual clarity' : 'Good work'
        });
      }
    }
  }

  // 9. Create Fee Invoices & Payment Records
  console.log('💳 Generating fee invoices and receipts for Day Scholars & Hostellers...');
  for (let i = 0; i < createdStudents.length; i++) {
    const s = createdStudents[i];
    const is75 = s.admissionQuota === '7.5' || s.isFeeExempted;
    const isMQ = s.admissionQuota === 'MQ';
    const isDayScholar = s.residenceType === 'Day Scholar';

    // Tailor the 4 exact fees according to student's residence type
    const studentFeeTemplates = [
      // 1. Tuition Fee (Common)
      { cat: 'Tuition fee', title: 'Semester 5 Tuition & Academic Fee', amount: 45000, mqAmount: 85000, dueDays: 45 },
      // 2. Bus Fee for Day Scholar OR Hostel Fee for Hosteller
      isDayScholar
        ? { cat: 'Bus fee', title: 'Annual Campus Bus & Transportation Fee', amount: 18000, mqAmount: 22000, dueDays: 60 }
        : { cat: 'Hostel fee', title: 'Campus Residence Accommodation & Dining Mess Fee', amount: 42000, mqAmount: 48000, dueDays: 30 },
      // 3. Placement Fee (Common)
      { cat: 'Placement fee', title: 'Placement Training, Soft Skills & Career Development Fee', amount: 6000, mqAmount: 8000, dueDays: 40 },
      // 4. Semester Exam Fee (Common)
      { cat: 'Semester exam fee', title: 'End-Semester University Examination Fee', amount: 3500, mqAmount: 3500, dueDays: 20 }
    ];

    for (let fIdx = 0; fIdx < studentFeeTemplates.length; fIdx++) {
      const template = studentFeeTemplates[fIdx];
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + (fIdx === 3 ? -5 : template.dueDays)); // Semester exam fee overdue for demo

      const rawBaseAmount = isMQ ? template.mqAmount : template.amount;
      const feeCalc = calculateNetFeeAmount({
        baseAmount: rawBaseAmount,
        feeCategory: template.cat,
        student: s
      });
      const baseAmount = feeCalc.finalAmount;

      // Demo variety: 7.5 scholars pay Placement Fee only; First Graduates pay net Tuition (-25,000)
      let paid = 0;
      if (feeCalc.isWaived) {
        paid = 0; // Sponsored by 7.5% scheme
      } else if (template.cat === 'Placement fee' && is75) {
        paid = (i % 8 === 0) ? baseAmount : 0; // Half settled, half pending for 7.5 placement fee demo
      } else if (i % 3 === 0) {
        paid = baseAmount; // Paid in full
      } else if (i % 3 === 1 && fIdx === 0) {
        paid = Math.min(baseAmount, 10000); // Partial payment on tuition
      } else {
        paid = 0; // Pending / overdue
      }

      const pending = feeCalc.isWaived ? 0 : Math.max(0, baseAmount - paid);

      const billNo = generateBillNo(1000 + i * 10 + fIdx + 1);
      const txId = `TXN-${s.studentId}-${fIdx}-${2026}`;
      const recNo = `REC-2026-${100000 + i * 10 + fIdx}`;
      const payDate = new Date(Date.now() - 1000 * 60 * 60 * 24 * (i + 2));

      const fee = new Fee({
        billNo,
        student: s._id,
        registerNumber: s.studentId,
        department: s.department,
        year: s.year || 3,
        feeCategory: template.cat,
        title: template.title,
        academicYear: '2025-2026',
        semester: s.semester,
        originalAmount: feeCalc.originalAmount,
        concessionAmount: feeCalc.concessionAmount,
        concessionLabel: feeCalc.concessionLabel,
        totalAmount: baseAmount,
        paidAmount: paid,
        pendingAmount: pending,
        status: feeCalc.isWaived ? 'Paid' : (pending === 0 ? 'Paid' : paid > 0 ? 'Partially Paid' : (dueDate < new Date() ? 'Overdue' : 'Pending')),
        isWaived: feeCalc.isWaived,
        waiverReason: feeCalc.waiverReason,
        dueDate,
        paymentHistory: paid > 0 ? [{
          billNo,
          receiptNo: recNo,
          transactionId: txId,
          amount: paid,
          paymentMethod: i % 2 === 0 ? 'Online (UPI)' : 'Credit/Debit Card',
          paymentDate: payDate,
          notes: 'Successful online payment gateway settlement.'
        }] : [],
        remarks: feeCalc.isWaived
          ? `100% Govt Waiver applied under 7.5% Reservation Scheme for ${s.residenceType} (Placement Fee payable separately).`
          : feeCalc.concessionLabel
          ? `${feeCalc.concessionLabel} applied for ${s.residenceType}.`
          : is75 && template.cat === 'Placement fee'
          ? 'Placement Fee payable by 7.5% Government Reservation student.'
          : `${s.residenceType} standard fee allocation.`
      });
      await fee.save();

      // If paid, create payment transaction
      if (paid > 0) {
        await Payment.create({
          student: s._id,
          fee: fee._id,
          amount: paid,
          paymentDate: payDate,
          paymentMethod: i % 2 === 0 ? 'Online (UPI)' : 'Credit/Debit Card',
          transactionId: txId,
          receiptNo: recNo,
          billNo,
          status: 'Success',
          notes: 'Successful online payment gateway settlement.'
        });
      }
    }
  }

  // 10. Create Weekly Timetables (Monday to Saturday)
  console.log('📅 Setting up complete weekly timetable matrices...');
  const timeSlots = COLLEGE_PERIODS.map((p) => ({
    periodNumber: p.periodNumber,
    startTime: p.startTime,
    endTime: p.endTime
  }));

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  for (const day of daysOfWeek) {
    const slots = [
      { ...timeSlots[0], subject: algoSub._id, faculty: facultyDocs[0]._id, classroom: 'LH-301 (Auditorium)', type: 'Lecture' },
      { ...timeSlots[1], subject: dbmsSub._id, faculty: facultyDocs[1]._id, classroom: 'LH-301', type: 'Lecture' },
      { ...timeSlots[2], subject: osSub._id, faculty: facultyDocs[2]._id, classroom: 'LH-302', type: 'Lecture' },
      { ...timeSlots[3], subject: cnSub._id, faculty: facultyDocs[0]._id, classroom: 'LH-301', type: 'Lecture' },
      { ...timeSlots[4], subject: mlSub._id, faculty: facultyDocs[2]._id, classroom: 'AI-Lab 2', type: day === 'Tuesday' || day === 'Thursday' ? 'Lab' : 'Lecture' },
      { ...timeSlots[5], subject: labSub._id, faculty: facultyDocs[1]._id, classroom: 'Computing Center 1', type: 'Lab' },
      { ...timeSlots[6], subject: algoSub._id, faculty: facultyDocs[0]._id, classroom: 'Tutorial Room 104', type: 'Tutorial' }
    ];

    await Timetable.create({
      department: cseDept._id,
      course: cseCourse._id,
      semester: 5,
      section: 'A',
      day,
      academicYear: '2025-2026',
      slots
    });

    // Also Section B
    await Timetable.create({
      department: cseDept._id,
      course: cseCourse._id,
      semester: 5,
      section: 'B',
      day,
      academicYear: '2025-2026',
      slots
    });
  }

  // 11. Create Top Recruiting Companies
  console.log('🏢 Adding top corporate recruiters & companies...');
  const companiesData = [
    {
      name: 'Google India',
      industry: 'Software & SaaS',
      location: 'Bengaluru / Hyderabad',
      tier: 'Tier 1 (Dream)',
      description: 'Global technology leader specializing in search, cloud, AI, and operating systems.',
      website: 'https://careers.google.com'
    },
    {
      name: 'Microsoft Corporation',
      industry: 'Software & SaaS',
      location: 'Bengaluru / Hyderabad / Noida',
      tier: 'Tier 1 (Dream)',
      description: 'Pioneer in enterprise software, Azure cloud, Windows, and generative AI platforms.',
      website: 'https://careers.microsoft.com'
    },
    {
      name: 'Amazon Web Services',
      industry: 'Software & SaaS',
      location: 'Bengaluru / Chennai / Pune',
      tier: 'Tier 1 (Dream)',
      description: 'World leading cloud infrastructure and e-commerce technology powerhouse.',
      website: 'https://amazon.jobs'
    },
    {
      name: 'Zoho Corporation',
      industry: 'Software & SaaS',
      location: 'Chennai / Tenkasi / Remote',
      tier: 'Tier 2 (Super Dream)',
      description: 'Premier cloud software suite with over 100M+ users globally.',
      website: 'https://zoho.com/careers'
    },
    {
      name: 'Tata Consultancy Services (TCS Digital)',
      industry: 'Information Technology',
      location: 'Pan India (Mumbai / Pune / Chennai)',
      tier: 'Tier 3 (Mass/Core)',
      description: 'Leading global IT consulting and digital transformation services organization.',
      website: 'https://tcs.com/careers'
    },
    {
      name: 'Infosys (Specialist Programmer)',
      industry: 'Information Technology',
      location: 'Bengaluru / Mysuru / Pune',
      tier: 'Tier 3 (Mass/Core)',
      description: 'Next-generation digital services and consulting leader.',
      website: 'https://infosys.com/careers'
    }
  ];
  const companies = await Company.insertMany(companiesData);

  // 12. Create Placement Drives
  console.log('🚀 Setting up active campus recruitment drives and applications...');
  const drivesData = [
    {
      company: companies[0]._id, // Google
      title: 'Google Software Engineering Campus Drive 2026',
      jobRole: 'Associate Software Engineer (L3)',
      jobDescription: 'Design, test, deploy, and maintain software solutions for Google Cloud and Core AI Infrastructure.',
      salaryPackage: 24.5, // 24.5 LPA
      jobLocation: 'Bengaluru / Hyderabad',
      eligibilityCriteria: {
        minCgpa: 8.5,
        maxArrears: 0,
        minAttendance: 75,
        allowedDepartments: [cseDept._id, itDept._id, eceDept._id],
        passingOutYear: 2026
      },
      driveDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 14), // 14 days from now
      applicationDeadline: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7),
      venue: 'Main Auditorium & Virtual Coding Round',
      status: 'Upcoming'
    },
    {
      company: companies[1]._id, // Microsoft
      title: 'Microsoft Graduate Engineering Onboarding',
      jobRole: 'Software Engineer - Azure Core',
      jobDescription: 'Build scalable backend systems, telemetry pipelines, and cloud native microservices.',
      salaryPackage: 21.0,
      jobLocation: 'Hyderabad / Bengaluru',
      eligibilityCriteria: {
        minCgpa: 8.0,
        maxArrears: 0,
        minAttendance: 75,
        allowedDepartments: [cseDept._id, itDept._id, eceDept._id],
        passingOutYear: 2026
      },
      driveDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 21),
      applicationDeadline: new Date(Date.now() + 1000 * 60 * 60 * 24 * 12),
      status: 'Upcoming'
    },
    {
      company: companies[3]._id, // Zoho
      title: 'Zoho Software Developer Campus Hiring',
      jobRole: 'Product Developer',
      jobDescription: 'Develop robust full-stack applications with C, Java, and modern web frameworks.',
      salaryPackage: 8.5,
      jobLocation: 'Chennai / Tenkasi',
      eligibilityCriteria: {
        minCgpa: 7.0,
        maxArrears: 1,
        minAttendance: 70,
        allowedDepartments: [cseDept._id, itDept._id, eceDept._id, mechDept._id, civilDept._id],
        passingOutYear: 2026
      },
      driveDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 5),
      applicationDeadline: new Date(Date.now() + 1000 * 60 * 60 * 24 * 2),
      status: 'Ongoing'
    },
    {
      company: companies[4]._id, // TCS
      title: 'TCS Digital & Innovator Hiring Drive',
      jobRole: 'Digital Technology Specialist',
      jobDescription: 'Deliver enterprise AI, IoT, Cloud, and full-stack solutions for global clients.',
      salaryPackage: 7.2,
      jobLocation: 'Pan India',
      eligibilityCriteria: {
        minCgpa: 6.5,
        maxArrears: 1,
        minAttendance: 65,
        allowedDepartments: [cseDept._id, itDept._id, eceDept._id, mechDept._id, civilDept._id],
        passingOutYear: 2026
      },
      driveDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 10),
      applicationDeadline: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7),
      status: 'Ongoing'
    },
    {
      company: companies[2]._id, // Amazon Web Services
      title: 'AWS Cloud & Systems Engineering Drive 2026',
      jobRole: 'Cloud Support & SDE Associate',
      jobDescription: 'Build resilient distributed cloud infrastructure, serverless architectures, and AWS core services.',
      salaryPackage: 19.5,
      jobLocation: 'Bengaluru / Chennai / Pune',
      eligibilityCriteria: {
        minCgpa: 7.5,
        maxArrears: 0,
        minAttendance: 75,
        allowedDepartments: [cseDept._id, itDept._id, eceDept._id],
        passingOutYear: 2026
      },
      driveDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 18),
      applicationDeadline: new Date(Date.now() + 1000 * 60 * 60 * 24 * 11),
      venue: 'Cloud Innovation Block & Virtual OA',
      status: 'Upcoming'
    },
    {
      company: companies[5]._id, // Infosys
      title: 'Infosys Specialist Programmer & DSE Hiring 2026',
      jobRole: 'Specialist Programmer',
      jobDescription: 'Architect enterprise digital platforms, AI automation workflows, and microservices at scale.',
      salaryPackage: 9.5,
      jobLocation: 'Bengaluru / Mysuru / Pune',
      eligibilityCriteria: {
        minCgpa: 6.5,
        maxArrears: 2,
        minAttendance: 65,
        allowedDepartments: [cseDept._id, itDept._id, eceDept._id, mechDept._id, civilDept._id],
        passingOutYear: 2026
      },
      driveDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 24),
      applicationDeadline: new Date(Date.now() + 1000 * 60 * 60 * 24 * 16),
      venue: 'Placement Cell Seminar Hall',
      status: 'Upcoming'
    }
  ];
  const drives = await PlacementDrive.insertMany(drivesData);

  // 13. Create Student Applications
  for (let i = 0; i < 20; i++) {
    const s = createdStudents[i];
    // Apply for Zoho
    await Application.create({
      drive: drives[2]._id,
      student: s._id,
      status: i < 5 ? 'Selected' : i < 10 ? 'Technical Interview' : 'Applied',
      currentRound: i < 5 ? 'HR Final' : 'Technical Round 2',
      offeredPackage: i < 5 ? 8.5 : undefined,
      interviewFeedback: i < 5 ? 'Strong problem-solving and coding ability demonstrated.' : 'Awaiting results.'
    });

    // If eligible, apply for Google
    if (s.academicProfile.cgpa >= 8.5) {
      await Application.create({
        drive: drives[0]._id,
        student: s._id,
        status: i === 1 ? 'Selected' : 'Shortlisted',
        currentRound: i === 1 ? 'Offer Released' : 'Online Assessment Completed',
        offeredPackage: i === 1 ? 24.5 : undefined,
        interviewFeedback: i === 1 ? 'Top 1% candidate in algorithmic round!' : ''
      });
    }
  }

  // 14. Create College Announcements & Notifications
  console.log('📢 Creating announcements and broadcast notifications...');
  const notificationsData = [
    {
      title: '🎓 Smart College ERP 2.0 Released with Integrated AI',
      message: 'Welcome to the upgraded Smart College ERP. All students and faculty can now access AI performance predictors, automated attendance alerts, and personalized 24/7 AI chatbot assistants.',
      category: 'general',
      targetRole: 'all',
      priority: 'High'
    },
    {
      title: '🚀 Google & Microsoft Campus Placement Drives Announced',
      message: 'Registrations are now open for Google (24.5 LPA) and Microsoft (21 LPA) campus recruitment drives. Eligible 3rd and 4th-year students should apply via the Placements module before the deadline.',
      category: 'placement',
      targetRole: 'student',
      priority: 'High'
    },
    {
      title: '📝 End-Semester Model Examination Schedule',
      message: 'Model examinations for Semester 5 will commence from the 10th of next month. Timetable matrices and hall ticket allocations have been updated.',
      category: 'exam',
      targetRole: 'all',
      priority: 'Normal'
    },
    {
      title: '💳 Semester 5 Tuition Fee Due Notice',
      message: 'Students with outstanding tuition and laboratory fee balances are requested to clear dues by the end of this month to ensure uninterrupted examination hall ticket generation.',
      category: 'fee',
      targetRole: 'student',
      priority: 'Normal',
      status: 'Active'
    },
    {
      title: '🏛️ Revised College Bell Schedule (9:30 AM - 4:45 PM)',
      message: 'Updated daily timetable timings across all departments: Morning 4 Periods (09:30 AM - 01:00 PM with 15 min break), Lunch Break (01:00 PM - 01:45 PM, 45 min), Evening 3 Periods (01:45 PM - 04:45 PM with 15 min break).',
      category: 'general',
      targetRole: 'all',
      priority: 'High',
      status: 'Active'
    },
    {
      title: '🔒 Earlier Orientation Circular (Closed Archive)',
      message: 'Department induction & bridge course registration window has concluded and this circular is now closed.',
      category: 'general',
      targetRole: 'all',
      priority: 'Normal',
      status: 'Closed'
    }
  ];
  await Notification.insertMany(notificationsData);

  // 15. Create Student Leave Requests for Class Incharge Class (CSE Year 3 Sem 5 Sec A)
  const cseSecAStudents = createdStudents.filter(
    (st) => st.department.toString() === cseDept._id.toString() && st.section === 'A'
  );
  if (cseSecAStudents.length > 0) {
    const leaveTypes = ['Medical', 'Academic / OD', 'Family', 'Personal'];
    const leaveStatuses = ['Pending', 'Pending', 'Approved', 'Rejected'];
    const sampleReasons = [
      'Suffering from seasonal viral fever; doctor advised 2 days rest.',
      'Participating in National Inter-College Hackathon Finals.',
      'Attending sister wedding ceremony in hometown.',
      'Passport biometric appointment at Regional Passport Kendra.'
    ];
    for (let idx = 0; idx < Math.min(4, cseSecAStudents.length); idx++) {
      const stu = cseSecAStudents[idx];
      const stDate = new Date(Date.now() + (idx - 1) * 86400000);
      const enDate = new Date(stDate.getTime() + 86400000);
      await LeaveRequest.create({
        student: stu._id,
        user: stu.user,
        department: cseDept._id,
        year: 3,
        semester: 5,
        section: 'A',
        leaveType: leaveTypes[idx % leaveTypes.length],
        startDate: stDate,
        endDate: enDate,
        totalDays: 2,
        reason: sampleReasons[idx],
        status: leaveStatuses[idx],
        ...(leaveStatuses[idx] !== 'Pending'
          ? {
              reviewedBy: inchargeUser._id,
              reviewedByName: 'Prof. Sarah Jenkins',
              reviewedAt: new Date(),
              reviewRemarks: leaveStatuses[idx] === 'Approved' ? 'Approved with attendance OD credit.' : 'Please meet class advisor prior to absence during internal exams.'
            }
          : {})
      });
    }
  }

  console.log('🎉 Database Seeding Completed Successfully!');
  console.log('----------------------------------------------------');
  console.log('🔑 DEMO LOGIN CREDENTIALS:');
  console.log('👑 Admin:             admin@college.edu       / Admin@123');
  console.log('👨‍🏫 Faculty:           faculty@college.edu     / Faculty@123');
  console.log('🎓 Student:           student@college.edu     / Student@123');
  console.log('💼 Placement Officer: placement@college.edu   / Placement@123');
  console.log('----------------------------------------------------');
};

module.exports = { runSeed };
