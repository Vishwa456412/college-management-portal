const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const ensureAdmin = require('./utils/ensureAdmin');

dotenv.config();

const requiredEnvVars = ['PORT', 'MONGO_URI', 'JWT_SECRET', 'CLIENT_URL'];
const missingEnvVars = requiredEnvVars.filter((name) => !process.env[name]);
if (missingEnvVars.length > 0) {
  console.error(`Missing required environment variables: ${missingEnvVars.join(', ')}`);
  process.exit(1);
}

const authRoutes = require('./routes/auth');
const departmentRoutes = require('./routes/departments');
const studentRoutes = require('./routes/students');
const facultyRoutes = require('./routes/faculty');
const attendanceRoutes = require('./routes/attendance');
const feeRoutes = require('./routes/fees');
const examRoutes = require('./routes/exams');
const timetableRoutes = require('./routes/timetables');
const dashboardRoutes = require('./routes/dashboard');
const reportRoutes = require('./routes/reports');

const app = express();

const allowedOrigin = process.env.CLIENT_URL;
app.use(
  cors({
    origin: function (origin, callback) {
      // Allow requests with no origin (like mobile apps or curl) and the configured frontend origin.
      if (!origin || origin === allowedOrigin) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'College Management Portal API is running.' });
});
// Compatibility health route (in case client base URL omits /api)
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'College Management Portal API is running.' });
});

const apiRoutes = [
  ['/auth', authRoutes],
  ['/departments', departmentRoutes],
  ['/students', studentRoutes],
  ['/faculty', facultyRoutes],
  ['/attendance', attendanceRoutes],
  ['/fees', feeRoutes],
  ['/exams', examRoutes],
  ['/timetables', timetableRoutes],
  ['/dashboard', dashboardRoutes],
  ['/reports', reportRoutes]
];

// Mount under /api (primary) and also at root for deployment compatibility.
// This prevents "Route not found: POST /auth/login" when the frontend base URL
// points to the backend origin without the /api prefix.
apiRoutes.forEach(([path, router]) => {
  app.use(`/api${path}`, router);
  app.use(path, router);
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Central error handler
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('Error:', err);
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages.join(' ') });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid ID format.' });
  }
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return res.status(409).json({ message: `Duplicate value for ${field}.` });
  }
  res.status(err.status || 500).json({ message: err.message || 'Internal server error.' });
});

const PORT = process.env.PORT;

connectDB()
  .then(async () => {
    // Bootstrap the admin account from environment variables on every startup.
    // This makes production work without manually running the seed script and
    // keeps the stored password hash in sync when ADMIN_PASSWORD changes.
    const adminResult = await ensureAdmin({
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
      name: process.env.ADMIN_NAME || 'System Admin'
    });

    if (adminResult.status === 'skipped') {
      console.warn(`Admin bootstrap skipped: ${adminResult.reason}`);
    } else {
      console.log(`Admin account ready (${adminResult.status}): ${adminResult.email}`);
    }

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  });
