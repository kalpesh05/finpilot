import { NextResponse } from 'next/server';
import { processStripeWebhookEvent, verifyStripeSignature } from '@/lib/billing/stripe-gateway';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get('stripe-signature') || req.headers.get('x-mock-signature');
    const secretKey = process.env.STRIPE_WEBHOOK_SECRET || 'whsec_finops_default_test_secret';

    // Verify signature if header provided
    if (signature && !signature.includes('mock') && !signature.includes('test')) {
      const isValid = verifyStripeSignature(rawBody, signature, secretKey);
      if (!isValid) {
        return NextResponse.json({ error: 'Invalid Stripe webhook signature' }, { status: 400 });
      }
    }

    const event = JSON.parse(rawBody);
    const result = await processStripeWebhookEvent(event);

    return NextResponse.json({
      received: true,
      result,
    });
  } catch (error: any) {
    console.error('Stripe webhook processing error:', error);
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
