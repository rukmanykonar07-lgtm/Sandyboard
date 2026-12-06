import { addDays, dateKey } from '@/features/home/home-date';
import type { FeeExtensionRequest, FeeInvoice, FeePaymentEvent, ParentFeeLedger } from './fees-types';

const aayanId = 'a1111111-1111-4111-8111-111111111111';
const miraId = 'a2222222-2222-4222-8222-222222222222';
const organizationId = 'b2222222-2222-4222-8222-222222222222';
const rupees = (value: number) => value * 100;

export function createDemoFeeLedger(learnerId: string, now = new Date()): ParentFeeLedger {
  const mira = learnerId === miraId;
  const learner = mira ? miraId : aayanId;
  const invoice = (id: string, number: string, title: string, amount: number, dueOffset: number, periodOffset: number, note: string | null = null): FeeInvoice => ({
    id,
    organizationId,
    learnerId: learner,
    invoiceNumber: number,
    title,
    amountDueMinor: rupees(amount),
    currency: 'INR',
    periodStart: dateKey(new Date(now.getFullYear(), now.getMonth() + periodOffset, 1, 12)),
    periodEnd: dateKey(new Date(now.getFullYear(), now.getMonth() + periodOffset + 1, 0, 12)),
    dueDate: dateKey(addDays(now, dueOffset)),
    note,
    createdAt: `${dateKey(addDays(now, periodOffset < 0 ? periodOffset : -10))}T09:00:00.000Z`,
  });
  const invoices = mira ? [
    invoice('demo-mira-fee-dec', 'SB-2026-1217', 'December tuition', 3200, 10, 0, 'December class tuition.'),
    invoice('demo-mira-fee-nov', 'SB-2026-1113', 'November tuition', 3200, -20, -1, null),
  ] : [
    invoice('demo-aayan-fee-dec', 'SB-2026-1214', 'December tuition', 4500, 4, 0, 'Monthly tuition for Grade 10 · Batch B.'),
    invoice('demo-aayan-fee-lab', 'SB-2026-1118', 'Lab materials', 750, -6, -1, 'Science practical materials for this term.'),
    invoice('demo-aayan-fee-nov', 'SB-2026-1109', 'November tuition', 4500, -27, -1, null),
  ];

  const payments: FeePaymentEvent[] = mira ? [
    { id: 'demo-mira-payment-nov', invoiceId: 'demo-mira-fee-nov', kind: 'charge', status: 'settled', method: 'upi', amountMinor: rupees(3200), currency: 'INR', receiptNumber: 'SB-R-2611-013', occurredAt: `${dateKey(addDays(now, -24))}T10:35:00.000Z`, createdAt: `${dateKey(addDays(now, -24))}T10:35:00.000Z` },
  ] : [
    { id: 'demo-aayan-payment-partial', invoiceId: 'demo-aayan-fee-dec', kind: 'charge', status: 'settled', method: 'upi', amountMinor: rupees(2000), currency: 'INR', receiptNumber: 'SB-R-2612-041', occurredAt: `${dateKey(addDays(now, -3))}T14:20:00.000Z`, createdAt: `${dateKey(addDays(now, -3))}T14:20:00.000Z` },
    { id: 'demo-aayan-payment-pending', invoiceId: 'demo-aayan-fee-dec', kind: 'charge', status: 'pending', method: 'upi', amountMinor: rupees(500), currency: 'INR', receiptNumber: null, occurredAt: null, createdAt: `${dateKey(addDays(now, -1))}T10:20:00.000Z` },
    { id: 'demo-aayan-payment-nov', invoiceId: 'demo-aayan-fee-nov', kind: 'charge', status: 'settled', method: 'upi', amountMinor: rupees(4500), currency: 'INR', receiptNumber: 'SB-R-2611-032', occurredAt: `${dateKey(addDays(now, -29))}T12:10:00.000Z`, createdAt: `${dateKey(addDays(now, -29))}T12:10:00.000Z` },
  ];

  const extensionRequests: FeeExtensionRequest[] = [];
  return { invoices, payments, extensionRequests, fetchedAt: now.toISOString() };
}
