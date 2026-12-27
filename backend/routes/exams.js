const express = require('express');
const ExamResult = require('../models/ExamResult');
const Student = require('../models/Student');
const asyncHandler = require('../utils/asyncHandler');
const { auth } = require('../middleware/auth');

const router = express.Router();
router.use(auth);

const computeGrade = (obtained, total) => {
  const pct = (Number(obtained) / Number(total)) * 100;
  if (pct >= 90) return 'A+';
  if (pct >= 80) return 'A';
  if (pct >= 70) return 'B+';
  if (pct >= 60) return 'B';
  if (pct >= 50) return 'C';
  if (pct >= 40) return 'D';
  return 'F';
};

const validateExam = (body) => {
  const required = ['student', 'examName', 'semester', 'subject', 'marksObtained', 'totalMarks', 'examDate'];
  for (const field of required) {
    if (body[field] === undefined || body[field] === null || body[field] === '') return `${field} is required.`;
  }
  if (Number(body.totalMarks) <= 0) return 'Total marks must be greater than 0.';
  if (Number(body.marksObtained) < 0) return 'Marks obtained cannot be negative.';
  if (Number(body.marksObtained) > Number(body.totalMarks)) return 'Marks obtained cannot exceed total marks.';
  if (Number(body.semester) < 1 || Number(body.semester) > 12) return 'Semester must be between 1 and 12.';
  return null;
};

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { search = '', department, semester, resultStatus, student } = req.query;
    const filter = {};
    if (department) filter.department = department;
    if (semester) filter.semester = Number(semester);
    if (resultStatus) filter.resultStatus = resultStatus;
    if (student) filter.student = student;
    let results = await ExamResult.find(filter)
      .populate('student', 'firstName lastName studentId course year semester')
      .populate('department', 'name code')
      .sort({ examDate: -1, createdAt: -1 });
    if (search) {
      const s = search.toLowerCase();
      results = results.filter((r) => {
        const name = `${r.student?.firstName || ''} ${r.student?.lastName || ''}`.toLowerCase();
        return (
          name.includes(s) ||
          (r.student?.studentId || '').toLowerCase().includes(s) ||
          (r.examName || '').toLowerCase().includes(s) ||
          (r.subject || '').toLowerCase().includes(s)
        );
      });
    }
    res.json(results);
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const error = validateExam(req.body);
    if (error) return res.status(400).json({ message: error });
    const studentDoc = await Student.findById(req.body.student);
    if (!studentDoc) return res.status(404).json({ message: 'Selected student not found.' });
    const grade = computeGrade(req.body.marksObtained, req.body.totalMarks);
    const resultStatus = (Number(req.body.marksObtained) / Number(req.body.totalMarks)) * 100 >= 40 ? 'Pass' : 'Fail';
    const record = await ExamResult.create({
      ...req.body,
      department: studentDoc.department,
      grade,
      resultStatus
    });
    const populated = await ExamResult.findById(record._id)
      .populate('student', 'firstName lastName studentId course year semester')
      .populate('department', 'name code');
    res.status(201).json(populated);
  })
);

router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const error = validateExam(req.body);
    if (error) return res.status(400).json({ message: error });
    const studentDoc = await Student.findById(req.body.student);
    if (!studentDoc) return res.status(404).json({ message: 'Selected student not found.' });
    const grade = computeGrade(req.body.marksObtained, req.body.totalMarks);
    const resultStatus = (Number(req.body.marksObtained) / Number(req.body.totalMarks)) * 100 >= 40 ? 'Pass' : 'Fail';
    const record = await ExamResult.findByIdAndUpdate(
      req.params.id,
      { ...req.body, department: studentDoc.department, grade, resultStatus },
      { new: true, runValidators: true }
    )
      .populate('student', 'firstName lastName studentId course year semester')
      .populate('department', 'name code');
    if (!record) return res.status(404).json({ message: 'Exam result not found.' });
    res.json(record);
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const record = await ExamResult.findById(req.params.id);
    if (!record) return res.status(404).json({ message: 'Exam result not found.' });
    await record.deleteOne();
    res.json({ message: 'Exam result deleted successfully.' });
  })
);

module.exports = router;
