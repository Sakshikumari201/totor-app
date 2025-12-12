const express = require('express');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
const connectDB = require('./db'); // Import DB connection logic
require('dotenv').config();

const app = express();
const server = http.createServer(app);

// Use updated DB connection logic
connectDB();

const io = socketIo(server, {
  cors: {
    origin: process.env.CLIENT_URL || '*', // Restrict in production
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"]
  }
});

app.use(cors({
  origin: process.env.CLIENT_URL || '*'
}));
app.use(express.json());
app.set('io', io); // Make io accessible in routes

// Health Check Endpoint
app.get('/api/health', (req, res) => {
  const state = mongoose.connection.readyState;
  // 0: disconnected, 1: connected, 2: connecting, 3: disconnecting
  if (state === 1) {
    res.json({ ok: true, db: 'connected' });
  } else {
    res.status(503).json({ ok: false, db: 'disconnected', state });
  }
});

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/tutors', require('./routes/tutors'));
app.use('/api/bookings', require('./routes/bookings'));
app.use('/api/feedback', require('./routes/feedback'));
app.use('/api/student', require('./routes/student'));
app.use('/api/tutor', require('./routes/tutor'));

app.get('/', (req, res) => res.send('API Running'));

// Socket.io events
io.on('connection', (socket) => {
  console.log('🔌 Client connected', socket.id);

  // Specific room for tutors to receive notifications
  socket.on('join-tutor-room', (tutorId) => {
    socket.join(`tutor_${tutorId}`);
    console.log(`👤 Tutor ${tutorId} joined room tutor_${tutorId}`);
  });

  socket.on('join-room', (userId) => {
    socket.join(userId);
  });

  socket.on('book-tutor', async (bookingData) => {
    console.log('📅 New booking request:', bookingData);

    // Notify SPECIFIC tutor only via their specific room
    if (bookingData.tutorId) {
      io.to(`tutor_${bookingData.tutorId}`).emit('new-booking-notification', {
        ...bookingData,
        message: `New booking from ${bookingData.studentName || 'a student'}!`
      });

      // Also emit standard new-booking event if used elsewhere
      io.to(bookingData.tutorId).emit('new-booking', bookingData);
    }
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected', socket.id);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));

// Graceful Shutdown
process.on('SIGINT', async () => {
  console.log('SIGINT received. Closing server...');
  await mongoose.connection.close();
  server.close(() => {
    console.log('Server closed.');
    process.exit(0);
  });
});
