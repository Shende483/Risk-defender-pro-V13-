import { Injectable, OnModuleInit, Inject } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { lastValueFrom } from 'rxjs';
import MetaApi, { SynchronizationListener } from 'metaapi.cloud-sdk';
import { EMA, RSI, MACD, BollingerBands } from 'technicalindicators';
import { SocketService } from 'src/common/socket.io(websocket)/socket.service';


@Injectable()
export class IndicatorService implements OnModuleInit {
  private metaApi: MetaApi;
  private account: any;
  private connection: any;
  private candles: { [key: string]: any[] } = {};
  private pendingTicks: { [key: string]: any } = {};
  private symbols = [
    'EURUSD',
    'GBPUSD', 'USDJPY',
   //  'XAUUSD+', 'XAGUSD', 'UKOUSD',
   //  'NAS100.r', 'SP500.r', 'GER40.r', 'DJ30.r',
    // 'BTCUSD', 'ETHUSD', 'LTCUSD',
  ];
  private timeframes = ['1m', '3m', '5m', '15m',
    '30m', '1h', '2h', '4h', '1d', '1w'
  ];
  private readonly apiBaseUrl = 'https://mt-market-data-client-api-v1.london.agiliumtrade.ai';
  private readonly token = 'eyJhbGciOiJSUzUxMiIsInR5cCI6IkpXVCJ9.eyJfaWQiOiJkM2Y5NDYyODBkNmY1YTU1MDA3NWY5MDhhNWViNzNkYiIsImFjY2Vzc1J1bGVzIjpbeyJpZCI6InRyYWRpbmctYWNjb3VudC1tYW5hZ2VtZW50LWFwaSIsIm1ldGhvZHMiOlsidHJhZGluZy1hY2NvdW50LW1hbmFnZW1lbnQtYXBpOnJlc3Q6cHVibGljOio6KiJdLCJyb2xlcyI6WyJyZWFkZXIiXSwicmVzb3VyY2VzIjpbImFjY291bnQ6JFVTRVJfSUQkOjAxNDFiY2Y0LWQwODEtNGE5Ni1hZDBkLTYwOWFiODcxY2IyMSJdfSx7ImlkIjoibWV0YWFwaS1yZXN0LWFwaSIsIm1ldGhvZHMiOlsibWV0YWFwaS1hcGk6cmVzdDpwdWJsaWM6KjoqIl0sInJvbGVzIjpbInJlYWRlciIsIndyaXRlciJdLCJyZXNvdXJjZXMiOlsiYWNjb3VudDokVVNFUl9JRCQ6MDE0MWJjZjQtZDA4MS00YTk2LWFkMGQtNjA5YWI4NzFjYjIxIl19LHsiaWQiOiJtZXRhYXBpLXJwYy1hcGkiLCJtZXRob2RzIjpbIm1ldGFhcGktYXBpOndzOnB1YmxpYzoqOioiXSwicm9sZXMiOlsicmVhZGVyIiwid3JpdGVyIl0sInJlc291cmNlcyI6WyJhY2NvdW50OiRVU0VSX0lEJDowMTQxYmNmNC1kMDgxLTRhOTYtYWQwZC02MDlhYjg3MWNiMjEiXX0seyJpZCI6Im1ldGFhcGktcmVhbC10aW1lLXN0cmVhbWluZy1hcGkiLCJtZXRob2RzIjpbIm1ldGFhcGktYXBpOndzOnB1YmxpYzoqOioiXSwicm9sZXMiOlsicmVhZGVyIiwid3JpdGVyIl0sInJlc291cmNlcyI6WyJhY2NvdW50OiRVU0VSX0lEJDowMTQxYmNmNC1kMDgxLTRhOTYtYWQwZC02MDlhYjg3MWNiMjEiXX0seyJpZCI6Im1ldGFzdGF0cy1hcGkiLCJtZXRob2RzIjpbIm1ldGFzdGF0cy1hcGk6cmVzdDpwdWJsaWM6KjoqIl0sInJvbGVzIjpbInJlYWRlciJdLCJyZXNvdXJjZXMiOlsiYWNjb3VudDokVVNFUl9JRCQ6MDE0MWJjZjQtZDA4MS00YTk2LWFkMGQtNjA5YWI4NzFjYjIxIl19LHsiaWQiOiJyaXNrLW1hbmFnZW1lbnQtYXBpIiwibWV0aG9kcyI6WyJyaXNrLW1hbmFnZW1lbnQtYXBpOnJlc3Q6cHVibGljOio6KiJdLCJyb2xlcyI6WyJyZWFkZXIiXSwicmVzb3VyY2VzIjpbImFjY291bnQ6JFVTRVJfSUQkOjAxNDFiY2Y0LWQwODEtNGE5Ni1hZDBkLTYwOWFiODcxY2IyMSJdfV0sImlnbm9yZVJhdGVMaW1pdHMiOmZhbHNlLCJ0b2tlbklkIjoiMjAyMTAyMTMiLCJpbXBlcnNvbmF0ZWQiOmZhbHNlLCJyZWFsVXNlcklkIjoiZDNmOTQ2MjgwZDZmNWE1NTAwNzVmOTA4YTVlYjczZGIiLCJpYXQiOjE3NTAzMDYyMDksImV4cCI6MTc1ODA4MjIwOX0.dk9MMn3sHrAhAkY1HpHXzhbrCRZsKY6cp8wbhq6qSY4VKryJMASO7DNN8jMR_7LrFltN0fw2yAzW_XNuunz2g_Oe6Qt8jktyIq5Ubjjy7_CR8EB72xFrXs5IC3eaW6pHPGLjkeTpixpv6CzeoJuuljra52gFUPA1I5RFJlzgr3UjAfyTWBiPlHm0kH717vEDdxFFwLMECvJ3PkDuG-pUlWx4KqE_avpYJLB_dF9F5XS9-vf2cJzsEkUd5FfwRrxEimKVq2vdGU0zAFE30tkqBJT20vXE-6xngDpoAkAwaelsZ-1JX5QA0D9RaTTn14-brwE82xK_IMkbB1cJMGfYbVrnpYwrmKojbFtvbMjB5utVliu3u5qvNN-CZxK47tBvgjK4BH-QUT4vZrUHzUx5G6fZm-1jxZwm8LR6TG7yG-KwcnFrcDhj1apOVkarOGKpKcjlqx0OW6ts5ZI3VnkvCtgD-k2zI4VsbHJSxSeFaiTzOblpx4NQqQkM-6pgpHOaoqSao111F-BjOL5wHyjax2Srqa1jOjnvD5-47Nhz57QJBqLwxDcrij_MBaGj8oxWnw9FG7BvwzI6JMBwxT1jj9EJwWTwE2YzKgmYRWrJjMIogOjzjF4dO2p68XyLDe7aDbARIXQ4V98miw2Y3iT3K27a_fGkAoFdf3fkdqzGanY';
  private readonly accountId = '0141bcf4-d081-4a96-ad0d-609ab871cb21';
  private readonly domain = process.env.DOMAIN || 'agiliumtrade.agiliumtrade.ai';
  private selectedSymbol: string = 'EURUSD'; // Default symbol

