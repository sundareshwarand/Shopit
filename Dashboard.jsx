import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../api';

const TIER_CONFIG = {
  Trusted: { color: '#34d399', gradient: 'from-emerald-500 to-teal-500', perks: ['Free returns on all items', 'Extended 30-day return window', 'Priority customer support', 'Early access to sales'] },
  Standard: { color: '#60a5fa', gradient: 'from-blue-500 to-cyan-500', perks: ['Standard return window', 'Regular customer support'] },
  Watch: { color: '#fbbf24', gradient: 'from-yellow-500 to-amber-500', perks: ['Shortened return window', 'Restocking fees may apply'] },
  'High Risk': { color: '#f87171', gradient: 'from-red-500 to-rose-500', perks: ['Restricted return policy', 'Some items may be final sale'] },
};

export default function Dashboard() {
  const { user, refreshUser } = useAuth();
  const [scoreData, setScoreData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    api.getScore(user.id)
      .then(setScoreData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user]);

  if (loading || !user) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-10">
        <div className="h-8 skeleton w-48 mb-8" />
        <div className="glass-card p-8 h-64 skeleton" />
      </div>
    );
  }

  const score = scoreData?.score ?? user.score;
  const tier = scoreData?.tier ?? user.tier;
  const isNew = scoreData?.is_new_customer ?? user.is_new_customer;
  const tierConfig = TIER_CONFIG[tier] || TIER_CONFIG.Standard;
  const displayLabel = isNew ? 'New Customer' : tier;

  // SVG gauge calculation
  const radius = 80;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 animate-fadeIn">
      <h1 className="text-3xl font-extrabold text-white mb-2">My Dashboard</h1>
      <p className="text-surface-400 mb-8">Welcome back, {user.name}!</p>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Score Gauge */}
        <div className="glass-card p-8 flex flex-col items-center justify-center">
          <div className="relative w-48 h-48 mb-4">
            <svg className="w-full h-full score-gauge-ring" viewBox="0 0 200 200">
              <circle cx="100" cy="100" r={radius} className="score-gauge-bg" />
              <circle
                cx="100"
                cy="100"
                r={radius}
                className="score-gauge-fill"
                style={{
                  stroke: tierConfig.color,
                  strokeDasharray: circumference,
                  strokeDashoffset: offset,
                }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-4xl font-extrabold text-white">{Math.round(score)}</span>
              <span className="text-xs text-surface-500 font-medium">out of 100</span>
            </div>
          </div>

          {/* Tier Badge */}
          <span className={`badge ${
            isNew ? 'badge-new' :
            tier === 'Trusted' ? 'badge-trusted' :
            tier === 'Standard' ? 'badge-standard' :
            tier === 'Watch' ? 'badge-watch' : 'badge-high-risk'
          } text-base px-6 py-2 mb-3`}>
            {displayLabel}
          </span>

          <p className="text-sm text-surface-400 text-center max-w-xs">
            {isNew
              ? 'Complete a few more orders to unlock your personalized trust tier and perks.'
              : tier === 'Trusted'
              ? 'Great job! You\'re a valued customer with the best return policies.'
              : tier === 'Standard'
              ? 'You\'re in good standing. Keep shopping responsibly to unlock more perks.'
              : tier === 'Watch'
              ? 'Your return activity is slightly above average. Valid returns help improve your standing.'
              : 'Your return pattern has been flagged. Contact support for assistance.'}
          </p>
        </div>

        {/* Perks */}
        <div className="glass-card p-8">
          <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <svg className="w-5 h-5 text-brand-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
            </svg>
            Your Perks
          </h2>
          <div className="space-y-3">
            {tierConfig.perks.map((perk, i) => (
              <div key={i} className="flex items-center gap-3 py-2">
                <div className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: `${tierConfig.color}20` }}>
                  <svg className="w-3.5 h-3.5" style={{ color: tierConfig.color }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <span className="text-sm text-surface-300">{perk}</span>
              </div>
            ))}
          </div>

          {/* Score-boosting tips */}
          <div className="mt-6 p-4 rounded-xl bg-surface-900/40 border border-surface-700/30">
            <h3 className="text-sm font-semibold text-surface-200 mb-2">💡 Boost Your Score</h3>
            <ul className="text-xs text-surface-500 space-y-1">
              <li>• Complete orders without returns</li>
              <li>• Use valid reasons for necessary returns</li>
              <li>• Build a consistent purchase history</li>
            </ul>
          </div>
        </div>

        {/* Score Factors */}
        {scoreData?.top_factors && scoreData.top_factors.length > 0 && (
          <div className="md:col-span-2 glass-card p-6">
            <h2 className="text-lg font-bold text-white mb-4">Score Factors</h2>
            <div className="space-y-2">
              {scoreData.top_factors.map((factor, i) => (
                <div key={i} className="flex items-center justify-between py-2 border-b border-surface-700/20 last:border-0">
                  <span className="text-sm text-surface-300">{factor.label || factor.rule}</span>
                  <span className={`text-sm font-semibold ${factor.delta > 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {factor.delta > 0 ? '+' : ''}{factor.delta}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Account Info */}
        <div className="md:col-span-2 glass-card p-6">
          <h2 className="text-lg font-bold text-white mb-4">Account Information</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-surface-500 mb-1">Name</p>
              <p className="text-sm text-white font-medium">{user.name}</p>
            </div>
            <div>
              <p className="text-xs text-surface-500 mb-1">Email</p>
              <p className="text-sm text-white font-medium">{user.email}</p>
            </div>
            <div>
              <p className="text-xs text-surface-500 mb-1">Member Since</p>
              <p className="text-sm text-white font-medium">
                {user.signup_date ? new Date(user.signup_date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'N/A'}
              </p>
            </div>
            <div>
              <p className="text-xs text-surface-500 mb-1">Status</p>
              <p className="text-sm text-white font-medium capitalize">{user.status}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
