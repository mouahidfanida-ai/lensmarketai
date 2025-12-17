import React, { useState } from 'react';
import { useStore } from '../store';
import { DashboardLayout } from '../components/Layout';
import { Users, DollarSign, CreditCard, Activity, CheckCircle, AlertCircle, Key, ExternalLink, ShieldAlert } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export const AdminDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const { users, transactions, platformCommissionRate, updateCommission, platformStripeKey, platformSecretKey, setPlatformKeys, isPlatformStripeConnected } = useStore();
  const [tempPk, setTempPk] = useState('');
  const [tempSk, setTempSk] = useState('');

  const photographers = users.filter(u => u.role === 'PHOTOGRAPHER');
  const totalSales = transactions.reduce((acc, t) => acc + t.amount, 0);
  const platformRevenue = transactions.reduce((acc, t) => acc + t.commissionAmount, 0);

  // Mock chart data
  const chartData = [
    { name: 'Jan', sales: 400 },
    { name: 'Feb', sales: 300 },
    { name: 'Mar', sales: 600 },
    { name: 'Apr', sales: 800 },
    { name: 'May', sales: 500 },
    { name: 'Jun', sales: totalSales > 1000 ? totalSales / 2 : 900 },
  ];

  const handleSaveKeys = () => {
      const pk = tempPk.trim();
      const sk = tempSk.trim();
      if (pk.startsWith('pk_') && sk.startsWith('sk_')) {
          setPlatformKeys(pk, sk);
          alert('Platform Stripe Keys saved successfully.');
      } else {
          alert('Invalid Keys. Publishable key starts with pk_, Secret key starts with sk_');
      }
  };

  const renderOverview = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-slate-500">Total Marketplace Volume</h3>
            <Activity className="text-brand-500" size={20} />
          </div>
          <p className="text-3xl font-bold text-slate-900">${totalSales.toFixed(2)}</p>
        </div>
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-slate-500">Platform Revenue</h3>
            <DollarSign className="text-green-500" size={20} />
          </div>
          <p className="text-3xl font-bold text-slate-900">${platformRevenue.toFixed(2)}</p>
          <p className="text-xs text-slate-400 mt-1">Global Commission Rate: {platformCommissionRate}%</p>
        </div>
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-slate-500">Active Photographers</h3>
            <Users className="text-blue-500" size={20} />
          </div>
          <p className="text-3xl font-bold text-slate-900">{photographers.length}</p>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm h-96">
        <h3 className="text-lg font-semibold text-slate-900 mb-6">Sales Analytics</h3>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="sales" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );

  const renderPhotographers = () => (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200">
        <h3 className="text-lg font-semibold text-slate-900">Photographer Accounts</h3>
      </div>
      <table className="w-full text-left text-sm text-slate-600">
        <thead className="bg-gray-50 text-slate-900 font-medium">
          <tr>
            <th className="px-6 py-4">Name</th>
            <th className="px-6 py-4">Email</th>
            <th className="px-6 py-4">Stripe Account</th>
            <th className="px-6 py-4">Status</th>
            <th className="px-6 py-4">Earnings</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {photographers.map(p => (
            <tr key={p.id} className="hover:bg-gray-50">
              <td className="px-6 py-4 font-medium text-slate-900">{p.name}</td>
              <td className="px-6 py-4">{p.email}</td>
              <td className="px-6 py-4 text-xs font-mono">{p.stripeAccountId || '-'}</td>
              <td className="px-6 py-4">
                {p.stripeOnboardingStatus === 'active' ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-100 text-green-700 text-xs font-medium">
                    <CheckCircle size={14} /> Active
                  </span>
                ) : p.stripeOnboardingStatus === 'pending' ? (
                   <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-yellow-100 text-yellow-700 text-xs font-medium">
                    <AlertCircle size={14} /> Onboarding
                  </span>
                ) : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gray-100 text-gray-700 text-xs font-medium">
                    Not Connected
                  </span>
                )}
              </td>
              <td className="px-6 py-4 font-medium text-slate-900">${p.balance.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const renderSettings = () => (
    <div className="max-w-2xl space-y-8">
      {/* Stripe Platform Config */}
      <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg">
            <CreditCard size={24} />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-slate-900">Platform Stripe Configuration</h3>
            <p className="text-sm text-slate-500 mt-1">
              Connect your platform's Stripe account to process payments and handle payouts.
            </p>
            
            <div className="mt-6 space-y-4">
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex gap-3 text-sm text-amber-800">
                    <ShieldAlert className="shrink-0" size={20} />
                    <p>
                        <strong>Demo Warning:</strong> Entering a Secret Key here exposes it to the browser. 
                        In a production app, the Secret Key must only exist on your backend server.
                    </p>
                </div>

                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Publishable Key</label>
                    <input 
                        type="text" 
                        value={platformStripeKey || tempPk}
                        onChange={(e) => setTempPk(e.target.value)}
                        placeholder="pk_test_..."
                        disabled={!!platformStripeKey}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-mono mb-2"
                    />
                    <label className="block text-sm font-medium text-slate-700 mb-1">Secret Key</label>
                    <input 
                        type="password" 
                        value={platformSecretKey || tempSk}
                        onChange={(e) => setTempSk(e.target.value)}
                        placeholder="sk_test_..."
                        disabled={!!platformSecretKey}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-mono"
                    />
                </div>
                
                <div className="flex justify-end">
                     {platformStripeKey ? (
                        <button 
                            onClick={() => setPlatformKeys('', '')}
                            className="px-4 py-2 bg-gray-100 text-gray-600 font-medium rounded-lg hover:bg-gray-200 transition-colors"
                        >
                            Reset Keys
                        </button>
                    ) : (
                        <button 
                            onClick={handleSaveKeys}
                            className="px-4 py-2 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors"
                        >
                            Save & Connect
                        </button>
                    )}
                </div>

                <div className="flex items-center justify-between bg-gray-50 p-4 rounded-lg border border-gray-200 mt-4">
                    <div className="flex items-center gap-3">
                        <div className={`w-3 h-3 rounded-full ${isPlatformStripeConnected ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                        <span className="font-medium text-slate-700">
                        {isPlatformStripeConnected ? 'Real Integration Enabled' : 'Keys Missing (Using Mock Mode)'}
                        </span>
                    </div>
                    {isPlatformStripeConnected && (
                         <a href="https://dashboard.stripe.com" target="_blank" rel="noreferrer" className="text-sm text-indigo-600 hover:text-indigo-800 flex items-center gap-1">
                             View Stripe Dashboard <ExternalLink size={14} />
                         </a>
                    )}
                </div>
            </div>
          </div>
        </div>
      </div>

      {/* Commission Config */}
      <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
        <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-slate-900">Commission Rate</h3>
            <div className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide">
                Active
            </div>
        </div>
        <p className="text-sm text-slate-500 mb-6">
          Set the percentage taken from each transaction. This is applied automatically via Stripe Application Fees.
        </p>
        
        <div className="flex items-center gap-6">
          <div className="relative flex-1">
             <input 
                type="range" 
                min="0" 
                max="50" 
                value={platformCommissionRate}
                onChange={(e) => updateCommission(Number(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-brand-600"
            />
            <div className="flex justify-between text-xs text-slate-400 mt-2">
                <span>0%</span>
                <span>25%</span>
                <span>50%</span>
            </div>
          </div>
          
          <div className="flex flex-col items-center">
             <span className="text-3xl font-bold text-slate-900">{platformCommissionRate}%</span>
             <span className="text-xs text-slate-500">per sale</span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <DashboardLayout activeTab={activeTab} setActiveTab={setActiveTab}>
      <h1 className="text-2xl font-bold text-slate-900 mb-8 capitalize">{activeTab.replace('-', ' ')}</h1>
      {activeTab === 'overview' && renderOverview()}
      {activeTab === 'photographers' && renderPhotographers()}
      {activeTab === 'settings' && renderSettings()}
    </DashboardLayout>
  );
};