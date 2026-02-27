import * as admin from 'firebase-admin';
import { getAdminDb } from './firebaseAdmin';

export interface SignalPayload {
  symbol: string;
  action: 'BUY' | 'SELL';
  lot: number;
  sl?: number;
  tp?: number;
  scale_flag?: boolean;
  id: string; // User ID
  risk_percent?: number;
}

export class RiskEngine {
  private db: FirebaseFirestore.Firestore | null;

  constructor() {
    this.db = getAdminDb();
  }

  async processSignal(payload: SignalPayload): Promise<{ allowed: boolean; reason?: string }> {
    if (!this.db) {
      console.warn('RiskEngine: Firebase Admin not initialized. Skipping checks.');
      return { allowed: true };
    }

    try {
      const userRef = this.db.collection('users').doc(payload.id);
      const userDoc = await userRef.get();

      if (!userDoc.exists) {
        return { allowed: false, reason: 'User not found' };
      }

      const userData = userDoc.data();
      const brokerLinked = userData?.brokerLinked;
      if (!brokerLinked) {
        return { allowed: false, reason: 'Broker not linked' };
      }

      // 1. Prevent overtrading (Cooldown)
      const lastTradeTime = userData?.lastTradeTime?.toDate() || new Date(0);
      const now = new Date();
      const cooldownMs = 60000; // 1 minute cooldown
      if (now.getTime() - lastTradeTime.getTime() < cooldownMs) {
        return { allowed: false, reason: 'Cooldown active. Overtrading prevented.' };
      }

      // 2. Scale only winners
      if (payload.scale_flag) {
        const positionsRef = userRef.collection('positions');
        const activePositions = await positionsRef.where('symbol', '==', payload.symbol).get();
        
        let totalPnl = 0;
        activePositions.forEach(doc => {
          totalPnl += doc.data().pnl || 0;
        });

        if (totalPnl <= 0) {
          return { allowed: false, reason: 'Scaling blocked: Floating PnL is not positive.' };
        }
      }

      // 3. Symbol lock
      const symbolLocksRef = userRef.collection('symbolLocks').doc(payload.symbol);
      const lockDoc = await symbolLocksRef.get();
      if (lockDoc.exists && lockDoc.data()?.locked) {
        return { allowed: false, reason: `Symbol ${payload.symbol} is locked.` };
      }

      // 4. Lot sizing (Risk %)
      // In a real scenario, we'd fetch account balance from the broker and calculate lot size.
      // For MVP, we pass the lot from payload or calculate it.

      // Update last trade time
      await userRef.update({ lastTradeTime: admin.firestore.FieldValue.serverTimestamp() });

      return { allowed: true };
    } catch (error) {
      console.error('RiskEngine Error:', error);
      return { allowed: false, reason: 'Internal error during risk check' };
    }
  }
}
