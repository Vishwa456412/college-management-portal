const mongoose = require('mongoose');

const facultySchema = new mongoose.Schema(
  {
    facultyId: { type: String, required: true, unique: true, trim: true, uppercase: true },
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    gender: { type: String, enum: ['Male', 'Female', 'Other'], required: true },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
    designation: { type: String, required: true, trim: true },
    qualification: { type: String, trim: true, default: '' },
    experienceYears: { type: Number, default: 0, min: 0 },
    joiningDate: { type: Date, default: Date.now },
    salary: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ['Active', 'On Leave', 'Inactive'], default: 'Active' }
  },
  { timestamps: true }
);

facultySchema.virtual('fullName').get(function () {
  return `${this.firstName} ${this.lastName}`;
});
facultySchema.set('toJSON', { virtuals: true });
facultySchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Faculty', facultySchema);
