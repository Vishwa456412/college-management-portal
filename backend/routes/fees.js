const express = require('express');
const Fee = require('../models/Fee');
const Student = require('../models/Student');
const asyncHandler = require('../utils/asyncHandler');
const { auth } = require('../middleware/auth');

const router = express.Router();
router.use(auth);

const computeStatus = (amount, amountPaid, dueDate) => {
  const total = Number(amount);
  const paid = Number(amountPaid);
  if (paid >= total && total > 0) return 'Paid';
  if (paid > 0 && paid < total) return 'Partial';
  const due = new Date(dueDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (due < today) return 'Overdue';
  return 'Pending';
};

const validateFee = (body) => {
  const required = ['receiptNo', 'student', 'feeType', 'amount', 'dueDate'];
  for (const field of required) {
    if (body[field] === undefined || body[field] === null || body[field] === '') return `${field} is required.`;
  }
  if (Number(body.amount) < 0) return 'Amount cannot be negative.';
  if (Number(body.amountPaid || 0) < 0) return 'Amount paid cannot be negative.';
  if (Number(body.amountPaid || 0) > Number(body.amount)) return 'Amount paid cannot exceed total amount.';
  return null;
};

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { search = '', status, department, student } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (department) filter.department = department;
    if (student) filter.student = student;
    let fees = await Fee.find(filter)
      .populate('student', 'firstName lastName studentId course year')
      .populate('department', 'name code')
      .sort({ createdAt: -1 });
    if (search) {
      const s = search.toLowerCase();
      fees = fees.filter((f) => {
        const name = `${f.student?.firstName || ''} ${f.student?.lastName || ''}`.toLowerCase();
        return (
          name.includes(s) ||
          (f.student?.studentId || '').toLowerCase().includes(s) ||
          (f.receiptNo || '').toLowerCase().includes(s) ||
          (f.feeType || '').toLowerCase().includes(s)
        );
      });
    }
    res.json(fees);
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const error = validateFee(req.body);
    if (error) return res.status(400).json({ message: error });
    const studentDoc = await Student.findById(req.body.student);
    if (!studentDoc) return res.status(404).json({ message: 'Selected student not found.' });
    const amountPaid = Number(req.body.amountPaid || 0);
    const payload = {
      ...req.body,
      receiptNo: req.body.receiptNo.trim().toUpperCase(),
      department: studentDoc.department,
      amountPaid,
      status: computeStatus(req.body.amount, amountPaid, req.body.dueDate),
      paidDate: amountPaid >= Number(req.body.amount) ? (req.body.paidDate || new Date()) : (amountPaid > 0 ? req.body.paidDate : null)
    };
    const exists = await Fee.findOne({ receiptNo: payload.receiptNo });
    if (exists) return res.status(409).json({ message: 'Receipt number already exists.' });
    const fee = await Fee.create(payload);
    const populated = await Fee.findById(fee._id)
      .populate('student', 'firstName lastName studentId course year')
      .populate('department', 'name code');
    res.status(201).json(populated);
  })
);

router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const error = validateFee(req.body);
    if (error) return res.status(400).json({ message: error });
    const studentDoc = await Student.findById(req.body.student);
    if (!studentDoc) return res.status(404).json({ message: 'Selected student not found.' });
    const amountPaid = Number(req.body.amountPaid || 0);
    const payload = {
      ...req.body,
      receiptNo: req.body.receiptNo.trim().toUpperCase(),
      department: studentDoc.department,
      amountPaid,
      status: computeStatus(req.body.amount, amountPaid, req.body.dueDate),
      paidDate: amountPaid >= Number(req.body.amount) ? (req.body.paidDate || new Date()) : (amountPaid > 0 ? req.body.paidDate : null)
    };
    const conflict = await Fee.findOne({ _id: { $ne: req.params.id }, receiptNo: payload.receiptNo });
    if (conflict) return res.status(409).json({ message: 'Another record with this receipt number already exists.' });
    const fee = await Fee.findByIdAndUpdate(req.params.id, payload, { new: true, runValidators: true })
      .populate('student', 'firstName lastName studentId course year')
      .populate('department', 'name code');
    if (!fee) return res.status(404).json({ message: 'Fee record not found.' });
    res.json(fee);
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const fee = await Fee.findById(req.params.id);
    if (!fee) return res.status(404).json({ message: 'Fee record not found.' });
    await fee.deleteOne();
    res.json({ message: 'Fee record deleted successfully.' });
  })
);

module.exports = router;
