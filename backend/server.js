const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const http = require('http');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');
const connectDB = require('./config/db');
const User = require('./models/User');

dotenv.config();

const app = express();
const server = http.createServer(app);

// Middleware
const configuredOrigins = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean)
  : ['http://localhost:3000', 'http://127.0.0.1:3000'];
const allowedOrigins = [...new Set([
  ...configuredOrigins,
  'https://estate-hub-g8rc.vercel.app',
  'https://estate-hub-l6yu.vercel.app',
  'https://estate-hub-hxtq.vercel.app',
  'https://estate-hub-ccny.vercel.app'
].map((origin) => origin.replace(/\/+$/, '')))];
const allowedOriginSet = new Set(allowedOrigins);
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOriginSet.has(origin.replace(/\/+$/, ''))) return callback(null, true);
    return callback(new Error('Origin not allowed by CORS'));
  }
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Health / root check
app.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'EstateHub API',
    health: '/api/health'
  });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'EstateHub API' });
});

// Ensure API requests wait for MongoDB before reaching database-backed routes.
let dbPromise = null;
const ensureDB = () => {
  if (!dbPromise) {
    dbPromise = connectDB().catch((err) => {
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
};

app.use('/api', async (req, res, next) => {
  try {
    await ensureDB();
    next();
  } catch (err) {
    next(err);
  }
});

// API Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/properties', require('./routes/propertyRoutes'));
app.use('/api/inquiries', require('./routes/inquiryRoutes'));
app.use('/api/favorites', require('./routes/favoriteRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/reviews', require('./routes/reviewRoutes'));

app.use('/api', (_req, res) => {
  res.status(404).json({ message: 'API route not found' });
});

// Centralized Error Handler
app.use((err, req, res, next) => {
  if (process.env.NODE_ENV !== 'production') console.error(err.stack);
  if (err.name === 'ValidationError') {
    return res.status(400).json({ message: Object.values(err.errors)[0].message });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid resource ID' });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: 'A record with this value already exists' });
  }
  return res.status(err.statusCode || 500).json({ message: err.message || 'Server error' });
});

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST']
  }
});

io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth && socket.handshake.auth.token;
    if (!token) return next(new Error('Authentication required'));
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (!user || !user.isActive) return next(new Error('Account is unavailable'));
    socket.data.userId = String(user._id);
    return next();
  } catch (_err) {
    return next(new Error('Invalid authentication token'));
  }
});

io.on('connection', (socket) => {
  socket.join(`user:${socket.data.userId}`);
});

app.set('io', io);

const PORT = process.env.PORT || 5000;

if (!process.env.VERCEL) {
  ensureDB()
    .then(() => {
      server.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
    })
    .catch((err) => {
      console.error('Failed to start server:', err);
      process.exit(1);
    });
}

module.exports = app;