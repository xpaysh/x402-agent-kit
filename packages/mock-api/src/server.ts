import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { x402 } from 'x402-express';

// Import route handlers
import { weatherRoutes } from './routes/weather';
import { cryptoRoutes } from './routes/crypto';
import { newsRoutes } from './routes/news';
import { analysisRoutes } from './routes/analysis';
import { freeRoutes } from './routes/free';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('combined'));
app.use(express.json());

// Health check endpoint (free)
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// Free endpoints (no payment required)
app.use('/api/free', freeRoutes);

// X402 configuration
const x402Config = {
  facilitatorUrl: process.env.FACILITATOR_URL || 'http://localhost:3000',
  chainId: parseInt(process.env.CHAIN_ID || '84532'), // Base Sepolia
  payTo: process.env.PAY_TO_ADDRESS || '0x742d35Cc6631C0532925a3b8D000cE3D';
};

// Protected endpoints (require payment)
app.use('/api/weather', x402({ amount: '0.01', ...x402Config }), weatherRoutes);
app.use('/api/crypto', x402({ amount: '0.005', ...x402Config }), cryptoRoutes);
app.use('/api/news', x402({ amount: '0.02', ...x402Config }), newsRoutes);
app.use('/api/analyze', x402({ amount: '0.05', ...x402Config }), analysisRoutes);

// API documentation endpoint (free)
app.get('/api', (req, res) => {
  res.json({
    name: 'x402 Mock API',
    description: 'Mock API server with x402-protected endpoints for testing agents',
    version: '0.1.0',
    endpoints: {
      free: {
        '/health': 'Health check endpoint',
        '/api/free/time': 'Current server time',
        '/api/free/echo': 'Echo any JSON payload',
      },
      paid: {
        '/api/weather': 'Weather data ($0.01 per request)',
        '/api/crypto': 'Cryptocurrency prices ($0.005 per request)',
        '/api/news': 'News articles ($0.02 per request)',
        '/api/analyze': 'Data analysis ($0.05 per request)',
      }
    },
    configuration: {
      chainId: x402Config.chainId,
      facilitatorUrl: x402Config.facilitatorUrl,
      payTo: x402Config.payTo
    }
  });
});

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: err.message,
    timestamp: new Date().toISOString()
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not found',
    message: `Endpoint ${req.method} ${req.path} not found`,
    availableEndpoints: '/api'
  });
});

app.listen(PORT, () => {
  console.log(`🚀 x402 Mock API Server running on port ${PORT}`);
  console.log(`📄 API documentation available at http://localhost:${PORT}/api`);
  console.log(`🔒 Protected endpoints require x402 payments`);
  console.log(`💰 Payment address: ${x402Config.payTo}`);
  console.log(`⛓️  Chain ID: ${x402Config.chainId}`);
});