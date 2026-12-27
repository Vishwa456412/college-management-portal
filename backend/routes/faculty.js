const express = require('express');
const Faculty = require('../models/Faculty');
const Timetable = require('../models/Timetable');
const asyncHandler = require('../utils/asyncHandler');
const { auth } = require('../middleware/auth');

const router = express.Router();
router.use(auth);

const validateFaculty = (body) => {
  const required = ['facultyId', 'firstName', 'lastName', 'email', 'phone', 'gender', 'department', 'designation'];
  for (const field of required) {
    if (body[field] === undefined || body[field] === null || body[field] === '') {
      return `${field} is required.`;
    }
  }
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email);
  if (!emailOk) return 'A valid email address is required.';
  if (body.experienceYears !== undefined && Number(body.experienceYears) < 0) return 'Experience cannot be negative.';
  if (body.salary !== undefined && Number(body.salary) < 0) return 'Salary cannot be negative.';
  return null;
};

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { search = '', department, status } = req.query;
    const filter = {};
    if (search) {
      filter.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { facultyId: { $regex: search, $options: 'i' } },
        { designation: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }
    if (department) filter.department = department;
    if (status) filter.status = status;
    const faculty = await Faculty.find(filter).populate('department', 'name code').sort({ createdAt: -1 });
    res.json(faculty);
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const member = await Faculty.findById(req.params.id).populate('department', 'name code');
    if (!member) return res.status(404).json({ message: 'Faculty member not found.' });
    res.json(member);
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const error = validateFaculty(req.body);
    if (error) return res.status(400).json({ message: error });
    const payload = {
      ...req.body,
      facultyId: req.body.facultyId.trim().toUpperCase(),
      email: req.body.email.toLowerCase().trim()
    };
    const conflict = await Faculty.findOne({ $or: [{ facultyId: payload.facultyId }, { email: payload.email }] });
    if (conflict) return res.status(409).json({ message: 'A faculty member with this ID or email already exists.' });
    const member = await Faculty.create(payload);
    const populated = await member.populate('department', 'name code');
    res.status(201).json(populated);
  })
);

router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const error = validateFaculty(req.body);
    if (error) return res.status(400).json({ message: error });
    const payload = {
      ...req.body,
      facultyId: req.body.facultyId.trim().toUpperCase(),
      email: req.body.email.toLowerCase().trim()
    };
    const conflict = await Faculty.findOne({
      _id: { $ne: req.params.id },
      $or: [{ facultyId: payload.facultyId }, { email: payload.email }]
    });
    if (conflict) return res.status(409).json({ message: 'Another faculty member with this ID or email already exists.' });
    const member = await Faculty.findByIdAndUpdate(req.params.id, payload, { new: true, runValidators: true }).populate('department', 'name code');
    if (!member) return res.status(404).json({ message: 'Faculty member not found.' });
    res.json(member);
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const member = await Faculty.findById(req.params.id);
    if (!member) return res.status(404).json({ message: 'Faculty member not found.' });
    await Timetable.updateMany({ faculty: member._id }, { $unset: { faculty: '' } });
    await member.deleteOne();
    res.json({ message: 'Faculty member deleted successfully.' });
  })
);

module.exports = router;
