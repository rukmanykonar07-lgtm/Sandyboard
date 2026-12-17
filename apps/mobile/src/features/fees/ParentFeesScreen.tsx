import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { AppText as Text } from '@/design/AppText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  Banknote,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronRight,
  Clock3,
  FileText,
  Info,
  ReceiptText,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  WalletCards,
  X,
} from 'lucide-react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { colors, motion, typeScale } from '@/design/tokens';
import { useSession } from '@/providers/SessionProvider';
import { useParentHome } from '@/features/home/use-parent-home';
import { addDays, dateKey, fullDateLabel } from '@/features/home/home-date';
import type { ParentLearner } from '@/features/home/home-types';
import { submitFeeExtensionRequest } from './fees-service';
import { summarizeInvoicePayments } from './fees-math';
import type { FeeExtensionRequest, FeeInvoice, FeePaymentEvent, ParentFeeLedger } from './fees-types';
import { useParentFees } from './use-parent-fees';
import { useParentLearnerSelection } from '@/providers/ParentLearnerProvider';
import { reportDemoFeePayment, useDemoFeePayments, type DemoPaymentMethod, type DemoTransferRail } from './demo-payment-store';

type InvoiceState = {
  paidMinor: number;
  pendingMinor: number;
  balanceMinor: number;
  dueDate: string;
  overdue: boolean;
  daysFromDue: number;
  request: FeeExtensionRequest | null;
};

