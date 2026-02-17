import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import session from 'express-session';
import helmet from 'helmet';
import MongoStore from 'connect-mongo';

// Validate required environment variables
const requiredEnvVars = ['MONGODB_URI', 'JWT_SECRET', 'SESSION_SECRET'];
const missingEnvVars = requiredEnvVars.filter(varName => !process.env[varName]);

if (missingEnvVars.length > 0) {
  console.error('❌ FATAL ERROR: Missing required environment variables:');
  missingEnvVars.forEach(varName => console.error(`   - ${varName}`));
  console.error('\nPlease set these in your .env file and restart the server.');
  process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 5000;
const isDevelopment = process.env.NODE_ENV !== 'production';

// Security: Helmet middleware for HTTP headers
app.use(
  helmet({
    contentSecurityPolicy: isDevelopment ? false : undefined,
    crossOriginEmbedderPolicy: false,
  })
);

// CORS configuration
// CORS configuration
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  'https://digitalrizz.com',
  'https://www.digitalrizz.com'
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (mobile apps, Postman, etc.)
      if (!origin) return callback(null, true);

      // Allow localhost and any digitalrizz.com subdomain
      if (allowedOrigins.includes(origin) || origin.endsWith('digitalrizz.com')) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  })
);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Trust proxy if behind reverse proxy (Heroku, Nginx, etc.)
if (!isDevelopment) {
  app.set('trust proxy', 1);
}

// MongoDB connection with retry logic
async function connectToDatabase(retries = 5, delay = 5000) {
  for (let i = 0; i < retries; i++) {
    try {
      await mongoose.connect(process.env.MONGODB_URI, {
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
      });

      console.log('✅ Successfully connected to MongoDB via Mongoose!');

      // Handle connection events
      mongoose.connection.on('error', (err) => {
        console.error('❌ MongoDB connection error:', err);
      });

      mongoose.connection.on('disconnected', () => {
        console.warn('⚠️  MongoDB disconnected. Attempting to reconnect...');
      });

      mongoose.connection.on('reconnected', () => {
        console.log('✅ MongoDB reconnected!');
      });

      return;
    } catch (error) {
      console.error(`❌ MongoDB connection attempt ${i + 1} failed:`, error.message);

      if (i < retries - 1) {
        console.log(`⏳ Retrying in ${delay / 1000} seconds...`);
        await new Promise(res => setTimeout(res, delay));
      } else {
        console.error('❌ FATAL: Could not connect to MongoDB after multiple attempts');
        process.exit(1);
      }
    }
  }
}

// Session configuration with MongoDB store
const sessionConfig = {
  secret: process.env.SESSION_SECRET,
  name: 'sid', // Don't use default 'connect.sid'
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    mongoUrl: process.env.MONGODB_URI,
    touchAfter: 24 * 3600, // Lazy session update (seconds)
    crypto: {
      secret: process.env.SESSION_SECRET,
    },
  }),
  cookie: {
    httpOnly: true, // Prevents client-side JS from reading the cookie
    secure: !isDevelopment, // HTTPS only in production
    sameSite: isDevelopment ? 'lax' : 'strict',
    maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days
  },
};

app.use(session(sessionConfig));

// Dynamically import and configure Passport AFTER dotenv is loaded
const { default: passport } = await import('./config/passport.js');
const { default: authRoutes } = await import('./middleware/auth.js');
const { default: applicationsRoutes } = await import('./routes/applications.js');
const { default: postsRoutes } = await import('./routes/posts.js');
const { default: repliesRoutes } = await import('./routes/replies.js');
const { default: categoriesRoutes } = await import('./routes/categories.js');
const { default: notificationsRoutes } = await import('./routes/notifications.js');
const { default: messagesRoutes } = await import('./routes/messages.js');
const { default: adminRoutes } = await import('./routes/admin.js');
const { default: ranksRoutes } = await import('./routes/ranks.js');
const { default: achievementsRoutes } = await import('./routes/achievements.js');
const { default: uploadsRoutes } = await import('./routes/uploads.js');

// Initialize Passport
app.use(passport.initialize());
app.use(passport.session());

// Request logging middleware (development)
if (isDevelopment) {
  app.use((req, res, next) => {
    console.log(`${req.method} ${req.path}`);
    next();
  });
}

// Initialize database connection
await connectToDatabase();

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/applications', applicationsRoutes);
app.use('/api/posts', postsRoutes);
app.use('/api/replies', repliesRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/messages', messagesRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/ranks', ranksRoutes);
app.use('/api/achievements', achievementsRoutes);
app.use('/api/uploads', uploadsRoutes);

// Basic route
app.get('/api', (req, res) => {
  res.json({
    message: 'Real-Wrld Forum API',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development'
  });
});

// Health check route
app.get('/api/health', (req, res) => {
  const dbState = mongoose.connection.readyState;
  const dbStatus = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting'
  };

  res.json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    database: {
      status: dbStatus[dbState],
      connected: dbState === 1
    },
    oauth: 'enabled',
    applications: 'enabled', // NEW LINE
    environment: process.env.NODE_ENV || 'development'
  });
});

// 404 handler - must be after all other routes
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Cannot ${req.method} ${req.path}`,
    path: req.path
  });
});

// Global error handler - must be last middleware
app.use((err, req, res, next) => {
  console.error('❌ Error:', err);

  // Don't leak error details in production
  const message = isDevelopment ? err.message : 'Internal server error';
  const stack = isDevelopment ? err.stack : undefined;

  res.status(err.status || 500).json({
    error: err.name || 'Error',
    message,
    ...(stack && { stack })
  });
});

// Start server
const server = app.listen(PORT, () => {
  console.log(`\n🚀 Server running on port ${PORT}`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔐 OAuth endpoints:`);
  console.log(`   - Discord: http://localhost:${PORT}/api/auth/discord`);
  console.log(`   - Google:  http://localhost:${PORT}/api/auth/google`);
  console.log(`   - GitHub:  http://localhost:${PORT}/api/auth/github`);
  console.log(`📝 Application endpoints:`); // NEW LINE
  console.log(`   - Submit:  POST http://localhost:${PORT}/api/applications/submit`); // NEW LINE
  console.log(`   - My App:  GET http://localhost:${PORT}/api/applications/my-application`); // NEW LINE
  console.log(`\n✨ Server ready to accept connections\n`);
});

// Graceful shutdown
async function gracefulShutdown(signal) {
  console.log(`\n${signal} received. Starting graceful shutdown...`);

  // Stop accepting new connections
  server.close(async () => {
    console.log('🔒 HTTP server closed');

    try {
      // Close database connection
      await mongoose.connection.close();
      console.log('📊 MongoDB connection closed');

      console.log('✅ Graceful shutdown completed');
      process.exit(0);
    } catch (err) {
      console.error('❌ Error during shutdown:', err);
      process.exit(1);
    }
  });

  // Force shutdown after 10 seconds
  setTimeout(() => {
    console.error('⚠️  Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
  // In production, you might want to log this to a monitoring service
  if (!isDevelopment) {
    gracefulShutdown('UNHANDLED_REJECTION');
  }
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  // Always exit on uncaught exception
  gracefulShutdown('UNCAUGHT_EXCEPTION');
});

export default app;
