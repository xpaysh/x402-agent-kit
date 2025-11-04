import { Router } from 'express';

export const analysisRoutes = Router();

// Mock data analysis functions
const performStatisticalAnalysis = (data: number[]) => {
  const n = data.length;
  const sum = data.reduce((a, b) => a + b, 0);
  const mean = sum / n;
  
  const variance = data.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / n;
  const stdDev = Math.sqrt(variance);
  
  const sorted = [...data].sort((a, b) => a - b);
  const median = n % 2 === 0 
    ? (sorted[n/2 - 1] + sorted[n/2]) / 2
    : sorted[Math.floor(n/2)];
  
  return {
    count: n,
    sum,
    mean: Number(mean.toFixed(4)),
    median: Number(median.toFixed(4)),
    standardDeviation: Number(stdDev.toFixed(4)),
    variance: Number(variance.toFixed(4)),
    min: Math.min(...data),
    max: Math.max(...data),
    range: Math.max(...data) - Math.min(...data)
  };
};

const performCorrelationAnalysis = (x: number[], y: number[]) => {
  const n = Math.min(x.length, y.length);
  const xTrimmed = x.slice(0, n);
  const yTrimmed = y.slice(0, n);
  
  const xMean = xTrimmed.reduce((a, b) => a + b, 0) / n;
  const yMean = yTrimmed.reduce((a, b) => a + b, 0) / n;
  
  const numerator = xTrimmed.reduce((acc, val, i) => 
    acc + (val - xMean) * (yTrimmed[i] - yMean), 0
  );
  
  const xVariance = xTrimmed.reduce((acc, val) => acc + Math.pow(val - xMean, 2), 0);
  const yVariance = yTrimmed.reduce((acc, val) => acc + Math.pow(val - yMean, 2), 0);
  
  const correlation = numerator / Math.sqrt(xVariance * yVariance);
  
  return {
    correlation: Number(correlation.toFixed(4)),
    strength: Math.abs(correlation) > 0.7 ? 'strong' : 
             Math.abs(correlation) > 0.3 ? 'moderate' : 'weak',
    direction: correlation > 0 ? 'positive' : correlation < 0 ? 'negative' : 'none'
  };
};

analysisRoutes.post('/statistical', (req, res) => {
  const { data, type = 'descriptive' } = req.body;
  
  if (!data || !Array.isArray(data)) {
    return res.status(400).json({
      error: 'Invalid data format. Expected array of numbers.',
      example: { data: [1, 2, 3, 4, 5] }
    });
  }
  
  if (data.some(val => typeof val !== 'number')) {
    return res.status(400).json({
      error: 'All data points must be numbers'
    });
  }
  
  try {
    const analysis = performStatisticalAnalysis(data);
    
    // Add additional insights based on the data
    const insights = [];
    
    if (analysis.standardDeviation / analysis.mean > 0.5) {
      insights.push('High variability detected in the dataset');
    }
    
    if (Math.abs(analysis.mean - analysis.median) > analysis.standardDeviation * 0.5) {
      insights.push('Data shows signs of skewness');
    }
    
    if (analysis.range > analysis.standardDeviation * 6) {
      insights.push('Potential outliers detected');
    }
    
    res.json({
      data: {
        analysis,
        insights,
        recommendations: [
          'Consider visualizing the data distribution',
          'Check for outliers that might affect analysis',
          'Consider normalizing data if comparing different scales'
        ]
      },
      processingTime: `${Math.random() * 500 + 100}ms`,
      timestamp: new Date().toISOString(),
      cost: 0.05,
      currency: 'USDC'
    });
  } catch (error: any) {
    res.status(500).json({
      error: 'Analysis failed',
      message: error.message
    });
  }
});

