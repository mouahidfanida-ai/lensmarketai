import React, { useState, useRef, useEffect } from 'react';
import { useStore } from '../store';
import { DashboardLayout } from '../components/Layout';
import { analyzeImage } from '../services/geminiService';
import { Upload, Check, Loader2, DollarSign, Image as ImageIcon, Sparkles, ExternalLink, ArrowRight } from 'lucide-react';
import { AIAnalysisResult } from '../types';

export const PhotographerPortal: React.FC = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const { currentUser, connectPhotographerStripe, uploadPhoto, transactions, photos } = useStore();
  
  // Upload State
  const [preview, setPreview] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [aiData, setAiData] = useState<AIAnalysisResult | null>(null);
  const [price, setPrice] = useState('10.00');
  const [onboardingLoading, setOnboardingLoading] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const myPhotos = photos.filter(p => p.photographerId === currentUser?.id);
  const mySales = transactions.filter(t => t.photographerId === currentUser?.id);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
        setAiData(null); // Reset previous analysis
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAIAnalyze = async () => {
    if (!preview) return;
    setAnalyzing(true);
    try {
      const result = await analyzeImage(preview);
      setAiData(result);
    } catch (err) {
      alert("AI Analysis failed. Please try again.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handlePublish = () => {
    if (!preview || !aiData) return;
    
    uploadPhoto({
      url: preview,
      photographerId: currentUser!.id,
      title: aiData.title,
      description: aiData.description,
      price: parseFloat(price),
      tags: aiData.tags
    });
    
    setPreview(null);
    setAiData(null);
    setPrice('10.00');
    setActiveTab('dashboard');
  };

  const handleStripeConnect = async () => {
      if (!currentUser) return;
      setOnboardingLoading(true);
      
      try {
        // This will create the account link and return the URL
        const onboardingUrl = await connectPhotographerStripe(currentUser.id);
        // Redirect the user to Stripe's hosted onboarding
        window.location.href = onboardingUrl;
      } catch (e) {
        console.error("Onboarding failed", e);
        alert("Failed to initiate Stripe onboarding");
        setOnboardingLoading(false);
      }
  };

  const renderDashboard = () => (
    <div className="space-y-8">
      {currentUser?.stripeOnboardingStatus !== 'active' && (
        <div className="bg-gradient-to-r from-slate-900 to-slate-800 rounded-xl p-8 text-white shadow-xl relative overflow-hidden">
            <div className="relative z-10 max-w-xl">
                <h3 className="text-2xl font-bold mb-2">Get paid for your creativity</h3>
                <p className="text-slate-300 mb-6">
                    Connect your Stripe account to start receiving automated payouts for every photo you sell. Secure and fast.
                </p>
                <button 
                    onClick={handleStripeConnect}
                    disabled={onboardingLoading}
                    className="bg-[#635bff] hover:bg-[#5851df] text-white px-6 py-3 rounded-lg font-medium transition-colors flex items-center gap-2 shadow-lg shadow-indigo-900/50"
                >
                    {onboardingLoading ? (
                        <><Loader2 className="animate-spin" size={20} /> Redirecting to Stripe...</>
                    ) : (
                        <>Connect with Stripe <ArrowRight size={20} /></>
                    )}
                </button>
            </div>
            <div className="absolute top-0 right-0 h-full w-1/3 opacity-10 bg-white transform skew-x-12"></div>
        </div>
      )}

      {currentUser?.stripeOnboardingStatus === 'active' && (
          <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                  <div className="bg-green-100 p-2 rounded-full text-green-700"><Check size={20} /></div>
                  <div>
                      <h4 className="font-semibold text-green-900">Payouts Active</h4>
                      <p className="text-sm text-green-700">Your Stripe account ({currentUser.stripeAccountId}) is connected.</p>
                  </div>
              </div>
              <button className="text-green-700 hover:text-green-900 text-sm font-medium">Manage on Stripe</button>
          </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {myPhotos.map(photo => (
          <div key={photo.id} className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm group">
            <div className="aspect-[4/3] bg-gray-100 relative overflow-hidden">
               <img src={photo.url} alt={photo.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
            </div>
            <div className="p-4">
              <h4 className="font-semibold text-slate-900 truncate">{photo.title}</h4>
              <div className="flex items-center justify-between mt-2 text-sm text-slate-500">
                <span>${photo.price.toFixed(2)}</span>
                <span className="bg-gray-100 px-2 py-0.5 rounded text-xs">{photo.tags[0]}</span>
              </div>
            </div>
          </div>
        ))}
        {myPhotos.length === 0 && (
          <div className="col-span-full text-center py-12 text-slate-400">
            <ImageIcon size={48} className="mx-auto mb-4 opacity-20" />
            <p>No photos uploaded yet. Go to Upload tab!</p>
          </div>
        )}
      </div>
    </div>
  );

  const renderUpload = () => (
    <div className="max-w-3xl mx-auto bg-white rounded-xl border border-gray-200 shadow-sm p-8">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-slate-900">Upload New Photo</h2>
        <p className="text-slate-500">We'll use Gemini AI to auto-tag and describe your work.</p>
      </div>

      {!preview ? (
        <div 
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-gray-300 rounded-xl p-12 flex flex-col items-center justify-center text-slate-400 hover:border-brand-500 hover:bg-brand-50 cursor-pointer transition-all"
        >
          <Upload size={48} className="mb-4" />
          <span className="font-medium text-lg text-slate-700">Click to upload</span>
          <span className="text-sm">JPEG or PNG, max 10MB</span>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileSelect} 
            className="hidden" 
            accept="image/*"
          />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="aspect-video bg-gray-100 rounded-lg overflow-hidden relative">
            <img src={preview} alt="Preview" className="w-full h-full object-contain" />
            <button 
              onClick={() => { setPreview(null); setAiData(null); }}
              className="absolute top-4 right-4 bg-white/90 p-2 rounded-full text-slate-600 hover:text-red-500 shadow-sm"
            >
              <span className="sr-only">Remove</span>
              ✕
            </button>
          </div>

          {!aiData ? (
             <div className="text-center py-6">
                <button
                  onClick={handleAIAnalyze}
                  disabled={analyzing}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-full font-semibold shadow-md hover:shadow-lg disabled:opacity-70 transition-all"
                >
                  {analyzing ? (
                    <>
                      <Loader2 className="animate-spin" size={20} /> Analyzing...
                    </>
                  ) : (
                    <>
                      <Sparkles size={20} /> Generate AI Metadata
                    </>
                  )}
                </button>
                <p className="text-xs text-slate-400 mt-2">Powered by Gemini 2.5 Flash</p>
             </div>
          ) : (
            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">AI Generated Title</label>
                <input 
                  type="text" 
                  value={aiData.title} 
                  onChange={(e) => setAiData({...aiData, title: e.target.value})}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                <textarea 
                  value={aiData.description}
                  onChange={(e) => setAiData({...aiData, description: e.target.value})}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none h-24"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Tags</label>
                <div className="flex flex-wrap gap-2">
                  {aiData.tags.map((tag, i) => (
                    <span key={i} className="px-3 py-1 bg-gray-100 rounded-full text-sm text-slate-700 border border-gray-200">
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Price ($)</label>
                <input 
                  type="number"
                  step="0.01" 
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-32 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none font-medium text-lg"
                />
              </div>

              <div className="pt-4 border-t border-gray-200 flex justify-end">
                <button 
                  onClick={handlePublish}
                  className="px-8 py-3 bg-brand-600 text-white font-semibold rounded-lg hover:bg-brand-700 transition-colors flex items-center gap-2"
                >
                  Publish to Marketplace <Check size={20} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );

  const renderEarnings = () => (
    <div className="max-w-4xl space-y-6">
       <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
             <h3 className="text-sm font-medium text-slate-500 mb-2">Total Earnings (Payouts)</h3>
             <p className="text-3xl font-bold text-slate-900">${mySales.reduce((acc, t) => acc + t.payoutAmount, 0).toFixed(2)}</p>
             <div className="mt-2 text-xs text-slate-400 flex items-center gap-1">
                 <div className="w-2 h-2 bg-green-500 rounded-full"></div> 
                 Paid via Stripe Connect
             </div>
          </div>
          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
             <h3 className="text-sm font-medium text-slate-500 mb-2">Total Sales Count</h3>
             <p className="text-3xl font-bold text-slate-900">{mySales.length}</p>
          </div>
       </div>

       <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
         <div className="px-6 py-4 border-b border-gray-200">
           <h3 className="font-semibold text-slate-900">Recent Transactions</h3>
         </div>
         <table className="w-full text-left text-sm">
           <thead className="bg-gray-50 text-slate-700">
             <tr>
               <th className="px-6 py-3">Date</th>
               <th className="px-6 py-3">Item</th>
               <th className="px-6 py-3">Gross</th>
               <th className="px-6 py-3">Platform Fee</th>
               <th className="px-6 py-3 text-right">Net Payout</th>
             </tr>
           </thead>
           <tbody className="divide-y divide-gray-200">
             {mySales.map(sale => (
               <tr key={sale.id}>
                 <td className="px-6 py-4 text-slate-500">{new Date(sale.timestamp).toLocaleDateString()}</td>
                 <td className="px-6 py-4 text-slate-900 font-medium">#{sale.photoId}</td>
                 <td className="px-6 py-4 text-slate-600">${sale.amount.toFixed(2)}</td>
                 <td className="px-6 py-4 text-red-500">-${sale.commissionAmount.toFixed(2)} ({sale.commissionRate}%)</td>
                 <td className="px-6 py-4 text-right text-green-600 font-bold">+${sale.payoutAmount.toFixed(2)}</td>
               </tr>
             ))}
             {mySales.length === 0 && (
               <tr>
                 <td colSpan={5} className="px-6 py-8 text-center text-slate-400">No sales yet.</td>
               </tr>
             )}
           </tbody>
         </table>
       </div>
    </div>
  );

  return (
    <DashboardLayout activeTab={activeTab} setActiveTab={setActiveTab}>
      <h1 className="text-2xl font-bold text-slate-900 mb-8 capitalize">{activeTab.replace('-', ' ')}</h1>
      {activeTab === 'dashboard' && renderDashboard()}
      {activeTab === 'upload' && renderUpload()}
      {activeTab === 'earnings' && renderEarnings()}
    </DashboardLayout>
  );
};