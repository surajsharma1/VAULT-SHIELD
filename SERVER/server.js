const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const connectDB = require('./Config/db');
const { notFound, errorHandler } = require('./middleware/errormiddleware');

dotenv.config();

const app = express();

// Strip trailing slash from CLIENT_URL if present
const clientUrl = (process.env.CLIENT_URL || '').replace(/\/$/, '');

const allowedOrigins = [
  'http://localhost:3000',
  clientUrl,
].filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no origin (curl, Render health checks, mobile apps)
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`CORS: origin ${origin} not allowed`));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));

// Explicitly handle preflight OPTIONS requests for all routes (Express 5 syntax)
app.options('/{*path}', cors(corsOptions));

app.use(express.json());

const authRoutes = require('./routes/authRoutes');
const vaultRoutes = require('./routes/vaultroutes');
const userRoutes = require('./routes/userRoutes');
const securityRoutes = require('./routes/securityRoutes');

app.use('/api/auth', authRoutes);
app.use('/api/vault', vaultRoutes);
app.use('/api/users', userRoutes);
app.use('/api/security', securityRoutes);

app.get('/', (req, res) => {
  res.send('DefendLab API is running...');
});

app.use(notFound);
app.use(errorHandler);

connectDB();

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Allowed origins: ${allowedOrigins.join(', ')}`);
});
