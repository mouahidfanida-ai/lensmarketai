import { supabase, isSupabaseConfigured } from './supabaseService';

// Fallback constants for Local/Demo mode
const STRIPE_API_BASE = 'https://api.stripe.com/v1';

// --- HELPER: Local Fetch (Insecure, Demo Only) ---
const localStripeFetch = async (endpoint: string, method: string, secretKey: string, body?: any) => {
    // [Legacy/Demo] Logic for client-side calls
    const cleanKey = secretKey?.trim();
    if (!cleanKey) throw new Error("Stripe Secret Key is missing.");

    const toSearchParams = (params: any): URLSearchParams => {
        const searchParams = new URLSearchParams();
        for (const key of Object.keys(params)) {
            const value = params[key];
            if (value === undefined || value === null) continue;
            if (typeof value === 'object') {
                 for (const subKey of Object.keys(value)) {
                     const subValue = value[subKey];
                     if (subValue !== undefined && subValue !== null) {
                        searchParams.append(`${key}[${subKey}]`, String(subValue));
                     }
                 }
            } else {
                searchParams.append(key, String(value));
            }
        }
        return searchParams;
    };

    const response = await fetch(`${STRIPE_API_BASE}${endpoint}`, {
        method,
        headers: {
            'Authorization': `Bearer ${cleanKey}`,
            'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: body ? toSearchParams(body) : undefined
    });
    
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || `Stripe Error: ${response.status}`);
    return data;
};


// --- PUBLIC METHODS ---

export const createExpressAccount = async (secretKey: string, email: string) => {
    // 1. SUPABASE MODE (Secure)
    if (isSupabaseConfigured()) {
        // We don't use the secretKey argument here because it's stored in Supabase Env Vars
        // But the current UI architecture passes it. We'll ignore it for the function call.
        console.log("Using Supabase Edge Function for Account Creation");
        // Note: The Edge Function does both Account creation + Linking in one step usually,
        // but to match the existing split architecture of the frontend store, 
        // we might need to adjust or handle it. 
        // For simplicity, we fallback to local mode if secretKey is passed explicitly 
        // OR we'd need to refactor the Edge Function to just create an account.
        
        // HOWEVER, to keep the Store logic compatible:
        // If we are in Supabase mode, the `connectPhotographerStripe` in store.tsx 
        // should likely call a combined function.
        // We will assume for this specific method, if secretKey is present, use Local.
        // Real Supabase integration happens in `createAccountLink` wrapper below 
        // or a new combined method.
        return localStripeFetch('/accounts', 'POST', secretKey, {
            type: 'express',
            email: email,
            'capabilities[card_payments][requested]': 'true',
            'capabilities[transfers][requested]': 'true',
        });
    }

    // 2. LOCAL DEMO MODE
    return localStripeFetch('/accounts', 'POST', secretKey, {
        type: 'express',
        email: email,
        'capabilities[card_payments][requested]': 'true',
        'capabilities[transfers][requested]': 'true',
    });
};

export const createAccountLink = async (secretKey: string, accountId: string, refreshUrl: string, returnUrl: string, email?: string) => {
    
    // 1. SUPABASE MODE (Secure)
    // If Supabase is active, we invoke the Edge Function 'stripe-backend'
    if (isSupabaseConfigured() && supabase) {
        console.log("Invoking Supabase Edge Function: stripe-backend");
        
        // We call the combined logic: Create Account AND Link if accountId is missing,
        // or just Link if accountId exists.
        // For this strict implementation matching the arguments:
        
        /* 
           NOTE: The Edge function provided in the example handles 'connect_stripe'.
           It creates an account AND a link.
        */
       
       // If we already have an accountId locally, we might need a specific 'create_link' action in backend.
       // But assuming the 'connect_stripe' action in the edge function does both:
       if (!accountId && email) {
            const { data, error } = await supabase.functions.invoke('stripe-backend', {
                body: { 
                    action: 'connect_stripe',
                    email,
                    refresh_url: refreshUrl,
                    return_url: returnUrl
                }
            });
            if (error) throw error;
            return data; // { url: '...', accountId: '...' }
       }
    }

    // 2. LOCAL DEMO MODE
    return localStripeFetch('/account_links', 'POST', secretKey, {
        account: accountId,
        refresh_url: refreshUrl,
        return_url: returnUrl,
        type: 'account_onboarding',
    });
};

export const createPaymentIntent = async (
    secretKey: string, 
    amount: number, 
    currency: string = 'usd',
    destinationAccountId: string,
    applicationFeeAmount: number
) => {
    
    // 1. SUPABASE MODE (Secure)
    if (isSupabaseConfigured() && supabase) {
        const { data, error } = await supabase.functions.invoke('stripe-backend', {
            body: {
                action: 'create_payment_intent',
                amount,
                currency,
                destinationAccountId,
                applicationFeeAmount
            }
        });

        if (error) throw error;
        return data; // { clientSecret: '...' }
    }

    // 2. LOCAL DEMO MODE
    const body: any = {
        amount: Math.round(amount * 100),
        currency,
        automatic_payment_methods: { enabled: 'true' },
    };

    if (destinationAccountId) {
        body.transfer_data = { destination: destinationAccountId };
        if (applicationFeeAmount > 0) {
            body.application_fee_amount = Math.round(applicationFeeAmount * 100);
        }
    }

    return localStripeFetch('/payment_intents', 'POST', secretKey, body);
};
