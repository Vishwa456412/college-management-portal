const express = require('express');
const Timetable = require('../models/Timetable');
const asyncHandler = require('../utils/asyncHandler');
const { auth } = require('../middleware/auth');

const router = express.Router();
router.use(auth);

const validateTimetable = (body) => {
  const required = ['department', 'course', 'semester', 'dayOfWeek', 'startTime', 'endTime', 'subject', 'room'];
  for (const field of required) {
    if (body[field] === undefined || body[field] === null || body[field] === '') return `${field} is required.`;
  }
  if (body.startTime >= body.endTime) return 'End time must be after start time.';
  return null;
};

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { search = '', department, dayOfWeek, semester, course } = req.query;
    const filter = {};
    if (department) filter.department = department;
    if (dayOfWeek) filter.dayOfWeek = dayOfWeek;
    if (semester) filter.semester = Number(semester);
    if (course) filter.course = { $regex: course, $options: 'i' };
    let entries = await Timetable.find(filter)
      .populate('department', 'name code')
      .populate('faculty', 'firstName lastName facultyId designation')
      .sort({ dayOfWeek: 1, startTime: 1 });
    if (search) {
      const s = search.toLowerCase();
      entries = entries.filter((e) => {
        const facultyName = `${e.faculty?.firstName || ''} ${e.faculty?.lastName || ''}`.toLowerCase();
        return (
          (e.subject || '').toLowerCase().includes(s) ||
          (e.course || '').toLowerCase().includes(s) ||
          (e.room || '').toLowerCase().includes(s) ||
          (e.department?.name || '').toLowerCase().includes(s) ||
          facultyName.includes(s)
        );
      });
    }
    res.json(entries);
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const error = validateTimetable(req.body);
    if (error) return res.status(400).json({ message: error });
    const payload = { ...req.body };
    if (!payload.faculty) delete payload.faculty;
    const entry = await Timetable.create(payload);
    const populated = await Timetable.findById(entry._id)
      .populate('department', 'name code')
      .populate('faculty', 'firstName lastName facultyId designation');
    res.status(201).json(populated);
  })
);

router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const error = validateTimetable(req.body);
    if (error) return res.status(400).json({ message: error });
    const payload = { ...req.body };
    if (!payload.faculty) payload.faculty = null;
    const entry = await Timetable.findByIdAndUpdate(req.params.id, payload, { new: true, runValidators: true })
      .populate('department', 'name code')
      .populate('faculty', 'firstName lastName facultyId designation');
    if (!entry) return res.status(404).json({ message: 'Timetable entry not found.' });
    res.json(entry);
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const entry = await Timetable.findById(req.params.id);
    if (!entry) return res.status(404).json({ message: 'Timetable entry not found.' });
    await entry.deleteOne();
    res.json({ message: 'Timetable entry deleted successfully.' });
  })
);

module.exports = router;
