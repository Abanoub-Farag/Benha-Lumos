import express from 'express';
import cors from 'cors';
import routes from './routes/index.js';
import errorHandler from './middlewares/error.middleware.js';
import createCorsOriginValidator from './config/cors.js';

const app = express();

const corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:3000';
app.use(cors({
  origin: createCorsOriginValidator(corsOrigin),
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/dashboard', (req, res, next) => {
  console.log('[DASHBOARD ROUTE HIT]', req.method, req.originalUrl);
  next();
});

app.use('/api', routes);

// Global Error Handler
app.use(errorHandler);

export default app;
