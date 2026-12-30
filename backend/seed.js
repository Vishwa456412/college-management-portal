const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Department = require('./models/Department');
const Student = require('./models/Student');
const Faculty = require('./models/Faculty');
const Attendance = require('./models/Attendance');
const Fee = require('./models/Fee');
const ExamResult = require('./models/ExamResult');
const Timetable = require('./models/Timetable');
const ensureAdmin = require('./utils/ensureAdmin');

dotenv.config();

const seed = async () => {
  await connectDB();

  const adminResult = await ensureAdmin({
    email: process.env.ADMIN_EMAIL || 'admin@college.edu',
    password: process.env.ADMIN_PASSWORD || 'Admin@123',
    name: process.env.ADMIN_NAME || 'System Admin'
  });

  if (adminResult.status === 'created') {
    console.log(`Admin created: ${adminResult.email}`);
  } else if (adminResult.status === 'password-synced') {
    console.log(`Admin password synchronized with ADMIN_PASSWORD: ${adminResult.email}`);
  } else if (adminResult.status === 'updated') {
    console.log(`Admin account updated: ${adminResult.email}`);
  } else if (adminResult.status === 'unchanged') {
    console.log(`Admin already up to date: ${adminResult.email}`);
  } else {
    console.log(`Admin bootstrap skipped: ${adminResult.reason}`);
  }

  const deptCount = await Department.countDocuments();
  if (deptCount === 0) {
    const departments = await Department.insertMany([
      { name: 'Computer Science', code: 'CSE', headOfDepartment: 'Dr. Alan Turing', description: 'Computing, software, and AI studies.', status: 'Active' },
      { name: 'Business Administration', code: 'BBA', headOfDepartment: 'Dr. Peter Drucker', description: 'Business, management, and entrepreneurship.', status: 'Active' },
      { name: 'Mechanical Engineering', code: 'ME', headOfDepartment: 'Dr. James Watt', description: 'Mechanics, design, and manufacturing.', status: 'Active' },
      { name: 'Electrical Engineering', code: 'EEE', headOfDepartment: 'Dr. Nikola Tesla', description: 'Power systems, electronics, and circuits.', status: 'Active' }
    ]);

    const [cse, bba, me, eee] = departments;

    const students = await Student.insertMany([
      { studentId: 'STU-1001', firstName: 'Ava', lastName: 'Johnson', email: 'ava.johnson@college.edu', phone: '555-0101', gender: 'Female', dateOfBirth: '2004-03-12', department: cse._id, course: 'B.Sc Computer Science', year: 2, semester: 4, address: '12 Maple Street', status: 'Active' },
      { studentId: 'STU-1002', firstName: 'Liam', lastName: 'Smith', email: 'liam.smith@college.edu', phone: '555-0102', gender: 'Male', dateOfBirth: '2003-11-05', department: cse._id, course: 'B.Sc Computer Science', year: 3, semester: 6, address: '44 Oak Avenue', status: 'Active' },
      { studentId: 'STU-1003', firstName: 'Sophia', lastName: 'Brown', email: 'sophia.brown@college.edu', phone: '555-0103', gender: 'Female', dateOfBirth: '2004-07-21', department: bba._id, course: 'BBA', year: 2, semester: 4, address: '78 Pine Road', status: 'Active' },
      { studentId: 'STU-1004', firstName: 'Noah', lastName: 'Davis', email: 'noah.davis@college.edu', phone: '555-0104', gender: 'Male', dateOfBirth: '2002-09-14', department: me._id, course: 'B.Eng Mechanical', year: 4, semester: 8, address: '9 Cedar Lane', status: 'Active' },
      { studentId: 'STU-1005', firstName: 'Mia', lastName: 'Wilson', email: 'mia.wilson@college.edu', phone: '555-0105', gender: 'Female', dateOfBirth: '2005-01-30', department: eee._id, course: 'B.Eng Electrical', year: 1, semester: 2, address: '31 Birch Blvd', status: 'Active' }
    ]);

    const faculty = await Faculty.insertMany([
      { facultyId: 'FAC-2001', firstName: 'Grace', lastName: 'Hopper', email: 'grace.hopper@college.edu', phone: '555-0201', gender: 'Female', department: cse._id, designation: 'Professor', qualification: 'PhD Computer Science', experienceYears: 15, salary: 95000, status: 'Active' },
      { facultyId: 'FAC-2002', firstName: 'Robert', lastName: 'Martin', email: 'robert.martin@college.edu', phone: '555-0202', gender: 'Male', department: cse._id, designation: 'Associate Professor', qualification: 'MSc Software Engineering', experienceYears: 10, salary: 80000, status: 'Active' },
      { facultyId: 'FAC-2003', firstName: 'Mary', lastName: 'Barra', email: 'mary.barra@college.edu', phone: '555-0203', gender: 'Female', department: bba._id, designation: 'Assistant Professor', qualification: 'MBA', experienceYears: 7, salary: 72000, status: 'Active' },
      { facultyId: 'FAC-2004', firstName: 'Elon', lastName: 'Musk', email: 'elon.musk@college.edu', phone: '555-0204', gender: 'Male', department: me._id, designation: 'Lecturer', qualification: 'MEng Mechanical', experienceYears: 5, salary: 68000, status: 'Active' }
    ]);

    const today = new Date();
    const d = (offsetDays) => {
      const dt = new Date(today);
      dt.setDate(dt.getDate() + offsetDays);
      dt.setHours(9, 0, 0, 0);
      return dt;
    };

    await Attendance.insertMany([
      { student: students[0]._id, department: cse._id, date: d(0), status: 'Present', subject: 'Data Structures', markedBy: 'System Admin' },
      { student: students[1]._id, department: cse._id, date: d(0), status: 'Present', subject: 'Data Structures', markedBy: 'System Admin' },
      { student: students[2]._id, department: bba._id, date: d(0), status: 'Late', subject: 'Marketing 101', markedBy: 'System Admin' },
      { student: students[3]._id, department: me._id, date: d(0), status: 'Absent', subject: 'Thermodynamics', markedBy: 'System Admin' },
      { student: students[4]._id, department: eee._id, date: d(-1), status: 'Present', subject: 'Circuits', markedBy: 'System Admin' },
      { student: students[0]._id, department: cse._id, date: d(-1), status: 'Present', subject: 'Algorithms', markedBy: 'System Admin' }
    ]);

    await Fee.insertMany([
      { receiptNo: 'RCPT-1001', student: students[0]._id, department: cse._id, feeType: 'Tuition', amount: 2500, amountPaid: 2500, dueDate: d(-10), paidDate: d(-12), paymentMethod: 'Bank Transfer', status: 'Paid', remarks: 'Semester 4 tuition' },
      { receiptNo: 'RCPT-1002', student: students[1]._id, department: cse._id, feeType: 'Tuition', amount: 2500, amountPaid: 1000, dueDate: d(10), paidDate: d(-2), paymentMethod: 'Card', status: 'Partial', remarks: 'Partial payment' },
      { receiptNo: 'RCPT-1003', student: students[2]._id, department: bba._id, feeType: 'Library', amount: 300, amountPaid: 0, dueDate: d(-5), paymentMethod: 'Pending', status: 'Overdue', remarks: 'Library fee overdue' },
      { receiptNo: 'RCPT-1004', student: students[3]._id, department: me._id, feeType: 'Hostel', amount: 1800, amountPaid: 1800, dueDate: d(-20), paidDate: d(-22), paymentMethod: 'UPI', status: 'Paid', remarks: 'Hostel fees' },
      { receiptNo: 'RCPT-1005', student: students[4]._id, department: eee._id, feeType: 'Tuition', amount: 2400, amountPaid: 0, dueDate: d(15), paymentMethod: 'Pending', status: 'Pending', remarks: 'Due next week' }
    ]);

    await ExamResult.insertMany([
      { student: students[0]._id, department: cse._id, examName: 'Midterm', semester: 4, subject: 'Data Structures', marksObtained: 86, totalMarks: 100, grade: 'A', resultStatus: 'Pass', examDate: d(-20) },
      { student: students[1]._id, department: cse._id, examName: 'Midterm', semester: 6, subject: 'Operating Systems', marksObtained: 72, totalMarks: 100, grade: 'B+', resultStatus: 'Pass', examDate: d(-20) },
      { student: students[2]._id, department: bba._id, examName: 'Midterm', semester: 4, subject: 'Marketing 101', marksObtained: 91, totalMarks: 100, grade: 'A+', resultStatus: 'Pass', examDate: d(-18) },
      { student: students[3]._id, department: me._id, examName: 'Midterm', semester: 8, subject: 'Thermodynamics', marksObtained: 38, totalMarks: 100, grade: 'F', resultStatus: 'Fail', examDate: d(-18) },
      { student: students[4]._id, department: eee._id, examName: 'Midterm', semester: 2, subject: 'Circuits', marksObtained: 67, totalMarks: 100, grade: 'B', resultStatus: 'Pass', examDate: d(-15) }
    ]);

    await Timetable.insertMany([
      { department: cse._id, course: 'B.Sc Computer Science', semester: 4, dayOfWeek: 'Monday', startTime: '09:00', endTime: '10:00', subject: 'Data Structures', faculty: faculty[0]._id, room: 'CS-101', type: 'Lecture' },
      { department: cse._id, course: 'B.Sc Computer Science', semester: 4, dayOfWeek: 'Monday', startTime: '10:15', endTime: '11:15', subject: 'Algorithms Lab', faculty: faculty[1]._id, room: 'CS-Lab-1', type: 'Lab' },
      { department: bba._id, course: 'BBA', semester: 4, dayOfWeek: 'Tuesday', startTime: '11:00', endTime: '12:00', subject: 'Marketing 101', faculty: faculty[2]._id, room: 'BBA-201', type: 'Lecture' },
      { department: me._id, course: 'B.Eng Mechanical', semester: 8, dayOfWeek: 'Wednesday', startTime: '13:00', endTime: '14:00', subject: 'Thermodynamics', faculty: faculty[3]._id, room: 'ME-301', type: 'Lecture' },
      { department: eee._id, course: 'B.Eng Electrical', semester: 2, dayOfWeek: 'Thursday', startTime: '09:30', endTime: '10:30', subject: 'Circuits', room: 'EE-105', type: 'Lecture' }
    ]);

    console.log('Sample data seeded successfully.');
  } else {
    console.log('Departments already exist; skipping sample data seed.');
  }

  await mongoose.disconnect();
  console.log('Seed complete.');
};

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
