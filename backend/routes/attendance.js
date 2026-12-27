const express = require('express');
const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const asyncHandler = require('../utils/asyncHandler');
const { auth } = require('../middleware/auth');

const router = express.Router();
router.use(auth);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { search = '', department, status, date, student } = req.query;
    const filter = {};
    if (department) filter.department = department;
    if (status) filter.status = status;
    if (student) filter.student = student;
    if (date) {
      const d = new Date(date);
      if (!Number.isNaN(d.getTime())) {
        const start = new Date(d); start.setHours(0, 0, 0, 0);
        const end = new Date(d); end.setHours(23, 59, 59, 999);
        filter.date = { $gte: start, $lte: end };
      }
    }
    let records = await Attendance.find(filter)
      .populate('student', 'firstName lastName studentId course year semester')
      .populate('department', 'name code')
      .sort({ date: -1, createdAt: -1 });

    if (search) {
      const s = search.toLowerCase();
      records = records.filter((r) => {
        const name = `${r.student?.firstName || ''} ${r.student?.lastName || ''}`.toLowerCase();
        return (
          name.includes(s) ||
          (r.student?.studentId || '').toLowerCase().includes(s) ||
          (r.subject || '').toLowerCase().includes(s) ||
          (r.department?.name || '').toLowerCase().includes(s)
        );
      });
    }
    res.json(records);
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const { student, date, status, subject } = req.body;
    if (!student || !date || !status || !subject) {
      return res.status(400).json({ message: 'Student, date, status, and subject are required.' });
    }
    const studentDoc = await Student.findById(student);
    if (!studentDoc) return res.status(404).json({ message: 'Selected student not found.' });
    const payload = {
      ...req.body,
      department: studentDoc.department,
      markedBy: req.user?.name || 'Admin'
    };
    try {
      const record = await Attendance.create(payload);
      const populated = await Attendance.findById(record._id)
        .populate('student', 'firstName lastName studentId course year semester')
        .populate('department', 'name code');
      res.status(201).json(populated);
    } catch (err) {
      if (err.code === 11000) {
        return res.status(409).json({ message: 'Attendance for this student, date, and subject already exists.' });
      }
      throw err;
    }
  })
);

router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const { student, date, status, subject } = req.body;
    if (!student || !date || !status || !subject) {
      return res.status(400).json({ message: 'Student, date, status, and subject are required.' });
    }
    const studentDoc = await Student.findById(student);
    if (!studentDoc) return res.status(404).json({ message: 'Selected student not found.' });
    const payload = { ...req.body, department: studentDoc.department };
    try {
      const record = await Attendance.findByIdAndUpdate(req.params.id, payload, { new: true, runValidators: true })
        .populate('student', 'firstName lastName studentId course year semester')
        .populate('department', 'name code');
      if (!record) return res.status(404).json({ message: 'Attendance record not found.' });
      res.json(record);
    } catch (err) {
      if (err.code === 11000) {
        return res.status(409).json({ message: 'Attendance for this student, date, and subject already exists.' });
      }
      throw err;
    }
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const record = await Attendance.findById(req.params.id);
    if (!record) return res.status(404).json({ message: 'Attendance record not found.' });
    await record.deleteOne();
    res.json({ message: 'Attendance record deleted successfully.' });
  })
);

module.exports = router;
