const express = require('express');
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const Fee = require('../models/Fee');
const ExamResult = require('../models/ExamResult');
const asyncHandler = require('../utils/asyncHandler');
const { auth } = require('../middleware/auth');

const router = express.Router();
router.use(auth);

const validateStudent = (body) => {
  const required = ['studentId', 'firstName', 'lastName', 'email', 'phone', 'gender', 'dateOfBirth', 'department', 'course', 'year', 'semester'];
  for (const field of required) {
    if (body[field] === undefined || body[field] === null || body[field] === '') {
      return `${field} is required.`;
    }
  }
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email);
  if (!emailOk) return 'A valid email address is required.';
  if (Number(body.year) < 1 || Number(body.year) > 6) return 'Year must be between 1 and 6.';
  if (Number(body.semester) < 1 || Number(body.semester) > 12) return 'Semester must be between 1 and 12.';
  return null;
};

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { search = '', department, status, year } = req.query;
    const filter = {};
    if (search) {
      filter.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { studentId: { $regex: search, $options: 'i' } },
        { course: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }
    if (department) filter.department = department;
    if (status) filter.status = status;
    if (year) filter.year = Number(year);
    const students = await Student.find(filter).populate('department', 'name code').sort({ createdAt: -1 });
    res.json(students);
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const student = await Student.findById(req.params.id).populate('department', 'name code');
    if (!student) return res.status(404).json({ message: 'Student not found.' });
    res.json(student);
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const error = validateStudent(req.body);
    if (error) return res.status(400).json({ message: error });
    const payload = {
      ...req.body,
      studentId: req.body.studentId.trim().toUpperCase(),
      email: req.body.email.toLowerCase().trim()
    };
    const conflict = await Student.findOne({
      $or: [{ studentId: payload.studentId }, { email: payload.email }]
    });
    if (conflict) return res.status(409).json({ message: 'A student with this ID or email already exists.' });
    const student = await Student.create(payload);
    const populated = await student.populate('department', 'name code');
    res.status(201).json(populated);
  })
);

router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const error = validateStudent(req.body);
    if (error) return res.status(400).json({ message: error });
    const payload = {
      ...req.body,
      studentId: req.body.studentId.trim().toUpperCase(),
      email: req.body.email.toLowerCase().trim()
    };
    const conflict = await Student.findOne({
      _id: { $ne: req.params.id },
      $or: [{ studentId: payload.studentId }, { email: payload.email }]
    });
    if (conflict) return res.status(409).json({ message: 'Another student with this ID or email already exists.' });
    const student = await Student.findByIdAndUpdate(req.params.id, payload, { new: true, runValidators: true }).populate('department', 'name code');
    if (!student) return res.status(404).json({ message: 'Student not found.' });
    res.json(student);
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const student = await Student.findById(req.params.id);
    if (!student) return res.status(404).json({ message: 'Student not found.' });
    await Promise.all([
      Attendance.deleteMany({ student: student._id }),
      Fee.deleteMany({ student: student._id }),
      ExamResult.deleteMany({ student: student._id })
    ]);
    await student.deleteOne();
    res.json({ message: 'Student and related records deleted successfully.' });
  })
);

module.exports = router;
