const mongoose = require('mongoose');

const examResultSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
    examName: { type: String, required: true, trim: true },
    semester: { type: Number, required: true, min: 1, max: 12 },
    subject: { type: String, required: true, trim: true },
    marksObtained: { type: Number, required: true, min: 0 },
    totalMarks: { type: Number, required: true, min: 1 },
    grade: { type: String, trim: true, default: '' },
    resultStatus: { type: String, enum: ['Pass', 'Fail'], required: true },
    examDate: { type: Date, required: true },
    remarks: { type: String, trim: true, default: '' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('ExamResult', examResultSchema);
