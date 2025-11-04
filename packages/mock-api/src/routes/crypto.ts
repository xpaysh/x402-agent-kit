import { Router } from 'express';

export const cryptoRoutes = Router();

// Mock cryptocurrency data
const mockCryptoData = {
  bitcoin: {
    symbol: 'BTC',
    name: 'Bitcoin',
    price: 68500 + (Math.random() - 0.5) * 2000,
    change24h: (Math.random() - 0.5) * 10,
    marketCap: 1.35e12,
    volume24h: 25e9
  },
  ethereum: {
    symbol: 'ETH', 
    name: 'Ethereum',
    price: 2650 + (Math.random() - 0.5) * 200,
    change24h: (Math.random() - 0.5) * 15,
    marketCap: 318e9,
    volume24h: 12e9
  },
  usdc: {
    symbol: 'USDC',
    name: 'USD Coin',
    price: 1.0 + (Math.random() - 0.5) * 0.01,
    change24h: (Math.random() - 0.5) * 0.5,
    marketCap: 34e9,
    volume24h: 5e9
  },
  solana: {
    symbol: 'SOL',
    name: 'Solana',
    price: 180 + (Math.random() - 0.5) * 20,
    change24h: (Math.random() - 0.5) * 20,
    marketCap: 85e9,
    volume24h: 3e9
  }
};

cryptoRoutes.get('/', (req, res) => {
  const symbols = req.query.symbols as string;
  const currency = req.query.currency as string || 'usd';
  
  let result: any = {};
  
  if (symbols) {
    const requestedSymbols = symbols.toLowerCase().split(',');
    for (const symbol of requestedSymbols) {
      if (mockCryptoData[symbol as keyof typeof mockCryptoData]) {
        result[symbol] = {
          ...mockCryptoData[symbol as keyof typeof mockCryptoData],
          price: Number(mockCryptoData[symbol as keyof typeof mockCryptoData].price.toFixed(2)),
          change24h: Number(mockCryptoData[symbol as keyof typeof mockCryptoData].change24h.toFixed(2))
        };
      }
    }
  } else {
    // Return all cryptocurrencies
    result = Object.keys(mockCryptoData).reduce((acc, key) => {
      acc[key] = {
        ...mockCryptoData[key as keyof typeof mockCryptoData],
        price: Number(mockCryptoData[key as keyof typeof mockCryptoData].price.toFixed(2)),
        change24h: Number(mockCryptoData[key as keyof typeof mockCryptoData].change24h.toFixed(2))
      };
      return acc;
    }, {} as any);
  }

  res.json({
    data: result,
    currency: currency.toUpperCase(),
    timestamp: new Date().toISOString(),
    cost: 0.005,
    currency_cost: 'USDC'
  });
});

cryptoRoutes.get('/trending', (req, res) => {
  const trending = [
    {
      rank: 1,
      ...mockCryptoData.bitcoin,
      price: Number(mockCryptoData.bitcoin.price.toFixed(2)),
      change24h: Number(mockCryptoData.bitcoin.change24h.toFixed(2))
    },
    {
      rank: 2,
      ...mockCryptoData.ethereum,
      price: Number(mockCryptoData.ethereum.price.toFixed(2)),
      change24h: Number(mockCryptoData.ethereum.change24h.toFixed(2))
    },
    {
      rank: 3,
      ...mockCryptoData.solana,
      price: Number(mockCryptoData.solana.price.toFixed(2)),
      change24h: Number(mockCryptoData.solana.change24h.toFixed(2))
    }
  ];

  res.json({
    data: trending,
    timestamp: new Date().toISOString(),
    cost: 0.005,
    currency: 'USDC'
  });
});

cryptoRoutes.get('/history/:symbol', (req, res) => {
  const symbol = req.params.symbol.toLowerCase();
  const days = parseInt(req.query.days as string) || 7;
  
  if (!mockCryptoData[symbol as keyof typeof mockCryptoData]) {
    return res.status(404).json({
      error: 'Cryptocurrency not found',
      available: Object.keys(mockCryptoData)
    });
  }

  const basePrice = mockCryptoData[symbol as keyof typeof mockCryptoData].price;
  const history = [];
  
  for (let i = days; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    
    // Generate realistic price movement
    const variation = (Math.random() - 0.5) * 0.1; // ±10% variation
    const price = basePrice * (1 + variation);
    
    history.push({
      date: date.toISOString().split('T')[0],
      price: Number(price.toFixed(2)),
      volume: Math.random() * 1e9
    });
  }

  res.json({
    data: {
      symbol: symbol.toUpperCase(),
      history
    },
    timestamp: new Date().toISOString(),
    cost: 0.005,
    currency: 'USDC'
  });
});