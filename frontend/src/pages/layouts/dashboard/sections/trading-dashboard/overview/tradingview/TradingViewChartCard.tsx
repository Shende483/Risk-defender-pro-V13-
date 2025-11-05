


import React, { useEffect, useState, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { Container, Typography, FormControl, InputLabel, Select, MenuItem, Card, CardContent, Table, TableHead, TableRow, TableCell, TableBody, Box } from '@mui/material';
import type { SelectChangeEvent } from '@mui/material/Select';


type IndicatorData = {
  [symbol: string]: {
    [timeframe: string]: {
      ema50: number;
      ema200: number;
      rsi: number;
      macd: { macd: number; signal: number; histogram: number };
      vwap: number;
      pivotPoints: { pivot: number; r1: number; s1: number; r2: number; s2: number };
      pivotHighLow: { high: number; low: number };
      volumeProfile: { highVolume: number; lowVolume: number };
      nadarayaWatson: { upper: number; lower: number };
      srv2KeyLevels: { support: number; resistance: number };
      candlestickPatterns: string;
      bollingerBands: { upper: number; lower: number; middle: number };
    };
  };
};

const Dashboard: React.FC = () => {
  const [indicators, setIndicators] = useState<IndicatorData | null>(null);
  const [selectedSymbol, setSelectedSymbol] = useState<string>('EURUSD');
  const [socket, setSocket] = useState<Socket | null>(null);
  const [updatedCells, setUpdatedCells] = useState<{ [key: string]: 'increase' | 'decrease' }>({});
  const prevIndicators = useRef<IndicatorData | null>(null);
  const lastValidIndicators = useRef<IndicatorData | null>(null);

  const symbols = [
    'EURUSD',
    'GBPUSD', 'USDJPY',
    'XAUUSD+', 'XAGUSD', 'UKOUSD',
    'NAS100.r', 'SP500.r', 'GER40.r', 'DJ30.r',
    'BTCUSD', 'ETHUSD', 'LTCUSD',
  ];

  const timeframes = ['1m', '3m', '5m', '15m', '30m', '1h', '2h', '4h', '1d', '1w'];

  useEffect(() => {
    const token = localStorage.getItem('access_token');

    const newSocket = io('http://localhost:3040', {
      auth: { token },
    });

    newSocket.on('connect', () => {
      console.log('✅ Connected to WebSocket server:', newSocket.id);
      newSocket.emit('select-symbol', { symbol: selectedSymbol });
    });

    newSocket.on('market-indicators', (data: IndicatorData) => {
      console.log('📈 Indicator data:', data);
      const newUpdatedCells: { [key: string]: 'increase' | 'decrease' } = {};

      // Validate incoming data for selected symbol
      if (!data || !data[selectedSymbol]) {
        console.warn('Received invalid or incomplete indicator data');
        return;
      }

      // Merge and update state
      setIndicators((prev) => {
        const mergedData = { ...prev, [selectedSymbol]: { ...prev?.[selectedSymbol], ...data[selectedSymbol] } };
        let isValid = false;

        // Check if at least one timeframe has complete data
        timeframes.forEach((timeframe) => {
          if (mergedData[selectedSymbol]?.[timeframe]) {
            const indicators = mergedData[selectedSymbol][timeframe];
            if (
              indicators.ema50 !== undefined &&
              indicators.ema200 !== undefined &&
              indicators.rsi !== undefined &&
              indicators.macd !== undefined &&
              indicators.vwap !== undefined &&
              indicators.pivotPoints !== undefined &&
              indicators.pivotHighLow !== undefined &&
              indicators.volumeProfile !== undefined &&
              indicators.nadarayaWatson !== undefined &&
              indicators.srv2KeyLevels !== undefined &&
              indicators.candlestickPatterns !== undefined &&
              indicators.bollingerBands !== undefined
            ) {
              isValid = true;
            }
          }
        });

        if (!isValid) {
          console.warn('No complete timeframe data, retaining previous state');
          return prev || lastValidIndicators.current || null;
        }

        // Update change highlights
        if (prevIndicators.current && mergedData[selectedSymbol]) {
          timeframes.forEach((timeframe) => {
            indicatorDefinitions.forEach((indicator) => {
              const key = `${selectedSymbol}-${timeframe}-${indicator.key}`;
              const currentValue = mergedData[selectedSymbol][timeframe]?.[indicator.key as IndicatorKey];
              const prevValue = prevIndicators.current?.[selectedSymbol]?.[timeframe]?.[indicator.key as IndicatorKey];

              if (currentValue !== undefined && prevValue !== undefined) {
                if (typeof currentValue === 'number' && typeof prevValue === 'number') {
                  if (currentValue > prevValue) {
                    newUpdatedCells[key] = 'increase';
                  } else if (currentValue < prevValue) {
                    newUpdatedCells[key] = 'decrease';
                  }
                } else if (typeof currentValue === 'object' && typeof prevValue === 'object') {
                  if (JSON.stringify(currentValue) !== JSON.stringify(prevValue)) {
                    newUpdatedCells[key] = 'increase'; // Treat object changes as increase for highlight
                  }
                }
              }
            });
          });
        }

        prevIndicators.current = prev;
        lastValidIndicators.current = mergedData;
        return mergedData;
      });

      setUpdatedCells(newUpdatedCells);

      // Clear highlight after 0.5 seconds
      setTimeout(() => setUpdatedCells({}), 500);
    });

    newSocket.on('disconnect', () => {
      console.log('❌ Disconnected from WebSocket server');
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, []);

  useEffect(() => {
    if (socket && selectedSymbol) {
      socket.emit('select-symbol', { symbol: selectedSymbol });
    }
  }, [selectedSymbol, socket]);

  const handleSymbolChange = (event: SelectChangeEvent<string>) => {
    setSelectedSymbol(event.target.value as string);
  };

  type IndicatorKey =
    | 'ema50'
    | 'ema200'
    | 'rsi'
    | 'macd'
    | 'vwap'
    | 'pivotPoints'
    | 'pivotHighLow'
    | 'volumeProfile'
    | 'nadarayaWatson'
    | 'srv2KeyLevels'
    | 'candlestickPatterns'
    | 'bollingerBands';

  type IndicatorDefinition =
    | { name: 'EMA50'; key: 'ema50'; format: (val: number) => string }
    | { name: 'EMA200'; key: 'ema200'; format: (val: number) => string }
    | { name: 'RSI'; key: 'rsi'; format: (val: number) => string }
    | { name: 'MACD'; key: 'macd'; format: (val: { macd: number; signal: number; histogram: number }) => string }
    | { name: 'VWAP'; key: 'vwap'; format: (val: number) => string }
    | { name: 'Pivot Points'; key: 'pivotPoints'; format: (val: { pivot: number; r1: number; s1: number; r2: number; s2: number }) => string }
    | { name: 'Pivot High/Low'; key: 'pivotHighLow'; format: (val: { high: number; low: number }) => string }
    | { name: 'Volume Profile'; key: 'volumeProfile'; format: (val: { highVolume: number; lowVolume: number }) => string }
    | { name: 'Nadaraya Watson'; key: 'nadarayaWatson'; format: (val: { upper: number; lower: number }) => string }
    | { name: 'SRV2 Key Levels'; key: 'srv2KeyLevels'; format: (val: { support: number; resistance: number }) => string }
    | { name: 'Candlestick Patterns'; key: 'candlestickPatterns'; format: (val: string) => string }
    | { name: 'Bollinger Bands'; key: 'bollingerBands'; format: (val: { upper: number; lower: number; middle: number }) => string };

  const indicatorDefinitions: IndicatorDefinition[] = [
    { name: 'EMA50', key: 'ema50', format: (val: number) => val.toFixed(4) },
    { name: 'EMA200', key: 'ema200', format: (val: number) => val.toFixed(4) },
    { name: 'RSI', key: 'rsi', format: (val: number) => val.toFixed(2) },
    {
      name: 'MACD',
      key: 'macd',
      format: (val: { macd: number; signal: number; histogram: number }) =>
        `MACD: ${val.macd.toFixed(4)}, Signal: ${val.signal.toFixed(4)}, Histogram: ${val.histogram.toFixed(4)}`,
    },
    { name: 'VWAP', key: 'vwap', format: (val: number) => val.toFixed(4) },
    {
      name: 'Pivot Points',
      key: 'pivotPoints',
      format: (val: { pivot: number; r1: number; s1: number; r2: number; s2: number }) =>
        `Pivot: ${val.pivot.toFixed(4)}, R1: ${val.r1.toFixed(4)}, S1: ${val.s1.toFixed(4)}, R2: ${val.r2.toFixed(4)}, S2: ${val.s2.toFixed(4)}`,
    },
    {
      name: 'Pivot High/Low',
      key: 'pivotHighLow',
      format: (val: { high: number; low: number }) => `High: ${val.high.toFixed(4)}, Low: ${val.low.toFixed(4)}`,
    },
    {
      name: 'Volume Profile',
      key: 'volumeProfile',
      format: (val: { highVolume: number; lowVolume: number }) =>
        `High: ${val.highVolume.toFixed(2)}, Low: ${val.lowVolume.toFixed(2)}`,
    },
    {
      name: 'Nadaraya Watson',
      key: 'nadarayaWatson',
      format: (val: { upper: number; lower: number }) => `Upper: ${val.upper.toFixed(4)}, Lower: ${val.lower.toFixed(4)}`,
    },
    {
      name: 'SRV2 Key Levels',
      key: 'srv2KeyLevels',
      format: (val: { support: number; resistance: number }) =>
        `Support: ${val.support.toFixed(4)}, Resistance: ${val.resistance.toFixed(4)}`,
    },
    { name: 'Candlestick Patterns', key: 'candlestickPatterns', format: (val: string) => val },
    {
      name: 'Bollinger Bands',
      key: 'bollingerBands',
      format: (val: { upper: number; lower: number; middle: number }) =>
        `Upper: ${val.upper.toFixed(4)}, Lower: ${val.lower.toFixed(4)}, Middle: ${val.middle.toFixed(4)}`,
    },
  ];

  return (
    <Box sx={{ bgcolor: 'background.default', minHeight: '100vh' }}>
    
      <Container maxWidth="lg" sx={{ py: 10 }}>
        <Typography variant="h4" gutterBottom sx={{ fontWeight: 600, color: 'text.primary' }}>
          📡 Live Indicator Dashboard
        </Typography>

        <Card sx={{ mb: 4, borderRadius: 3, boxShadow: 4 }}>
          <CardContent>
            <FormControl fullWidth variant="outlined">
              <InputLabel id="symbol-select-label">Select Symbol</InputLabel>
              <Select
                labelId="symbol-select-label"
                id="symbol-select"
                value={selectedSymbol}
                onChange={handleSymbolChange}
                label="Select Symbol"
              >
                {symbols.map((symbol) => (
                  <MenuItem key={symbol} value={symbol}>
                    {symbol}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </CardContent>
        </Card>

        <Card sx={{ borderRadius: 3, boxShadow: 4, overflow: 'auto' }}>
          <CardContent>
            <Typography variant="h5" gutterBottom sx={{ color: 'text.primary' }}>
              🔔 Indicators for {selectedSymbol}
            </Typography>
            {lastValidIndicators.current && lastValidIndicators.current[selectedSymbol] ? (
              <Box sx={{ overflowX: 'auto' }}>
                <Table sx={{ minWidth: 650 }}>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600, bgcolor: 'background.paper' }}>Indicator</TableCell>
                      {timeframes.map((timeframe) => (
                        <TableCell key={timeframe} align="center" sx={{ fontWeight: 600, bgcolor: 'background.paper' }}>
                          {timeframe}
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {indicatorDefinitions.map((indicator) => (
                      <TableRow key={indicator.name}>
                        <TableCell sx={{ fontWeight: 500 }}>{indicator.name}</TableCell>
                        {timeframes.map((timeframe) => {
                          const currentValue = lastValidIndicators.current?.[selectedSymbol]?.[timeframe]?.[indicator.key as IndicatorKey];
                          const key = `${selectedSymbol}-${timeframe}-${indicator.key}`;
                          const changeType = updatedCells[key];
                          return (
                            <TableCell
                              key={timeframe}
                              align="center"
                              sx={{
                                transition: 'background-color 0.5s ease',
                                backgroundColor: changeType === 'increase' ? 'success.light' : changeType === 'decrease' ? 'error.light' : 'transparent',
                              }}
                            >
                              {currentValue !== undefined
                                ? indicator.format(currentValue as never)
                                : 'N/A'}
                            </TableCell>
                          );
                        })}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Box>
            ) : (
              <Typography color="text.secondary">Waiting for indicator data...</Typography>
            )}
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
};

export default Dashboard;


/*
import { useEffect, useRef } from 'react';
import { createChart, IChartApi, ISeriesApi } from 'lightweight-charts';

const candlestickData = [
  { symbol: 'BTCUSDT', interval: '1M', time: 1672531200, open: 16537.5, high: 23962.7, low: 16488, close: 23119.4, volume: 14732180.645 },
  { symbol: 'BTCUSDT', interval: '1M', time: 1675209600, open: 23119.5, high: 25347.6, low: 21338, close: 23129.6, volume: 15025197.415 },
  { symbol: 'BTCUSDT', interval: '1M', time: 1677628800, open: 23129.7, high: 29184.8, low: 19521.6, close: 28454.9, volume: 23317458.541 },
  { symbol: 'BTCUSDT', interval: '1M', time: 1680307200, open: 28454.8, high: 31059, low: 26919.3, close: 29223, volume: 14654208.219 },
  { symbol: 'BTCUSDT', interval: '1M', time: 1682899200, open: 29223, high: 29840, low: 25751, close: 27201.1, volume: 13328157.284 },
  { symbol: 'BTCUSDT', interval: '1M', time: 1685577600, open: 27201.1, high: 31500, low: 24777, close: 30460.2, volume: 14099299.273 },
  { symbol: 'BTCUSDT', interval: '1M', time: 1688169600, open: 30460.2, high: 31850, low: 28830, close: 29220.8, volume: 9227366.898 },
  { symbol: 'BTCUSDT', interval: '1M', time: 1690848000, open: 29220.8, high: 30250, low: 24581, close: 25928, volume: 9175661.582 },
  { symbol: 'BTCUSDT', interval: '1M', time: 1693526400, open: 25928, high: 27480, low: 24888, close: 26950.9, volume: 7742225.111 },
  { symbol: 'BTCUSDT', interval: '1M', time: 1696118400, open: 26951, high: 35981.9, low: 26525, close: 34651.4, volume: 10786596.913 },
  { symbol: 'BTCUSDT', interval: '1M', time: 1698796800, open: 34651.4, high: 38500, low: 34076, close: 37716.8, volume: 8833024.282 },
  { symbol: 'BTCUSDT', interval: '1M', time: 1701388800, open: 37716.9, high: 44779.3, low: 37600, close: 42314, volume: 9246463.291 },
  { symbol: 'BTCUSDT', interval: '1M', time: 1704067200, open: 42314, high: 49027.5, low: 38545, close: 42560.5, volume: 9959019.399 },
  { symbol: 'BTCUSDT', interval: '1M', time: 1706745600, open: 42560.5, high: 64300, low: 41866.8, close: 61203.3, volume: 8945253.551 },
  { symbol: 'BTCUSDT', interval: '1M', time: 1709251200, open: 61203.3, high: 73881.4, low: 59112, close: 71363, volume: 11716883.91 },
  { symbol: 'BTCUSDT', interval: '1M', time: 1711929600, open: 71363, high: 72890.4, low: 59150, close: 60651.2, volume: 9187667.322 },
  { symbol: 'BTCUSDT', interval: '1M', time: 1714521600, open: 60651.2, high: 72132.8, low: 56537.7, close: 67577.9, volume: 7172824.497 },
  { symbol: 'BTCUSDT', interval: '1M', time: 1717200000, open: 67577.9, high: 72144, low: 58218, close: 62766, volume: 5557679.425 },
  { symbol: 'BTCUSDT', interval: '1M', time: 1719792000, open: 62766.1, high: 70081, low: 53329.5, close: 64601.8, volume: 8346264.322 },
  { symbol: 'BTCUSDT', interval: '1M', time: 1722470400, open: 64601.8, high: 65650, low: 48888, close: 58941.9, volume: 9425239.58 },
  { symbol: 'BTCUSDT', interval: '1M', time: 1725148800, open: 58941.9, high: 66450, low: 52510.8, close: 63309.1, volume: 7089897.755 },
  { symbol: 'BTCUSDT', interval: '1M', time: 1727740800, open: 63309, high: 73660, low: 58900, close: 70321.9, volume: 7190574.491 },
  { symbol: 'BTCUSDT', interval: '1M', time: 1730419200, open: 70321.9, high: 99660, low: 66810, close: 96475.1, volume: 8938205.818 },
  { symbol: 'BTCUSDT', interval: '1M', time: 1733011200, open: 96475.2, high: 108366.8, low: 90200, close: 93548.9, volume: 6822690.657 },
  { symbol: 'BTCUSDT', interval: '1M', time: 1735689600, open: 93548.8, high: 110000, low: 88909, close: 102379.7, volume: 6301585.79 },
  { symbol: 'BTCUSDT', interval: '1M', time: 1738368000, open: 102379.8, high: 102734.9, low: 78200.2, close: 84299.6, volume: 5450459.865 },
  { symbol: 'BTCUSDT', interval: '1M', time: 1740787200, open: 84299.6, high: 94971, low: 76560, close: 82517.5, volume: 7147828.164 },
  { symbol: 'BTCUSDT', interval: '1M', time: 1743465600, open: 82517.5, high: 95769.6, low: 74457, close: 94125.1, volume: 6879530.497 },
  { symbol: 'BTCUSDT', interval: '1M', time: 1746057600, open: 94125.2, high: 111959.5, low: 93327, close: 104544.7, volume: 5650909.877 },
  { symbol: 'BTCUSDT', interval: '1M', time: 1748736000, open: 104544.6, high: 110653.6, low: 100305.1, close: 106749.2, volume: 2197666.565 },
];

const Chart: React.FC = () => {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);

  useEffect(() => {
    // Initialize chart
    if (chartContainerRef.current) {
      chartRef.current = createChart(chartContainerRef.current, {
        width: chartContainerRef.current.clientWidth,
        height: 700,
        layout: { background: { color: '#ffffff' }, textColor: '#333' },
        grid: { vertLines: { color: '#f0f0f0' }, horzLines: { color: '#f0f0f0' } },
      });
      seriesRef.current = chartRef.current.addCandlestickSeries();

      // Plot candlestick data
      const chartData = candlestickData.map((d) => ({
        time: d.time as import('lightweight-charts').Time,
        open: d.open,
        high: d.high,
        low: d.low,
        close: d.close,
      }));
      seriesRef.current.setData(chartData);
      chartRef.current?.timeScale().fitContent();

      // Handle resize
      const handleResize = () => {
        if (chartRef.current && chartContainerRef.current) {
          chartRef.current.resize(chartContainerRef.current.clientWidth, 700);
        }
      };
      window.addEventListener('resize', handleResize);

      return () => {
        window.removeEventListener('resize', handleResize);
        chartRef.current?.remove();
      };
    }
  }, []);

  return (
    <div className="chart-container">
      <div ref={chartContainerRef} style={{ width: '100%', height: '700px' }} />
    </div>
  );
};

export default Chart;
*/