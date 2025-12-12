const mongoose = require('mongoose');
const Booking = require('../models/Booking');
require('dotenv').config();

const updateStatuses = async () => {
  if (!process.env.MONGO_URI) {
    console.error('MONGO_URI is undefined');
    process.exit(1);
  }

  console.log('⚠️  Starting Migration: updateStatuses');
  console.log('   Target DB:', process.env.MONGO_URI);

  // Interactive confirmation could go here, for now using delay
  console.log('   Waiting 5 seconds... cancel (Ctrl+C) if incorrect.');
  await new Promise(r => setTimeout(r, 5000));

  try {
    await mongoose.connect(process.env.MONGO_URI);

    // 1. Pending -> Requested
    const res1 = await Booking.updateMany(
      { status: 'pending' },
      { $set: { status: 'requested' } }
    );
    console.log(`Updated pending -> requested: ${res1.modifiedCount}`);

    // 2. Confirmed -> Accepted
    const res2 = await Booking.updateMany(
      { status: 'confirmed' },
      { $set: { status: 'accepted' } }
    );
    console.log(`Updated confirmed -> accepted: ${res2.modifiedCount}`);

    // 3. Rejected -> Declined
    const res3 = await Booking.updateMany(
      { status: 'rejected' },
      { $set: { status: 'declined' } }
    );
    console.log(`Updated rejected -> declined: ${res3.modifiedCount}`);

    console.log('✅ Migration complete');
  } catch (err) {
    console.error('Migration failed:', err);
  } finally {
    mongoose.connection.close();
    process.exit();
  }
};

updateStatuses();
