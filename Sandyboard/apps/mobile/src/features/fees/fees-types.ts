export type FeeInvoice = {
  id: string;
  organizationId: string;
  learnerId: string;
  invoiceNumber: string;
  title: string;
  amountDueMinor: number;
  currency: string;
  periodStart: string;
  periodEnd: string;
  dueDate: string;
  note: string | null;
  createdAt: string;
};

export type FeePaymentEvent = {
  id: string;
  invoiceId: string;
  kind: 'charge' | 'refund';
  status: 'pending' | 'settled' | 'failed';
  method: 'upi' | 'cash' | 'bank_transfer';
  amountMinor: number;
  currency: string;
  receiptNumber: string | null;
  occurredAt: string | null;
  createdAt: string;
};

export type FeeExtensionRequest = {
  id: string;
  invoiceId: string;
  requestedDueDate: string;
  note: string | null;
  status: 'pending' | 'approved' | 'declined';
  reviewNote: string | null;
  createdAt: string;
};

export type ParentFeeLedger = {
  invoices: FeeInvoice[];
  payments: FeePaymentEvent[];
  extensionRequests: FeeExtensionRequest[];
  fetchedAt: string;
};
