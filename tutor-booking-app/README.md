# Real-Time Tutor Booking System

A full-stack application for booking tutors with real-time notifications, built with React, Node.js, Express, MongoDB, and Socket.io.

## Features
- **User Roles**: Student, Tutor.
- **Authentication**: JWT-based login/register.
- **Tutor Discovery**: Search and filter tutors.
- **Real-time Booking**: Live notifications for booking requests and status updates.
- **Feedback**: Rate and review tutors after sessions.

## Prerequisites
- Node.js (v14+)
- MongoDB (running locally or Atlas)

## Setup & Run

### 1. Backend
```bash
cd backend
npm install
# Create .env file (copy .env.example)
cp .env.example .env
# Seed database (Students, Tutors, Bookings)
node seed.js
# Start server
npm run dev
```
Backend runs on `http://localhost:5000`.

### 2. Frontend
```bash
cd frontend
npm install
# Create .env file if needed (defaults to localhost:5000)
# Start React app
npm start
```
Frontend runs on `http://localhost:3000`.

## Demo Credentials
**Tutors**:
- `john@example.com` / `password123`
- `sarah@example.com` / `password123`

**Students**:
- `alice@student.com` / `password123`
- `bob@student.com` / `password123`
