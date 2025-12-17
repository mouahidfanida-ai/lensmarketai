import React from 'react';
import { useStore } from '../store';
import { UserRole } from '../types';
import { Camera, LayoutDashboard, ShoppingBag, LogOut, User, DollarSign, Settings } from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  activeTab?: string;
  setActiveTab?: (tab: string) => void;
}

export const Header: React.FC = () => {
  const { currentUser, logout } = useStore();

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="bg-brand-600 text-white p-2 rounded-lg">
            <Camera size={24} />
          </div>
          <span className="font-bold text-xl text-slate-800 tracking-tight">LensMarket<span className="text-brand-600">AI</span></span>
        </div>

        <div className="flex items-center gap-4">
          {currentUser ? (
            <div className="flex items-center gap-4">
              <div className="flex flex-col text-right hidden sm:block">
                <span className="text-sm font-medium text-slate-900">{currentUser.name}</span>
                <span className="text-xs text-slate-500 capitalize">{currentUser.role.toLowerCase()}</span>
              </div>
              <div className="h-8 w-8 bg-brand-100 text-brand-700 rounded-full flex items-center justify-center font-bold">
                {currentUser.name.charAt(0)}
              </div>
              <button 
                onClick={logout}
                className="text-slate-400 hover:text-slate-600 p-2"
                title="Logout"
              >
                <LogOut size={20} />
              </button>
            </div>
          ) : (
             <div className="text-sm text-slate-500">Guest Mode</div>
          )}
        </div>
      </div>
    </header>
  );
};

export const DashboardLayout: React.FC<LayoutProps> = ({ children, activeTab, setActiveTab }) => {
  const { currentUser } = useStore();

  const getNavItems = () => {
    if (currentUser?.role === UserRole.ADMIN) {
      return [
        { id: 'overview', label: 'Overview', icon: LayoutDashboard },
        { id: 'photographers', label: 'Photographers', icon: User },
        { id: 'settings', label: 'Platform Settings', icon: Settings },
      ];
    } else if (currentUser?.role === UserRole.PHOTOGRAPHER) {
      return [
        { id: 'dashboard', label: 'My Dashboard', icon: LayoutDashboard },
        { id: 'upload', label: 'Upload Photo', icon: Camera },
        { id: 'earnings', label: 'Earnings & Payouts', icon: DollarSign },
      ];
    }
    return [];
  };

  const navItems = getNavItems();

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header />
      <div className="flex-1 flex max-w-7xl mx-auto w-full">
        {/* Sidebar */}
        <aside className="w-64 hidden md:block py-8 pr-8">
          <nav className="space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab && setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
                  activeTab === item.id
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-slate-600 hover:bg-gray-100 hover:text-slate-900'
                }`}
              >
                <item.icon size={18} />
                {item.label}
              </button>
            ))}
          </nav>

          {/* Balance Card Simulation */}
          <div className="mt-8 p-4 bg-white border border-gray-200 rounded-xl shadow-sm">
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Wallet Balance</h3>
            <div className="text-2xl font-bold text-slate-900">
              ${currentUser?.balance.toFixed(2)}
            </div>
            <div className="text-xs text-green-600 mt-1 flex items-center">
               <div className="w-2 h-2 rounded-full bg-green-500 mr-1"></div>
               Stripe Connected
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 py-8 px-4 sm:px-0">
          {children}
        </main>
      </div>
    </div>
  );
};
