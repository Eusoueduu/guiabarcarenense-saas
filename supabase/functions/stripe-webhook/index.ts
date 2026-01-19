// Siga a documentação do Supabase para deploy: https://supabase.com/docs/guides/functions
// Comando: supabase functions deploy stripe-webhook

import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"
import Stripe from "https://esm.sh/stripe@12.0.0"

declare const Deno: any;

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') ?? '', {
  apiVersion: '2022-11-15',
})

const cryptoProvider = Stripe.createSubtleCryptoProvider()

serve(async (req) => {
  const signature = req.headers.get('Stripe-Signature')
  const body = await req.text()
  const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET')

  let event
  try {
    event = await stripe.webhooks.constructEventAsync(
      body,
      signature!,
      webhookSecret!,
      undefined,
      cryptoProvider
    )
  } catch (err) {
    console.error(`Webhook Error: ${err.message}`)
    return new Response(err.message, { status: 400 })
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  )

  // Lógica de Automação
  try {
    switch (event.type) {
      // 1. Pagamento falhou -> Congela a empresa (past_due)
      case 'invoice.payment_failed': {
        const invoice = event.data.object
        const customerId = invoice.customer
        
        console.log(`Pagamento falhou para o cliente: ${customerId}`)

        const { error } = await supabase
          .from('businesses')
          .update({ subscription_status: 'past_due' })
          .eq('stripe_customer_id', customerId)
        
        if (error) throw error
        break
      }

      // 2. Pagamento bem sucedido -> Reativa a empresa (active)
      case 'invoice.payment_succeeded': {
        const invoice = event.data.object
        const customerId = invoice.customer

        console.log(`Pagamento recebido para o cliente: ${customerId}`)

        const { error } = await supabase
          .from('businesses')
          .update({ subscription_status: 'active' })
          .eq('stripe_customer_id', customerId)
        
        if (error) throw error
        break
      }

      // 3. Assinatura cancelada -> Cancela a empresa (canceled)
      case 'customer.subscription.deleted': {
        const subscription = event.data.object
        const customerId = subscription.customer

        console.log(`Assinatura cancelada para o cliente: ${customerId}`)

        const { error } = await supabase
          .from('businesses')
          .update({ subscription_status: 'canceled' })
          .eq('stripe_customer_id', customerId)
        
        if (error) throw error
        break
      }
    }
  } catch (err) {
    console.error('Erro ao atualizar banco de dados:', err)
    return new Response('Database Update Failed', { status: 500 })
  }

  return new Response(JSON.stringify({ received: true }), {
    headers: { 'Content-Type': 'application/json' },
  })
})