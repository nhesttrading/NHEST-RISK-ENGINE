import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { db } from '../firebase';
import { collection, query, onSnapshot, doc, getDoc } from 'firebase/firestore';
import { TrendingUp, TrendingDown, DollarSign, ShieldAlert, Activity, Lock } from 'lucide-react';
import { Position, AccountInfo } from '../services/brokerConnector';

interface DashboardProps {
  user: User;
}

export default function Dashboard({ user }: DashboardProps) {
  const [positions, setPositions] = useState<Position[]>([]);
  const [accountInfo, setAccountInfo] = useState<AccountInfo | null>(null);
  const [symbolLocks, setSymbolLocks] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [brokerLinked, setBrokerLinked] = useState(false);

  useEffect(() => {
    if (!db) return;

    const userRef = doc(db, 'users', user.uid);
    
    // Check if broker is linked
    getDoc(userRef).then((docSnap) => {
      if (docSnap.exists()) {
        setBrokerLinked(docSnap.data().brokerLinked || false);
      }
    });

    // Listen to positions
    const positionsRef = collection(userRef, 'positions');
    const q = query(positionsRef);
    const unsubscribePositions = onSnapshot(q, (snapshot) => {
      const posData: Position[] = [];
      snapshot.forEach((doc) => {
        posData.push({ id: doc.id, ...doc.data() } as Position);
      });
      setPositions(posData);
      setLoading(false);
    });

    // Listen to symbol locks
    const locksRef = collection(userRef, 'symbolLocks');
    const unsubscribeLocks = onSnapshot(locksRef, (snapshot) => {
      const locks: Record<string, boolean> = {};
      snapshot.forEach((doc) => {
        locks[doc.id] = doc.data().locked;
      });
      setSymbolLocks(locks);
    });

    // Mock account info for MVP
    setAccountInfo({
      balance: 10000,
      equity: 10050,
      margin: 1000,
      freeMargin: 9050,
    });

    return () => {
      unsubscribePositions();
      unsubscribeLocks();
    };
  }, [user.uid]);

  if (!brokerLinked) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <ShieldAlert className="h-16 w-16 text-amber-500 mb-4" />
        <h2 className="text-2xl font-bold text-white mb-2">Broker Not Linked</h2>
        <p className="text-zinc-400 max-w-md mb-6">
          You need to link a broker account before you can view your dashboard and receive signals.
        </p>
        <a href="/profile" className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3 rounded-lg font-medium transition-colors">
          Go to Profile Settings
        </a>
      </div>
    );
  }

  const totalPnl = positions.reduce((sum, pos) => sum + pos.pnl, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight text-white">Dashboard</h1>
        <div className="flex items-center gap-2 text-sm text-zinc-400 bg-zinc-900 px-4 py-2 rounded-full border border-zinc-800">
          <Activity className="h-4 w-4 text-emerald-500" />
          <span>Live Connection</span>
        </div>
      </div>

      {/* Account Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Balance" value={`$${accountInfo?.balance.toFixed(2)}`} icon={<DollarSign className="h-5 w-5 text-zinc-400" />} />
        <StatCard title="Equity" value={`$${accountInfo?.equity.toFixed(2)}`} icon={<Activity className="h-5 w-5 text-emerald-400" />} />
        <StatCard title="Free Margin" value={`$${accountInfo?.freeMargin.toFixed(2)}`} icon={<ShieldAlert className="h-5 w-5 text-blue-400" />} />
        <StatCard 
          title="Open PnL" 
          value={`$${totalPnl.toFixed(2)}`} 
          valueColor={totalPnl >= 0 ? 'text-emerald-500' : 'text-red-500'}
          icon={totalPnl >= 0 ? <TrendingUp className="h-5 w-5 text-emerald-500" /> : <TrendingDown className="h-5 w-5 text-red-500" />} 
        />
      </div>

      {/* Symbol Locks */}
      {Object.keys(symbolLocks).length > 0 && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Lock className="h-5 w-5 text-amber-500" />
            Active Symbol Locks
          </h2>
          <div className="flex flex-wrap gap-2">
            {Object.entries(symbolLocks).map(([symbol, locked]) => locked && (
              <span key={symbol} className="bg-amber-500/10 text-amber-500 border border-amber-500/20 px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5" />
                {symbol}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Open Positions */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-zinc-800 flex justify-between items-center">
          <h2 className="text-lg font-semibold text-white">Open Positions</h2>
          <span className="text-sm text-zinc-400">{positions.length} active</span>
        </div>
        
        {loading ? (
          <div className="p-8 text-center text-zinc-500">Loading positions...</div>
        ) : positions.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center">
            <Activity className="h-12 w-12 text-zinc-700 mb-3" />
            <p className="text-zinc-400">No open positions.</p>
            <p className="text-sm text-zinc-500 mt-1">Waiting for webhook signals...</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-zinc-950/50 text-zinc-400 text-xs uppercase tracking-wider">
                  <th className="p-4 font-medium">Symbol</th>
                  <th className="p-4 font-medium">Action</th>
                  <th className="p-4 font-medium">Lot Size</th>
                  <th className="p-4 font-medium">Entry</th>
                  <th className="p-4 font-medium">Current</th>
                  <th className="p-4 font-medium text-right">PnL</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/50">
                {positions.map((pos) => (
                  <tr key={pos.id} className="hover:bg-zinc-800/20 transition-colors">
                    <td className="p-4 font-mono font-medium text-white">{pos.symbol}</td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                        pos.action === 'BUY' ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' : 'bg-red-500/10 text-red-500 border border-red-500/20'
                      }`}>
                        {pos.action}
                      </span>
                    </td>
                    <td className="p-4 text-zinc-300">{pos.lot.toFixed(2)}</td>
                    <td className="p-4 font-mono text-zinc-400">{pos.entryPrice.toFixed(5)}</td>
                    <td className="p-4 font-mono text-zinc-300">{pos.currentPrice.toFixed(5)}</td>
                    <td className={`p-4 font-mono font-medium text-right ${pos.pnl >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                      {pos.pnl >= 0 ? '+' : ''}{pos.pnl.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, valueColor = 'text-white' }: { title: string, value: string, icon: React.ReactNode, valueColor?: string }) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 flex flex-col justify-between">
      <div className="flex justify-between items-start mb-4">
        <h3 className="text-zinc-400 font-medium text-sm">{title}</h3>
        <div className="p-2 bg-zinc-800/50 rounded-lg">{icon}</div>
      </div>
      <p className={`text-2xl font-bold tracking-tight ${valueColor}`}>{value}</p>
    </div>
  );
}
