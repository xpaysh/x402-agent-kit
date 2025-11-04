import { Router } from 'express';

export const weatherRoutes = Router();

// Mock weather data for various cities
const mockWeatherData = {
  'san francisco': {
    city: 'San Francisco',
    country: 'US',
    temperature: 18,
    humidity: 65,
    windSpeed: 12,
    description: 'Partly cloudy',
    pressure: 1013
  },
  'new york': {
    city: 'New York',
    country: 'US', 
    temperature: 22,
    humidity: 58,
    windSpeed: 8,
    description: 'Clear sky',
    pressure: 1015
  },
  'london': {
    city: 'London',
    country: 'UK',
    temperature: 15,
    humidity: 72,
    windSpeed: 15,
    description: 'Light rain',
    pressure: 1008
  },
  'tokyo': {
    city: 'Tokyo',
    country: 'JP',
    temperature: 25,
    humidity: 60,
    windSpeed: 10,
    description: 'Sunny',
    pressure: 1018
  }
};

weatherRoutes.get('/', (req, res) => {
  const city = (req.query.city as string)?.toLowerCase() || 'san francisco';
  const units = req.query.units as string || 'metric';
  
  let weatherData = mockWeatherData[city as keyof typeof mockWeatherData];
  
  if (!weatherData) {
    // Generate random weather for unknown cities
    weatherData = {
      city: city.replace(/\b\w/g, l => l.toUpperCase()),
      country: 'Unknown',
      temperature: Math.floor(Math.random() * 35) + 5, // 5-40°C
      humidity: Math.floor(Math.random() * 60) + 30, // 30-90%
      windSpeed: Math.floor(Math.random() * 20) + 2, // 2-22 km/h
      description: ['Sunny', 'Cloudy', 'Partly cloudy', 'Rainy', 'Stormy'][Math.floor(Math.random() * 5)],
      pressure: Math.floor(Math.random() * 40) + 990 // 990-1030 hPa
    };
  }

  // Convert temperature if needed
  if (units === 'imperial') {
    weatherData = {
      ...weatherData,
      temperature: Math.round((weatherData.temperature * 9/5) + 32)
    };
  }

  res.json({
    data: weatherData,
    units: units === 'imperial' ? 'fahrenheit' : 'celsius',
    timestamp: new Date().toISOString(),
    cost: 0.01,
    currency: 'USDC'
  });
});

weatherRoutes.get('/forecast', (req, res) => {
  const city = (req.query.city as string) || 'San Francisco';
  const days = parseInt(req.query.days as string) || 5;
  
  const forecast = [];
  for (let i = 0; i < Math.min(days, 7); i++) {
    const date = new Date();
    date.setDate(date.getDate() + i);
    
    forecast.push({
      date: date.toISOString().split('T')[0],
      temperature: {
        min: Math.floor(Math.random() * 15) + 10,
        max: Math.floor(Math.random() * 15) + 20
      },
      humidity: Math.floor(Math.random() * 60) + 30,
      description: ['Sunny', 'Cloudy', 'Partly cloudy', 'Rainy', 'Stormy'][Math.floor(Math.random() * 5)]
    });
  }

  res.json({
    data: {
      city,
      forecast
    },
    timestamp: new Date().toISOString(),
    cost: 0.01,
    currency: 'USDC'
  });
});