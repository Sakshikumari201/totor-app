const mongoose = require('mongoose');

const tutorProfileSchema = new mongoose.Schema({
  tutorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  name: String,
  subjects: [String],
  hourlyRate: Number,
  bio: String,
  avgRating: { type: Number, default: 0 },
  availableSlots: [String],
  totalBookings: { type: Number, default: 0 }
});

// Index for searching subjects
tutorProfileSchema.index({ subjects: 'text', bio: 'text' });

module.exports = mongoose.model('TutorProfile', tutorProfileSchema);
