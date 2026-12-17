require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const { connectDB, disconnectDB, sanitizeDbText } = require('./config/db');
const { seedDatabase } = require('./utils/seedData');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');

const authRoutes = require('./routes/authRoutes');
const bookRoutes = require('./routes/bookRoutes');
const userRoutes = require('./routes/userRoutes');
const requestRoutes = require('./routes/requestRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();
app.disable('x-powered-by');

// Basic security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// CORS configuration
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim());

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || process.env.NODE_ENV !== 'production') {
        callback(null, true);
      } else {
        const corsError = new Error('Not allowed by CORS');
        corsError.statusCode = 403;
        callback(corsError);
      }
    },
    credentials: true,
  })
);

// Body parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static file serving for uploaded and demo book covers
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health check
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'ReBook API is running',
    timestamp: new Date().toISOString(),
  });
});

// Mount REST API routes
app.use('/api/auth', authRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/users', userRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/admin', adminRoutes);

// Error handling middleware
app.use(notFoundHandler);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
let activeHttpServer = null;
let isShuttingDown = false;
let shutdownSignalsRegistered = false;

const shutdownServer = async (signal = 'SIGTERM') => {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log(`\nReceived ${signal}. Closing ReBook server and database connections...`);

  try {
    if (activeHttpServer) {
      await new Promise((resolve) => {
        activeHttpServer.close(() => resolve());
      });
      activeHttpServer = null;
    }
    await disconnectDB();
    console.log('ReBook server shut down cleanly.');
    process.exit(0);
  } catch (err) {
    console.error('Error during graceful shutdown:', sanitizeDbText(err.message));
    process.exit(1);
  }
};

const registerShutdownHandlers = () => {
  if (shutdownSignalsRegistered) return;
  shutdownSignalsRegistered = true;

  process.on('SIGINT', () => shutdownServer('SIGINT'));
  process.on('SIGTERM', () => shutdownServer('SIGTERM'));
};

const startServer = async () => {
  try {
    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET environment variable is required.');
    }

    // Ensure DB connection is fully established before accepting incoming HTTP traffic.
    await connectDB();

    if (process.env.USE_MEMORY_DB === 'true') {
      const seedRes = await seedDatabase({ reset: false });
      if (!seedRes.skipped) {
        console.log('In-memory MongoDB seeded with demo data:', seedRes);
      }
    }

    registerShutdownHandlers();

    await new Promise((resolve, reject) => {
      const server = app.listen(PORT, () => {
        activeHttpServer = server;
        console.log(`ReBook server running on http://localhost:${PORT}`);
        resolve();
      });
      server.on('error', (err) => reject(err));
    });

    return activeHttpServer;
  } catch (error) {
    console.error('Failed to start ReBook server:', sanitizeDbText(error.message));
    try {
      await disconnectDB();
    } catch {
      // ignore cleanup error during failed startup
    }
    process.exit(1);
  }
};

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer, shutdownServer };
