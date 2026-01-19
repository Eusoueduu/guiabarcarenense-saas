import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"
import Stripe from "https://esm.sh/stripe@12.0.0"

declare const Deno: any;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    )

    // Get the current user
    const { data: { user } } = await supabaseClient.auth.getUser()

    if (!user) {
      throw new Error('Usuário não autenticado')
    }

    const { plan, businessId, email } = await req.json()
    
    // Get Stripe Secret Key
    const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') ?? '', {
      apiVersion: '2022-11-15',
    })

    // Determine Price ID based on plan
    // FIXED: Updated env var name to match Supabase Secrets screenshot (STRIPE_PRICE_PROFESSIONAL)
    let priceId = ''
    if (plan === 'professional') priceId = Deno.env.get('STRIPE_PRICE_PROFESSIONAL') ?? ''
    if (plan === 'premium') priceId = Deno.env.get('STRIPE_PRICE_PREMIUM') ?? ''

    if (!priceId) {
      throw new Error(`Plano ${plan} não configurado ou ID de preço ausente nas variáveis de ambiente.`)
    }

    // Check if customer already exists in businesses table
    const { data: businessData } = await supabaseClient
      .from('businesses')
      .select('stripe_customer_id')
      .eq('id', businessId)
      .single()

    let customerId = businessData?.stripe_customer_id

    // If not, create a new Customer in Stripe
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: email,
        metadata: {
          supabaseUUID: user.id,
          businessId: businessId
        }
      })
      customerId = customer.id

      // Save Stripe Customer ID to DB
      await supabaseClient
        .from('businesses')
        .update({ stripe_customer_id: customerId })
        .eq('id', businessId)
    }

    // Create Checkout Session
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      mode: 'subscription',
      success_url: `${Deno.env.get('FRONTEND_URL') ?? 'http://localhost:5173'}/dashboard?payment=success`,
      cancel_url: `${Deno.env.get('FRONTEND_URL') ?? 'http://localhost:5173'}/pricing`,
      metadata: {
        businessId: businessId,
        plan: plan
      }
    })

    return new Response(
      JSON.stringify({ url: session.url }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    )

  } catch (error) {
    console.error(error)
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    )
  }
})