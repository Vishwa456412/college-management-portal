const mongoose = require('mongoose');

const timetableSchema = new mongoose.Schema(
  {
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
    course: { type: String, required: true, trim: true },
    semester: { type: Number, required: true, min: 1, max: 12 },
    dayOfWeek: {
      type: String,
      required: true,
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    },
    startTime: { type: String, required: true }, // HH:mm
    endTime: { type: String, required: true },
    subject: { type: String, required: true, trim: true },
    faculty: { type: mongoose.Schema.Types.ObjectId, ref: 'Faculty' },
    room: { type: String, required: true, trim: true },
    type: { type: String, enum: ['Lecture', 'Lab', 'Tutorial', 'Seminar'], default: 'Lecture' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Timetable', timetableSchema);
