import { expect, test } from '@playwright/test';
import { summarizeInvoicePayments } from '../apps/mobile/src/features/fees/fees-math';
import type { FeePaymentEvent } from '../apps/mobile/src/features/fees/fees-types';

test('fee balances handle partial payments, pending payments, refunds, and overpayment safely', () => {
  const makePayment = (id: string, kind: FeePaymentEvent['kind'], status: FeePaymentEvent['status'], amountMinor: number): FeePaymentEvent => ({
    id, invoiceId: 'invoice-1', kind, status, amountMinor, method: 'upi', currency: 'INR',
    receiptNumber: null, occurredAt: null, createdAt: '2026-12-06T12:00:00.000Z',
  });
  expect(summarizeInvoicePayments(10_000, [
    makePayment('partial', 'charge', 'settled', 2_500),
    makePayment('pending', 'charge', 'pending', 2_000),
  ])).toEqual({ paidMinor: 2_500, balanceMinor: 7_500, pendingMinor: 2_000 });
  expect(summarizeInvoicePayments(10_000, [
    makePayment('paid', 'charge', 'settled', 2_500),
    makePayment('refund', 'refund', 'settled', 1_000),
  ])).toEqual({ paidMinor: 1_500, balanceMinor: 8_500, pendingMinor: 0 });
  expect(summarizeInvoicePayments(10_000, [makePayment('overpaid', 'charge', 'settled', 12_000)]))
    .toEqual({ paidMinor: 10_000, balanceMinor: 0, pendingMinor: 0 });
  expect(summarizeInvoicePayments(10_000, [makePayment('invalid-refund', 'refund', 'settled', 2_000)]))
    .toEqual({ paidMinor: 0, balanceMinor: 10_000, pendingMinor: 0 });
});

test('parent can review the fee ledger and request more time', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open sample parent account' }).click();
  await page.getByRole('tab', { name: 'Fees tab' }).click();

  await expect(page.getByRole('heading', { name: 'Fees', exact: true })).toBeVisible();
  await expect(page.getByText('Quarterly fees')).toBeVisible();
  await expect(page.getByText('REMAINING', { exact: true }).first()).toBeVisible();
  await expect(page.getByText(/₹6,750/).first()).toBeVisible();
  await expect(page.getByRole('button', { name: /₹3,250 overdue\. Review payment options/ })).toBeVisible();
  await expect(page.getByText(/₹500 payment awaiting confirmation/)).toBeVisible();
  await expect(page.getByText('Receipts are confirmed by your centre')).toBeVisible();

  await page.getByRole('button', { name: 'Pay fees' }).click();
  const paymentSheet = page.getByRole('dialog', { name: 'Choose an invoice to pay' });
  await expect(paymentSheet.getByText('Overdue · Quarter 4 lab materials')).toBeVisible();
  await expect(paymentSheet.getByRole('tab', { name: /Overdue/ })).toBeVisible();
  await paymentSheet.getByRole('tab', { name: /Pre-pay/ }).click();
  await expect(paymentSheet.getByText('Pre-pay · Quarter 4 tuition')).toBeVisible();
  await expect(paymentSheet.getByText('₹3,500')).toBeVisible();
  await paymentSheet.getByRole('tab', { name: /Overdue/ }).click();
  await expect(paymentSheet.getByText('₹3,250')).toBeVisible();
  await paymentSheet.getByRole('button', { name: 'Open UPI app with this invoice amount' }).click();
  await expect(paymentSheet.getByText('This centre has not added its UPI ID yet, so payment cannot be opened.')).toBeVisible();
  await paymentSheet.getByRole('button', { name: 'Close payment options' }).click();

  await page.getByRole('button', { name: 'View SB-2026-1118 invoice details' }).click();
  const invoiceSheet = page.getByRole('dialog', { name: 'Invoice details' });
  await expect(invoiceSheet.getByText(/lab materials/i).first()).toBeVisible();
  await expect(invoiceSheet.getByText(/₹3,250/).first()).toBeVisible();
  await page.getByRole('button', { name: 'Close details' }).click();

  await page.getByRole('button', { name: 'View receipt SB-R-2611-032' }).last().click();
  const receiptSheet = page.getByRole('dialog', { name: 'Payment receipt' });
  await expect(receiptSheet.getByText('₹4,500')).toBeVisible();
  await expect(receiptSheet.getByText('Paid on')).toBeVisible();
  await expect(receiptSheet.getByText('Recorded by centre')).toBeVisible();
  await expect(receiptSheet.getByText('Student')).toBeVisible();
  await expect(receiptSheet.getByText('Invoice number')).toBeVisible();
  await receiptSheet.getByRole('button', { name: 'Close receipt' }).click();

  await page.getByRole('button', { name: 'Request more time for SB-2026-1118' }).click();
  const requestSheet = page.getByRole('dialog', { name: 'Request more time' });
  await requestSheet.getByRole('button', { name: /\+7 days/ }).click();
  await requestSheet.getByPlaceholder('Add a short note').fill('I can pay next week.');
  await requestSheet.getByRole('button', { name: 'Preview payment extension request' }).click();
  await expect(requestSheet.getByText('Sample requests are only a preview and haven’t been sent to a centre.')).toBeVisible();
  await page.getByRole('button', { name: 'Close details' }).click();

  await page.getByRole('button', { name: 'Change child. Currently showing Aayan Sharma' }).click();
  await page.getByRole('button', { name: /Mira Sharma/ }).click();
  await expect(page.getByRole('button', { name: /Currently showing Mira Sharma/ }).last()).toBeVisible();
  await expect(page.getByText(/₹3,200/).first()).toBeVisible();
});
