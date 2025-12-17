export enum UserRole {
  ADMIN = 'ADMIN',
  PHOTOGRAPHER = 'PHOTOGRAPHER',
  CUSTOMER = 'CUSTOMER'
}

export type StripeOnboardingStatus = 'none' | 'pending' | 'active' | 'restricted';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  // Stripe specific fields
  stripeAccountId?: string; // The Connect Account ID (acct_...)
  stripeOnboardingStatus: StripeOnboardingStatus;
  balance: number; // Simulated wallet balance (Available for Payout)
}

export interface Photo {
  id: string;
  photographerId: string;
  photographerName: string;
  url: string; // Base64 or placeholder URL
  title: string;
  description: string;
  price: number;
  tags: string[];
  createdAt: number;
}

export interface Transaction {
  id: string;
  photoId: string;
  buyerId: string;
  photographerId: string;
  amount: number;
  commissionRate: number; // The rate at time of purchase
  commissionAmount: number; // Platform fee
  payoutAmount: number; // What photographer gets
  stripePaymentIntentId?: string;
  timestamp: number;
}

export interface AppState {
  currentUser: User | null;
  users: User[];
  photos: Photo[];
  transactions: Transaction[];
  platformCommissionRate: number; // Percentage (e.g., 15 for 15%)
  platformStripeKey: string | null; // Publishable Key
  platformSecretKey: string | null; // Secret Key (Usually server-side only)
  isPlatformStripeConnected: boolean;
}

export interface AIAnalysisResult {
  title: string;
  description: string;
  tags: string[];
}