  constructor(
    private readonly socketService: SocketService,
    private readonly httpService: HttpService,
  ) {
    this.metaApi = new MetaApi(this.token, {
      domain: this.domain,
      requestTimeout: 60000,
      retryOpts: { retries: 5, minDelayInSeconds: 1, maxDelayInSeconds: 30 },
    });
  }

  async onModuleInit() {
    try {
      await this.initializeConnection();
      await this.recoverCandles();
      await this.startDataLogging();
      console.log(`[${new Date().toISOString()}] Socket.IO ready for emitting data`);

      // Add WebSocket listener for symbol selection
      this.socketService.on('select-symbol', (data: { symbol: string }) => {
        if (this.symbols.includes(data.symbol)) {
          this.selectedSymbol = data.symbol;
          console.log(`[${new Date().toISOString()}] Selected symbol updated to: ${this.selectedSymbol}`);
          // Immediately fetch and emit data for the new symbol
          this.getLiveIndicators();
        } else {
          console.error(`[${new Date().toISOString()}] Invalid symbol: ${data.symbol}`);
        }
      });
    } catch (error) {
      console.error(`[${new Date().toISOString()}] Initialization failed: ${error.message}`);
      throw error;
    }
  }

  private async initializeConnection() {
    try {
      this.account = await this.metaApi.metatraderAccountApi.getAccount(this.accountId);
      console.log(`[${new Date().toISOString()}] Account state: ${this.account.state}`);
      if (this.account.state !== 'DEPLOYED') {
        console.log(`[${new Date().toISOString()}] Deploying account...`);
        try {
          await this.account.deploy();
          await this.account.waitDeployed();
          console.log(`[${new Date().toISOString()}] Account deployed`);
        } catch (deployError) {
          console.error(`[${new Date().toISOString()}] Deployment failed (continuing without deployment): ${deployError.message}`);
        }
      }

      try {
        console.log(`[${new Date().toISOString()}] Waiting for API server to connect to broker...`);
        await this.account.waitConnected();
        this.connection = this.account.getStreamingConnection();
        await this.connection.connect();
        await this.connection.waitSynchronized();
        console.log(`[${new Date().toISOString()}] MetaApi connection established and synchronized`);
      } catch (error) {
        console.error(`[${new Date().toISOString()}] Connection error: ${error.message}`);
      }
    } catch (error) {
      console.error(`[${new Date().toISOString()}] Connection initialization error: ${error.message}`);
      if (error.response) {
        console.error('API Response:', error.response.data);
      }
      throw error;
    }
  }

