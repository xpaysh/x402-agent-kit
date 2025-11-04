import { Router } from 'express';

export const freeRoutes = Router();

// Free endpoints that don't require payment
freeRoutes.get('/time', (req, res) => {
  const now = new Date();
  
  res.json({
    data: {
      timestamp: now.toISOString(),
      unix: Math.floor(now.getTime() / 1000),
      utc: now.toUTCString(),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      formatted: {
        date: now.toDateString(),
        time: now.toTimeString(),
        iso: now.toISOString()
      }
    },
    cost: 0,
    message: 'This endpoint is free to use'
  });
});

freeRoutes.post('/echo', (req, res) => {
  const body = req.body;
  const headers = req.headers;
  
  res.json({
    data: {
      method: req.method,
      url: req.url,
      body,
      headers: {
        'content-type': headers['content-type'],
        'user-agent': headers['user-agent'],
        'accept': headers['accept']
      },
      timestamp: new Date().toISOString()
    },
    cost: 0,
    message: 'This endpoint is free to use'
  });
});

freeRoutes.get('/health', (req, res) => {
  res.json({
    data: {
      status: 'healthy',
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      version: process.version,
      platform: process.platform
    },
    cost: 0,
    message: 'This endpoint is free to use'
  });
});

freeRoutes.get('/quote', (req, res) => {
  const quotes = [
    "The future belongs to organizations that can turn today's information into tomorrow's insight.",
    "Data is the new oil, but insights are the refined fuel that powers innovation.",
    "In the age of AI, the most valuable currency is not data itself, but the ability to ask the right questions.",
    "Automation is not about replacing humans, but about empowering them to focus on what matters most.",
    "The best payment systems are the ones you never have to think about."
  ];
  
  const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];
  
  res.json({
    data: {
      quote: randomQuote,
      author: 'Tech Wisdom',
      category: 'technology'
    },
    cost: 0,
    message: 'This endpoint is free to use'
  });
});