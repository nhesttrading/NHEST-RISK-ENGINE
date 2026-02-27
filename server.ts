import express from 'express';
import cors from 'cors';
import { createServer as createViteServer } from 'vite';
import { RiskEngine, SignalPayload } from './server/riskEngine';
import { AlpacaConnector } from './src/services/brokerConnector';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  const riskEngine = new RiskEngine();

  // API routes
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  // Webhook endpoint for TradingView
  app.post('/api/webhook', async (req, res) => {
    try {
      const payload: SignalPayload = req.body;
      console.log('Received webhook:', payload);

      // Validate payload
      if (!payload.id || !payload.symbol || !payload.action || !payload.lot) {
        return res.status(400).json({ status: 'error', message: 'Invalid payload structure' });
      }

      // Risk & Scaling Engine Check
      const riskCheck = await riskEngine.processSignal(payload);
      if (!riskCheck.allowed) {
        console.warn(`Trade blocked: ${riskCheck.reason}`);
        return res.status(403).json({ status: 'blocked', reason: riskCheck.reason });
      }

      // Execute Trade via Broker Connector
      // In a real app, fetch API keys from Firestore for the user
      const broker = new AlpacaConnector('mock_key', 'mock_secret', true);
      const orderResult = await broker.placeOrder({
        symbol: payload.symbol,
        action: payload.action,
        lot: payload.lot,
        sl: payload.sl,
        tp: payload.tp
      });

      if (orderResult.success) {
        console.log(`Trade executed successfully: ${orderResult.orderId}`);
        res.status(200).json({ status: 'success', orderId: orderResult.orderId });
      } else {
        console.error(`Trade execution failed: ${orderResult.error}`);
        res.status(500).json({ status: 'error', message: orderResult.error });
      }

    } catch (error) {
      console.error('Webhook error:', error);
      res.status(500).json({ status: 'error', message: 'Internal server error' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Serve static files in production
    app.use(express.static('dist'));
    
    // SPA fallback
    app.get('*', (req, res) => {
      res.sendFile('index.html', { root: 'dist' });
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