  async getHistoricalData(symbol: string, timeframe: string): Promise<any[]> {
    try {
      const url = `${this.apiBaseUrl}/users/current/accounts/${this.accountId}/historical-market-data/symbols/${symbol}/timeframes/${timeframe}/candles?startTime=2025-06-14T00:00:00.000Z&limit=200`;
      const headers = {
        Accept: 'application/json',
        'Auth-token': this.token,
      };

      const response = await lastValueFrom(this.httpService.get(url, { headers }));

      if (typeof response === 'object' && response !== null && 'data' in response) {
        console.log(`[${new Date().toISOString()}] Historical market data for ${symbol} ${timeframe}:`, response.data);
        return response.data.map((candle) => ({
          open: candle.open || 0,
          high: candle.high || 0,
          low: candle.low || 0,
          close: candle.close || 0,
          volume: candle.volume || 1,
          tickVolume: candle.tickVolume || 1,
          spread: candle.spread || 0,
          time: candle.time,
          brokerTime: candle.brokerTime,
          symbol,
          timeframe,
        }));
      } else {
        throw new Error('Unexpected response type');
      }
    } catch (error) {
      console.error(`[${new Date().toISOString()}] Failed to fetch historical data for ${symbol} on ${timeframe}: ${error.message}`);
      if (error.response?.status === 500 || error.message.includes('Symbol')) {
        console.error(`[${new Date().toISOString()}] Symbol ${symbol} may not be supported by the broker or API`);
      }
      throw error;
    }
  }

  async getHistoricalDataWithRetry(symbol: string, timeframe: string, retries = 3): Promise<any[]> {
    for (let i = 0; i < retries; i++) {
      try {
        return await this.getHistoricalData(symbol, timeframe);
      } catch (error) {
        if (i === retries - 1) throw error;
        await new Promise((resolve) => setTimeout(resolve, 1000 * Math.pow(2, i)));
      }
    }
    return [];
  }

  async storeCandle(candle: any) {
    const key = `${candle.symbol}:${candle.timeframe}`;
    if (!this.candles[key]) this.candles[key] = [];
    this.candles[key].push(candle);
    if (this.candles[key].length > 200) this.candles[key].shift();
  }