analysisRoutes.post('/correlation', (req, res) => {
  const { x, y, labels } = req.body;
  
  if (!x || !y || !Array.isArray(x) || !Array.isArray(y)) {
    return res.status(400).json({
      error: 'Invalid data format. Expected arrays x and y.',
      example: { 
        x: [1, 2, 3, 4, 5], 
        y: [2, 4, 6, 8, 10],
        labels: ['Series X', 'Series Y'] 
      }
    });
  }
  
  if (x.length !== y.length) {
    return res.status(400).json({
      error: 'Arrays x and y must have the same length'
    });
  }
  
  try {
    const correlation = performCorrelationAnalysis(x, y);
    const xStats = performStatisticalAnalysis(x);
    const yStats = performStatisticalAnalysis(y);
    
    const insights = [];
    
    if (Math.abs(correlation.correlation) > 0.8) {
      insights.push(`Very strong ${correlation.direction} correlation detected`);
    } else if (Math.abs(correlation.correlation) > 0.6) {
      insights.push(`Strong ${correlation.direction} correlation detected`);
    } else if (Math.abs(correlation.correlation) < 0.1) {
      insights.push('Variables appear to be independent');
    }
    
    res.json({
      data: {
        correlation,
        xStatistics: xStats,
        yStatistics: yStats,
        insights,
        labels: labels || ['X', 'Y']
      },
      processingTime: `${Math.random() * 300 + 150}ms`,
      timestamp: new Date().toISOString(),
      cost: 0.05,
      currency: 'USDC'
    });
  } catch (error: any) {
    res.status(500).json({
      error: 'Correlation analysis failed',
      message: error.message
    });
  }
});

analysisRoutes.post('/trend', (req, res) => {
  const { data, timepoints } = req.body;
  
  if (!data || !Array.isArray(data)) {
    return res.status(400).json({
      error: 'Invalid data format. Expected array of numbers.',
      example: { 
        data: [10, 12, 15, 18, 20],
        timepoints: ['2024-01', '2024-02', '2024-03', '2024-04', '2024-05']
      }
    });
  }
  
  try {
    const n = data.length;
    
    // Calculate linear trend (simple linear regression)
    const x = Array.from({ length: n }, (_, i) => i + 1);
    const correlation = performCorrelationAnalysis(x, data);
    
    // Calculate trend slope
    const xMean = x.reduce((a, b) => a + b, 0) / n;
    const yMean = data.reduce((a, b) => a + b, 0) / n;
    
    const slope = x.reduce((acc, val, i) => 
      acc + (val - xMean) * (data[i] - yMean), 0
    ) / x.reduce((acc, val) => acc + Math.pow(val - xMean, 2), 0);
    
    const intercept = yMean - slope * xMean;
    
    // Generate trend predictions
    const trendLine = x.map(val => slope * val + intercept);
    const nextPrediction = slope * (n + 1) + intercept;
    
    const analysis = {
      trendDirection: slope > 0 ? 'increasing' : slope < 0 ? 'decreasing' : 'stable',
      slope: Number(slope.toFixed(4)),
      intercept: Number(intercept.toFixed(4)),
      correlation: correlation.correlation,
      trendStrength: correlation.strength,
      trendLine: trendLine.map(val => Number(val.toFixed(2))),
      nextPrediction: Number(nextPrediction.toFixed(2))
    };
    
    const insights = [];
    
    if (Math.abs(slope) > (Math.max(...data) - Math.min(...data)) / n * 0.1) {
      insights.push(`Clear ${analysis.trendDirection} trend detected`);
    }
    
    if (Math.abs(correlation.correlation) > 0.7) {
      insights.push('Strong linear relationship with time');
    }
    
    res.json({
      data: {
        analysis,
        insights,
        timepoints: timepoints || x.map(val => `Period ${val}`)
      },
      processingTime: `${Math.random() * 400 + 200}ms`,
      timestamp: new Date().toISOString(),
      cost: 0.05,
      currency: 'USDC'
    });
  } catch (error: any) {
    res.status(500).json({
      error: 'Trend analysis failed',
      message: error.message
    });
  }
});

// Get available analysis types
analysisRoutes.get('/types', (req, res) => {
  res.json({
    data: {
      availableAnalyses: [
        {
          type: 'statistical',
          method: 'POST',
          endpoint: '/api/analyze/statistical',
          description: 'Descriptive statistics for numerical data',
          cost: 0.05,
          parameters: ['data: number[]']
        },
        {
          type: 'correlation',
          method: 'POST', 
          endpoint: '/api/analyze/correlation',
          description: 'Correlation analysis between two variables',
          cost: 0.05,
          parameters: ['x: number[]', 'y: number[]', 'labels?: string[]']
        },
        {
          type: 'trend',
          method: 'POST',
          endpoint: '/api/analyze/trend',
          description: 'Time series trend analysis and prediction',
          cost: 0.05,
          parameters: ['data: number[]', 'timepoints?: string[]']
        }
      ]
    },
    timestamp: new Date().toISOString(),
    cost: 0.05,
    currency: 'USDC'
  });
});