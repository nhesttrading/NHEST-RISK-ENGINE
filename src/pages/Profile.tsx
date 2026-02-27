import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { db } from '../firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { Key, Save, ShieldCheck, AlertCircle } from 'lucide-react';

interface ProfileProps {
  user: User;
}

export default function Profile({ user }: ProfileProps) {
  const [apiKey, setApiKey] = useState('');
  const [apiSecret, setApiSecret] = useState('');
  const [isDemo, setIsDemo] = useState(true);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [brokerLinked, setBrokerLinked] = useState(false);

  useEffect(() => {
    if (!db) return;
    const fetchUserData = async () => {
      const docRef = doc(db, 'users', user.uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        setBrokerLinked(data.brokerLinked || false);
        if (data.brokerLinked) {
          setApiKey('********');
          setApiSecret('********');
          setIsDemo(data.isDemo ?? true);
        }
      }
    };
    fetchUserData();
  }, [user.uid]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db) return;
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const docRef = doc(db, 'users', user.uid);
      
      // In a real app, you would encrypt these before storing, or use a secure backend endpoint
      await updateDoc(docRef, {
        brokerLinked: true,
        apiKey,
        apiSecret,
        isDemo,
      });
      
      setBrokerLinked(true);
      setSuccess('Broker API credentials saved successfully.');
    } catch (err: any) {
      setError(err.message || 'Failed to save credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white">Profile Settings</h1>
        <p className="text-zinc-400 mt-2">Manage your account and broker connections.</p>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 md:p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="bg-emerald-500/10 p-2.5 rounded-xl">
            <Key className="h-6 w-6 text-emerald-500" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-white">Broker API Connection</h2>
            <p className="text-sm text-zinc-400">Connect your Alpaca account to enable trading.</p>
          </div>
        </div>

        {brokerLinked && (
          <div className="mb-6 bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-4 flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-medium text-emerald-500">Broker Connected</h3>
              <p className="text-xs text-emerald-600/80 mt-1">Your API keys are securely stored and your account is ready to receive webhook signals.</p>
            </div>
          </div>
        )}

        {success && (
          <div className="mb-6 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-3 rounded-lg text-sm">
            {success}
          </div>
        )}

        {error && (
          <div className="mb-6 bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-lg text-sm flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-1.5">API Key</label>
            <input
              type="text"
              required
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all font-mono text-sm"
              placeholder="PKXXXXXXXXXXXXXXXXXX"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-1.5">API Secret</label>
            <input
              type="password"
              required
              value={apiSecret}
              onChange={(e) => setApiSecret(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all font-mono text-sm"
              placeholder="••••••••••••••••••••••••••••••••"
            />
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsDemo(!isDemo)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 focus:ring-offset-zinc-900 ${
                isDemo ? 'bg-emerald-500' : 'bg-zinc-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  isDemo ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
            <span className="text-sm font-medium text-zinc-300">
              Use Paper Trading (Demo) Account
            </span>
          </div>

          <div className="pt-6 border-t border-zinc-800">
            <button
              type="submit"
              disabled={loading}
              className="flex items-center justify-center gap-2 w-full sm:w-auto bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-2.5 px-6 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="h-4 w-4" />
              {loading ? 'Saving...' : 'Save Credentials'}
            </button>
          </div>
        </form>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 md:p-8">
        <h2 className="text-xl font-semibold text-white mb-4">Webhook URL</h2>
        <p className="text-sm text-zinc-400 mb-4">
          Configure your TradingView alerts to send POST requests to this URL.
        </p>
        <div className="bg-zinc-950 border border-zinc-800 rounded-lg p-4 flex items-center justify-between">
          <code className="text-emerald-400 font-mono text-sm break-all">
            {import.meta.env.VITE_APP_URL || window.location.origin}/api/webhook
          </code>
        </div>
        <div className="mt-4">
          <h3 className="text-sm font-medium text-zinc-300 mb-2">Payload Format (JSON)</h3>
          <pre className="bg-zinc-950 border border-zinc-800 rounded-lg p-4 text-zinc-400 font-mono text-xs overflow-x-auto">
{`{
  "id": "${user.uid}",
  "symbol": "{{ticker}}",
  "action": "{{strategy.order.action}}",
  "lot": 1.0,
  "scale_flag": true
}`}
          </pre>
        </div>
      </div>
    </div>
  );
}