  async recoverCandles() {
    for (const symbol of this.symbols) {
      for (const timeframe of this.timeframes) {
        try {
          const candles = await this.getHistoricalDataWithRetry(symbol, timeframe);
          this.candles[`${symbol}:${timeframe}`] = candles.slice(-200);
        } catch (error) {
          console.error(`[${new Date().toISOString()}] Failed to recover ${symbol} ${timeframe}: ${error.message}`);
        }
      }
    }
  }

  async subscribeToLiveData(symbol: string): Promise<void> {
    if (!this.connection) {
      throw new Error('Connection not initialized');
    }
    try {
      await this.connection.subscribeToMarketData(symbol, this.timeframes.map(tf => ({ type: 'candles', timeframe: tf, intervalInMilliseconds: 1000 })));
      console.log(`[${new Date().toISOString()}] Subscribed to live data for ${symbol}`);
    } catch (error) {
      console.error(`[${new Date().toISOString()}] Failed to subscribe to live data for ${symbol}: ${error.message}`);
      throw error;
    }
  }

  calculateIndicators(data: any[]): {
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
  } {
    // Ensure data is valid and has enough candles
    if (!data || data.length < 200) {
      console.warn(`[${new Date().toISOString()}] Insufficient data for calculations: ${data?.length || 0} candles`);
      return {
        ema50: 0,
        ema200: 0,
        rsi: 0,
        macd: { macd: 0, signal: 0, histogram: 0 },
        vwap: 0,
        pivotPoints: { pivot: 0, r1: 0, s1: 0, r2: 0, s2: 0 },
        pivotHighLow: { high: 0, low: 0 },
        volumeProfile: { highVolume: 0, lowVolume: 0 },
        nadarayaWatson: { upper: 0, lower: 0 },
        srv2KeyLevels: { support: 0, resistance: 0 },
        candlestickPatterns: 'None',
        bollingerBands: { upper: 0, lower: 0, middle: 0 },
      };
    }

    const closes = data.map((d) => d.close || 0).filter(v => v !== 0);
    const highs = data.map((d) => d.high || 0).filter(v => v !== 0);
    const lows = data.map((d) => d.low || 0).filter(v => v !== 0);
    const volumes = data.map((d) => d.volume || 1);

    // EMA50 and EMA200
    const ema50 = closes.length >= 50 ? EMA.calculate({ period: 50, values: closes }).slice(-1)[0] || 0 : 0;
    const ema200 = closes.length >= 200 ? EMA.calculate({ period: 200, values: closes }).slice(-1)[0] || 0 : 0;

    // RSI
    const rsi = closes.length >= 14 ? RSI.calculate({ period: 14, values: closes }).slice(-1)[0] || 0 : 0;

    // MACD
    const macdResult = closes.length >= 26 ? MACD.calculate({
      values: closes,
      fastPeriod: 12,
      slowPeriod: 26,
      signalPeriod: 9,
      SimpleMAOscillator: false,
      SimpleMASignal: false,
    }).slice(-1)[0] : { MACD: 0, signal: 0, histogram: 0 };
    const macd = {
      macd: macdResult?.MACD || 0,
      signal: macdResult?.signal || 0,
      histogram: macdResult?.histogram || 0,
    };

    // VWAP (Volume Weighted Average Price)
    let vwap = 0;
    if (volumes.length > 0 && closes.length === volumes.length) {
      const typicalPrices = data.map((d) => ((d.high || 0) + (d.low || 0) + (d.close || 0)) / 3);
      let cumulativePriceVolume = 0;
      let cumulativeVolume = 0;
      for (let i = 0; i < typicalPrices.length; i++) {
        cumulativePriceVolume += typicalPrices[i] * volumes[i];
        cumulativeVolume += volumes[i];
      }
      vwap = cumulativeVolume > 0 ? cumulativePriceVolume / cumulativeVolume : 0;
    }

    // Pivot Points
    const lastCandle = data[data.length - 1] || { high: 0, low: 0, close: 0 };
    const pivot = ((lastCandle.high || 0) + (lastCandle.low || 0) + (lastCandle.close || 0)) / 3;
    const r1 = pivot * 2 - (lastCandle.low || 0);
    const s1 = pivot * 2 - (lastCandle.high || 0);
    const r2 = pivot + ((lastCandle.high || 0) - (lastCandle.low || 0));
    const s2 = pivot - ((lastCandle.high || 0) - (lastCandle.low || 0));

    // Pivot High/Low (5-candle lookback)
    const pivotHigh = highs.length >= 5 ? Math.max(...highs.slice(-5)) : 0;
    const pivotLow = lows.length >= 5 ? Math.min(...lows.slice(-5)) : 0;

    // Volume Profile
    const sortedVolumes = volumes.slice().sort((a, b) => b - a);
    const highVolume = sortedVolumes.length > 0 ? sortedVolumes[0] : 0;
    const lowVolume = sortedVolumes.length > 0 ? sortedVolumes[sortedVolumes.length - 1] : 0;

    // Nadaraya-Watson Envelope (Gaussian kernel with bandwidth h=8)
    let nadarayaUpper = 0;
    let nadarayaLower = 0;
    if (closes.length > 0) {
      const h = 8;
      let sum = 0;
      let weightSum = 0;
      const lastIndex = closes.length - 1;
      for (let i = 0; i < closes.length; i++) {
        const weight = Math.exp(-Math.pow(lastIndex - i, 2) / (2 * h * h));
        sum += closes[i] * weight;
        weightSum += weight;
      }
      const nwEstimate = weightSum > 0 ? sum / weightSum : closes[lastIndex];
      nadarayaUpper = nwEstimate * 1.02;
      nadarayaLower = nwEstimate * 0.98;
    }

    // SRV2 Key Levels (20-candle lookback)
    const support = lows.length >= 20 ? Math.min(...lows.slice(-20)) : 0;
    const resistance = highs.length >= 20 ? Math.max(...highs.slice(-20)) : 0;

    // Candlestick Patterns
    const last = data[data.length - 1] || { open: 0, close: 0 };
    const prev = data[data.length - 2] || last;
    let candlestickPattern = 'None';
    if (last.close > last.open && prev.close < prev.open && last.open <= prev.close && last.close >= prev.open) {
      candlestickPattern = 'Bullish Engulfing';
    } else if (last.close < last.open && prev.close > prev.open && last.open >= prev.close && last.close <= prev.open) {
      candlestickPattern = 'Bearish Engulfing';
    }

    // Bollinger Bands
    const bbResult = closes.length >= 20 ? BollingerBands.calculate({
      period: 20,
      values: closes,
      stdDev: 2,
    }).slice(-1)[0] : { upper: 0, lower: 0, middle: 0 };
    const bollingerBands = {
      upper: bbResult?.upper || 0,
      lower: bbResult?.lower || 0,
      middle: bbResult?.middle || 0,
    };

    return {
      ema50,
      ema200,
      rsi,
      macd,
      vwap,
      pivotPoints: { pivot, r1, s1, r2, s2 },
      pivotHighLow: { high: pivotHigh, low: pivotLow },
      volumeProfile: { highVolume, lowVolume },
      nadarayaWatson: { upper: nadarayaUpper, lower: nadarayaLower },
      srv2KeyLevels: { support, resistance },
      candlestickPatterns: candlestickPattern,
      bollingerBands,
    };
  }

