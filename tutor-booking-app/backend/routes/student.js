const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Booking = require('../models/Booking');
const Feedback = require('../models/Feedback');

// @route   GET api/student/dashboard
// @desc    Get student dashboard stats and upcoming bookings
// @access  Private
router.get('/dashboard', auth, async (req, res) => {
  try {
    const upcoming = await Booking.find({
      studentId: req.user.id,
      status: { $in: ['pending', 'confirmed'] },
      date: { $gte: new Date() }
    }).populate('tutorId').sort({ date: 1 });

    const past = await Booking.find({
      studentId: req.user.id,
      status: 'completed'
    }).populate('tutorId').sort({ date: -1 });

    // Simple stats
    const feedbacks = await Feedback.find({ student: req.user.id }); // Feedback schema might still use 'student' ref?
    // Let's assume Feedback still uses 'student'. If we changed Booking, Feedback usually untouched unless User rewrote it too.
    const avgRating = feedbacks.length > 0
      ? (feedbacks.reduce((acc, curr) => acc + curr.rating, 0) / feedbacks.length).toFixed(1)
      : 0;

    res.json({ upcoming, past, stats: { avgRating } });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   PUT api/student/bookings/:id/cancel
// @desc    Cancel a booking
// @access  Private
router.put('/bookings/:id/cancel', auth, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ msg: 'Booking not found' });
    }

    if (booking.studentId.toString() !== req.user.id) {
      return res.status(401).json({ msg: 'Not authorized' });
    }

    booking.status = 'cancelled';
    await booking.save();

    // Notify tutor via socket
    const io = req.app.get('io');
    if (io) {
      io.to(booking.tutorId.toString()).emit('booking-cancelled', booking);
    }

    res.json(booking);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
