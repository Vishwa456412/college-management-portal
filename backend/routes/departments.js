const express = require('express');
const Department = require('../models/Department');
const Student = require('../models/Student');
const Faculty = require('../models/Faculty');
const asyncHandler = require('../utils/asyncHandler');
const { auth } = require('../middleware/auth');

const router = express.Router();
router.use(auth);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { search = '', status } = req.query;
    const filter = {};
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { code: { $regex: search, $options: 'i' } },
        { headOfDepartment: { $regex: search, $options: 'i' } }
      ];
    }
    if (status) filter.status = status;
    const departments = await Department.find(filter).sort({ createdAt: -1 });
    res.json(departments);
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const dept = await Department.findById(req.params.id);
    if (!dept) return res.status(404).json({ message: 'Department not found.' });
    res.json(dept);
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const { name, code, headOfDepartment, description, status } = req.body;
    if (!name || !code) {
      return res.status(400).json({ message: 'Department name and code are required.' });
    }
    const exists = await Department.findOne({ $or: [{ name: name.trim() }, { code: code.trim().toUpperCase() }] });
    if (exists) return res.status(409).json({ message: 'A department with this name or code already exists.' });
    const dept = await Department.create({ name, code, headOfDepartment, description, status });
    res.status(201).json(dept);
  })
);

router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const { name, code } = req.body;
    if (!name || !code) {
      return res.status(400).json({ message: 'Department name and code are required.' });
    }
    const conflict = await Department.findOne({
      _id: { $ne: req.params.id },
      $or: [{ name: name.trim() }, { code: code.trim().toUpperCase() }]
    });
    if (conflict) return res.status(409).json({ message: 'Another department with this name or code already exists.' });
    const dept = await Department.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!dept) return res.status(404).json({ message: 'Department not found.' });
    res.json(dept);
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const dept = await Department.findById(req.params.id);
    if (!dept) return res.status(404).json({ message: 'Department not found.' });
    const [studentCount, facultyCount] = await Promise.all([
      Student.countDocuments({ department: dept._id }),
      Faculty.countDocuments({ department: dept._id })
    ]);
    if (studentCount > 0 || facultyCount > 0) {
      return res.status(400).json({
        message: `Cannot delete department. It has ${studentCount} student(s) and ${facultyCount} faculty member(s) assigned.`
      });
    }
    await dept.deleteOne();
    res.json({ message: 'Department deleted successfully.' });
  })
);

module.exports = router;