export function ParentFeesScreen() {
  const reducedMotion = useReducedMotion();
  const { state: sessionState } = useSession();
  const queryClient = useQueryClient();
  const { data: home, isLoading: homeLoading, isError: homeError, refetch: refetchHome } = useParentHome();
  const { selectedLearnerId, setSelectedLearnerId } = useParentLearnerSelection();
  const [learnerPickerOpen, setLearnerPickerOpen] = useState(false);
  const [activeSheet, setActiveSheet] = useState<{ kind: 'details' | 'request'; invoice: FeeInvoice } | null>(null);
  const [selectedReceipt, setSelectedReceipt] = useState<FeePaymentEvent | null>(null);
  const [paymentSheetOpen, setPaymentSheetOpen] = useState(false);
  const [reportPaymentOpen, setReportPaymentOpen] = useState(false);
  const [reportPaymentAmount, setReportPaymentAmount] = useState('');
  const [reportPaymentMethod, setReportPaymentMethod] = useState<DemoPaymentMethod>('upi');
  const [reportTransferRail, setReportTransferRail] = useState<DemoTransferRail>('NEFT');
  const [reportPaymentReference, setReportPaymentReference] = useState('');
  const [reportPaymentError, setReportPaymentError] = useState<string | null>(null);
  const demoFeePayments = useDemoFeePayments();
  const [paymentCategory, setPaymentCategory] = useState<'overdue' | 'prepay'>('overdue');
  const [selectedPaymentInvoiceId, setSelectedPaymentInvoiceId] = useState<string | null>(null);
  const [openedPaymentInvoiceId, setOpenedPaymentInvoiceId] = useState<string | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [extensionDays, setExtensionDays] = useState<7 | 14>(7);
  const [requestNote, setRequestNote] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const sample = sessionState.status === 'demo';
  const guardianUserId = sessionState.status === 'signed-in' ? sessionState.session.user.id : null;
  const entrance = (delay: number) => reducedMotion ? undefined : FadeInDown.duration(motion.standard).delay(delay);
  const learner = useMemo(() => {
    if (!home?.learners.length) return null;
    return home.learners.find((item) => item.id === selectedLearnerId) ?? home.learners[0];
  }, [home?.learners, selectedLearnerId]);
  const feeQuery = useParentFees(learner?.id ?? null, sample);
  const baseLedger = feeQuery.data;
  const ledger = baseLedger && sample ? {
    ...baseLedger,
    payments: [...baseLedger.payments, ...demoFeePayments.filter((payment) => payment.learnerId === baseLedger.invoices[0]?.learnerId && payment.status === 'confirmed').map((payment): FeePaymentEvent => ({
      id: payment.id, invoiceId: payment.invoiceId, kind: 'charge', status: 'settled', method: payment.method,
      amountMinor: payment.amountMinor, currency: 'INR', receiptNumber: payment.receiptNumber,
      occurredAt: payment.confirmedAt, createdAt: payment.createdAt,
    }))],
  } : baseLedger;
  const today = dateKey(new Date());
  const requestMutation = useMutation({
    mutationFn: async () => {
      if (sample) throw new Error('Requests in the sample view are previews and are not sent to a centre.');
      if (!guardianUserId || !activeSheet || activeSheet.kind !== 'request') throw new Error('Sign in before sending a request.');
      const latestRequest = ledger?.extensionRequests.filter((item) => item.invoiceId === activeSheet.invoice.id).slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
      const effectiveDueDate = latestRequest?.status === 'approved' ? latestRequest.requestedDueDate : activeSheet.invoice.dueDate;
      const start = effectiveDueDate > today ? effectiveDueDate : today;
      await submitFeeExtensionRequest({
        guardianUserId,
        invoice: activeSheet.invoice,
        requestedDueDate: dateKey(addDays(new Date(`${start}T12:00:00`), extensionDays)),
        note: requestNote,
      });
    },
    onSuccess: async () => {
      if (learner) await queryClient.invalidateQueries({ queryKey: ['parent-fees'] });
      setActionError(null);
      setActiveSheet(null);
      setRequestNote('');
    },
    onError: (error) => setActionError(error instanceof Error ? error.message : 'The request could not be sent. Try again.'),
  });

  if (homeLoading && !home) return <LoadingFees />;
  if (homeError && !home) return <FeesError onRetry={() => void refetchHome()} />;
  if (!home || !learner) return <FeesError onRetry={() => void refetchHome()} title="No learner linked yet" copy="Once your centre links a learner to your account, their invoices will appear here." />;

  const invoiceStates = new Map((ledger?.invoices ?? []).map((invoice) => [invoice.id, getInvoiceState(invoice, ledger!, today)]));
  const totalsByCurrency = summarizeLedger(ledger);
  const primaryTotals = totalsByCurrency[0] ?? { currency: 'INR', billed: 0, paid: 0, balance: 0 };
  const unpaidInvoices = (ledger?.invoices ?? []).filter((invoice) => (invoiceStates.get(invoice.id)?.balanceMinor ?? 0) > 0)
    .sort((left, right) => {
      const leftState = invoiceStates.get(left.id)!;
      const rightState = invoiceStates.get(right.id)!;
      if (leftState.overdue !== rightState.overdue) return leftState.overdue ? -1 : 1;
      return leftState.dueDate.localeCompare(rightState.dueDate);
    });
  const overdueInvoices = unpaidInvoices.filter((invoice) => invoiceStates.get(invoice.id)?.overdue);
  const prepayInvoices = unpaidInvoices.filter((invoice) => !invoiceStates.get(invoice.id)?.overdue);
  const paymentInvoices = paymentCategory === 'overdue' ? overdueInvoices : prepayInvoices;
  const paymentEvents = (ledger?.payments ?? []).filter((payment) => payment.status === 'settled')
    .slice().sort((left, right) => (right.occurredAt ?? right.createdAt).localeCompare(left.occurredAt ?? left.createdAt));
  const reportedPayments = sample ? demoFeePayments.filter((payment) => payment.learnerId === learner.id && payment.status === 'reported') : [];
  const reportSelectedInvoice = ledger?.invoices.find((invoice) => invoice.id === selectedPaymentInvoiceId) ?? null;
  const overdueAmount = unpaidInvoices.reduce((sum, invoice) => {
    const state = invoiceStates.get(invoice.id)!;
    return state.overdue ? sum + state.balanceMinor : sum;
  }, 0);
  const openOverduePaymentOptions = () => {
    setPaymentCategory('overdue');
    setSelectedPaymentInvoiceId(overdueInvoices[0]?.id ?? null);
    setPaymentError(null);
    setPaymentSheetOpen(true);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.page}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={feeQuery.isRefetching} onRefresh={() => { void refetchHome(); void feeQuery.refetch(); }} tintColor={colors.primary} colors={[colors.primary]} />}
      >
        {sample ? <Animated.View entering={entrance(0)} style={styles.sampleBanner}><View style={styles.sampleMark}><Info size={15} color={colors.primaryDark} /></View><Text style={styles.sampleCopy}>Sample billing · preview records only</Text></Animated.View> : null}

        <Animated.View entering={entrance(35)} style={styles.topline}>
          <View style={styles.brandMark}><View style={styles.brandMarkCell} /><View style={[styles.brandMarkCell, { backgroundColor: '#93AAFF' }]} /><View style={[styles.brandMarkCell, { backgroundColor: '#93AAFF' }]} /><View style={styles.brandMarkCell} /></View>
          <Text style={styles.brand}>sandyboard</Text>
          <View style={styles.portalPill}><View style={styles.portalDot} /><Text style={styles.portalText}>FEE SUMMARY</Text></View>
        </Animated.View>

        <Animated.View entering={entrance(75)} style={styles.intro}>
          <Text style={styles.title} accessibilityRole="header">Fees</Text>
          <Text style={styles.eyebrow}>BILLING & RECEIPTS</Text>
          <Text style={styles.subtitle}>See what you need to pay, when it’s due, and your receipts.</Text>
        </Animated.View>

        <Animated.View entering={entrance(115)}>
          <LearnerSwitcher learner={learner} count={home.learners.length} onPress={() => setLearnerPickerOpen(true)} />
        </Animated.View>

        {feeQuery.isRefetching && ledger ? <View style={styles.refreshNote}><RefreshCw size={13} color={colors.primaryDark} /><Text style={styles.refreshText}>Checking for updated invoices…</Text></View> : null}
        {feeQuery.isError && ledger ? <InlineNotice title="Showing the last billing update" copy="We couldn’t refresh fee records. Pull down to try again." onRetry={() => void feeQuery.refetch()} /> : null}

        {feeQuery.isLoading && !ledger ? <View style={styles.loadingRow}><ActivityIndicator size="small" color={colors.primary} /><Text style={styles.loadingText}>Loading billing records…</Text></View> : null}
        {feeQuery.isError && !ledger ? <InlineNotice title="Billing records didn’t load" copy="Your other app sections are still available. Try again when your connection is back." onRetry={() => void feeQuery.refetch()} /> : null}

        {ledger ? <>
          <Animated.View entering={entrance(155)} style={styles.balanceCard}>
            <View style={styles.balanceTop}>
              <View><Text style={styles.balanceLabel}>{primaryTotals.balance > 0 ? 'REMAINING' : 'BALANCE'}</Text><Text style={styles.balanceAmount}>{formatMoney(primaryTotals.balance, primaryTotals.currency)}</Text></View>
              <View style={styles.balanceIcon}><WalletCards size={22} color="#E5ECFF" /></View>
            </View>
            <Text style={styles.balanceCaption}>
              {unpaidInvoices.length === 0 ? 'You’re all caught up.' : overdueAmount > 0 ? `${formatMoney(overdueAmount, primaryTotals.currency)} is overdue. The rest is due on its invoice dates.` : `${unpaidInvoices.length} ${unpaidInvoices.length === 1 ? 'invoice' : 'invoices'} still open.`}
            </Text>
            {totalsByCurrency.length > 1 ? <View style={styles.currencyBreakdown}>{totalsByCurrency.slice(1).map((entry) => <Text key={entry.currency} style={styles.balanceCaption}>{entry.currency} balance · {formatMoney(entry.balance, entry.currency)}</Text>)}</View> : null}
            <View style={styles.balanceBottom}><Text style={styles.balanceBottomText}>{ledger.invoices.length} published {ledger.invoices.length === 1 ? 'invoice' : 'invoices'}</Text><ShieldCheck size={15} color="#CBD9F7" /><Text style={styles.balanceBottomText}>Centre verified</Text></View>
          </Animated.View>

          {overdueAmount > 0 ? <View style={styles.overdueCard}>
            <Pressable onPress={openOverduePaymentOptions} style={({ pressed }) => [styles.overdueInfo, pressed && styles.pressed]} accessibilityRole="button" accessibilityLabel={`${formatMoney(overdueAmount, primaryTotals.currency)} overdue. Review payment options`}>
              <View style={styles.overdueIcon}><AlertTriangle size={18} color="#B4232C" /></View><View style={styles.overdueCopy}><Text style={styles.overdueLabel}>OVERDUE</Text><Text style={styles.overdueAmount}>{formatMoney(overdueAmount, primaryTotals.currency)}</Text><Text style={styles.overdueHint}>Past the invoice due date · review payment options</Text></View>
            </Pressable>
            <Pressable onPress={openOverduePaymentOptions} style={({ pressed }) => [styles.overduePayButton, pressed && styles.pressed]} accessibilityRole="button" accessibilityLabel="Pay now">
              <Text style={styles.overduePayButtonText}>Pay now</Text>
            </Pressable>
          </View> : null}

          <Animated.View entering={entrance(195)} style={styles.summaryRow}>
            <SummaryMetric label="BILLED" value={formatMoney(primaryTotals.billed, primaryTotals.currency)} tone="blue" />
            <SummaryMetric label="PAID" value={formatMoney(primaryTotals.paid, primaryTotals.currency)} tone="green" />
            <SummaryMetric label="REMAINING" value={formatMoney(primaryTotals.balance, primaryTotals.currency)} tone="blue" />
          </Animated.View>

          {ledger.invoices.length === 0 ? <EmptyFees /> : null}

          {ledger.invoices.length > 0 ? <>
            <SectionHeading title="Quarterly fees" detail="Amounts, due dates and receipts" icon={<CalendarClock size={17} color={colors.primaryDark} />} />
            {ledger.invoices.slice().sort((a, b) => b.periodEnd.localeCompare(a.periodEnd)).map((invoice, index) => {
              const state = invoiceStates.get(invoice.id)!;
              const invoicePayments = paymentEvents.filter((payment) => payment.invoiceId === invoice.id);
              return <Animated.View key={invoice.id} entering={entrance(230 + index * motion.stagger)}>
                {state.balanceMinor > 0 ? <InvoiceCard invoice={invoice} state={state} onDetails={() => setActiveSheet({ kind: 'details', invoice })} onRequest={() => { setActiveSheet({ kind: 'request', invoice }); setActionError(null); setExtensionDays(7); }} /> : <PaidInvoiceCard invoice={invoice} state={state} payments={invoicePayments} onDetails={() => setActiveSheet({ kind: 'details', invoice })} onReceipt={(payment) => setSelectedReceipt(payment)} />}
              </Animated.View>;
            })}
          </> : null}

          {paymentEvents.length > 0 ? <>
            <SectionHeading title="Payment history" detail="Receipts from the centre" icon={<ReceiptText size={17} color={colors.primaryDark} />} />
            <View style={styles.historyCard}>
              {paymentEvents.slice(0, 4).map((payment, index) => <PaymentRow key={payment.id} payment={payment} invoice={ledger.invoices.find((item) => item.id === payment.invoiceId) ?? null} last={index === Math.min(paymentEvents.length, 4) - 1} onViewReceipt={() => setSelectedReceipt(payment)} />)}
              {paymentEvents.length > 4 ? <Text style={styles.historyFootnote}>Showing the latest 4 settled payments.</Text> : null}
            </View>
          </> : null}

          {unpaidInvoices.length ? <Pressable onPress={() => { const defaultCategory = overdueInvoices.length ? 'overdue' : 'prepay'; setPaymentCategory(defaultCategory); setSelectedPaymentInvoiceId((defaultCategory === 'overdue' ? overdueInvoices : prepayInvoices)[0]?.id ?? null); setPaymentError(null); setPaymentSheetOpen(true); }} style={({ pressed }) => [styles.payButton, pressed && styles.pressed]} accessibilityRole="button"><Smartphone size={18} color={colors.white} /><Text style={styles.payButtonText}>Pay fees</Text><ArrowRight size={17} color={colors.white} /></Pressable> : null}
          {openedPaymentInvoiceId ? <View style={styles.awaitingReview}><Clock3 size={16} color={colors.primaryDark} /><Text style={styles.awaitingReviewText}>UPI was opened for this invoice. Your balance will change after the centre confirms the payment.</Text></View> : null}
          {reportedPayments.length ? <View style={styles.awaitingReview}><Clock3 size={16} color={colors.primaryDark} /><Text style={styles.awaitingReviewText}>Payment reported for review. Your balance will update and a receipt will appear after the centre confirms the amount.</Text></View> : null}
          <View style={styles.paymentInfo}>
            <View style={styles.paymentInfoIcon}><ShieldCheck size={17} color={colors.primaryDark} /></View>
            <View style={styles.paymentInfoCopy}><Text style={styles.paymentInfoTitle}>Receipts are confirmed by your centre</Text><Text style={styles.paymentInfoText}>After you pay, the centre checks the payment and adds the receipt here. Returning from a UPI app alone does not mark a fee as paid.</Text></View>
          </View>
          <Text style={styles.footerNote}>Fee balances use published invoices and settled centre records. Pending payments don’t reduce the amount due.</Text>
        </> : null}
      </ScrollView>

      <Modal visible={activeSheet !== null} transparent animationType="slide" onRequestClose={() => { setActiveSheet(null); setActionError(null); }} statusBarTranslucent>
        <View style={styles.sheetBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => { setActiveSheet(null); setActionError(null); }} accessibilityRole="button" accessibilityLabel="Close fee details" />
          <View style={styles.sheet} accessibilityRole="dialog" accessibilityLabel={activeSheet?.kind === 'request' ? 'Request more time' : 'Invoice details'}>
            <View style={styles.grabber} />
            <View style={styles.sheetHeader}>
              <View style={styles.sheetIcon}>{activeSheet?.kind === 'request' ? <CalendarClock size={19} color={colors.primaryDark} /> : <ReceiptText size={19} color={colors.primaryDark} />}</View>
              <View style={styles.sheetHeaderCopy}>
                <Text style={styles.sheetTitle}>{activeSheet?.kind === 'request' ? 'Ask for more time' : activeSheet?.invoice.title ?? 'Invoice details'}</Text>
                <Text style={styles.sheetSubtitle}>{activeSheet ? activeSheet.invoice.invoiceNumber : ''}</Text>
              </View>
              <Pressable onPress={() => { setActiveSheet(null); setActionError(null); }} style={styles.sheetClose} accessibilityRole="button" accessibilityLabel="Close details"><X size={19} color={colors.ink} /></Pressable>
            </View>
            {activeSheet ? <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={styles.sheetBody}>
              {activeSheet.kind === 'details' ? <InvoiceDetails invoice={activeSheet.invoice} ledger={ledger!} state={invoiceStates.get(activeSheet.invoice.id)!} onViewReceipt={setSelectedReceipt} /> : <>
                <Text style={styles.formIntro}>Choose a date you expect to be able to pay. The centre will review your request; it won’t change the invoice until it is approved.</Text>
                <Text style={styles.formLabel}>REQUESTED DUE DATE</Text>
                <View style={styles.extensionChoices}>
                  {([7, 14] as const).map((days) => {
                    const baseDate = activeSheet.invoice.dueDate > today ? activeSheet.invoice.dueDate : today;
                    const targetDate = dateKey(addDays(new Date(`${baseDate}T12:00:00`), days));
                    return <Pressable key={days} onPress={() => setExtensionDays(days)} style={[styles.extensionChoice, extensionDays === days && styles.extensionChoiceActive]} accessibilityRole="button" accessibilityState={{ selected: extensionDays === days }}>
                      <Text style={[styles.extensionChoiceLead, extensionDays === days && styles.extensionChoiceTextActive]}>+{days} days</Text><Text style={[styles.extensionChoiceDate, extensionDays === days && styles.extensionChoiceTextActive]}>{fullDateLabel(targetDate)}</Text>{extensionDays === days ? <Check size={16} color={colors.primaryDark} /> : null}
                    </Pressable>;
                  })}
                </View>
                <Text style={styles.formLabel}>NOTE TO THE CENTRE · OPTIONAL</Text>
                <TextInput value={requestNote} onChangeText={setRequestNote} maxLength={500} multiline placeholder="Add a short note" placeholderTextColor="#849087" style={styles.noteInput} />
                <Text style={styles.characterCount}>{requestNote.length}/500</Text>
                {actionError ? <InlineNotice title="Request not sent" copy={actionError} /> : null}
                <Pressable onPress={() => { if (sample) { setActionError('Sample requests are only a preview and haven’t been sent to a centre.'); return; } requestMutation.mutate(); }} disabled={requestMutation.isPending} style={({ pressed }) => [styles.sendButton, requestMutation.isPending && styles.sendButtonDisabled, pressed && styles.pressed]} accessibilityRole="button" accessibilityLabel={sample ? 'Preview payment extension request' : 'Send payment extension request'}>
                  {requestMutation.isPending ? <ActivityIndicator color={colors.white} /> : <><Text style={styles.sendButtonText}>{sample ? 'Preview request' : 'Send request'}</Text><ArrowRight size={17} color={colors.white} /></>}
                </Pressable>
                <Text style={styles.formFootnote}>The current invoice and balance stay the same until your centre reviews this request.</Text>
              </>}
            </ScrollView> : null}
          </View>
        </View>
      </Modal>

      <Modal visible={paymentSheetOpen} transparent animationType="slide" onRequestClose={() => setPaymentSheetOpen(false)} statusBarTranslucent>
        <View style={styles.sheetBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setPaymentSheetOpen(false)} accessibilityRole="button" accessibilityLabel="Close payment options" />
          <View style={styles.sheet} accessibilityRole="dialog" accessibilityLabel="Choose an invoice to pay">
            <View style={styles.grabber} />
            <View style={styles.sheetHeader}><View style={styles.sheetIcon}><WalletCards size={19} color={colors.primaryDark} /></View><View style={styles.sheetHeaderCopy}><Text style={styles.sheetTitle}>Choose what to pay</Text><Text style={styles.sheetSubtitle}>Choose overdue fees or pay ahead</Text></View><Pressable onPress={() => setPaymentSheetOpen(false)} style={styles.sheetClose} accessibilityRole="button" accessibilityLabel="Close payment options"><X size={19} color={colors.ink} /></Pressable></View>
            <ScrollView contentContainerStyle={styles.sheetBody} showsVerticalScrollIndicator={false}>
              <View style={styles.paymentCategoryRow} accessibilityRole="tablist" accessibilityLabel="Payment category">
                {([{ key: 'overdue', title: 'Overdue', count: overdueInvoices.length }, { key: 'prepay', title: 'Pre-pay', count: prepayInvoices.length }] as const).map((category) => <Pressable key={category.key} onPress={() => { setPaymentCategory(category.key); setSelectedPaymentInvoiceId((category.key === 'overdue' ? overdueInvoices : prepayInvoices)[0]?.id ?? null); setPaymentError(null); }} style={[styles.paymentCategory, paymentCategory === category.key && (category.key === 'overdue' ? styles.paymentCategoryOverdue : styles.paymentCategoryPrepay)]} accessibilityRole="tab" accessibilityState={{ selected: paymentCategory === category.key }}><Text style={[styles.paymentCategoryLabel, paymentCategory === category.key && styles.paymentCategoryLabelActive]}>{category.title}</Text><Text style={[styles.paymentCategoryCount, paymentCategory === category.key && styles.paymentCategoryLabelActive]}>{category.count}</Text></Pressable>)}
              </View>
              {paymentInvoices.length ? paymentInvoices.map((invoice) => {
                const state = invoiceStates.get(invoice.id)!;
                const selected = selectedPaymentInvoiceId === invoice.id;
                return <Pressable key={invoice.id} onPress={() => setSelectedPaymentInvoiceId(invoice.id)} style={[styles.paymentOption, selected && styles.paymentOptionSelected]} accessibilityRole="radio" accessibilityState={{ selected }}>
                  <View style={styles.paymentOptionCopy}><View style={styles.paymentOptionTitleRow}>{state.overdue ? <AlertTriangle size={14} color="#B4232C" /> : <CalendarClock size={14} color={colors.primaryDark} />}<Text style={styles.paymentOptionTitle}>{state.overdue ? 'Overdue · ' : 'Pre-pay · '}{invoice.title}</Text></View><Text style={styles.paymentOptionMeta}>{invoice.invoiceNumber} · {state.overdue ? `${Math.abs(state.daysFromDue)} days overdue` : `Due ${fullDateLabel(state.dueDate)}`}</Text></View><Text style={[styles.paymentOptionAmount, state.overdue && styles.paymentOptionAmountOverdue]}>{formatMoney(state.balanceMinor, invoice.currency)}</Text>
                </Pressable>;
              }) : <View style={styles.paymentCategoryEmpty}><Text style={styles.paymentCategoryEmptyTitle}>{paymentCategory === 'overdue' ? 'No overdue fees' : 'No fees to pre-pay'}</Text><Text style={styles.paymentCategoryEmptyCopy}>{paymentCategory === 'overdue' ? 'This child has no unpaid invoices past their due date.' : 'There are no upcoming unpaid invoices right now.'}</Text></View>}
              {paymentError ? <InlineNotice title="Couldn’t open payment app" copy={paymentError} /> : null}
              <View style={styles.paymentNotice}><ShieldCheck size={16} color={colors.primaryDark} /><Text style={styles.paymentNoticeText}>The amount and centre’s UPI ID will be prefilled. Your fee stays due until the centre confirms payment and adds a receipt.</Text></View>
              <Pressable onPress={() => {
                const invoice = paymentInvoices.find((item) => item.id === selectedPaymentInvoiceId);
                if (sample) {
                  if (!invoice) { setPaymentError('Select an invoice first.'); return; }
                  setPaymentError('This centre has not added its UPI ID yet, so payment cannot be opened.');
                  return;
                }
                const upiId = process.env.EXPO_PUBLIC_CENTRE_UPI_VPA?.trim();
                if (!invoice) { setPaymentError('Select an invoice first.'); return; }
                if (!upiId || !/^[\w.\-]+@[\w]+$/.test(upiId)) { setPaymentError('This centre has not added its UPI ID yet, so payment cannot be opened.'); return; }
                if (invoice.currency !== 'INR') { setPaymentError('UPI is available only for invoices billed in INR.'); return; }
                const amount = (invoiceStates.get(invoice.id)!.balanceMinor / 100).toFixed(2);
                const payeeName = process.env.EXPO_PUBLIC_CENTRE_UPI_NAME?.trim() || 'Tuition centre';
                const params = new URLSearchParams({ pa: upiId, pn: payeeName, am: amount, cu: 'INR', tn: `${invoice.invoiceNumber} ${invoice.title}` });
                void Linking.openURL(`upi://pay?${params.toString()}`).then(() => { setOpenedPaymentInvoiceId(invoice.id); setPaymentError(null); setPaymentSheetOpen(false); }).catch(() => setPaymentError('No UPI app could open this payment. Check that a UPI app is installed, then try again.'));
              }} style={({ pressed }) => [styles.sendButton, pressed && styles.pressed]} accessibilityRole="button" accessibilityLabel="Open UPI app with this invoice amount"><Smartphone size={17} color={colors.white} /><Text style={styles.sendButtonText}>Continue to UPI app</Text><ArrowRight size={17} color={colors.white} /></Pressable>
              {sample ? <Pressable accessibilityRole="button" onPress={() => { const invoice = paymentInvoices.find((item) => item.id === selectedPaymentInvoiceId); if (!invoice) { setPaymentError('Select an invoice first.'); return; } setReportPaymentAmount(((invoiceStates.get(invoice.id)?.balanceMinor ?? 0) / 100).toFixed(2)); setReportPaymentMethod('upi'); setReportPaymentReference(''); setReportPaymentError(null); setPaymentSheetOpen(false); setReportPaymentOpen(true); }} style={styles.sendButton}><Text style={styles.sendButtonText}>Report a payment already made</Text></Pressable> : null}
              <Text style={styles.formFootnote}>{sample ? 'Demo preview: no money moves. The centre reviews your report before changing the balance or issuing a receipt.' : 'You’ll review the payment in your UPI app before sending it. The app won’t treat it as paid until the centre confirms it.'}</Text>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={reportPaymentOpen} transparent animationType="slide" onRequestClose={() => setReportPaymentOpen(false)} statusBarTranslucent>
        <View style={styles.sheetBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setReportPaymentOpen(false)} accessibilityRole="button" accessibilityLabel="Close payment report" />
          <View style={styles.sheet} accessibilityRole="dialog" accessibilityLabel="Report a fee payment">
            <View style={styles.grabber} />
            <View style={styles.sheetHeader}><View style={styles.sheetIcon}><ReceiptText size={19} color={colors.primaryDark} /></View><View style={styles.sheetHeaderCopy}><Text style={styles.sheetTitle}>Report a payment</Text><Text style={styles.sheetSubtitle}>{reportSelectedInvoice?.invoiceNumber ?? 'Select an invoice'}</Text></View><Pressable onPress={() => setReportPaymentOpen(false)} style={styles.sheetClose} accessibilityRole="button" accessibilityLabel="Close payment report"><X size={19} color={colors.ink} /></Pressable></View>
            <ScrollView contentContainerStyle={styles.sheetBody} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <Text style={styles.formIntro}>Tell the centre what you paid. They’ll verify it before the balance changes or a receipt is issued.</Text>
              <Text style={styles.formLabel}>AMOUNT PAID · INR</Text>
              <TextInput value={reportPaymentAmount} onChangeText={(value) => { setReportPaymentAmount(value.replace(/[^\d.]/g, '')); setReportPaymentError(null); }} keyboardType="decimal-pad" accessibilityLabel="Amount paid in rupees" style={styles.reportAmountInput} />
              <Text style={styles.formLabel}>PAYMENT METHOD</Text>
              <View style={styles.methodChoices} accessibilityRole="radiogroup" accessibilityLabel="Payment method">
                {([{ value: 'upi', label: 'UPI' }, { value: 'cash', label: 'Cash' }, { value: 'bank_transfer', label: 'Bank transfer' }] as const).map((method) => <Pressable key={method.value} accessibilityRole="radio" accessibilityState={{ selected: reportPaymentMethod === method.value }} onPress={() => setReportPaymentMethod(method.value)} style={[styles.methodChoice, reportPaymentMethod === method.value && styles.methodChoiceActive]}><Text style={[styles.methodChoiceText, reportPaymentMethod === method.value && styles.methodChoiceTextActive]}>{method.label}</Text>{reportPaymentMethod === method.value ? <Check size={15} color={colors.primaryDark} /> : null}</Pressable>)}
              </View>
              {reportPaymentMethod === 'bank_transfer' ? <><Text style={styles.formLabel}>TRANSFER TYPE</Text><View style={styles.methodChoices}>{(['NEFT', 'IMPS', 'RTGS', 'Other'] as const).map((rail) => <Pressable key={rail} accessibilityRole="button" accessibilityState={{ selected: reportTransferRail === rail }} onPress={() => setReportTransferRail(rail)} style={[styles.methodChoice, reportTransferRail === rail && styles.methodChoiceActive]}><Text style={[styles.methodChoiceText, reportTransferRail === rail && styles.methodChoiceTextActive]}>{rail}</Text></Pressable>)}</View></> : null}
              <Text style={styles.formLabel}>{reportPaymentMethod === 'upi' ? 'UPI TRANSACTION ID · OPTIONAL' : reportPaymentMethod === 'bank_transfer' ? 'UTR / BANK REFERENCE · OPTIONAL' : 'CASH NOTE · OPTIONAL'}</Text>
              <TextInput value={reportPaymentReference} onChangeText={setReportPaymentReference} maxLength={80} accessibilityLabel="Payment reference, optional" placeholder="Enter reference if available" placeholderTextColor="#78869A" style={styles.reportReferenceInput} />
              {reportPaymentError ? <InlineNotice title="Payment report not sent" copy={reportPaymentError} /> : null}
              <Pressable accessibilityRole="button" onPress={() => {
                const amountMinor = Math.round(Number(reportPaymentAmount) * 100);
                const maxMinor = reportSelectedInvoice ? invoiceStates.get(reportSelectedInvoice.id)?.balanceMinor ?? 0 : 0;
                if (!reportSelectedInvoice) { setReportPaymentError('Choose an invoice before reporting payment.'); return; }
                if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) { setReportPaymentError('Enter an amount greater than ₹0.'); return; }
                if (amountMinor > maxMinor) { setReportPaymentError(`The reported amount cannot exceed the current balance of ${formatMoney(maxMinor, reportSelectedInvoice.currency)}.`); return; }
                reportDemoFeePayment({ learnerName: learner.fullName, learnerId: learner.id, roll: `DEMO-${learner.id.slice(-4)}-${reportSelectedInvoice.id.slice(-4)}`, grade: learner.gradeLabel ?? 'Grade not set', batch: learner.batchName ?? 'Batch not set', invoiceId: reportSelectedInvoice.id, invoiceNumber: reportSelectedInvoice.invoiceNumber, invoiceTitle: reportSelectedInvoice.title, invoiceAmountMinor: reportSelectedInvoice.amountDueMinor, balanceAtReportMinor: maxMinor, amountMinor, method: reportPaymentMethod, transferRail: reportPaymentMethod === 'bank_transfer' ? reportTransferRail : null, reference: reportPaymentReference.trim() || null });
                setReportPaymentOpen(false);
              }} style={({ pressed }) => [styles.sendButton, pressed && styles.pressed]}><Text style={styles.sendButtonText}>Send to centre for confirmation</Text><ArrowRight size={17} color={colors.white} /></Pressable>
              <Text style={styles.formFootnote}>This demo report does not transfer money. A receipt is created only after the centre confirms the payment.</Text>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={selectedReceipt !== null} transparent animationType="slide" onRequestClose={() => setSelectedReceipt(null)} statusBarTranslucent>
        <View style={styles.sheetBackdrop}><Pressable style={StyleSheet.absoluteFill} onPress={() => setSelectedReceipt(null)} accessibilityLabel="Close receipt" accessibilityRole="button" /><View style={styles.sheet} accessibilityRole="dialog" accessibilityLabel="Payment receipt"><View style={styles.grabber} /><View style={styles.sheetHeader}><View style={styles.sheetIcon}><ReceiptText size={19} color={colors.primaryDark} /></View><View style={styles.sheetHeaderCopy}><Text style={styles.sheetTitle}>Payment receipt</Text><Text style={styles.sheetSubtitle}>{selectedReceipt?.receiptNumber ?? 'Centre receipt'}</Text></View><Pressable onPress={() => setSelectedReceipt(null)} style={styles.sheetClose} accessibilityRole="button" accessibilityLabel="Close receipt"><X size={19} color={colors.ink} /></Pressable></View>{selectedReceipt ? (() => { const invoice = ledger?.invoices.find((item) => item.id === selectedReceipt.invoiceId); const paidAt = selectedReceipt.occurredAt ?? selectedReceipt.createdAt; return <ScrollView contentContainerStyle={styles.sheetBody}><View style={styles.receiptPaper}><View style={styles.receiptTop}><View style={styles.receiptBrandMark}><ReceiptText size={18} color={colors.primaryDark} /></View><View><Text style={styles.receiptHeading}>CENTRE RECEIPT</Text><Text style={styles.receiptSubheading}>Fee payment confirmation</Text></View><View style={styles.receiptConfirmed}><Check size={12} color="#147A50" /><Text style={styles.receiptConfirmedText}>PAID</Text></View></View><View style={styles.receiptRule} /><Text style={styles.receiptAmountLabel}>AMOUNT RECEIVED</Text><Text style={styles.receiptAmount}>{formatMoney(selectedReceipt.amountMinor, selectedReceipt.currency)}</Text><Text style={styles.receiptNumberText}>{selectedReceipt.receiptNumber ?? 'Receipt number not provided'}</Text><View style={styles.receiptDashedRule} /><DetailLine label="Student" value={learner.fullName} /><DetailLine label="Fee quarter" value={invoice?.title ?? 'Fee payment'} /><DetailLine label="Invoice number" value={invoice?.invoiceNumber ?? 'Not provided'} /><DetailLine label="Paid on" value={fullDateLabel(paidAt.slice(0, 10))} /><DetailLine label="Payment method" value={selectedReceipt.method === 'upi' ? 'UPI' : selectedReceipt.method === 'cash' ? 'Cash' : 'Bank transfer'} /><DetailLine label="Confirmation" value="Recorded by centre" /><View style={styles.receiptThankYou}><ShieldCheck size={15} color={colors.primaryDark} /><Text style={styles.receiptThankYouText}>This receipt is based on a settled payment recorded by the centre.</Text></View></View></ScrollView>; })() : null}</View></View>
      </Modal>
      <Modal visible={learnerPickerOpen} transparent animationType="fade" onRequestClose={() => setLearnerPickerOpen(false)}>
        <View style={styles.pickerBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setLearnerPickerOpen(false)} accessibilityRole="button" accessibilityLabel="Close learner picker" />
          <View style={styles.pickerSheet}>
            <View style={styles.grabber} />
            <Text style={styles.pickerTitle}>Choose a child</Text>
            <Text style={styles.pickerCopy}>Your family account has {home.learners.length} linked children. Invoices will update for the child you select.</Text>
            {home.learners.map((item) => <LearnerOption key={item.id} learner={item} selected={item.id === learner.id} onPress={() => { setSelectedLearnerId(item.id); setLearnerPickerOpen(false); }} />)}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function LearnerSwitcher({ learner, count, onPress }: { learner: ParentLearner; count: number; onPress: () => void }) {
  const initials = learner.fullName.split(/\s+/).slice(0, 2).map((item) => item[0]).join('').toUpperCase();
  return <Pressable onPress={onPress} disabled={count < 2} style={({ pressed }) => [styles.learnerSwitcher, pressed && count > 1 && styles.pressed]} accessibilityRole={count > 1 ? 'button' : undefined} accessibilityLabel={count > 1 ? `Change child. Currently showing ${learner.fullName}` : `Selected child ${learner.fullName}`} accessibilityHint={count > 1 ? 'Opens the list of children linked to your family account' : undefined}>
    <View style={styles.avatar}><Text style={styles.avatarText}>{initials}</Text></View>
    <View style={styles.learnerText}><Text style={styles.learnerName}>{learner.fullName}</Text><Text style={styles.learnerMeta}>{[learner.gradeLabel, learner.batchName].filter(Boolean).join(' · ') || 'Class details not added yet'}</Text></View>
    {count > 1 ? <View style={styles.switchChild}><Text style={styles.switchChildText}>Change child</Text><ChevronDown size={15} color={colors.primaryDark} /></View> : null}
  </Pressable>;
}

