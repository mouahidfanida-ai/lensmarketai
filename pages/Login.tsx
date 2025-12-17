import React, { useState } from 'react';
import { useStore } from '../store';
import { UserRole } from '../types';
import { Camera, Shield, User, ArrowRight } from 'lucide-react';

export const Login: React.FC = () => {
  const { login } = useStore();
  const [email, setEmail] = useState('');
  
  const handleLogin = (role: UserRole) => {
    // For demo purposes, we default to specific emails if input is empty
    let finalEmail = email;
    if (!email) {
      if (role === UserRole.ADMIN) finalEmail = 'admin@lensmarket.com';
      else if (role === UserRole.PHOTOGRAPHER) finalEmail = 'sarah@photo.com';
      else finalEmail = 'bob@gmail.com';
    }
    login(finalEmail, role);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center items-center p-4">
      <div className="mb-8 text-center">
        <div className="flex justify-center items-center gap-3 mb-4">
          <div className="bg-brand-600 text-white p-3 rounded-xl shadow-lg shadow-brand-200">
            <Camera size={32} />
          </div>
          <h1 className="text-3xl font-bold text-slate-900">LensMarket AI</h1>
        </div>
        <p className="text-slate-500 max-w-md">The next-gen marketplace for creators.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-5xl">
        {/* Admin Card */}
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-200 hover:border-brand-300 transition-all group">
          <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center text-slate-600 mb-6 group-hover:bg-slate-900 group-hover:text-white transition-colors">
            <Shield size={24} />
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-2">Admin Portal</h3>
          <p className="text-sm text-slate-500 mb-6">Manage platform, set commissions, and oversee Stripe payouts.</p>
          <button 
            onClick={() => handleLogin(UserRole.ADMIN)}
            className="w-full py-2.5 px-4 border border-slate-200 rounded-lg text-slate-700 font-medium hover:border-slate-900 hover:text-slate-900 flex items-center justify-center gap-2 transition-all"
          >
            Login as Admin <ArrowRight size={16} />
          </button>
        </div>

        {/* Photographer Card */}
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-200 hover:border-brand-300 transition-all group relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-brand-50 rounded-bl-full -mr-10 -mt-10 transition-transform group-hover:scale-110" />
          <div className="w-12 h-12 bg-brand-100 rounded-full flex items-center justify-center text-brand-600 mb-6 group-hover:bg-brand-600 group-hover:text-white transition-colors relative z-10">
            <Camera size={24} />
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-2">Photographer</h3>
          <p className="text-sm text-slate-500 mb-6">Upload photos, use AI auto-tagging, and track your earnings.</p>
          <button 
            onClick={() => handleLogin(UserRole.PHOTOGRAPHER)}
            className="w-full py-2.5 px-4 bg-brand-600 text-white rounded-lg font-medium hover:bg-brand-700 flex items-center justify-center gap-2 shadow-lg shadow-brand-100 transition-all"
          >
            Login as Creator <ArrowRight size={16} />
          </button>
        </div>

        {/* Customer Card */}
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-200 hover:border-brand-300 transition-all group">
          <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center text-green-600 mb-6 group-hover:bg-green-600 group-hover:text-white transition-colors">
            <User size={24} />
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-2">Customer</h3>
          <p className="text-sm text-slate-500 mb-6">Browse the marketplace and purchase high-quality photos.</p>
          <button 
            onClick={() => handleLogin(UserRole.CUSTOMER)}
            className="w-full py-2.5 px-4 border border-slate-200 rounded-lg text-slate-700 font-medium hover:border-green-600 hover:text-green-700 flex items-center justify-center gap-2 transition-all"
          >
            Browse Market <ArrowRight size={16} />
          </button>
        </div>
      </div>
      
      <p className="mt-12 text-xs text-slate-400">
        Demo Mode: Login requires no password. Stripe functionality is simulated.
      </p>
    </div>
  );
};
