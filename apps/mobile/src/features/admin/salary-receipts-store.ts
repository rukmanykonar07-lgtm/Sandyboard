import { useEffect, useState } from 'react';

export type DemoSalaryReceipt = {
  id: string;
  teacher: string;
  paid: number;
  total: number;
  method: string;
  createdAt: string;
};

const STORAGE_KEY = 'sandyboard.demo-salary-receipts.v1';
let memoryReceipts: DemoSalaryReceipt[] = [];
const listeners = new Set<() => void>();

function readReceipts() {
  if (typeof window === 'undefined') return memoryReceipts;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) return memoryReceipts;
    const parsed: unknown = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed as DemoSalaryReceipt[] : [];
  } catch {
    return memoryReceipts;
  }
}

function writeReceipts(receipts: DemoSalaryReceipt[]) {
  memoryReceipts = receipts;
  try {
    if (typeof window !== 'undefined') window.localStorage.setItem(STORAGE_KEY, JSON.stringify(receipts));
  } catch {
    // Keep the receipt list available for this app session when storage is unavailable.
  }
  listeners.forEach((listener) => listener());
}

export function useDemoSalaryReceipts() {
  const [receipts, setReceipts] = useState<DemoSalaryReceipt[]>(readReceipts);
  useEffect(() => {
    const update = () => setReceipts(readReceipts());
    listeners.add(update);
    if (typeof window !== 'undefined') window.addEventListener('storage', update);
    return () => {
      listeners.delete(update);
      if (typeof window !== 'undefined') window.removeEventListener('storage', update);
    };
  }, []);
  return receipts;
}

export function recordDemoSalaryReceipt(receipt: DemoSalaryReceipt) {
  writeReceipts([receipt, ...readReceipts()]);
}
