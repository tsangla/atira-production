import express from 'express';
import cors from 'cors';
// Temporarily use inline AppInfo if import still fails
const AppInfo = { name: 'Atira', version: '0.1.0' };

const app = express();

// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3000'],
  credentials: true,
}));
app.use(express.json());

// Health check
app.get('/', (req, res) => {
  res.json({
    message: `${AppInfo.name} API`,
    version: AppInfo.version,
    status: 'ok',
  });
});

// API routes
app.get('/api/v1/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

export default app;