  private getTimeframeDuration(timeframe: string): number {
    const unit = timeframe.slice(-1);
    const value = parseInt(timeframe.slice(0, -1));
    switch (unit) {
      case 'm':
        return value * 60 * 1000;
      case 'h':
        return value * 60 * 60 * 1000;
      case 'd':
        return value * 24 * 60 * 60 * 1000;
      case 'w':
        return value * 7 * 24 * 60 * 60 * 1000;
      default:
        return 60 * 1000;
    }
  }

  private async aggregateCandle(candle: {
    symbol: string;
    timeframe: string;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
    tickVolume: number;
    spread: number;
    time: string;
    brokerTime: string;
  }) {
    // Only process candles for the selected symbol
    if (candle.symbol !== this.selectedSymbol) {
      return;
    }

    const key = `${candle.symbol}:${candle.timeframe}`;
    if (this.pendingTicks[key]) {
      await this.storeCandle(this.pendingTicks[key]);
    }

    this.pendingTicks[key] = {
      symbol: candle.symbol,
      timeframe: candle.timeframe,
      open: candle.open || 0,
      high: candle.high || 0,
      low: candle.low || 0,
      close: candle.close || 0,
      volume: candle.volume || 1,
      tickVolume: candle.tickVolume || 1,
      spread: candle.spread || 0,
      time: candle.time,
      brokerTime: candle.brokerTime,
    };

    const historical = (this.candles[key] || []).slice(-199);
    const liveCandle = { ...this.pendingTicks[key] };
    const data = [...historical, liveCandle].filter(c => c.close !== 0);
    const indicators = this.calculateIndicators(data);

    console.log(`[${new Date().toISOString()}] Live Indicators for ${candle.symbol} (${candle.timeframe}):`, {
      EMA50: indicators.ema50,
      EMA200: indicators.ema200,
      RSI: indicators.rsi,
      MACD: indicators.macd,
      VWAP: indicators.vwap,
      PivotPoints: indicators.pivotPoints,
      PivotHighLow: indicators.pivotHighLow,
      VolumeProfile: indicators.volumeProfile,
      NadarayaWatson: indicators.nadarayaWatson,
      SRV2KeyLevels: indicators.srv2KeyLevels,
      CandlestickPattern: indicators.candlestickPatterns,
      BollingerBands: indicators.bollingerBands,
    });

    // Emit data for the selected symbol
    this.socketService.broadcast('market-indicators', { [candle.symbol]: { [candle.timeframe]: indicators } });
  }

