require('dotenv').config();

// Initialise (and seed) the SQLite database before anything else
const initDb = require('../db/init');
initDb();

const express = require('express');
const cors    = require('cors');

const authRoutes       = require('./routes/auth');
const requestRoutes    = require('./routes/requests');
const attendanceRoutes = require('./routes/attendance');
const adminRoutes      = require('./routes/admin');

const app = express();

app.use(cors({
  origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());

app.use('/api/auth',       authRoutes);
app.use('/api/requests',   requestRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/admin',      adminRoutes);

app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found.' });
});

app.use((err, req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ success: false, message: 'Internal server error.' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
