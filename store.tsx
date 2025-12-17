import React, { createContext, useContext, useState, useEffect } from 'react';
import { AppState, User, Photo, Transaction, UserRole, StripeOnboardingStatus } from './types';
import { loadStripe } from '@stripe/stripe-js';
import * as StripeBackend from './services/stripeBackend';
import { isSupabaseConfigured } from './services/supabaseService';

interface StoreContextType extends AppState {
  login: (email: string, role: UserRole) => void;
  logout: () => void;
  registerUser: (name: string, email: string, role: UserRole) => void;
  updateCommission: (rate: number) => void;
  setPlatformKeys: (pk: string, sk: string) => void;
  connectPhotographerStripe: (userId: string) => Promise<string>; // Returns onboarding URL
  checkOnboardingStatus: () => void;
  uploadPhoto: (photo: Omit<Photo, 'id' | 'createdAt' | 'photographerName'>) => void;
  createPurchaseIntent: (photoId: string) => Promise<{ clientSecret: string | null; error?: string }>;
  finalizeTransaction: (photoId: string, amount: number) => void;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

// Mock Data
const INITIAL_USERS: User[] = [
  { id: 'u1', name: 'Admin User', email: 'admin@lensmarket.com', role: UserRole.ADMIN, balance: 1250, stripeOnboardingStatus: 'active' },
  { id: 'u2', name: 'Sarah Lens', email: 'sarah@photo.com', role: UserRole.PHOTOGRAPHER, balance: 450, stripeOnboardingStatus: 'none' },
  { id: 'u3', name: 'John Shutter', email: 'john@cam.com', role: UserRole.PHOTOGRAPHER, balance: 0, stripeOnboardingStatus: 'none' },
  { id: 'u4', name: 'Buyer Bob', email: 'bob@gmail.com', role: UserRole.CUSTOMER, balance: 5000, stripeOnboardingStatus: 'none' }
];

const INITIAL_PHOTOS: Photo[] = [
  {
    id: 'p1',
    photographerId: 'u2',
    photographerName: 'Sarah Lens',
    url: 'https://picsum.photos/800/600?random=1',
    title: 'Mountain Sunrise',
    description: 'A breathtaking view of the sun rising over the alpine peaks.',
    price: 49.99,
    tags: ['nature', 'mountain', 'sunrise', 'landscape', 'morning'],
    createdAt: Date.now() - 1000000
  },
  {
    id: 'p2',
    photographerId: 'u2',
    photographerName: 'Sarah Lens',
    url: 'https://picsum.photos/800/600?random=2',
    title: 'Urban Hustle',
    description: 'City streets filled with the energy of morning commuters.',
    price: 29.50,
    tags: ['city', 'urban', 'people', 'traffic', 'business'],
    createdAt: Date.now() - 500000
  }
];

// Helper to persist state
const usePersistedState = <T,>(key: string, initialValue: T): [T, React.Dispatch<React.SetStateAction<T>>] => {
  const [state, setState] = useState<T>(() => {
    try {
      const stored = localStorage.getItem(key);
      return stored ? JSON.parse(stored) : initialValue;
    } catch (e) {
      return initialValue;
    }
  });

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(state));
  }, [key, state]);

  return [state, setState];
};

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  
  // Persist critical data so it survives redirects
  const [users, setUsers] = usePersistedState<User[]>('lensmarket_users', INITIAL_USERS);
  const [photos, setPhotos] = usePersistedState<Photo[]>('lensmarket_photos', INITIAL_PHOTOS);
  const [transactions, setTransactions] = usePersistedState<Transaction[]>('lensmarket_transactions', []);
  const [platformCommissionRate, setPlatformCommissionRate] = usePersistedState<number>('lensmarket_commission', 15);
  const [platformStripeKey, setPlatformStripeKey] = usePersistedState<string | null>('lensmarket_pk', null);
  const [platformSecretKey, setPlatformSecretKey] = usePersistedState<string | null>('lensmarket_sk', null);
  
  const [isPlatformStripeConnected, setIsPlatformStripeConnected] = useState<boolean>(!!platformStripeKey && !!platformSecretKey);

  // Sync connected status with keys
  useEffect(() => {
    // If Supabase is configured, we consider platform connected (Logic is in backend)
    // Otherwise fallback to local keys
    if (isSupabaseConfigured()) {
        setIsPlatformStripeConnected(true);
    } else {
        setIsPlatformStripeConnected(!!platformStripeKey && !!platformSecretKey);
    }
  }, [platformStripeKey, platformSecretKey]);

  useEffect(() => {
     checkOnboardingStatus();
  }, []);

  const login = (email: string, role: UserRole) => {
    const user = users.find(u => u.email === email && u.role === role);
    if (user) {
      setCurrentUser(user);
    } else {
      if (role === UserRole.CUSTOMER) {
        const newUser: User = {
          id: `u${Date.now()}`,
          name: email.split('@')[0],
          email,
          role,
          balance: 1000,
          stripeOnboardingStatus: 'none'
        };
        setUsers([...users, newUser]);
        setCurrentUser(newUser);
      } else {
        alert('User not found. Please register.');
      }
    }
  };

  const logout = () => setCurrentUser(null);

  const registerUser = (name: string, email: string, role: UserRole) => {
    const newUser: User = {
      id: `u${Date.now()}`,
      name,
      email,
      role,
      balance: 0,
      stripeOnboardingStatus: 'none'
    };
    setUsers([...users, newUser]);
    setCurrentUser(newUser);
  };

  const updateCommission = (rate: number) => setPlatformCommissionRate(rate);
  
  const setPlatformKeys = (pk: string, sk: string) => {
    setPlatformStripeKey(pk.trim());
    setPlatformSecretKey(sk.trim());
  };
  
  // Construct absolute URL
  const getBaseUrl = () => {
    const loc = window.location;
    if (loc.origin && loc.origin !== 'null' && loc.protocol.startsWith('http')) {
        return `${loc.origin}${loc.pathname}`;
    }
    if (loc.protocol.startsWith('http')) {
         return `${loc.protocol}//${loc.host}${loc.pathname}`;
    }
    return `https://${loc.host || 'localhost'}${loc.pathname}`;
  };

  const connectPhotographerStripe = async (userId: string): Promise<string> => {
    const user = users.find(u => u.id === userId);
    if (!user) throw new Error("User not found");

    const baseUrl = getBaseUrl().split('?')[0].split('#')[0];
    const returnUrl = `${baseUrl}?stripe_onboarding_complete=true&user_id=${userId}`;
    const refreshUrl = baseUrl;

    // SCENARIO 1: SUPABASE INTEGRATION (Preferred/Secure)
    if (isSupabaseConfigured()) {
        try {
            // We pass an empty string for secretKey as the Backend handles it
            // We pass the email so the backend can create the account if needed
            const response = await StripeBackend.createAccountLink(
                '', 
                user.stripeAccountId || '', // Can be empty if we want backend to create
                refreshUrl, 
                returnUrl,
                user.email
            );
            
            // If the backend created a new account, we need to save that ID locally
            if (response.accountId && response.accountId !== user.stripeAccountId) {
                setUsers(prev => prev.map(u => u.id === userId ? { ...u, stripeAccountId: response.accountId } : u));
            }
            
            return response.url;
        } catch (e: any) {
            console.error("Supabase Stripe Connect Failed:", e);
            throw e;
        }
    }
    
    // SCENARIO 2: LOCAL MOCK/KEY MODE (Legacy/Demo)
    if (platformSecretKey) {
        try {
            let accountId = user.stripeAccountId;
            
            // 1. Create Account if doesn't exist
            if (!accountId) {
                const account = await StripeBackend.createExpressAccount(platformSecretKey, user.email);
                accountId = account.id;
                setUsers(prev => prev.map(u => u.id === userId ? { ...u, stripeAccountId: accountId } : u));
                if (currentUser?.id === userId) setCurrentUser(prev => prev ? {...prev, stripeAccountId: accountId} : null);
            }
            
            const link = await StripeBackend.createAccountLink(platformSecretKey, accountId!, refreshUrl, returnUrl);
            return link.url;
            
        } catch (e: any) {
            console.error("Stripe Real API failed:", e);
            throw new Error(e.message || "Unknown error connecting to Stripe");
        }
    } else {
      // Mock Fallback
      console.warn("Platform Stripe Keys missing. Using Mock Onboarding.");
      await new Promise(resolve => setTimeout(resolve, 800));
      return `${baseUrl}?stripe_onboarding_complete=true&user_id=${userId}`;
    }
  };

  const checkOnboardingStatus = () => {
      const urlParams = new URLSearchParams(window.location.search);
      const isComplete = urlParams.get('stripe_onboarding_complete');
      const userId = urlParams.get('user_id');

      if (isComplete && userId) {
          setUsers(prev => prev.map(u => {
              if (u.id === userId) {
                   return { ...u, stripeOnboardingStatus: 'active' };
              }
              return u;
          }));
          window.history.replaceState({}, '', window.location.pathname);
          const updatedUser = users.find(u => u.id === userId);
      }
  };

  const uploadPhoto = (photoData: Omit<Photo, 'id' | 'createdAt' | 'photographerName'>) => {
    if (!currentUser) return;
    const newPhoto: Photo = {
      ...photoData,
      id: `p${Date.now()}`,
      createdAt: Date.now(),
      photographerName: currentUser.name
    };
    setPhotos([newPhoto, ...photos]);
  };

  const createPurchaseIntent = async (photoId: string): Promise<{ clientSecret: string | null; error?: string }> => {
     // Check if we can use Supabase or Local Keys
     const canProcess = isSupabaseConfigured() || !!platformSecretKey;

     if (!canProcess) {
         console.warn("No Stripe Config. Using Mock Payment.");
         await new Promise(resolve => setTimeout(resolve, 500));
         return { clientSecret: "mock_secret_demo" };
     }

     const photo = photos.find(p => p.id === photoId);
     if (!photo) return { clientSecret: null, error: 'Photo not found' };
     
     const photographer = users.find(u => u.id === photo.photographerId);
     if (!photographer || !photographer.stripeAccountId) return { clientSecret: null, error: 'Photographer not capable of receiving payments' };

     const commission = (photo.price * platformCommissionRate) / 100;
     
     try {
         // Pass empty string for key if using Supabase
         const intent = await StripeBackend.createPaymentIntent(
             platformSecretKey || '', 
             photo.price, 
             'usd', 
             photographer.stripeAccountId,
             commission
         );
         return { clientSecret: intent.clientSecret || intent.client_secret };
     } catch (e: any) {
         console.error("Payment Intent Failed", e);
         return { clientSecret: null, error: e.message || 'Payment Creation Failed' };
     }
  };

  const finalizeTransaction = (photoId: string, amount: number) => {
      if (!currentUser) return;
      const photo = photos.find(p => p.id === photoId);
      if (!photo) return;
      
      const commissionAmount = (amount * platformCommissionRate) / 100;
      const payoutAmount = amount - commissionAmount;

      const transaction: Transaction = {
            id: `tx_${Date.now()}`,
            photoId: photo.id,
            buyerId: currentUser.id,
            photographerId: photo.photographerId,
            amount: amount,
            commissionRate: platformCommissionRate,
            commissionAmount,
            payoutAmount,
            stripePaymentIntentId: (isSupabaseConfigured() || platformSecretKey) ? `pi_real_${Date.now()}` : `pi_mock_${Date.now()}`,
            timestamp: Date.now()
        };

        setTransactions([transaction, ...transactions]);

        setUsers(prevUsers => prevUsers.map(u => {
            if (u.id === currentUser.id) return { ...u, balance: u.balance - amount };
            if (u.id === photo.photographerId) return { ...u, balance: u.balance + payoutAmount };
            if (u.role === UserRole.ADMIN) return { ...u, balance: u.balance + commissionAmount };
            return u;
        }));
  };

  useEffect(() => {
    if (currentUser) {
      const updated = users.find(u => u.id === currentUser.id);
      if (updated && updated !== currentUser) {
        setCurrentUser(updated);
      }
    }
  }, [users, currentUser]);

  return (
    <StoreContext.Provider value={{
      currentUser, users, photos, transactions, 
      platformCommissionRate, platformStripeKey, platformSecretKey, isPlatformStripeConnected,
      login, logout, registerUser, updateCommission, setPlatformKeys,
      connectPhotographerStripe, checkOnboardingStatus, uploadPhoto, createPurchaseIntent, finalizeTransaction
    }}>
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) throw new Error('useStore must be used within StoreProvider');
  return context;
};