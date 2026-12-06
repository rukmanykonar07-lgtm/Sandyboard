import type { FeePaymentEvent } from './fees-types';

export function summarizeInvoicePayments(amountDueMinor: number, payments: FeePaymentEvent[]) {
  const netSettled = payments
    .filter((payment) => payment.status === 'settled')
    .reduce((total, payment) => total + (payment.kind === 'refund' ? -payment.amountMinor : payment.amountMinor), 0);
  const paidMinor = Math.min(amountDueMinor, Math.max(0, netSettled));
  const balanceMinor = Math.max(0, amountDueMinor - Math.max(0, netSettled));
  const pendingMinor = payments
    .filter((payment) => payment.status === 'pending' && payment.kind === 'charge')
    .reduce((total, payment) => total + payment.amountMinor, 0);
  return { paidMinor, balanceMinor, pendingMinor };
}
