const express = require('express');
const Student = require('../models/Student');
const Faculty = require('../models/Faculty');
const Department = require('../models/Department');
const Attendance = require('../models/Attendance');
const Fee = require('../models/Fee');
const ExamResult = require('../models/ExamResult');
const asyncHandler = require('../utils/asyncHandler');
const { auth } = require('../middleware/auth');

const router = express.Router();
router.use(auth);

router.get(
  '/overview',
  asyncHandler(async (req, res) => {
    const [departments, feesByStatus, attendanceByStatus, examsByStatus, studentsByDept, facultyByDept] = await Promise.all([
      Department.find().sort({ name: 1 }).lean(),
      Fee.aggregate([{ $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$amount' }, paid: { $sum: '$amountPaid' } } }]),
      Attendance.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      ExamResult.aggregate([{ $group: { _id: '$resultStatus', count: { $sum: 1 } } }]),
      Student.aggregate([
        { $group: { _id: '$department', count: { $sum: 1 } } }
      ]),
      Faculty.aggregate([
        { $group: { _id: '$department', count: { $sum: 1 } } }
      ])
    ]);

    const studentMap = {};
    studentsByDept.forEach((s) => { studentMap[String(s._id)] = s.count; });
    const facultyMap = {};
    facultyByDept.forEach((f) => { facultyMap[String(f._id)] = f.count; });

    const departmentSummary = departments.map((d) => ({
      _id: d._id,
      name: d.name,
      code: d.code,
      status: d.status,
      students: studentMap[String(d._id)] || 0,
      faculty: facultyMap[String(d._id)] || 0
    }));

    const totals = {
      students: await Student.countDocuments(),
      faculty: await Faculty.countDocuments(),
      departments: await Department.countDocuments(),
      feesCollected: (await Fee.aggregate([{ $group: { _id: null, total: { $sum: '$amountPaid' } } }]))[0]?.total || 0,
      feesOutstanding: 0
    };
    const totalBilled = (await Fee.aggregate([{ $group: { _id: null, total: { $sum: '$amount' } } }]))[0]?.total || 0;
    totals.feesOutstanding = Math.max(totalBilled - totals.feesCollected, 0);

    res.json({
      totals,
      departmentSummary,
      feesByStatus,
      attendanceByStatus,
      examsByStatus
    });
  })
);

module.exports = router;
