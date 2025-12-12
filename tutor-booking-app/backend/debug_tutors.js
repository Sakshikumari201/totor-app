const mongoose = require('mongoose');
require('dotenv').config();

const Tutors = require('./models/TutorProfile');
const Users = require('./models/User');

mongoose.connect(process.env.MONGO_URI).then(async () => {
  console.log('Connected to DB');

  const tutors = await Tutors.find({}).populate('tutorId');
  console.log('----- ALL TUTORS -----');
  tutors.forEach(t => {
    console.log('ID:', t._id);
    console.log('Name (Profile):', t.name);
    console.log('User Name (Populated):', t.tutorId ? t.tutorId.name : 'NO USER LINKED');
    console.log('Subjects:', t.subjects);
    console.log('----------------------');
  });

  process.exit();
}).catch(err => console.error(err));
