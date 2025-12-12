const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Booking = require('../models/Booking');
const Feedback = require('../models/Feedback');

// @route   GET api/tutor/dashboard
// @desc    Get tutor dashboard stats and upcoming bookings
// @access  Private (Tutor only)
router.get('/dashboard', auth, async (req, res) => {
  if (req.user.role !== 'tutor') {
    return res.status(403).json({ error: 'Access denied. Tutors only.' });
  }

  try {
    const upcoming = await Booking.find({
      tutorId: req.user.id,
      status: { $in: ['pending', 'confirmed'] },
      date: { $gte: new Date() }
    }).populate('studentId', ['name', 'email']).sort({ date: 1 });

    // Aggregation for stats
    const stats = await Booking.aggregate([
      { $match: { tutorId: new Object(req.user.id), status: 'completed' } },
      {
        $group: {
          _id: null,
          completedSessions: { $sum: 1 },
        }
      }
    ]);

    // Calculate Avg Rating from Feedbacks
    const feedbacks = await Feedback.find({ tutor: req.user.id }); // Feedback uses 'tutor' usually
    const avgRating = feedbacks.length > 0
      ? (feedbacks.reduce((acc, curr) => acc + curr.rating, 0) / feedbacks.length).toFixed(1)
      : 0;

    // Unique students count
    const uniqueStudents = await Booking.distinct('studentId', { tutorId: req.user.id });

    res.json({
      upcoming,
      stats: {
        totalEarnings: (stats[0]?.completedSessions || 0) * 30, // Mock: $30/session avg
        avgRating,
        totalStudents: uniqueStudents.length
      }
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   PUT api/tutor/bookings/:id/confirm
// @desc    Confirm a booking
// @access  Private
router.put('/bookings/:id/confirm', auth, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ msg: 'Booking not found' });

    if (booking.tutorId.toString() !== req.user.id) {
      return res.status(401).json({ msg: 'Not authorized' });
    }

    booking.status = 'confirmed';
    await booking.save();

    // Notify student
    const io = req.app.get('io');
    if (io) {
      io.to(booking.studentId.toString()).emit('booking-confirmed', booking);
    }

    res.json(booking);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   PUT api/tutor/bookings/:id/complete
// @desc    Mark booking as complete
// @access  Private
router.put('/bookings/:id/complete', auth, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ msg: 'Booking not found' });

    if (booking.tutorId.toString() !== req.user.id) {
      return res.status(401).json({ msg: 'Not authorized' });
    }

    booking.status = 'completed';
    await booking.save();

    res.json(booking);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
