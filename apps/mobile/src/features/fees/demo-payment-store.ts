import { useEffect, useState } from 'react';

export type DemoPaymentMethod = 'upi' | 'cash' | 'bank_transfer';
export type DemoTransferRail = 'NEFT' | 'IMPS' | 'RTGS' | 'Other';
export type DemoPaymentStatus = 'reported' | 'confirmed';

export type DemoFeePayment = {
  id: string;
  learnerName: string;
  learnerId: string;
  roll: string;
  grade: string;
  batch: string;
  invoiceId: string;
  invoiceNumber: string;
  invoiceTitle: string;
  invoiceAmountMinor: number;
  balanceAtReportMinor: number;
  amountMinor: number;
  method: DemoPaymentMethod;
  transferRail: DemoTransferRail | null;
  reference: string | null;
  status: DemoPaymentStatus;
  createdAt: string;
  confirmedAt: string | null;
  receiptNumber: string | null;
};

const STORAGE_KEY = 'sandyboard.demo-fee-payments.v1';
let memoryPayments: DemoFeePayment[] = [];
const listeners = new Set<() => void>();

function readPayments(): DemoFeePayment[] {
  if (typeof window === 'undefined') return memoryPayments;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) return memoryPayments;
    const parsed: unknown = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed as DemoFeePayment[] : [];
  } catch {
    return memoryPayments;
  }
}

function writePayments(next: DemoFeePayment[]) {
  memoryPayments = next;
  try {
    if (typeof window !== 'undefined') window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // The demo still works for this app session if browser storage is unavailable.
  }
  listeners.forEach((listener) => listener());
}

export function useDemoFeePayments() {
  const [payments, setPayments] = useState<DemoFeePayment[]>(readPayments);
  useEffect(() => {
    const update = () => setPayments(readPayments());
    listeners.add(update);
    if (typeof window !== 'undefined') window.addEventListener('storage', update);
    return () => {
      listeners.delete(update);
      if (typeof window !== 'undefined') window.removeEventListener('storage', update);
    };
  }, []);
  return payments;
}

export function reportDemoFeePayment(input: Omit<DemoFeePayment, 'id' | 'status' | 'createdAt' | 'confirmedAt' | 'receiptNumber'>) {
  const record: DemoFeePayment = {
    ...input,
    id: `demo-payment-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    status: 'reported',
    createdAt: new Date().toISOString(),
    confirmedAt: null,
    receiptNumber: null,
  };
  writePayments([...readPayments(), record]);
  return record;
}

export function confirmDemoFeePayment(id: string, actualAmountMinor: number, method: DemoPaymentMethod, transferRail: DemoTransferRail | null, reference: string | null) {
  const now = new Date();
  const receiptNumber = `SB-R-${now.toISOString().slice(2, 10).replaceAll('-', '')}-${id.slice(-6).toUpperCase()}`;
  const next = readPayments().map((payment) => payment.id === id && payment.status === 'reported'
    ? { ...payment, amountMinor: actualAmountMinor, method, transferRail, reference: reference?.trim() || null, status: 'confirmed' as const, confirmedAt: now.toISOString(), receiptNumber }
    : payment);
  writePayments(next);
  return next.find((payment) => payment.id === id) ?? null;
}

export function recordDemoAdminFeePayment(input: Omit<DemoFeePayment, 'id' | 'status' | 'createdAt' | 'confirmedAt' | 'receiptNumber'>) {
  const now = new Date();
  const id = `admin-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const payment: DemoFeePayment = {
    ...input,
    id,
    status: 'confirmed',
    createdAt: now.toISOString(),
    confirmedAt: now.toISOString(),
    receiptNumber: `SB-R-${now.toISOString().slice(2, 10).replaceAll('-', '')}-${id.slice(-6).toUpperCase()}`,
  };
  writePayments([...readPayments(), payment]);
  return payment;
}
