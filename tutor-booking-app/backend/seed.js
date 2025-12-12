const mongoose = require('mongoose');
const TutorProfile = require('./models/TutorProfile');
const User = require('./models/User');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const mongoURI = process.env.MONGO_URI || 'mongodb://localhost:27017/tutor-booking';

const seedTutors = async () => {
  // Safety Check
  const isProduction = mongoURI.includes('mongodb+srv') || process.env.NODE_ENV === 'production';
  if (isProduction && process.env.FORCE_SEED !== 'true') {
    console.error('🛑 DANGER: You are attempting to seed a production/remote database.');
    console.error('   To proceed, run with FORCE_SEED=true');
    console.error('   Example: FORCE_SEED=true node seed.js');
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(mongoURI);
    console.log(`Connected to: ${conn.connection.host}`);

    // Clear existing data
    await TutorProfile.deleteMany({});
    await User.deleteMany({ email: { $in: ['john@example.com', 'sarah@example.com', 'mike@example.com'] } });

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('password123', salt);

    const tutorsData = [
      {
        name: 'John MathExpert',
        email: 'john@example.com',
        subjects: ['Math', 'Algebra'],
        hourlyRate: 25,
        bio: '10+ years teaching math',
        avgRating: 4.8
      },
      {
        name: 'Sarah PhysicsPro',
        email: 'sarah@example.com',
        subjects: ['Physics'],
        hourlyRate: 30,
        bio: 'AP Physics specialist',
        avgRating: 4.9
      },
      {
        name: 'Mike CodeMaster',
        email: 'mike@example.com',
        subjects: ['Programming', 'JavaScript'],
        hourlyRate: 35,
        bio: 'Full-stack developer',
        avgRating: 4.7
      }
    ];

    for (const data of tutorsData) {
      // Create User
      const user = new User({
        name: data.name,
        email: data.email,
        password: hashedPassword,
        role: 'tutor'
      });
      await user.save();

      // Create Tutor Profile
      const profile = new TutorProfile({
        user: user._id,
        subjects: data.subjects,
        hourlyRate: data.hourlyRate,
        bio: data.bio,
        rating: data.avgRating, // Schema uses 'rating' based on step 237, user script used 'avgRating'
        numReviews: 10, // Mock reviews
        availableSlots: []
      });
      await profile.save();

      // Update user with profile reference
      user.tutorProfile = profile._id;
      await user.save();
    }

    // Seed Students
    const studentSalt = await bcrypt.genSalt(10);
    const studentPassword = await bcrypt.hash('password123', studentSalt);

    const studentsData = [
      { name: 'Alice Student', email: 'alice@student.com' },
      { name: 'Bob Scholar', email: 'bob@student.com' }
    ];

    const createdStudents = [];
    for (const s of studentsData) {
      const student = new User({
        name: s.name,
        email: s.email,
        password: studentPassword,
        role: 'student'
      });
      await student.save();
      createdStudents.push(student);
    }
    console.log('✅ Students seeded');

    // Seed Bookings
    const Tutor = await User.findOne({ email: 'john@example.com' });
    const Student = createdStudents[0];

    const bookingsData = [
      {
        studentId: Student._id,
        tutorId: Tutor._id,
        date: new Date(new Date().getTime() + 24 * 60 * 60 * 1000), // Tomorrow
        duration: 60,
        notes: 'Need help with Algebra',
        status: 'requested',
        totalAmount: 25
      },
      {
        studentId: Student._id,
        tutorId: Tutor._id,
        date: new Date(new Date().getTime() - 24 * 60 * 60 * 1000), // Yesterday
        duration: 60,
        notes: 'Physics review',
        status: 'completed',
        totalAmount: 25
      }
    ];

    const Booking = require('./models/Booking');
    for (const b of bookingsData) {
      await new Booking(b).save();
    }
    console.log('✅ Bookings seeded');

    console.log('✅ Database seeded successfully!');
  } catch (err) {
    console.error('Seeding failed:', err);
  } finally {
    mongoose.connection.close();
    process.exit();
  }
};

seedTutors();
