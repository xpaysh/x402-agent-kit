const http = require('http');
const url = require('url');

// Simple mock facilitator for local development
// In production, use a real x402 facilitator service

const PORT = process.env.PORT || 3000;

// Mock transaction storage
const transactions = new Map();

function generateTxHash() {
  return '0x' + Math.random().toString(16).substr(2, 64);
}

function handleRequest(req, res) {
  const parsedUrl = url.parse(req.url, true);
  const path = parsedUrl.pathname;
  const method = req.method;

  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Payment');

  if (method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  // Health check
  if (path === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'healthy',
      service: 'x402-facilitator-mock',
      timestamp: new Date().toISOString()
    }));
    return;
  }

  // Payment verification endpoint
  if (path === '/verify' && method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        const { amount, payTo, signature, timestamp } = data;

        // Mock verification (always succeeds for testing)
        const txHash = generateTxHash();
        const verification = {
          valid: true,
          transactionHash: txHash,
          amount: parseFloat(amount),
          payTo,
          timestamp: timestamp || new Date().toISOString(),
          blockNumber: Math.floor(Math.random() * 1000000) + 1000000,
          confirmations: 12
        };

        transactions.set(txHash, verification);

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(verification));
      } catch (error) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid request body' }));
      }
    });
    return;
  }

  // Payment submission endpoint
  if (path === '/submit' && method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        const { amount, payTo, privateKey } = data;

        // Mock payment submission (simulates blockchain transaction)
        const txHash = generateTxHash();
        const payment = {
          transactionHash: txHash,
          amount: parseFloat(amount),
          payTo,
          status: 'confirmed',
          timestamp: new Date().toISOString(),
          blockNumber: Math.floor(Math.random() * 1000000) + 1000000,
          gasUsed: Math.floor(Math.random() * 21000) + 21000,
          gasPriceGwei: Math.floor(Math.random() * 20) + 10
        };

        transactions.set(txHash, payment);

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(payment));
      } catch (error) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid payment request' }));
      }
    });
    return;
  }

  // Get transaction status
  if (path.startsWith('/transaction/')) {
    const txHash = path.split('/')[2];
    const transaction = transactions.get(txHash);

    if (!transaction) {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Transaction not found' }));
      return;
    }

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(transaction));
    return;
  }

  // List recent transactions
  if (path === '/transactions' && method === 'GET') {
    const recentTxs = Array.from(transactions.values())
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 10);

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      transactions: recentTxs,
      total: transactions.size
    }));
    return;
  }

  // API info
  if (path === '/' || path === '/api') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      name: 'x402 Facilitator Mock',
      version: '1.0.0',
      description: 'Mock facilitator service for x402 local development',
      endpoints: {
        'POST /verify': 'Verify payment signature',
        'POST /submit': 'Submit payment transaction',
        'GET /transaction/:hash': 'Get transaction status',
        'GET /transactions': 'List recent transactions',
        'GET /health': 'Health check'
      },
      chainId: 84532,
      network: 'base-sepolia',
      mockMode: true
    }));
    return;
  }

  // 404
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found' }));
}

const server = http.createServer(handleRequest);

server.listen(PORT, () => {
  console.log(`🔗 x402 Facilitator Mock running on port ${PORT}`);
  console.log(`📋 API documentation: http://localhost:${PORT}/api`);
  console.log(`❤️  Health check: http://localhost:${PORT}/health`);
  console.log('⚠️  WARNING: This is a mock service for development only!');
});