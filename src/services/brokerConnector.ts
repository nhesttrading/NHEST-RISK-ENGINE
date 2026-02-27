// A modular broker connector class interface
export interface OrderParams {
  symbol: string;
  action: 'BUY' | 'SELL';
  lot: number;
  sl?: number;
  tp?: number;
}

export interface Position {
  id: string;
  symbol: string;
  action: 'BUY' | 'SELL';
  lot: number;
  entryPrice: number;
  currentPrice: number;
  pnl: number;
}

export interface AccountInfo {
  balance: number;
  equity: number;
  margin: number;
  freeMargin: number;
}

export interface BrokerConnector {
  placeOrder(params: OrderParams): Promise<{ success: boolean; orderId?: string; error?: string }>;
  getPositions(): Promise<Position[]>;
  getAccountInfo(): Promise<AccountInfo>;
}

// Example Alpaca Connector (Mocked for MVP)
export class AlpacaConnector implements BrokerConnector {
  private apiKey: string;
  private apiSecret: string;
  private isDemo: boolean;

  constructor(apiKey: string, apiSecret: string, isDemo: boolean = true) {
    this.apiKey = apiKey;
    this.apiSecret = apiSecret;
    this.isDemo = isDemo;
  }

  async placeOrder(params: OrderParams): Promise<{ success: boolean; orderId?: string; error?: string }> {
    console.log(`[Alpaca] Placing order: ${JSON.stringify(params)}`);
    // Mock API call
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({ success: true, orderId: `alpaca_${Date.now()}` });
      }, 500);
    });
  }

  async getPositions(): Promise<Position[]> {
    console.log(`[Alpaca] Fetching positions...`);
    // Mock API call
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve([
          {
            id: 'pos_1',
            symbol: 'EURUSD',
            action: 'BUY',
            lot: 1.0,
            entryPrice: 1.1000,
            currentPrice: 1.1050,
            pnl: 50.0
          }
        ]);
      }, 500);
    });
  }

  async getAccountInfo(): Promise<AccountInfo> {
    console.log(`[Alpaca] Fetching account info...`);
    // Mock API call
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          balance: 10000,
          equity: 10050,
          margin: 1000,
          freeMargin: 9050
        });
      }, 500);
    });
  }
}
