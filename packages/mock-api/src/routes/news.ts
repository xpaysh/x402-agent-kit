import { Router } from 'express';

export const newsRoutes = Router();

// Mock news articles database
const mockNews = [
  {
    id: '1',
    title: 'AI Agents Show Promise in Autonomous Trading',
    description: 'Recent developments in AI agent technology demonstrate significant improvements in autonomous cryptocurrency trading strategies.',
    content: 'Artificial intelligence agents are increasingly being deployed for autonomous trading operations, showing remarkable improvements in both efficiency and profitability. These systems can process vast amounts of market data in real-time and execute trades without human intervention.',
    author: 'Tech Reporter',
    source: 'AI Daily',
    category: 'technology',
    publishedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
    url: 'https://example.com/ai-agents-trading'
  },
  {
    id: '2',
    title: 'Cryptocurrency Market Reaches New Highs',
    description: 'Major cryptocurrencies experience significant gains as institutional adoption continues to grow.',
    content: 'The cryptocurrency market has seen substantial growth this week, with Bitcoin and Ethereum leading the charge. Institutional investors continue to show increased interest in digital assets as a hedge against traditional market volatility.',
    author: 'Financial Analyst',
    source: 'Crypto News',
    category: 'finance',
    publishedAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(), // 4 hours ago
    url: 'https://example.com/crypto-highs'
  },
  {
    id: '3',
    title: 'Climate Change Impacts Global Weather Patterns',
    description: 'Scientists report unprecedented changes in weather systems worldwide.',
    content: 'Climate researchers have documented significant shifts in global weather patterns, with implications for agriculture, urban planning, and disaster preparedness. The data suggests accelerating changes in precipitation and temperature distributions.',
    author: 'Science Correspondent',
    source: 'Weather Today',
    category: 'science',
    publishedAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(), // 6 hours ago
    url: 'https://example.com/climate-weather'
  },
  {
    id: '4',
    title: 'New Payment Protocol Revolutionizes Micropayments',
    description: 'x402 protocol enables seamless integration of payments into web requests.',
    content: 'The x402 payment protocol is transforming how digital services handle micropayments. By leveraging HTTP 402 status codes and blockchain technology, the protocol enables automatic payment processing for API calls and digital content.',
    author: 'Blockchain Reporter',
    source: 'Payment Tech',
    category: 'technology',
    publishedAt: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(), // 8 hours ago
    url: 'https://example.com/x402-protocol'
  },
  {
    id: '5',
    title: 'Global Markets Show Resilience Amid Uncertainty',
    description: 'Financial markets demonstrate stability despite geopolitical tensions.',
    content: 'Major stock indices have maintained steady performance this quarter, with technology and healthcare sectors leading growth. Analysts attribute this resilience to strong corporate earnings and continued innovation in key industries.',
    author: 'Market Analyst',
    source: 'Financial Times',
    category: 'finance',
    publishedAt: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(), // 12 hours ago
    url: 'https://example.com/global-markets'
  }
];

newsRoutes.get('/', (req, res) => {
  const category = req.query.category as string;
  const limit = parseInt(req.query.limit as string) || 10;
  const query = req.query.q as string;
  
  let filteredNews = [...mockNews];
  
  // Filter by category
  if (category) {
    filteredNews = filteredNews.filter(article => 
      article.category.toLowerCase() === category.toLowerCase()
    );
  }
  
  // Filter by search query
  if (query) {
    const searchTerm = query.toLowerCase();
    filteredNews = filteredNews.filter(article =>
      article.title.toLowerCase().includes(searchTerm) ||
      article.description.toLowerCase().includes(searchTerm) ||
      article.content.toLowerCase().includes(searchTerm)
    );
  }
  
  // Limit results
  filteredNews = filteredNews.slice(0, limit);
  
  res.json({
    data: {
      articles: filteredNews,
      totalResults: filteredNews.length,
      query: query || null,
      category: category || null
    },
    timestamp: new Date().toISOString(),
    cost: 0.02,
    currency: 'USDC'
  });
});

newsRoutes.get('/categories', (req, res) => {
  const categories = [...new Set(mockNews.map(article => article.category))];
  
  res.json({
    data: {
      categories,
      articlesPerCategory: categories.reduce((acc, cat) => {
        acc[cat] = mockNews.filter(article => article.category === cat).length;
        return acc;
      }, {} as Record<string, number>)
    },
    timestamp: new Date().toISOString(),
    cost: 0.02,
    currency: 'USDC'
  });
});

newsRoutes.get('/trending', (req, res) => {
  // Return top 3 most recent articles as "trending"
  const trending = mockNews
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
    .slice(0, 3)
    .map(article => ({
      ...article,
      trending_score: Math.floor(Math.random() * 100) + 50 // Mock trending score
    }));
  
  res.json({
    data: {
      articles: trending
    },
    timestamp: new Date().toISOString(),
    cost: 0.02,
    currency: 'USDC'
  });
});

newsRoutes.get('/:id', (req, res) => {
  const articleId = req.params.id;
  const article = mockNews.find(a => a.id === articleId);
  
  if (!article) {
    return res.status(404).json({
      error: 'Article not found',
      articleId
    });
  }
  
  res.json({
    data: {
      article: {
        ...article,
        wordCount: article.content.split(' ').length,
        readingTime: Math.ceil(article.content.split(' ').length / 200) // Average reading speed
      }
    },
    timestamp: new Date().toISOString(),
    cost: 0.02,
    currency: 'USDC'
  });
});