function LearnerOption({ learner, selected, onPress }: { learner: ParentLearner; selected: boolean; onPress: () => void }) {
  const initials = learner.fullName.split(/\s+/).slice(0, 2).map((item) => item[0]).join('').toUpperCase();
  return <Pressable onPress={onPress} style={[styles.learnerOption, selected && styles.learnerOptionSelected]} accessibilityRole="button" accessibilityState={{ selected }}>
    <View style={styles.avatar}><Text style={styles.avatarText}>{initials}</Text></View>
    <View style={styles.learnerText}><Text style={styles.learnerName}>{learner.fullName}</Text><Text style={styles.learnerMeta}>{[learner.gradeLabel, learner.batchName].filter(Boolean).join(' · ')}</Text></View>
    {selected ? <Check size={18} color={colors.primaryDark} /> : null}
  </Pressable>;
}

function SummaryMetric({ label, value, tone }: { label: string; value: string; tone: 'blue' | 'green' | 'amber' | 'red' }) {
  return <View style={styles.metricCard}><Text style={styles.metricLabel}>{label}</Text><Text style={[styles.metricValue, tone === 'green' ? styles.metricGreen : tone === 'amber' ? styles.metricAmber : tone === 'red' ? styles.metricRed : null]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text></View>;
}

function SectionHeading({ title, detail, icon }: { title: string; detail: string; icon: React.ReactNode }) {
  return <View style={styles.sectionHeading}><View style={styles.sectionIcon}>{icon}</View><View style={styles.sectionCopy}><Text style={styles.sectionTitle}>{title}</Text><Text style={styles.sectionDetail}>{detail}</Text></View></View>;
}

function InvoiceCard({ invoice, state, onDetails, onRequest }: { invoice: FeeInvoice; state: InvoiceState; onDetails: () => void; onRequest: () => void }) {
  const paidPercent = invoice.amountDueMinor ? Math.round((state.paidMinor / invoice.amountDueMinor) * 100) : 0;
  const requestLabel = state.request?.status === 'pending' ? 'Request awaiting review' : state.request?.status === 'approved' ? `Extra time approved · due ${shortFeeDate(state.dueDate)}` : state.request?.status === 'declined' ? 'Last request declined' : null;
  const canRequestMoreTime = state.balanceMinor > 0 && state.request?.status !== 'pending' && !(state.request?.status === 'approved' && state.dueDate > dateKey(new Date()));
  return <View style={styles.invoiceCard}>
    <View style={styles.invoiceTop}>
      <View style={styles.invoiceIcon}><FileText size={18} color={colors.primaryDark} /></View>
      <View style={styles.invoiceHeading}><Text style={styles.invoiceTitle}>{invoice.title}</Text><Text style={styles.invoiceNumber}>{invoice.invoiceNumber} · {monthRange(invoice.periodStart, invoice.periodEnd)}</Text></View>
      <StatusPill label={state.overdue ? `${Math.abs(state.daysFromDue)}d overdue` : `Due ${shortFeeDate(state.dueDate)}`} overdue={state.overdue} />
    </View>
    <View style={styles.invoiceAmounts}><View><Text style={styles.invoiceBalanceLabel}>{state.overdue ? 'OVERDUE' : 'REMAINING'}</Text><Text style={[styles.invoiceBalance, state.overdue ? styles.invoiceBalanceOverdue : styles.invoiceBalanceRemaining]}>{formatMoney(state.balanceMinor, invoice.currency)}</Text></View><Text style={styles.invoiceTotal}>of {formatMoney(invoice.amountDueMinor, invoice.currency)}</Text></View>
    {state.paidMinor > 0 ? <><View style={styles.invoiceTrack}><View style={[styles.invoiceFill, { width: `${Math.max(0, Math.min(100, paidPercent))}%` }]} /></View><Text style={styles.invoicePaidText}>{formatMoney(state.paidMinor, invoice.currency)} paid · {paidPercent}% of invoice</Text></> : null}
    {state.pendingMinor > 0 ? <View style={styles.pendingPayment}><Clock3 size={13} color={colors.caution} /><Text style={styles.pendingPaymentText}>{formatMoney(state.pendingMinor, invoice.currency)} payment awaiting confirmation</Text></View> : null}
    {requestLabel ? <View style={[styles.requestStatus, state.request?.status === 'pending' && styles.requestStatusPending]}><Clock3 size={13} color={state.request?.status === 'pending' ? colors.caution : colors.primaryDark} /><Text style={styles.requestStatusText}>{requestLabel}</Text></View> : null}
    <View style={styles.invoiceActions}>
      <Pressable onPress={onDetails} style={styles.invoiceAction} accessibilityRole="button" accessibilityLabel={`View ${invoice.invoiceNumber} invoice details`}><Text style={styles.invoiceActionText}>Invoice details</Text><ChevronRight size={15} color={colors.primaryDark} /></Pressable>
      {canRequestMoreTime ? <Pressable onPress={onRequest} style={styles.graceAction} accessibilityRole="button" accessibilityLabel={`Request more time for ${invoice.invoiceNumber}`}><CalendarClock size={14} color={colors.primaryDark} /><Text style={styles.graceActionText}>Ask for more time</Text></Pressable> : null}
    </View>
  </View>;
}

function StatusPill({ label, overdue }: { label: string; overdue: boolean }) {
  return <View style={[styles.statusPill, overdue ? styles.statusPillOverdue : styles.statusPillDue]}><View style={[styles.statusDot, overdue ? styles.statusDotOverdue : styles.statusDotDue]} /><Text style={[styles.statusText, overdue ? styles.statusTextOverdue : styles.statusTextDue]}>{label}</Text></View>;
}

function PaymentRow({ payment, invoice, last, onViewReceipt }: { payment: FeePaymentEvent; invoice: FeeInvoice | null; last: boolean; onViewReceipt?: () => void }) {
  const happenedAt = payment.occurredAt ?? payment.createdAt;
  const label = payment.kind === 'refund' ? 'Refund recorded' : payment.method === 'upi' ? 'Paid by UPI' : payment.method === 'cash' ? 'Cash payment' : 'Bank transfer';
  return <View style={[styles.paymentRow, last && styles.paymentRowLast]}>
    <View style={[styles.paymentIcon, payment.kind === 'refund' && styles.refundIcon]}>{payment.kind === 'refund' ? <ArrowDownLeft size={16} color={colors.caution} /> : payment.method === 'cash' ? <Banknote size={16} color={colors.positive} /> : <Check size={16} color={colors.positive} />}</View>
    <View style={styles.paymentCopy}><Text style={styles.paymentTitle}>{label}</Text><Text style={styles.paymentMeta}>{invoice?.title ?? 'Fee invoice'} · {shortFeeDate(happenedAt.slice(0, 10))}</Text>{payment.receiptNumber ? <Pressable onPress={onViewReceipt} accessibilityRole="button" accessibilityLabel={`View receipt ${payment.receiptNumber}`}><Text style={styles.receiptNumber}>View receipt · {payment.receiptNumber}</Text></Pressable> : null}</View>
    <Text style={[styles.paymentAmount, payment.kind === 'refund' && styles.refundAmount]}>{payment.kind === 'refund' ? '+' : '−'}{formatMoney(payment.amountMinor, payment.currency)}</Text>
  </View>;
}

function PaidInvoiceCard({ invoice, state, payments, onDetails, onReceipt }: { invoice: FeeInvoice; state: InvoiceState; payments: FeePaymentEvent[]; onDetails: () => void; onReceipt: (payment: FeePaymentEvent) => void }) {
  const lastPaid = payments[0];
  return <View style={styles.invoiceCard}><View style={styles.invoiceTop}><View style={[styles.invoiceIcon, { backgroundColor: colors.positiveTint }]}><Check size={18} color={colors.positive} /></View><View style={styles.invoiceHeading}><Text style={styles.invoiceTitle}>{invoice.title}</Text><Text style={styles.invoiceNumber}>{invoice.invoiceNumber} · {monthRange(invoice.periodStart, invoice.periodEnd)}</Text></View><StatusPill label="Paid" overdue={false} /></View><View style={styles.invoiceAmounts}><View><Text style={styles.invoiceBalanceLabel}>PAID IN FULL</Text><Text style={styles.invoiceBalance}>{formatMoney(state.paidMinor, invoice.currency)}</Text></View><Text style={styles.invoiceTotal}>due {shortFeeDate(invoice.dueDate)}</Text></View>{lastPaid ? <Text style={styles.invoicePaidText}>Paid {shortFeeDate((lastPaid.occurredAt ?? lastPaid.createdAt).slice(0, 10))}</Text> : null}<View style={styles.invoiceActions}><Pressable onPress={onDetails} style={styles.invoiceAction} accessibilityRole="button" accessibilityLabel={`View ${invoice.invoiceNumber} invoice details`}><Text style={styles.invoiceActionText}>Invoice details</Text><ChevronRight size={15} color={colors.primaryDark} /></Pressable>{lastPaid?.receiptNumber ? <Pressable onPress={() => onReceipt(lastPaid)} style={styles.graceAction} accessibilityRole="button" accessibilityLabel={`View receipt ${lastPaid.receiptNumber}`}><ReceiptText size={14} color={colors.primaryDark} /><Text style={styles.graceActionText}>View receipt</Text></Pressable> : null}</View></View>;
}

function InvoiceDetails({ invoice, ledger, state, onViewReceipt }: { invoice: FeeInvoice; ledger: ParentFeeLedger; state: InvoiceState; onViewReceipt: (payment: FeePaymentEvent) => void }) {
  const events = ledger.payments.filter((payment) => payment.invoiceId === invoice.id).slice().sort((left, right) => (right.occurredAt ?? right.createdAt).localeCompare(left.occurredAt ?? left.createdAt));
  return <>
    <View style={styles.invoiceDetailHero}><Text style={styles.detailBalanceLabel}>BALANCE REMAINING</Text><Text style={styles.detailBalance}>{formatMoney(state.balanceMinor, invoice.currency)}</Text><Text style={styles.detailDescription}>{invoice.title} · {monthRange(invoice.periodStart, invoice.periodEnd)}</Text></View>
    <DetailLine label="Invoice number" value={invoice.invoiceNumber} />
    <DetailLine label="Original due date" value={fullDateLabel(invoice.dueDate)} />
    {state.dueDate !== invoice.dueDate ? <DetailLine label="Approved extended date" value={fullDateLabel(state.dueDate)} /> : null}
    <DetailLine label="Amount billed" value={formatMoney(invoice.amountDueMinor, invoice.currency)} />
    <DetailLine label="Amount settled" value={formatMoney(state.paidMinor, invoice.currency)} />
    {invoice.note ? <View style={styles.invoiceNote}><Text style={styles.invoiceNoteLabel}>CENTRE NOTE</Text><Text style={styles.invoiceNoteText}>{invoice.note}</Text></View> : null}
    {state.request ? <View style={styles.extensionSummary}><Text style={styles.extensionSummaryTitle}>{state.request.status === 'pending' ? 'Request waiting for review' : state.request.status === 'approved' ? 'More time approved' : 'Request not approved'}</Text><Text style={styles.extensionSummaryText}>Requested until {fullDateLabel(state.request.requestedDueDate)}{state.request.reviewNote ? ` · ${state.request.reviewNote}` : ''}</Text></View> : null}
    <Text style={styles.detailSectionTitle}>Payment activity</Text>
    {events.length ? events.map((payment, index) => <PaymentRow key={payment.id} payment={payment} invoice={invoice} last={index === events.length - 1} onViewReceipt={() => onViewReceipt(payment)} />) : <Text style={styles.noPayments}>No payment has been recorded for this invoice.</Text>}
  </>;
}

function DetailLine({ label, value }: { label: string; value: string }) {
  return <View style={styles.detailLine}><Text style={styles.detailLineLabel}>{label}</Text><Text style={styles.detailLineValue}>{value}</Text></View>;
}

function EmptyFees() {
  return <View style={styles.emptyCard}><View style={styles.emptyIcon}><ReceiptText size={19} color={colors.primaryDark} /></View><View style={styles.emptyCopy}><Text style={styles.emptyTitle}>No invoice has been shared yet</Text><Text style={styles.emptyText}>When the centre publishes a fee invoice, its amount, due date and receipt history will show here.</Text></View></View>;
}

function InlineNotice({ title, copy, onRetry }: { title: string; copy: string; onRetry?: () => void }) {
  return <View style={styles.inlineNotice}><Info size={17} color={colors.caution} /><View style={styles.noticeCopy}><Text style={styles.noticeTitle}>{title}</Text><Text style={styles.noticeText}>{copy}</Text></View>{onRetry ? <Pressable onPress={onRetry} style={styles.noticeAction} accessibilityRole="button" accessibilityLabel="Retry loading fee records"><RefreshCw size={16} color={colors.primaryDark} /></Pressable> : null}</View>;
}

function LoadingFees() {
  return <SafeAreaView style={styles.loadingPage}><ActivityIndicator color={colors.primary} /><Text style={styles.loadingText}>Loading your fee summary…</Text></SafeAreaView>;
}

function FeesError({ onRetry, title = 'Fee summary couldn’t load', copy = 'Check your connection, then try again. Your billing records stay private.' }: { onRetry: () => void; title?: string; copy?: string }) {
  return <SafeAreaView style={styles.loadingPage}><View style={styles.errorIcon}><Info size={20} color={colors.primaryDark} /></View><Text style={styles.errorTitle}>{title}</Text><Text style={styles.errorText}>{copy}</Text><Pressable onPress={onRetry} style={styles.retryButton} accessibilityRole="button"><Text style={styles.retryText}>Try again</Text><ArrowRight size={15} color={colors.white} /></Pressable></SafeAreaView>;
}

function getInvoiceState(invoice: FeeInvoice, ledger: ParentFeeLedger, today: string): InvoiceState {
  const invoicePayments = ledger.payments.filter((payment) => payment.invoiceId === invoice.id);
  const { paidMinor, balanceMinor, pendingMinor } = summarizeInvoicePayments(invoice.amountDueMinor, invoicePayments);
  const request = ledger.extensionRequests.filter((item) => item.invoiceId === invoice.id).slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null;
  const dueDate = request?.status === 'approved' ? request.requestedDueDate : invoice.dueDate;
  const daysFromDue = Math.round((new Date(`${dueDate}T12:00:00`).getTime() - new Date(`${today}T12:00:00`).getTime()) / 86_400_000);
  return { paidMinor, pendingMinor, balanceMinor, dueDate, overdue: daysFromDue < 0, daysFromDue, request };
}

function summarizeLedger(ledger?: ParentFeeLedger) {
  const totals = new Map<string, { currency: string; billed: number; paid: number; balance: number }>();
  for (const invoice of ledger?.invoices ?? []) {
    const current = totals.get(invoice.currency) ?? { currency: invoice.currency, billed: 0, paid: 0, balance: 0 };
    const state = getInvoiceState(invoice, ledger!, dateKey(new Date()));
    current.billed += invoice.amountDueMinor;
    current.paid += state.paidMinor;
    current.balance += state.balanceMinor;
    totals.set(invoice.currency, current);
  }
  return [...totals.values()];
}

function formatMoney(amountMinor: number, currency: string) {
  try { return new Intl.NumberFormat('en-IN', { style: 'currency', currency, minimumFractionDigits: amountMinor % 100 === 0 ? 0 : 2, maximumFractionDigits: 2 }).format(amountMinor / 100); }
  catch { return `${currency} ${(amountMinor / 100).toFixed(2)}`; }
}

function shortFeeDate(value: string) {
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' }).format(new Date(`${value.slice(0, 10)}T12:00:00`));
}

function monthRange(start: string, end: string) {
  const startDate = new Date(`${start}T12:00:00`);
  const endDate = new Date(`${end}T12:00:00`);
  const month = new Intl.DateTimeFormat('en-IN', { month: 'short', year: 'numeric' });
  return startDate.getMonth() === endDate.getMonth() ? month.format(endDate) : `${month.format(startDate)} – ${month.format(endDate)}`;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  page: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 34, maxWidth: 620, width: '100%', alignSelf: 'center' },
  sampleBanner: { flexDirection: 'row', alignItems: 'center', gap: 9, borderRadius: 14, paddingHorizontal: 11, paddingVertical: 9, backgroundColor: '#EEF1FF', marginBottom: 14 },
  sampleMark: { width: 28, height: 28, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: '#DFE6FF' },
  sampleCopy: { flex: 1, color: colors.primaryDark, fontSize: 11, fontWeight: '700' },
  topline: { minHeight: 31, flexDirection: 'row', alignItems: 'center' },
  brandMark: { width: 20, height: 20, flexDirection: 'row', flexWrap: 'wrap', gap: 2, marginRight: 8, padding: 1 },
  brandMarkCell: { width: 7, height: 7, borderRadius: 2, backgroundColor: colors.primary },
  brand: { color: colors.ink, fontSize: 15, fontWeight: '800', letterSpacing: -0.5 },
  portalPill: { marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 99, paddingHorizontal: 9, paddingVertical: 6, backgroundColor: '#E7ECFA' },
  portalDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.primary },
  portalText: { color: colors.primaryDark, fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  intro: { marginTop: 24, marginBottom: 16 },
  title: { ...typeScale.pageTitle, color: colors.ink },
  eyebrow: { color: colors.primaryDark, fontSize: 11, lineHeight: 14, letterSpacing: 0.9, fontWeight: '800', marginTop: 5 },
  subtitle: { ...typeScale.body, color: colors.muted, marginTop: 5, maxWidth: 350 },
  learnerSwitcher: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 17, paddingHorizontal: 11, paddingVertical: 9, marginBottom: 15 },
  avatar: { width: 39, height: 39, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.primaryTint },
  avatarText: { color: colors.primaryDark, fontSize: 12, fontWeight: '800' },
  learnerText: { flex: 1 }, learnerName: { color: colors.ink, fontSize: 13, fontWeight: '700' }, learnerMeta: { color: colors.muted, fontSize: 11, marginTop: 3 },
  switchChild: { minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 12, paddingHorizontal: 9, backgroundColor: '#EEF1FA' },
  switchChildText: { color: colors.primaryDark, fontSize: 11, fontWeight: '800' },
  refreshNote: { minHeight: 32, flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }, refreshText: { color: colors.muted, fontSize: 11 },
  balanceCard: { borderRadius: 24, padding: 18, backgroundColor: colors.hero, marginBottom: 11 },
  balanceTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  balanceLabel: { color: '#C9D6F5', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  balanceAmount: { color: colors.white, fontSize: 34, lineHeight: 41, fontWeight: '800', letterSpacing: -1, marginTop: 6 },
  balanceIcon: { width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.11)' },
  balanceCaption: { color: '#E1E8F7', fontSize: 12, lineHeight: 18, marginTop: 7 },
  currencyBreakdown: { gap: 0 },
  balanceBottom: { minHeight: 33, flexDirection: 'row', alignItems: 'center', gap: 6, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.15)', marginTop: 14, paddingTop: 9 },
  balanceBottomText: { color: '#D1DAEE', fontSize: 11, fontWeight: '600' },
  summaryRow: { flexDirection: 'row', gap: 9, marginBottom: 21 },
  metricCard: { flex: 1, minWidth: 0, minHeight: 75, justifyContent: 'center', paddingHorizontal: 10, paddingVertical: 10, borderRadius: 16, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface },
  metricLabel: { color: colors.muted, fontSize: 11, letterSpacing: 0.65, fontWeight: '800' },
  metricValue: { color: colors.primaryDark, fontSize: 14, fontWeight: '800', marginTop: 6 }, metricGreen: { color: colors.positive }, metricAmber: { color: colors.caution }, metricRed: { color: '#A83F45' },
  overdueCard: { minHeight: 78, flexDirection: 'row', alignItems: 'center', gap: 11, borderRadius: 17, borderWidth: 1, borderColor: '#F1C3C5', backgroundColor: '#FFF0F0', paddingHorizontal: 13, paddingVertical: 11, marginBottom: 12 }, overdueInfo: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 11 }, overdueIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#FFE0E1' }, overdueCopy: { flex: 1, minWidth: 0 }, overdueAmount: { color: '#A11C27', fontSize: 18, fontWeight: '900', marginTop: 2 }, overdueLabel: { color: '#A11C27', fontSize: 11, fontWeight: '900', letterSpacing: 0.8 }, overdueHint: { color: '#7C3338', fontSize: 11, marginTop: 2 }, overduePayButton: { minHeight: 36, justifyContent: 'center', alignItems: 'center', borderRadius: 10, backgroundColor: '#A11C27', paddingHorizontal: 11 }, overduePayButtonText: { color: colors.white, fontSize: 11, fontWeight: '800' },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4, marginBottom: 10 },
  sectionIcon: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cautionTint },
  sectionCopy: { flex: 1 }, sectionTitle: { ...typeScale.sectionTitle, color: colors.ink }, sectionDetail: { color: colors.muted, fontSize: 11, lineHeight: 14, marginTop: 2 },
  invoiceCard: { borderRadius: 19, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, paddingHorizontal: 14, paddingTop: 14, paddingBottom: 4, marginBottom: 9 },
  invoiceTop: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  invoiceIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primaryTint },
  invoiceHeading: { flex: 1, minWidth: 0 }, invoiceTitle: { color: colors.ink, fontSize: 13, fontWeight: '800' }, invoiceNumber: { color: colors.muted, fontSize: 11, marginTop: 3 },
  statusPill: { minHeight: 26, flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 99, paddingHorizontal: 8 },
  statusPillDue: { backgroundColor: '#EEF2FC' }, statusPillOverdue: { backgroundColor: colors.absentTint },
  statusDot: { width: 5, height: 5, borderRadius: 3 }, statusDotDue: { backgroundColor: colors.primary }, statusDotOverdue: { backgroundColor: colors.absent },
  statusText: { fontSize: 11, fontWeight: '800' }, statusTextDue: { color: colors.primaryDark }, statusTextOverdue: { color: colors.absent },
  invoiceAmounts: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, marginTop: 14 }, invoiceBalanceLabel: { color: colors.muted, fontSize: 11, letterSpacing: 0.65, fontWeight: '800' },
  invoiceBalance: { color: colors.ink, fontSize: 22, lineHeight: 27, fontWeight: '800', marginTop: 2 }, invoiceBalanceRemaining: { color: colors.primaryDark }, invoiceBalanceOverdue: { color: '#B4232C', fontWeight: '900' }, invoiceTotal: { color: colors.muted, fontSize: 11, marginBottom: 4 },
  invoiceTrack: { height: 6, overflow: 'hidden', borderRadius: 99, backgroundColor: '#E7EAF1', marginTop: 9 }, invoiceFill: { height: '100%', borderRadius: 99, backgroundColor: colors.positive }, invoicePaidText: { color: colors.muted, fontSize: 11, marginTop: 5 }, pendingPayment: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 10, backgroundColor: colors.cautionTint, paddingHorizontal: 9, paddingVertical: 7, marginTop: 9 }, pendingPaymentText: { color: colors.caution, fontSize: 11, fontWeight: '700' },
  requestStatus: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 7, paddingHorizontal: 9, borderRadius: 10, backgroundColor: colors.primaryTint, marginTop: 10 }, requestStatusPending: { backgroundColor: colors.cautionTint }, requestStatusText: { color: colors.ink, fontSize: 11, fontWeight: '700' },
  invoiceActions: { minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 5, borderTopWidth: 1, borderTopColor: '#EFEEE8', marginTop: 11 },
  invoiceAction: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 3, paddingRight: 7 }, invoiceActionText: { color: colors.primaryDark, fontSize: 11, fontWeight: '800' },
  graceAction: { minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, borderRadius: 10, backgroundColor: '#EDF0FC' }, graceActionText: { color: colors.primaryDark, fontSize: 11, fontWeight: '800' },
  historyCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 18, paddingHorizontal: 13, marginBottom: 20 },
  paymentRow: { minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#ECEAE3' }, paymentRowLast: { borderBottomWidth: 0 },
  paymentIcon: { width: 32, height: 32, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.positiveTint }, refundIcon: { backgroundColor: colors.cautionTint },
  paymentCopy: { flex: 1 }, paymentTitle: { color: colors.ink, fontSize: 11, fontWeight: '800' }, paymentMeta: { color: colors.muted, fontSize: 11, marginTop: 3 }, receiptNumber: { color: colors.primaryDark, fontSize: 11, fontWeight: '700', marginTop: 2 },
  paymentAmount: { color: colors.positive, fontSize: 11, fontWeight: '800' }, refundAmount: { color: colors.caution }, historyFootnote: { color: colors.muted, textAlign: 'center', fontSize: 11, paddingVertical: 10 },
  paymentInfo: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, borderWidth: 1, borderColor: '#DCE3F3', backgroundColor: '#EEF1FA', borderRadius: 17, padding: 13, marginTop: 3 },
  paymentInfoIcon: { width: 32, height: 32, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E0E7F9' }, paymentInfoCopy: { flex: 1 }, paymentInfoTitle: { color: colors.ink, fontSize: 11, fontWeight: '800' }, paymentInfoText: { color: colors.muted, fontSize: 11, lineHeight: 15, marginTop: 4 },
  paymentCategoryRow: { flexDirection: 'row', gap: 8, marginBottom: 11 }, paymentCategory: { flex: 1, minHeight: 47, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, paymentCategoryOverdue: { borderColor: '#E8B8BA', backgroundColor: '#FFF0F0' }, paymentCategoryPrepay: { borderColor: '#C8D6F7', backgroundColor: '#EEF3FF' }, paymentCategoryLabel: { color: colors.ink, fontSize: 11, fontWeight: '800' }, paymentCategoryLabelActive: { color: colors.primaryDark }, paymentCategoryCount: { minWidth: 22, height: 22, borderRadius: 11, textAlign: 'center', overflow: 'hidden', paddingTop: 3, backgroundColor: '#F0F1F5', color: colors.muted, fontSize: 11, fontWeight: '800' }, paymentCategoryEmpty: { alignItems: 'center', padding: 18, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, marginBottom: 10 }, paymentCategoryEmptyTitle: { color: colors.ink, fontSize: 12, fontWeight: '800' }, paymentCategoryEmptyCopy: { color: colors.muted, fontSize: 11, textAlign: 'center', lineHeight: 15, marginTop: 5 }, paymentOption: { minHeight: 67, flexDirection: 'row', alignItems: 'center', gap: 9, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, paddingHorizontal: 11, paddingVertical: 10, marginBottom: 8 }, paymentOptionSelected: { borderColor: colors.primary, backgroundColor: '#EDF2FF' }, paymentOptionCopy: { flex: 1 }, paymentOptionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 5 }, paymentOptionTitle: { color: colors.ink, fontSize: 11, fontWeight: '800', flexShrink: 1 }, paymentOptionMeta: { color: colors.muted, fontSize: 11, marginTop: 4 }, paymentOptionAmount: { color: colors.primaryDark, fontSize: 12, fontWeight: '800' }, paymentOptionAmountOverdue: { color: '#B4232C' }, paymentNotice: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, borderRadius: 12, backgroundColor: '#EEF1FA', padding: 11, marginVertical: 5 }, paymentNoticeText: { flex: 1, color: colors.muted, fontSize: 11, lineHeight: 15 },
  receiptPaper: { borderRadius: 16, borderWidth: 1, borderColor: '#E0E2E7', backgroundColor: '#FFFFFF', padding: 15, shadowColor: '#15213F', shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 }, receiptTop: { flexDirection: 'row', alignItems: 'center', gap: 9 }, receiptBrandMark: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 11, backgroundColor: '#E8EEFF' }, receiptHeading: { color: colors.ink, fontSize: 11, fontWeight: '900', letterSpacing: 0.6 }, receiptSubheading: { color: colors.muted, fontSize: 11, marginTop: 2 }, receiptConfirmed: { flexDirection: 'row', alignItems: 'center', gap: 3, borderRadius: 99, backgroundColor: '#E2F5EB', paddingHorizontal: 7, paddingVertical: 5, marginLeft: 'auto' }, receiptConfirmedText: { color: '#147A50', fontSize: 11, fontWeight: '900' }, receiptRule: { height: 1, backgroundColor: '#E7E8EC', marginVertical: 13 }, receiptAmountLabel: { color: colors.muted, fontSize: 11, fontWeight: '800', letterSpacing: 0.7, textAlign: 'center' }, receiptAmount: { color: colors.positive, fontSize: 29, fontWeight: '900', textAlign: 'center', marginTop: 4 }, receiptNumberText: { color: colors.muted, fontSize: 11, textAlign: 'center', marginTop: 3 }, receiptDashedRule: { height: 1, borderStyle: 'dashed', borderWidth: 1, borderColor: '#D7DAE2', marginVertical: 12 }, receiptThankYou: { flexDirection: 'row', alignItems: 'flex-start', gap: 7, borderRadius: 11, backgroundColor: '#EEF7F1', padding: 10, marginTop: 12 }, receiptThankYouText: { flex: 1, color: '#35644A', fontSize: 11, lineHeight: 14 },
  payButton: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, borderRadius: 15, backgroundColor: colors.primaryDark, marginBottom: 12 }, payButtonText: { color: colors.white, fontSize: 12, fontWeight: '800' }, awaitingReview: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, borderRadius: 13, backgroundColor: '#E9EEFF', padding: 11, marginBottom: 11 }, awaitingReviewText: { flex: 1, color: colors.primaryDark, fontSize: 11, lineHeight: 15, fontWeight: '700' },
  footerNote: { color: colors.muted, fontSize: 11, lineHeight: 14, textAlign: 'center', marginTop: 16, marginHorizontal: 12 },
  emptyCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 11, borderRadius: 18, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, padding: 14, marginBottom: 20 }, emptyIcon: { width: 37, height: 37, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primaryTint }, emptyCopy: { flex: 1 }, emptyTitle: { color: colors.ink, fontSize: 13, fontWeight: '800' }, emptyText: { color: colors.muted, fontSize: 11, lineHeight: 15, marginTop: 4 },
  inlineNotice: { flexDirection: 'row', alignItems: 'center', gap: 9, borderRadius: 14, backgroundColor: colors.cautionTint, paddingHorizontal: 11, paddingVertical: 10, marginVertical: 8 }, noticeCopy: { flex: 1 }, noticeTitle: { color: colors.ink, fontSize: 11, fontWeight: '800' }, noticeText: { color: colors.muted, fontSize: 11, lineHeight: 14, marginTop: 2 }, noticeAction: { minWidth: 42, minHeight: 42, alignItems: 'center', justifyContent: 'center' },
  loadingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, paddingVertical: 28 }, loadingPage: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 26, backgroundColor: colors.canvas }, loadingText: { color: colors.muted, fontSize: 12, marginTop: 10 }, errorIcon: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: colors.primaryTint }, errorTitle: { color: colors.ink, fontSize: 20, fontWeight: '800', textAlign: 'center', marginTop: 14 }, errorText: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: 'center', maxWidth: 300, marginTop: 7 }, retryButton: { minHeight: 45, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 13, paddingHorizontal: 16, backgroundColor: colors.primaryDark, marginTop: 17 }, retryText: { color: colors.white, fontSize: 12, fontWeight: '800' },
  sheetBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(26,35,32,0.42)' }, sheet: { maxHeight: '90%', borderTopLeftRadius: 27, borderTopRightRadius: 27, backgroundColor: colors.canvas, paddingTop: 10, paddingHorizontal: 19, paddingBottom: 18 }, grabber: { width: 38, height: 4, borderRadius: 99, backgroundColor: '#C8CAC3', alignSelf: 'center', marginBottom: 13 },
  sheetHeader: { minHeight: 53, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderBottomColor: colors.line, paddingBottom: 11 }, sheetIcon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.primaryTint }, sheetHeaderCopy: { flex: 1 }, sheetTitle: { color: colors.ink, fontSize: 17, fontWeight: '800' }, sheetSubtitle: { color: colors.muted, fontSize: 11, marginTop: 3 }, sheetClose: { width: 43, height: 43, alignItems: 'center', justifyContent: 'center', borderRadius: 22, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface }, sheetBody: { paddingTop: 14, paddingBottom: 24 },
  invoiceDetailHero: { borderRadius: 16, padding: 14, backgroundColor: colors.hero, marginBottom: 11 }, detailBalanceLabel: { color: '#C9D6F5', fontSize: 11, fontWeight: '800', letterSpacing: 0.8 }, detailBalance: { color: colors.white, fontSize: 28, lineHeight: 34, fontWeight: '800', marginTop: 4 }, detailDescription: { color: '#D6DFF1', fontSize: 11, marginTop: 4 }, detailLine: { minHeight: 43, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 9, borderBottomWidth: 1, borderBottomColor: colors.line }, detailLineLabel: { color: colors.muted, fontSize: 11 }, detailLineValue: { color: colors.ink, fontSize: 11, fontWeight: '700', textAlign: 'right' }, invoiceNote: { borderRadius: 12, padding: 11, backgroundColor: colors.surface, marginTop: 11 }, invoiceNoteLabel: { color: colors.muted, fontSize: 11, fontWeight: '800', letterSpacing: 0.8 }, invoiceNoteText: { color: colors.ink, fontSize: 11, lineHeight: 16, marginTop: 4 }, extensionSummary: { borderRadius: 12, padding: 11, backgroundColor: colors.primaryTint, marginTop: 10 }, extensionSummaryTitle: { color: colors.primaryDark, fontSize: 11, fontWeight: '800' }, extensionSummaryText: { color: colors.ink, fontSize: 11, lineHeight: 15, marginTop: 4 }, detailSectionTitle: { color: colors.ink, fontSize: 14, fontWeight: '800', marginTop: 17, marginBottom: 4 }, noPayments: { color: colors.muted, fontSize: 11, lineHeight: 15, paddingVertical: 12 },
  formIntro: { color: colors.muted, fontSize: 12, lineHeight: 18, marginBottom: 17 }, formLabel: { color: colors.ink, fontSize: 11, letterSpacing: 0.7, fontWeight: '800', marginBottom: 8 }, extensionChoices: { gap: 7, marginBottom: 17 }, extensionChoice: { minHeight: 55, flexDirection: 'row', alignItems: 'center', gap: 9, borderWidth: 1, borderColor: colors.line, borderRadius: 13, backgroundColor: colors.surface, paddingHorizontal: 11 }, extensionChoiceActive: { borderColor: colors.primary, backgroundColor: '#EAEFFF' }, extensionChoiceLead: { color: colors.ink, fontSize: 11, fontWeight: '800' }, extensionChoiceDate: { flex: 1, color: colors.muted, fontSize: 11 }, extensionChoiceTextActive: { color: colors.primaryDark }, reportAmountInput: { minHeight: 54, borderWidth: 1, borderColor: colors.line, borderRadius: 13, paddingHorizontal: 13, backgroundColor: colors.surface, color: colors.ink, fontSize: 20, fontWeight: '800', fontVariant: ['tabular-nums'], marginBottom: 16 }, reportReferenceInput: { minHeight: 48, borderWidth: 1, borderColor: colors.line, borderRadius: 13, paddingHorizontal: 12, backgroundColor: colors.surface, color: colors.ink, fontSize: 13, marginBottom: 4 }, methodChoices: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 15 }, methodChoice: { minHeight: 44, flexGrow: 1, flexBasis: '42%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 7, borderWidth: 1, borderColor: colors.line, borderRadius: 12, backgroundColor: colors.surface, paddingHorizontal: 11 }, methodChoiceActive: { borderColor: colors.primary, backgroundColor: '#EAEFFF' }, methodChoiceText: { color: colors.ink, fontSize: 12, fontWeight: '700' }, methodChoiceTextActive: { color: colors.primaryDark }, noteInput: { minHeight: 86, borderWidth: 1, borderColor: colors.line, borderRadius: 13, padding: 11, textAlignVertical: 'top', backgroundColor: colors.surface, color: colors.ink, fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18 }, characterCount: { color: colors.muted, textAlign: 'right', fontSize: 11, marginTop: 4 }, sendButton: { minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 14, backgroundColor: colors.primaryDark, marginTop: 14 }, sendButtonDisabled: { backgroundColor: '#8792BD' }, sendButtonText: { color: colors.white, fontSize: 12, fontWeight: '800' }, formFootnote: { color: colors.muted, fontSize: 11, lineHeight: 14, textAlign: 'center', marginTop: 11, paddingHorizontal: 8 },
  pickerBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(26,35,32,0.38)' }, pickerSheet: { borderTopLeftRadius: 27, borderTopRightRadius: 27, backgroundColor: colors.canvas, paddingHorizontal: 19, paddingTop: 10, paddingBottom: 26 }, pickerTitle: { color: colors.ink, fontSize: 18, fontWeight: '800' }, pickerCopy: { color: colors.muted, fontSize: 11, lineHeight: 16, marginTop: 5, marginBottom: 11 }, learnerOption: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, backgroundColor: colors.surface, paddingHorizontal: 10, marginTop: 7 }, learnerOptionSelected: { backgroundColor: colors.primaryTint }, pressed: { opacity: 0.88, transform: [{ scale: 0.99 }] },
});
