import crypto from 'crypto';
import {
  SAAS_PLANS,
  getOrCreateDefaultSubscription,
  getTenantBillingOverview,
  upgradeTenantPlan,
  verifyStripeSignature,
  processStripeWebhookEvent,
} from '../src/lib/billing/stripe-gateway';
import { getOrCreateDefaultTenant } from '../src/lib/tenant';
import { db } from '../src/lib/db';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runBillingStripeTests() {
  console.log('  🧪 Running Multi-Tenant Billing & Stripe Metering Gateway Tests...');

  // 1. Test Plan Tier Specs & Limits
  assert(SAAS_PLANS.starter.priceMonthlyUsd === 99, 'Starter plan must be $99/mo');
  assert(SAAS_PLANS.starter.maxConnectedAccounts === 3, 'Starter max accounts must be 3');
  assert(SAAS_PLANS.growth.priceMonthlyUsd === 299, 'Growth plan must be $299/mo');
  assert(SAAS_PLANS.growth.maxConnectedAccounts === 10, 'Growth max accounts must be 10');
  assert(SAAS_PLANS.enterprise.priceMonthlyUsd === 799, 'Enterprise plan must be $799/mo');
  assert(SAAS_PLANS.enterprise.maxConnectedAccounts === 999, 'Enterprise must allow unlimited accounts');

  const tenant = await getOrCreateDefaultTenant();

  // 2. Test Initial Subscription & Usage Metering
  const sub = await getOrCreateDefaultSubscription(tenant.id);
  assert(!!sub, 'Subscription must be initialized');
  assert(sub.status === 'active', 'Initial subscription must be active');

  const overview = await getTenantBillingOverview(tenant.id);
  assert(overview.meters.accounts.limit >= 3, 'Accounts limit must be >= 3');
  assert(overview.meters.spend.limitUsd >= 25000, 'Spend limit must be >= $25k');
  assert(overview.meters.seats.limit >= 3, 'Seats limit must be >= 3');
  assert(overview.invoices.length > 0, 'Initial seed invoice must exist');

  // 3. Test Plan Upgrade to Enterprise
  const upgradeResult = await upgradeTenantPlan(tenant.id, 'enterprise');
  assert(upgradeResult.subscription.planId === 'enterprise', 'Plan ID must be enterprise');
  assert(upgradeResult.subscription.priceMonthlyUsd === 799, 'Price must be $799');
  assert(upgradeResult.subscription.maxConnectedAccounts === 999, 'Accounts quota must be 999');
  assert(upgradeResult.invoice.amountUsd === 799, 'Invoice amount must be $799');
  assert(upgradeResult.invoice.status === 'paid', 'Invoice status must be paid');

  // 4. Test Plan Downgrade back to Growth
  const downgradeResult = await upgradeTenantPlan(tenant.id, 'growth');
  assert(downgradeResult.subscription.planId === 'growth', 'Plan ID must be growth');
  assert(downgradeResult.subscription.priceMonthlyUsd === 299, 'Price must be $299');

  // 5. Test Cryptographic Stripe HMAC-SHA256 Webhook Verification
  const secretKey = 'whsec_test_stripe_secret_key_123';
  const rawPayload = JSON.stringify({ id: 'evt_test_123', type: 'invoice.paid' });
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signature = crypto
    .createHmac('sha256', secretKey)
    .update(`${timestamp}.${rawPayload}`)
    .digest('hex');

  const signatureHeader = `t=${timestamp},v1=${signature}`;
  const isValid = verifyStripeSignature(rawPayload, signatureHeader, secretKey);
  assert(isValid === true, 'Valid Stripe signature must pass verification');

  const isTampered = verifyStripeSignature(rawPayload, `t=${timestamp},v1=invalid_signature_hex`, secretKey);
  assert(isTampered === false, 'Tampered Stripe signature must fail verification');

  // 6. Test Inbound Webhook Event Processor
  const checkoutEvent = {
    type: 'checkout.session.completed',
    data: {
      object: {
        client_reference_id: tenant.id,
        metadata: { planId: 'growth' },
      },
    },
  };
  const webhookResult = await processStripeWebhookEvent(checkoutEvent);
  assert(webhookResult.handled === true, 'Webhook checkout event must be handled');
  assert(webhookResult.action === 'checkout_completed', 'Webhook action must be checkout_completed');

  const invoicePaidEvent = {
    type: 'invoice.paid',
    data: {
      object: {
        amount_paid: 29900,
        customer: sub.stripeCustomerId,
      },
    },
  };
  const invoiceResult = await processStripeWebhookEvent(invoicePaidEvent);
  assert(invoiceResult.handled === true, 'Invoice paid webhook must be handled');
  assert(invoiceResult.amount === 299, 'Invoice paid amount must be 299');

  console.log('    ✓ Plan tier specifications & quota boundaries validated');
  console.log('    ✓ Real-time usage meters (accounts, spend, seats) validated');
  console.log('    ✓ Plan upgrade & downgrade state transitions verified in SQLite');
  console.log('    ✓ Cryptographic Stripe HMAC-SHA256 signature verification validated');
  console.log('    ✓ Inbound Stripe webhook reconciliation engine verified');
}
