import Stripe from 'https://esm.sh/stripe@12.0.0?target=deno'

const stripe = new Stripe((Deno as any).env.get('STRIPE_SECRET_KEY') ?? '', {
  apiVersion: '2022-11-15',
  httpClient: Stripe.createFetchHttpClient(),
})

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

(Deno as any).serve(async (req: Request) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { action, ...data } = await req.json()

    // 1. CONNECT: Create Express Account & Link
    if (action === 'connect_stripe') {
      const { email, refresh_url, return_url } = data;
      
      // Create a new Express account for the photographer
      const account = await stripe.accounts.create({
        type: 'express',
        email: email,
        capabilities: {
          card_payments: { requested: true },
          transfers: { requested: true },
        },
      });

      // Create an account link for onboarding
      const accountLink = await stripe.accountLinks.create({
        account: account.id,
        refresh_url: refresh_url,
        return_url: return_url,
        type: 'account_onboarding',
      });

      return new Response(JSON.stringify({ url: accountLink.url, accountId: account.id }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // 2. PAYMENT: Create Payment Intent
    if (action === 'create_payment_intent') {
      const { amount, currency, destinationAccountId, applicationFeeAmount } = data;

      const params: any = {
        amount: Math.round(amount * 100), // Convert to cents
        currency: currency || 'usd',
        automatic_payment_methods: { enabled: true },
      };

      // If a destination account is provided, set up the transfer
      if (destinationAccountId) {
        params.transfer_data = { destination: destinationAccountId };
        if (applicationFeeAmount) {
            params.application_fee_amount = Math.round(applicationFeeAmount * 100);
        }
      }

      const paymentIntent = await stripe.paymentIntents.create(params);

      return new Response(JSON.stringify({ clientSecret: paymentIntent.client_secret }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    throw new Error(`Unknown action: ${action}`);

  } catch (error: any) {
    console.error("Error:", error.message);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})