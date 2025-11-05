import React, { useState, useEffect } from 'react';
import { SymbolProvider, useSymbol, initialSymbols } from './SymbolContext';
import Chart from './Chart';

const TradingApp = () => {
  return (
    <SymbolProvider>
      <div style={{ 
        display: 'flex', 
        height: '100vh',
        backgroundColor: '#121212',
        color: '#ffffff'
      }}>
        <SymbolSelectorPanel />
        <ChartContainer />
      </div>
    </SymbolProvider>
  );
};

const SymbolSelectorPanel = () => {
  const { symbol, setSymbol } = useSymbol();
  const [searchTerm, setSearchTerm] = useState('');
  const [availableSymbols, setAvailableSymbols] = useState<string[]>(initialSymbols);
  const [loadingSymbols, setLoadingSymbols] = useState(false);

  useEffect(() => {
    const fetchSymbols = async () => {
      try {
        setLoadingSymbols(true);
        // You can implement fetching symbols from your backend here if needed
        // const response = await fetch(`${process.env.REACT_APP_API_URL}/market-data/symbols?broker=binance`);
        // const data = await response.json();
        // setAvailableSymbols(data.map((s: any) => s.symbol));
      } catch (error) {
        console.error('Failed to fetch symbols:', error);
      } finally {
        setLoadingSymbols(false);
      }
    };

    fetchSymbols();
  }, []);

  const filteredSymbols = availableSymbols.filter(sym =>
    sym.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div style={{ 
      width: '280px', 
      backgroundColor: '#1e1e1e',
      padding: '15px',
      overflowY: 'auto',
      borderRight: '1px solid #333'
    }}>
      <h3 style={{ marginBottom: '15px' }}>Symbols</h3>
      
      <input
        type="text"
        placeholder="Search symbols..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        style={{
          width: '100%',
          padding: '8px',
          marginBottom: '15px',
          backgroundColor: '#2d2d2d',
          border: '1px solid #333',
          color: '#fff',
          borderRadius: '4px'
        }}
      />
      
      {loadingSymbols ? (
        <div style={{ color: '#999', textAlign: 'center' }}>Loading symbols...</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {filteredSymbols.map((sym) => (
            <button
              key={sym}
              onClick={() => setSymbol(sym)}
              style={{
                padding: '10px',
                backgroundColor: symbol === sym ? '#1976d2' : '#2d2d2d',
                color: '#fff',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'background-color 0.2s',
                ':hover': {
                  backgroundColor: symbol === sym ? '#1565c0' : '#3d3d3d'
                }
              }}
            >
              {formatSymbolName(sym)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const ChartContainer = () => {
  const { symbol } = useSymbol();
  const [timeframe, setTimeframe] = useState('1h');
  
  // Parse symbol to get broker and clean symbol name
  const [broker, cleanSymbol] = symbol.includes(':') 
    ? symbol.split(':') 
    : ['binance', symbol.replace('.P', '')];

  return (
    <div style={{ 
      flex: 1, 
      display: 'flex', 
      flexDirection: 'column',
      padding: '20px'
    }}>
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '20px'
      }}>
        <h2 style={{ margin: 0 }}>
          {formatSymbolName(symbol)} ({timeframe}) Chart
        </h2>
        
        <select
          value={timeframe}
          onChange={(e) => setTimeframe(e.target.value)}
          style={{
            padding: '8px 12px',
            backgroundColor: '#2d2d2d',
            color: '#fff',
            border: '1px solid #333',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          {['1m', '3m', '5m', '15m', '30m', '1h', '2h', '4h', '1d', '1w', '1M'].map((tf) => (
            <option key={tf} value={tf}>{tf}</option>
          ))}
        </select>
      </div>
      
      <Chart 
        broker={broker} 
        symbol={cleanSymbol} 
        timeframe={timeframe} 
      />
    </div>
  );
};

// Helper function to format symbol names
function formatSymbolName(symbol: string): string {
  return symbol
    .replace('BINANCE:', '')
    .replace('.P', '')
    .replace('USDT', '/USDT');
}

export default TradingApp;