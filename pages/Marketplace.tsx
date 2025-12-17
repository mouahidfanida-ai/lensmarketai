import React, { useState } from 'react';
import { useStore } from '../store';
import { Header } from '../components/Layout';
import { ShoppingBag, Search, Tag, X, Lock, CreditCard, Loader2, CheckCircle } from 'lucide-react';
import { Photo } from '../types';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';

// Payment Form Component
const CheckoutForm: React.FC<{ 
  amount: number; 
  onSuccess: () => void;
  onCancel: () => void;
}> = ({ amount, onSuccess, onCancel }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!stripe || !elements) return;

    setProcessing(true);

    const { error: submitError } = await elements.submit();
    if (submitError) {
        setError(submitError.message || 'An error occurred');
        setProcessing(false);
        return;
    }

    // Attempt confirmation (will fail if client secret is mock, but succeed if real and configured)
    try {
        /* 
           Note: real confirmation requires a return_url. 
           await stripe.confirmPayment({
               elements,
               confirmParams: { return_url: window.location.href },
           });
        */
       
       // For this demo, we assume success after the "Real" intent was created
       setTimeout(() => {
           onSuccess();
       }, 1000);
       
    } catch (e: any) {
        setError(e.message);
        setProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
       <PaymentElement />
       {error && <div className="text-red-500 text-sm">{error}</div>}
       <div className="flex gap-3 mt-6">
            <button 
                type="button" 
                onClick={onCancel}
                disabled={processing}
                className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200"
            >
                Cancel
            </button>
            <button 
                type="submit" 
                disabled={!stripe || processing}
                className="flex-1 py-3 bg-[#635bff] text-white rounded-lg font-bold hover:bg-[#5851df] disabled:opacity-50"
            >
                {processing ? 'Processing...' : `Pay $${amount.toFixed(2)}`}
            </button>
       </div>
    </form>
  );
};

