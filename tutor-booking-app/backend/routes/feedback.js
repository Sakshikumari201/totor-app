const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Feedback = require('../models/Feedback');
const Booking = require('../models/Booking');
const TutorProfile = require('../models/TutorProfile');

// @route   POST api/feedback
// @desc    Submit feedback for a booking
// @access  Private
router.post('/', auth, async (req, res) => {
  const { bookingId, rating, comment } = req.body;

  try {
    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ msg: 'Booking not found' });
    }

    // Ensure user is the student
    if (booking.studentId.toString() !== req.user.id) {
      return res.status(401).json({ msg: 'Not authorized' });
    }

    const feedback = new Feedback({
      booking: bookingId,
      student: req.user.id,
      tutor: booking.tutorId,
      rating,
      comment
    });

    await feedback.save();

    // Update Tutor Avg Rating
    const tutorProfile = await TutorProfile.findOne({ tutorId: booking.tutorId }); // tutorId in Profile, was user? Check TutorProfile model again.
    // TutorProfile model uses 'tutorId' as well (Step 353).
    if (tutorProfile) {
      const feedbacks = await Feedback.find({ tutor: booking.tutorId });
      const avg = feedbacks.reduce((acc, curr) => acc + curr.rating, 0) / feedbacks.length;

      tutorProfile.avgRating = avg; // Schema uses avgRating (Step 358)
      tutorProfile.totalBookings = tutorProfile.totalBookings; // Just to touch it or simple update
      // numReviews not in Schema step 358? Step 358 has: avgRating, totalBookings.
      // We can add numReviews or just use length. Schema Step 358 did NOT have numReviews explicitly lines 1-14. 
      // Wait, let me check TutorProfile model Step 358 again.
      // Line 9: avgRating: { type: Number, default: 0 },
      // Line 11: totalBookings: { type: Number, default: 0 }
      // It removed numReviews! I should update `avgRating`.

      await tutorProfile.save();

      // Emit socket event to tutor
      const io = req.app.get('io');
      // booking.tutorId is the UserID of tutor
      if (io) io.to(booking.tutorId.toString()).emit('feedback-received', feedback);
    }

    res.json(feedback);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
