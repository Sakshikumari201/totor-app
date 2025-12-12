const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const User = require('../models/User');
const TutorProfile = require('../models/TutorProfile');

// @route   GET api/tutors
// @desc    Get all tutors with optional filters
// @access  Public
// CREATE tutor profile
router.post('/profile', auth, async (req, res) => {
  if (req.user.role !== 'tutor') {
    return res.status(403).json({ error: 'Tutor only' });
  }

  try {
    const profile = new TutorProfile({
      tutorId: req.user._id,
      name: req.user.name,
      ...req.body
    });

    await profile.save();
    console.log('✅ New tutor profile created:', profile.name);

    // Update User model link
    await User.findByIdAndUpdate(req.user._id, { tutorProfile: profile._id });

    // Real-time: Notify all clients about new tutor
    const io = req.app.get('io');
    if (io) {
      io.emit('tutor-registered', profile);
    }

    res.json(profile);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET ALL TUTORS - Student search
router.get('/', async (req, res) => {
  try {
    // Simple find + populate. If filtering needed, do it here or in memory for small datasets.
    // The previous complex aggregation was error-prone.
    const { subject, search } = req.query;
    let query = { subjects: { $exists: true, $ne: [] } };

    if (subject) query.subjects = subject;

    // Search? If we search by name (which is now in TutorProfile too), we can do it directly!
    // We added 'name' to TutorProfile model in previous step as per user request.
    if (search) {
      query.name = { $regex: search, $options: 'i' };
    }

    const tutors = await TutorProfile.find(query)
      .populate('tutorId', 'name email')
      .select('-tutorId.password');

    console.log(`📚 Search found ${tutors.length} tutors`);
    res.json(tutors);
  } catch (err) {
    console.error('Search error:', err);
    res.status(500).json({ error: 'Search failed' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    // Find by _id (profile ID) OR find by tutorId (user ID) to be safe
    let profile = await TutorProfile.findById(req.params.id).populate('tutorId', 'name email');
    if (!profile) {
      // Try finding by User ID
      profile = await TutorProfile.findOne({ tutorId: req.params.id }).populate('tutorId', 'name email');
    }

    if (!profile) return res.status(404).json({ msg: 'Profile not found' });
    res.json(profile);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
