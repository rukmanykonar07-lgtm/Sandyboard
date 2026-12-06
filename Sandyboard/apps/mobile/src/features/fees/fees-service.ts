import { z } from 'zod';
import { supabase } from '@/lib/supabase';
import type { FeeExtensionRequest, FeeInvoice, FeePaymentEvent, ParentFeeLedger } from './fees-types';

const safeMinorAmount = z.union([z.number(), z.string()]).transform(Number).refine((value) => Number.isSafeInteger(value) && value >= 0);
const invoiceSchema = z.object({
  id: z.string(), organization_id: z.string(), learner_id: z.string(), invoice_number: z.string(), title: z.string(),
  amount_due_minor: safeMinorAmount, currency: z.string().length(3), period_start: z.string(), period_end: z.string(), due_date: z.string(),
  note: z.string().nullable(), created_at: z.string(),
});
const paymentSchema = z.object({
  id: z.string(), invoice_id: z.string(), event_kind: z.enum(['charge', 'refund']), status: z.enum(['pending', 'settled', 'failed']),
  method: z.enum(['upi', 'cash', 'bank_transfer']), amount_minor: safeMinorAmount, currency: z.string().length(3),
  receipt_number: z.string().nullable(), occurred_at: z.string().nullable(), created_at: z.string(),
});
const extensionSchema = z.object({
  id: z.string(), invoice_id: z.string(), requested_due_date: z.string(), note: z.string().nullable(),
  status: z.enum(['pending', 'approved', 'declined']), review_note: z.string().nullable(), created_at: z.string(),
});

export async function getParentFeeLedger(learnerId: string): Promise<ParentFeeLedger> {
  if (!supabase) throw new Error('Sandyboard is not connected to its data service.');
  const invoiceData: unknown[] = [];
  for (let from = 0; ; from += 500) {
    const { data, error } = await supabase
      .from('fee_invoices')
      .select('id, organization_id, learner_id, invoice_number, title, amount_due_minor, currency, period_start, period_end, due_date, note, created_at')
      .eq('learner_id', learnerId)
      .not('published_at', 'is', null)
      .order('due_date', { ascending: false })
      .order('id', { ascending: false })
      .range(from, from + 499);
    if (error) throw error;
    invoiceData.push(...(data ?? []));
    if (!data || data.length < 500) break;
  }

  const invoices = z.array(invoiceSchema).parse(invoiceData ?? []).map((row): FeeInvoice => ({
    id: row.id, organizationId: row.organization_id, learnerId: row.learner_id, invoiceNumber: row.invoice_number,
    title: row.title, amountDueMinor: row.amount_due_minor, currency: row.currency, periodStart: row.period_start,
    periodEnd: row.period_end, dueDate: row.due_date, note: row.note, createdAt: row.created_at,
  }));
  if (!invoices.length) return { invoices, payments: [], extensionRequests: [], fetchedAt: new Date().toISOString() };

  const paymentData: unknown[] = [];
  for (let from = 0; ; from += 500) {
    const { data, error } = await supabase.from('fee_payment_events')
      .select('id, invoice_id, event_kind, status, method, amount_minor, currency, receipt_number, occurred_at, created_at')
      .eq('learner_id', learnerId)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(from, from + 499);
    if (error) throw error;
    paymentData.push(...(data ?? []));
    if (!data || data.length < 500) break;
  }
  const requestData: unknown[] = [];
  for (let from = 0; ; from += 500) {
    const { data, error } = await supabase.from('fee_extension_requests')
      .select('id, invoice_id, requested_due_date, note, status, review_note, created_at')
      .eq('learner_id', learnerId)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(from, from + 499);
    if (error) throw error;
    requestData.push(...(data ?? []));
    if (!data || data.length < 500) break;
  }

  const payments = z.array(paymentSchema).parse(paymentData).map((row): FeePaymentEvent => ({
    id: row.id, invoiceId: row.invoice_id, kind: row.event_kind, status: row.status, method: row.method,
    amountMinor: row.amount_minor, currency: row.currency, receiptNumber: row.receipt_number,
    occurredAt: row.occurred_at, createdAt: row.created_at,
  }));
  const extensionRequests = z.array(extensionSchema).parse(requestData).map((row): FeeExtensionRequest => ({
    id: row.id, invoiceId: row.invoice_id, requestedDueDate: row.requested_due_date, note: row.note,
    status: row.status, reviewNote: row.review_note, createdAt: row.created_at,
  }));
  return { invoices, payments, extensionRequests, fetchedAt: new Date().toISOString() };
}

export async function submitFeeExtensionRequest(input: {
  guardianUserId: string;
  invoice: FeeInvoice;
  requestedDueDate: string;
  note: string;
}) {
  if (!supabase) throw new Error('Sandyboard is not connected to its data service.');
  const { error } = await supabase.from('fee_extension_requests').insert({
    organization_id: input.invoice.organizationId,
    learner_id: input.invoice.learnerId,
    invoice_id: input.invoice.id,
    guardian_user_id: input.guardianUserId,
    requested_due_date: input.requestedDueDate,
    note: input.note.trim() || null,
  });
  if (error?.code === '23505') throw new Error('A request for more time is already waiting for this invoice.');
  if (error) throw error;
}