  async getIndicators(symbols: string[], timeframes: string[]): Promise<any> {
    const results: any = {};

    for (const symbol of symbols) {
      // Only process the selected symbol
      if (symbol !== this.selectedSymbol) continue;

      results[symbol] = {};
      await this.subscribeToLiveData(symbol);
      for (const timeframe of timeframes) {
        try {
          const key = `${symbol}:${timeframe}`;
          const data = this.candles[key] || (await this.getHistoricalDataWithRetry(symbol, timeframe));
          results[symbol][timeframe] = this.calculateIndicators(data);
        } catch (error) {
          console.error(`[${new Date().toISOString()}] Error processing ${symbol} on ${timeframe}: ${error.message}`);
          results[symbol][timeframe] = {
            ema50: 0,
            ema200: 0,
            rsi: 0,
            macd: { macd: 0, signal: 0, histogram: 0 },
            vwap: 0,
            pivotPoints: { pivot: 0, r1: 0, s1: 0, r2: 0, s2: 0 },
            pivotHighLow: { high: 0, low: 0 },
            volumeProfile: { highVolume: 0, lowVolume: 0 },
            nadarayaWatson: { upper: 0, lower: 0 },
            srv2KeyLevels: { support: 0, resistance: 0 },
            candlestickPatterns: 'None',
            bollingerBands: { upper: 0, lower: 0, middle: 0 },
          };
        }
      }
    }

    // Emit only for the selected symbol
    if (results[this.selectedSymbol]) {
      this.socketService.broadcast('market-indicators', { [this.selectedSymbol]: results[this.selectedSymbol] });
    }

    return results;
  }

  async getLiveIndicators(): Promise<any> {
    const indicators = await this.getIndicators([this.selectedSymbol], this.timeframes);

    console.log(`[${new Date().toISOString()}] Live Indicator Values for ${this.selectedSymbol}:`);
    for (const timeframe of Object.keys(indicators[this.selectedSymbol] || {})) {
      console.log(`[${new Date().toISOString()}] ${this.selectedSymbol} (${timeframe}):`, {
        EMA50: indicators[this.selectedSymbol][timeframe].ema50,
        EMA200: indicators[this.selectedSymbol][timeframe].ema200,
        RSI: indicators[this.selectedSymbol][timeframe].rsi,
        MACD: indicators[this.selectedSymbol][timeframe].macd,
        VWAP: indicators[this.selectedSymbol][timeframe].vwap,
        PivotPoints: indicators[this.selectedSymbol][timeframe].pivotPoints,
        PivotHighLow: indicators[this.selectedSymbol][timeframe].pivotHighLow,
        VolumeProfile: indicators[this.selectedSymbol][timeframe].volumeProfile,
        NadarayaWatson: indicators[this.selectedSymbol][timeframe].nadarayaWatson,
        SRV2KeyLevels: indicators[this.selectedSymbol][timeframe].srv2KeyLevels,
        CandlestickPattern: indicators[this.selectedSymbol][timeframe].candlestickPatterns,
        BollingerBands: indicators[this.selectedSymbol][timeframe].bollingerBands,
      });
    }

    // Emit only for the selected symbol
    if (indicators[this.selectedSymbol]) {
      this.socketService.broadcast('market-indicators', { [this.selectedSymbol]: indicators[this.selectedSymbol] });
    }

    return indicators;
  }

