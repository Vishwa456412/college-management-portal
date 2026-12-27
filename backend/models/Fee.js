const mongoose = require('mongoose');

const feeSchema = new mongoose.Schema(
  {
    receiptNo: { type: String, required: true, unique: true, trim: true, uppercase: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
    feeType: { type: String, required: true, trim: true }, // Tuition, Hostel, Exam, Library, etc.
    amount: { type: Number, required: true, min: 0 },
    amountPaid: { type: Number, required: true, min: 0, default: 0 },
    dueDate: { type: Date, required: true },
    paidDate: { type: Date },
    paymentMethod: { type: String, enum: ['Cash', 'Card', 'Bank Transfer', 'UPI', 'Cheque', 'Pending'], default: 'Pending' },
    status: { type: String, enum: ['Paid', 'Pending', 'Partial', 'Overdue'], default: 'Pending' },
    remarks: { type: String, trim: true, default: '' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Fee', feeSchema);
