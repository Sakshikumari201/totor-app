const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  tutorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: Date, required: true },
  duration: { type: Number, required: true }, // minutes
  notes: String,
  status: { type: String, enum: ['requested', 'accepted', 'declined', 'cancelled', 'completed'], default: 'requested' },
  totalAmount: { type: Number, default: 0 }
});

// Compound index for querying a tutor's bookings by status (common query)
bookingSchema.index({ tutorId: 1, status: 1 });
bookingSchema.index({ studentId: 1, date: -1 });

module.exports = mongoose.model('Booking', bookingSchema);