  async streamLiveData(symbol: string): Promise<void> {
    try {
      await this.subscribeToLiveData(symbol);
    } catch (error) {
      console.error(`[${new Date().toISOString()}] Failed to stream live data for ${symbol}: ${error.message}`);
      throw error;
    }
  }

  private async startDataLogging(): Promise<void> {
    if (!this.connection) {
      throw new Error('Connection not initialized');
    }
    try {
      class QuoteListener extends SynchronizationListener {
        constructor(private service: IndicatorService) {
          super();
        }

        async onCandlesUpdated(
          instanceIndex: string,
          candles: any[],
          equity: number,
          margin: number,
          freeMargin: number,
          marginLevel: number,
          accountCurrencyExchangeRate: number,
        ): Promise<void> {
          for (const candle of candles) {
            if (candle.symbol && candle.close !== undefined && candle.symbol === this.service.selectedSymbol) {
              console.log(`[${new Date().toISOString()}] ${candle.symbol} candle updated`, {
                open: candle.open,
                high: candle.high,
                low: candle.low,
                close: candle.close,
                volume: candle.volume || 1,
                time: candle.time,
              });

              for (const timeframe of this.service.timeframes) {
                await this.service.aggregateCandle({
                  symbol: candle.symbol,
                  timeframe,
                  open: candle.open || 0,
                  high: candle.high || 0,
                  low: candle.low || 0,
                  close: candle.close || 0,
                  volume: candle.volume || 1,
                  tickVolume: candle.tickVolume || 1,
                  spread: candle.spread || 0,
                  time: candle.time,
                  brokerTime: candle.brokerTime,
                });
              }
            }
          }
        }

        async onSubscriptionDowngraded(
          instanceIndex: string,
          symbol: string,
          updates: any[],
          unsubscriptions: any[],
        ): Promise<void> {
          console.log(`[${new Date().toISOString()}] Market data subscriptions for ${symbol} were downgraded by the server due to rate limits`);
        }
      }

      const quoteListener = new QuoteListener(this);
      this.connection.addSynchronizationListener(quoteListener);

      await Promise.all(this.symbols.map((symbol) => this.streamLiveData(symbol)));

      setInterval(async () => {
        try {
          await this.getLiveIndicators();
        } catch (error) {
          console.error(`[${new Date().toISOString()}] Failed to fetch indicators: ${error.message}`);
        }
      }, 1000);

      setInterval(() => {
        console.log(`[${new Date().toISOString()}] Memory Usage: ${JSON.stringify(process.memoryUsage(), null, 2)}`);
      }, 300 * 1000);

      console.log(`[${new Date().toISOString()}] Data logging started for ${this.symbols.join(', ')}`);
    } catch (error) {
      console.error(`[${new Date().toISOString()}] Failed to start data logging: ${error.message}`);
      throw error;
    }
  }

  async checkAccountStatus() {
    try {
      const account = await this.metaApi.metatraderAccountApi.getAccount(this.accountId);
      return {
        id: account.id,
        state: account.state,
        connectionStatus: account.connectionStatus,
      };
    } catch (error) {
      console.error(`[${new Date().toISOString()}] Account status check failed: ${error.message}`);
      throw error;
    }
  }
}