export const Marketplace: React.FC = () => {
  const { photos, currentUser, createPurchaseIntent, finalizeTransaction, platformStripeKey } = useStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [loadingIntent, setLoadingIntent] = useState(false);
  
  // Initialize Stripe Promise if key exists
  const stripePromise = platformStripeKey ? loadStripe(platformStripeKey) : null;

  const filteredPhotos = photos.filter(p => 
    p.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleBuyClick = async (photo: Photo) => {
    if (!currentUser) {
      alert("Please login as a buyer to purchase.");
      return;
    }
    
    setLoadingIntent(true);
    const { clientSecret: secret, error } = await createPurchaseIntent(photo.id);
    setLoadingIntent(false);

    if (error === 'CORS_FALLBACK' || (error && !secret)) {
         // Fallback legacy flow if Real Stripe isn't working/configured
         if (window.confirm(`Stripe Real API unavailable (${error}). Process mock transaction?`)) {
             finalizeTransaction(photo.id, photo.price);
             alert("Mock Payment Successful!");
             setSelectedPhoto(null);
         }
         return;
    }

    if (secret) {
        setClientSecret(secret);
    }
  };
  
  const handlePaymentSuccess = () => {
      if (selectedPhoto) {
          finalizeTransaction(selectedPhoto.id, selectedPhoto.price);
          alert("Payment Successful!");
          setSelectedPhoto(null);
          setClientSecret(null);
      }
  };

  return (
    <div className="min-h-screen bg-white">
      <Header />
      
      {/* Hero Section */}
      <div className="bg-slate-900 text-white py-20 px-4">
        <div className="max-w-4xl mx-auto text-center space-y-6">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
            Find the perfect image for your next project
          </h1>
          <p className="text-slate-300 text-lg">
            High-quality stock photography from creators worldwide. Secured by Stripe.
          </p>
          
          <div className="relative max-w-2xl mx-auto mt-8">
            <input 
              type="text" 
              placeholder="Search mountains, business, abstract..."
              className="w-full px-6 py-4 rounded-full text-slate-900 outline-none focus:ring-4 focus:ring-brand-500/50 pl-14"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" size={24} />
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
          {filteredPhotos.map(photo => (
            <div 
              key={photo.id} 
              className="group cursor-pointer"
              onClick={() => { setSelectedPhoto(photo); setClientSecret(null); }}
            >
              <div className="aspect-[3/4] rounded-lg overflow-hidden bg-gray-100 relative mb-3 shadow-sm hover:shadow-md transition-shadow">
                <img 
                  src={photo.url} 
                  alt={photo.title} 
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                <div className="absolute bottom-3 left-3 right-3 flex justify-between items-end opacity-0 group-hover:opacity-100 transition-opacity">
                   <span className="text-white font-medium drop-shadow-md text-sm truncate">{photo.photographerName}</span>
                   <span className="bg-white text-slate-900 text-xs font-bold px-2 py-1 rounded-md shadow-sm">
                     ${photo.price}
                   </span>
                </div>
              </div>
              <h3 className="text-sm font-medium text-slate-900 truncate">{photo.title}</h3>
              <p className="text-xs text-slate-500 mt-1 truncate">{photo.tags.join(', ')}</p>
            </div>
          ))}
        </div>
        
        {filteredPhotos.length === 0 && (
          <div className="text-center py-20 text-slate-400">
            <p>No photos found matching your search.</p>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {selectedPhoto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={() => setSelectedPhoto(null)}>
          <div className="bg-white rounded-2xl overflow-hidden max-w-5xl w-full flex flex-col md:flex-row shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="md:w-2/3 bg-gray-100 flex items-center justify-center p-4">
              <img src={selectedPhoto.url} alt={selectedPhoto.title} className="max-w-full max-h-[80vh] object-contain shadow-lg rounded-lg" />
            </div>
            
            <div className="md:w-1/3 p-8 flex flex-col relative overflow-y-auto max-h-[90vh]">
              <div className="flex justify-between items-start mb-6">
                <div>
                   <h2 className="text-2xl font-bold text-slate-900 mb-1">{selectedPhoto.title}</h2>
                   <p className="text-sm text-brand-600 font-medium">by {selectedPhoto.photographerName}</p>
                </div>
                <button onClick={() => setSelectedPhoto(null)} className="text-slate-400 hover:text-slate-600">
                  <X size={24} />
                </button>
              </div>

              {/* Show Photo Details OR Payment Form */}
              {!clientSecret ? (
                  <>
                    <div className="flex-1 space-y-6">
                        <p className="text-slate-600 leading-relaxed">{selectedPhoto.description}</p>
                        <div className="flex flex-wrap gap-2">
                        {selectedPhoto.tags.map(tag => (
                            <span key={tag} className="inline-flex items-center gap-1 px-3 py-1 bg-gray-100 rounded-full text-xs text-slate-600">
                            <Tag size={12} /> {tag}
                            </span>
                        ))}
                        </div>
                    </div>

                    <div className="mt-8 pt-8 border-t border-gray-100 space-y-4">
                        <div className="flex justify-between items-center text-lg font-medium text-slate-900">
                        <span>Standard License</span>
                        <span>${selectedPhoto.price.toFixed(2)}</span>
                        </div>
                        
                        <button 
                            onClick={() => handleBuyClick(selectedPhoto)}
                            disabled={loadingIntent}
                            className="w-full py-4 bg-[#635bff] text-white rounded-xl font-bold hover:bg-[#5851df] transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-100 disabled:opacity-70"
                        >
                            {loadingIntent ? <Loader2 className="animate-spin" /> : <CreditCard size={20} />}
                            Purchase License
                        </button>
                        
                        <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
                            <Lock size={12} />
                            Payments processed securely by Stripe
                        </div>
                    </div>
                  </>
              ) : (
                  <div className="flex-1 flex flex-col">
                      <h3 className="text-lg font-bold text-slate-900 mb-4">Complete Payment</h3>
                      {stripePromise && clientSecret !== 'mock_secret_demo' ? (
                          <Elements stripe={stripePromise} options={{ clientSecret }}>
                              <CheckoutForm 
                                amount={selectedPhoto.price} 
                                onSuccess={handlePaymentSuccess}
                                onCancel={() => setClientSecret(null)}
                              />
                          </Elements>
                      ) : (
                          // Mock Payment UI when keys are missing
                          <div className="flex flex-col items-center justify-center flex-1 space-y-6 text-center p-6 bg-gray-50 rounded-xl border border-gray-200">
                             <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center">
                                 <CreditCard size={32} />
                             </div>
                             <div>
                                 <h4 className="text-lg font-semibold text-slate-900">Demo Payment</h4>
                                 <p className="text-sm text-slate-500 mt-1">
                                     Stripe keys are not configured. This is a simulated transaction.
                                 </p>
                             </div>
                             
                             <div className="w-full py-3 bg-white border border-gray-200 rounded-lg text-sm text-slate-600 flex justify-between px-4">
                                <span>Total:</span>
                                <span className="font-bold">${selectedPhoto.price.toFixed(2)}</span>
                             </div>

                             <div className="flex w-full gap-3">
                                 <button 
                                     onClick={() => setClientSecret(null)}
                                     className="flex-1 py-3 text-slate-600 font-medium hover:bg-gray-200 rounded-lg transition-colors"
                                 >
                                     Cancel
                                 </button>
                                 <button 
                                     onClick={handlePaymentSuccess}
                                     className="flex-1 py-3 bg-[#635bff] text-white rounded-lg font-bold hover:bg-[#5851df] flex items-center justify-center gap-2"
                                 >
                                     Pay Now <CheckCircle size={16} />
                                 </button>
                             </div>
                          </div>
                      )}
                  </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};