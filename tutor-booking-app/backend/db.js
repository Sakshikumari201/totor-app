const mongoose = require('mongoose');

const connectDB = async () => {
  const MAX_RETRIES = 3;
  let retries = 0;

  while (retries < MAX_RETRIES) {
    try {
      const conn = await mongoose.connect(process.env.MONGO_URI, {
        // Mongoose 6+ defaults these to true, but explicit for clarity/requirements
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
        maxPoolSize: 20, // Adjust based on load
        minPoolSize: 0,
        family: 4, // Use IPv4, skip trying IPv6
        // useNewUrlParser and useUnifiedTopology are deprecated/default in new Mongoose but harmless to omit or include if using older versions. 
        // We will omit them as they are default in Mongoose 6+.
      });

      console.log(`MongoDB Connected: ${conn.connection.host}`);

      // Connection events
      mongoose.connection.on('error', err => {
        console.error('MongoDB connection error:', err);
      });

      mongoose.connection.on('disconnected', () => {
        console.warn('MongoDB disconnected. Attempting to reconnect...');
      });

      return conn;
    } catch (err) {
      retries++;
      console.error(`MongoDB connection attempt ${retries} failed:`, err.message);
      if (retries >= MAX_RETRIES) {
        console.error('Max retries reached. Exiting...');
        process.exit(1);
      }
      // Exponential backoff: 2s, 4s, 8s...
      const waitTime = Math.pow(2, retries) * 1000;
      console.log(`Waiting ${waitTime}ms before next retry...`);
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
  }
};

module.exports = connectDB;
