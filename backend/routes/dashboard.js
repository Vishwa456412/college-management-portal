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
  '/stats',
  asyncHandler(async (req, res) => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfDay = new Date(now); startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(now); endOfDay.setHours(23, 59, 59, 999);

    const [
      totalStudents,
      totalFaculty,
      totalDepartments,
      activeStudents,
      totalFeesAgg,
      collectedFeesAgg,
      pendingFeesCount,
      todayAttendance,
      recentStudents,
      recentFees,
      departmentStudentCounts,
      attendanceBreakdown,
      monthlyFees
    ] = await Promise.all([
      Student.countDocuments(),
      Faculty.countDocuments(),
      Department.countDocuments(),
      Student.countDocuments({ status: 'Active' }),
      Fee.aggregate([{ $group: { _id: null, total: { $sum: '$amount' } } }]),
      Fee.aggregate([{ $group: { _id: null, total: { $sum: '$amountPaid' } } }]),
      Fee.countDocuments({ status: { $in: ['Pending', 'Partial', 'Overdue'] } }),
      Attendance.aggregate([
        { $match: { date: { $gte: startOfDay, $lte: endOfDay } } },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      Student.find().populate('department', 'name code').sort({ createdAt: -1 }).limit(5),
      Fee.find().populate('student', 'firstName lastName studentId').sort({ createdAt: -1 }).limit(5),
      Student.aggregate([
        { $group: { _id: '$department', count: { $sum: 1 } } },
        { $lookup: { from: 'departments', localField: '_id', foreignField: '_id', as: 'dept' } },
        { $unwind: { path: '$dept', preserveNullAndEmptyArrays: true } },
        { $project: { name: { $ifNull: ['$dept.name', 'Unknown'] }, count: 1 } },
        { $sort: { count: -1 } },
        { $limit: 6 }
      ]),
      Attendance.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      Fee.aggregate([
        {
          $match: {
            createdAt: { $gte: new Date(now.getFullYear(), now.getMonth() - 5, 1) }
          }
        },
        {
          $group: {
            _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
            collected: { $sum: '$amountPaid' },
            billed: { $sum: '$amount' }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } }
      ])
    ]);

    const totalFees = totalFeesAgg[0]?.total || 0;
    const collectedFees = collectedFeesAgg[0]?.total || 0;

    const attendanceTodayMap = { Present: 0, Absent: 0, Late: 0, Excused: 0 };
    todayAttendance.forEach((a) => { attendanceTodayMap[a._id] = a.count; });

    const attendanceOverallMap = { Present: 0, Absent: 0, Late: 0, Excused: 0 };
    attendanceBreakdown.forEach((a) => { attendanceOverallMap[a._id] = a.count; });

    // Build last 6 months labels
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const last6 = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      last6.push({ year: d.getFullYear(), month: d.getMonth() + 1, label: `${monthNames[d.getMonth()]} ${d.getFullYear()}` });
    }
    const monthlyFeesFormatted = last6.map((m) => {
      const found = monthlyFees.find((x) => x._id.year === m.year && x._id.month === m.month);
      return { label: m.label, collected: found?.collected || 0, billed: found?.billed || 0 };
    });

    const passFail = await ExamResult.aggregate([
      { $group: { _id: '$resultStatus', count: { $sum: 1 } } }
    ]);
    const passFailMap = { Pass: 0, Fail: 0 };
    passFail.forEach((p) => { passFailMap[p._id] = p.count; });

    res.json({
      totals: {
        students: totalStudents,
        faculty: totalFaculty,
        departments: totalDepartments,
        activeStudents,
        totalFees,
        collectedFees,
        pendingFees: Math.max(totalFees - collectedFees, 0),
        pendingFeesCount
      },
      attendanceToday: attendanceTodayMap,
      attendanceOverall: attendanceOverallMap,
      departmentStudentCounts: departmentStudentCounts.map((d) => ({ name: d.name, count: d.count })),
      monthlyFees: monthlyFeesFormatted,
      passFail: passFailMap,
      recentStudents,
      recentFees
    });
  })
);

module.exports = router;
