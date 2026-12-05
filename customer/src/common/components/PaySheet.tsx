import React, { useEffect, useState } from "react";
import { View, StyleSheet, NativeModules, Pressable, TextInput } from "react-native";

import { useQueryClient } from "@tanstack/react-query";
import RazorpayCheckout from "react-native-razorpay";

import { BottomSheetModal } from "@/common/components/ui/BottomSheetModal";
import { GoldButton } from "@/common/components/ui/GoldButton";
import { Icon } from "@/common/components/ui/Icon";
import { IconButton } from "@/common/components/ui/IconButton";
import { SheetScrollView } from "@/common/components/ui/SheetScrollView";
import { ThemedText } from "@/common/components/ui/ThemedText";
import { ApiError, messageFrom } from "@/common/services/httpClient";
import * as paymentsApi from "@/common/services/paymentService";
import { BRAND } from "@/common/config/brand";
import { QUERY_KEYS } from "@/common/config/queryKeys";
import { colors, fontSize, fontWeight, fonts, radius, spacing } from "@/common/theme/tokens";
import { razorpayFailureMessage } from "@/common/utils/razorpayError";

import type { Loan } from "@/common/types/loan-types";
import type { RazorpayPaymentType } from "@/common/types/payment-types";

import { RazorpayWebCheckout, type RazorpayWebCheckoutOptions } from "./RazorpayWebCheckout";

// --- Constants ---

// The native module exists only in a dev-client/EAS build; Expo Go falls back to the WebView checkout.
const RAZORPAY_NATIVE_AVAILABLE = !!NativeModules.RNRazorpayCheckout;
const PAYMENT_UNCONFIRMED = "We couldn't confirm your payment yet. If money was debited it will show on your loan shortly — please don't pay again.";
const EPSILON = 0.01;

// Same five types, order and waterfall as the staff "Apply payment to" list
// (frontend/common/components/modals/PaymentModalContent.tsx ALLOCATION_MODES). Every type clears charges first.
const MODES: { key: RazorpayPaymentType; title: string; sub: string }[] = [
  { key: "Partial", title: "Interest, then principal", sub: "Clears interest first; the rest reduces your loan" },
  { key: "Interest", title: "Interest only", sub: "Clears interest up to today" },
  { key: "PenalInterest", title: "Penal interest only", sub: "Clears late-payment interest" },
  { key: "Principal", title: "Principal only", sub: "Reduces your loan amount" },
  { key: "FullSettlement", title: "Full settlement", sub: "Closes the loan, gold released" },
];

// --- Types ---

type PendingPayment = { orderId: string; amount: number; type: RazorpayPaymentType };

type Owed = { fee: number; penal: number; interest: number; principal: number; total: number };

type PaySheetProps = {
  visible: boolean;
  onClose: () => void;
  loan: Loan;
  onPaid: () => void;
  /** Pre-fills the amount when the sheet opens (e.g. Payments' "amount due"). */
  initialAmount?: number;
  /** Fixes the payment to this one type and hides the picker (e.g. the interest an extension needs first). */
  mode?: RazorpayPaymentType;
  title?: string;
};

// --- Helpers ---

function money(n: number | undefined | null): string {
  return `₹${(n ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function owedOf(loan: Loan): Owed {
  const fee = Math.max(0, loan.outstandingProcessingFee ?? 0);
  const penal = Math.max(0, loan.outstandingPenalInterest ?? 0);
  const interest = Math.max(0, loan.outstandingInterest ?? 0);
  const principal = Math.max(0, loan.outstandingAmount ?? 0);
  return { fee, penal, interest, principal, total: fee + penal + interest + principal };
}

// The most one payment of this type can carry — backend/modules/Loan/controllers/payment.go's razorpayPaymentCeiling.
function ceilingFor(o: Owed, mode: RazorpayPaymentType): number {
  switch (mode) {
    case "Interest":
      return o.fee + o.penal + o.interest;
    case "PenalInterest":
      return o.fee + o.penal;
    case "Principal":
      return o.fee + o.principal;
    default:
      return o.total;
  }
}

// Where the amount lands, in allocatePayment's order: charges → penal interest → interest → principal.
function previewAllocation(o: Owed, mode: RazorpayPaymentType, amount: number) {
  if (mode === "FullSettlement") return { fee: o.fee, penal: o.penal, interest: o.interest, principal: o.principal };
  let left = amount;
  const take = (owed: number, allowed: boolean) => {
    if (!allowed) return 0;
    const n = Math.min(left, owed);
    left -= n;
    return n;
  };
  const fee = take(o.fee, true);
  const penal = take(o.penal, mode !== "Principal");
  const interest = take(o.interest, mode === "Partial" || mode === "Interest");
  const principal = take(o.principal, mode === "Partial" || mode === "Principal");
  return { fee, penal, interest, principal };
}

function initialModeFor(o: Owed, initialAmount: number | undefined): RazorpayPaymentType {
  const interestCeiling = ceilingFor(o, "Interest");
  if (initialAmount && initialAmount > 0) {
    if (Math.abs(initialAmount - o.total) <= EPSILON) return "FullSettlement";
    if (interestCeiling > EPSILON && initialAmount <= interestCeiling + EPSILON) return "Interest";
    return "Partial";
  }
  return interestCeiling > EPSILON ? "Interest" : "Partial";
}

// --- Main component ---

// Shared "Pay" sheet for Home, Loans, Loan detail, Payments and the extension sheet: pick what the payment
// clears (the staff payment types), the amount pre-fills to what that type owes and stays editable.
export function PaySheet({ visible, onClose, loan, onPaid, initialAmount, mode: fixedMode, title = "Make a payment" }: PaySheetProps) {
  const queryClient = useQueryClient();
  const owed = owedOf(loan);
  const [mode, setMode] = useState<RazorpayPaymentType>(fixedMode ?? initialModeFor(owed, initialAmount));
  const [amount, setAmount] = useState("");
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  // WebView path only: verification happens later, in the checkout's callback.
  const [webCheckoutOptions, setWebCheckoutOptions] = useState<RazorpayWebCheckoutOptions | null>(null);
  const [pendingPayment, setPendingPayment] = useState<PendingPayment | null>(null);

  const ceiling = ceilingFor(owed, mode);
  const isFull = mode === "FullSettlement";
  const parsedAmount = Number(amount);
  const isOver = amount !== "" && !isFull && parsedAmount > ceiling + EPSILON;
  const isValid = amount !== "" && parsedAmount > 0 && (isFull ? Math.abs(parsedAmount - ceiling) <= EPSILON : !isOver);
  const allocation = previewAllocation(owed, mode, isValid ? parsedAmount : 0);
  const breakdown: [string, number][] = (
    [
      ["Charges", allocation.fee],
      ["Penal interest", allocation.penal],
      ["Interest", allocation.interest],
      ["Principal", allocation.principal],
    ] as [string, number][]
  ).filter(([, v]) => v > EPSILON);
  // Penal interest only shows up as its own choice while some is owed.
  const current = MODES.find((m) => m.key === mode) ?? MODES[0];
  const modes = fixedMode ? [] : MODES.filter((m) => m.key !== "PenalInterest" || owed.penal > EPSILON);

  // Reset only when the sheet opens.
  useEffect(() => {
    if (visible) {
      const start = fixedMode ?? initialModeFor(owed, initialAmount);
      const startCeiling = ceilingFor(owed, start);
      const startAmount = initialAmount && initialAmount > 0 && !fixedMode ? Math.min(initialAmount, startCeiling) : startCeiling;
      setMode(start);
      setIsPickerOpen(false);
      setAmount(startAmount > 0 ? String(round2(startAmount)) : "");
      setMessage(null);
      setWebCheckoutOptions(null);
      setPendingPayment(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  // Both paths: verify the signature server-side, then close; onPaid() refreshes the screen underneath.
  async function verifyAndFinish(orderId: string, paymentId: string, signature: string, paidAmount: number, type: RazorpayPaymentType) {
    try {
      await paymentsApi.verifyPayment(loan.id, { orderId, paymentId, signature, amount: paidAmount, type });
    } catch (err) {
      // The charge may already have gone through, so never invite a second payment here.
      if (err instanceof ApiError && (err.isNetworkError || err.status >= 500)) throw new ApiError(err.status, PAYMENT_UNCONFIRMED, err.body);
      throw err;
    }
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.loans });
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.payments });
    onClose();
    onPaid();
  }

  async function handleSubmit() {
    if (!isValid) return;
    setIsSubmitting(true);
    setMessage(null);
    try {
      const type = mode;
      const order = await paymentsApi.createOrder(loan.id, { amount: parsedAmount, type });

      if (!RAZORPAY_NATIVE_AVAILABLE) {
        // The WebView checkout takes over and calls back via handleWebCheckout*().
        setPendingPayment({ orderId: order.orderId, amount: parsedAmount, type });
        setWebCheckoutOptions({
          key: order.keyId,
          order_id: order.orderId,
          amount: order.amount,
          currency: order.currency,
          name: BRAND.legalName,
          description: `Loan ${loan.loanNumber}`,
        });
        return;
      }

      const result = await RazorpayCheckout.open({
        key: order.keyId,
        order_id: order.orderId,
        amount: order.amount,
        currency: order.currency,
        name: BRAND.legalName,
        description: `Loan ${loan.loanNumber}`,
      });
      await verifyAndFinish(order.orderId, result.razorpay_payment_id, result.razorpay_signature, parsedAmount, type);
    } catch (err) {
      // A cancelled/failed Razorpay checkout rejects with { code, description }, not an ApiError; never show it raw.
      setMessage({ text: err instanceof ApiError ? messageFrom(err) : razorpayFailureMessage(err), error: true });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleWebCheckoutSuccess(result: { razorpay_payment_id: string; razorpay_signature: string }) {
    setWebCheckoutOptions(null);
    if (!pendingPayment) return;
    setIsSubmitting(true);
    try {
      await verifyAndFinish(pendingPayment.orderId, result.razorpay_payment_id, result.razorpay_signature, pendingPayment.amount, pendingPayment.type);
    } catch (err) {
      setMessage({ text: messageFrom(err, "Payment could not be verified."), error: true });
    } finally {
      setIsSubmitting(false);
      setPendingPayment(null);
    }
  }

  function handleWebCheckoutCancel() {
    setWebCheckoutOptions(null);
    setPendingPayment(null);
    setMessage({ text: "Payment cancelled.", error: true });
  }

  function handleWebCheckoutFailed(description: string) {
    setWebCheckoutOptions(null);
    setPendingPayment(null);
    setMessage({ text: description, error: true });
  }

  function handleWebCheckoutError(errorMessage: string) {
    setWebCheckoutOptions(null);
    setPendingPayment(null);
    setMessage({ text: errorMessage, error: true });
  }

  function handlePick(next: RazorpayPaymentType) {
    setMessage(null);
    setMode(next);
    setIsPickerOpen(false);
    const v = ceilingFor(owed, next);
    setAmount(v > 0 ? String(round2(v)) : "");
  }

  function handleAmountChange(text: string) {
    setMessage(null);
    setAmount(text.replace(/[^0-9.]/g, ""));
  }

  const buttonTitle = isValid
    ? `Pay ${money(parsedAmount)}`
    : isOver
      ? `Up to ${money(ceiling)} for this`
      : isFull && amount !== ""
        ? `Settlement is ${money(ceiling)}`
        : "Enter an amount";

  return (
    <BottomSheetModal visible={visible} onClose={onClose}>
      <View style={styles.head}>
        <View style={styles.flex}>
          <ThemedText style={styles.eyebrow} color={colors.muted}>
            {loan.loanNumber}
          </ThemedText>
          <ThemedText variant="h2" style={styles.title}>
            {title}
          </ThemedText>
        </View>
        <IconButton icon="close" variant="soft" size={40} onPress={onClose} accessibilityLabel="Close" />
      </View>

      <SheetScrollView style={styles.body} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {modes.length ? (
          <>
            <ThemedText style={[styles.eyebrow, styles.sectionLabel]} color={colors.muted}>
              Apply payment to
            </ThemedText>
            <Pressable
              onPress={() => setIsPickerOpen((o) => !o)}
              accessibilityRole="button"
              accessibilityState={{ expanded: isPickerOpen }}
              style={[styles.choice, styles.picker, isPickerOpen && styles.choiceOn]}
            >
              <View style={styles.flex}>
                <ThemedText style={styles.choiceTitle}>{current.title}</ThemedText>
                <ThemedText variant="small" color={colors.muted} numberOfLines={1}>
                  {current.sub}
                </ThemedText>
              </View>
              <ThemedText style={styles.choiceAmt}>{money(ceilingFor(owed, current.key))}</ThemedText>
              <View style={isPickerOpen ? styles.caretOpen : null}>
                <Icon name="chevronDown" size={18} color={colors.muted} />
              </View>
            </Pressable>
            {isPickerOpen ? (
              <View style={styles.choices} accessibilityRole="menu">
                {modes.map((m) => {
                  const isOn = mode === m.key;
                  const value = ceilingFor(owed, m.key);
                  const isDisabled = value <= EPSILON;
                  return (
                    <Pressable
                      key={m.key}
                      onPress={() => handlePick(m.key)}
                      disabled={isDisabled}
                      accessibilityRole="menuitem"
                      accessibilityState={{ selected: isOn, disabled: isDisabled }}
                      style={[styles.choice, isOn && styles.choiceOn, isDisabled && styles.choiceDisabled]}
                    >
                      <View style={styles.flex}>
                        <ThemedText style={styles.choiceTitle}>{m.title}</ThemedText>
                        <ThemedText variant="small" color={colors.muted} numberOfLines={1}>
                          {isDisabled ? "Nothing owed right now" : m.sub}
                        </ThemedText>
                      </View>
                      <ThemedText style={styles.choiceAmt} color={isDisabled ? colors.muted : colors.ink}>
                        {money(value)}
                      </ThemedText>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
          </>
        ) : null}

        <View style={styles.amountBox}>
          <View style={styles.amountHead}>
            <ThemedText style={styles.eyebrow} color={colors.muted}>
              Amount
            </ThemedText>
            {!isFull ? (
              <ThemedText variant="small" color={colors.brandInk}>
                Tap to edit
              </ThemedText>
            ) : null}
          </View>
          <View style={[styles.amountRow, !isFull && styles.amountRowEditable, isOver && styles.amountRowError]}>
            <ThemedText style={styles.rupee} color={colors.muted}>
              ₹
            </ThemedText>
            <TextInput
              value={amount}
              onChangeText={handleAmountChange}
              editable={!isFull}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor={colors.placeholder}
              accessibilityLabel="Amount to pay"
              style={styles.amountInput}
            />
          </View>
          <ThemedText variant="small" color={isOver ? colors.red : colors.muted}>
            {isFull ? "Everything owed today — closes the loan" : `Up to ${money(ceiling)} for this payment`}
          </ThemedText>
          {breakdown.length ? (
            <View style={styles.breakdown}>
              {breakdown.map(([label, value]) => (
                <View key={label} style={styles.breakdownRow}>
                  <ThemedText variant="small" color={colors.muted}>
                    {label}
                  </ThemedText>
                  <ThemedText style={styles.breakdownValue}>{money(value)}</ThemedText>
                </View>
              ))}
            </View>
          ) : null}
        </View>

        <View style={styles.secure}>
          <Icon name="lock" size={16} color={colors.muted} />
          <ThemedText variant="small" color={colors.muted}>
            Secured by Razorpay · UPI, cards and net banking
          </ThemedText>
        </View>

        {message ? (
          <ThemedText variant="small" color={message.error ? colors.red : colors.green} style={styles.message}>
            {message.text}
          </ThemedText>
        ) : null}
      </SheetScrollView>

      <GoldButton title={buttonTitle} onPress={handleSubmit} loading={isSubmitting} disabled={!isValid} />

      <RazorpayWebCheckout
        options={webCheckoutOptions}
        onSuccess={handleWebCheckoutSuccess}
        onCancel={handleWebCheckoutCancel}
        onFailed={handleWebCheckoutFailed}
        onError={handleWebCheckoutError}
      />
    </BottomSheetModal>
  );
}

// --- Styles ---

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md, marginBottom: spacing.lg },
  eyebrow: { fontSize: fontSize.sm, fontWeight: fontWeight.bold },
  title: { marginTop: spacing.hairline },
  // Shrinks (and scrolls) on short screens so the Pay button below always stays on screen.
  body: { flexGrow: 0, flexShrink: 1, marginBottom: spacing.sm },
  sectionLabel: { marginBottom: spacing.sm },
  choices: { gap: spacing.sm, marginBottom: spacing.mdPlus },
  choice: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
  },
  // One less padding for the 1px thicker border, so the row doesn't shift when selected.
  choiceOn: { borderColor: colors.brand, borderWidth: 2, padding: spacing.md - 1, backgroundColor: colors.brandFaint },
  choiceDisabled: { opacity: 0.45 },
  radio: { width: 20, height: 20, borderRadius: radius.pill, borderWidth: 2, borderColor: colors.radioBorder },
  radioOn: { borderWidth: 6, borderColor: colors.brandDeep },
  choiceTitle: { fontSize: fontSize.base, fontWeight: fontWeight.heavy },
  choiceAmt: { fontSize: fontSize.base, fontWeight: fontWeight.heavy },
  amountBox: { borderRadius: radius.xl, backgroundColor: colors.bg, padding: spacing.lg, marginBottom: spacing.md },
  amountHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.xs },
  amountRow: { flexDirection: "row", alignItems: "center", gap: spacing.xxs },
  // Reads as a field you can type in: bordered, card-coloured, brand outline once there's something to fix.
  amountRowEditable: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.brand, borderRadius: radius.xl, paddingHorizontal: spacing.md, marginBottom: spacing.sm },
  amountRowError: { borderColor: colors.red },
  picker: { marginBottom: spacing.sm },
  caretOpen: { transform: [{ rotate: "180deg" }] },
  rupee: { fontSize: fontSize.x4, fontWeight: fontWeight.heavy },
  amountInput: { flex: 1, fontFamily: fonts.bodyExtraBold, fontSize: fontSize.display, color: colors.ink, paddingVertical: spacing.xxs, letterSpacing: -0.6 },
  breakdown: { marginTop: spacing.md, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.line, gap: spacing.xs },
  breakdownRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  breakdownValue: { fontSize: fontSize.md, fontWeight: fontWeight.heavy },
  secure: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginBottom: spacing.mdPlus },
  message: { marginBottom: spacing.smPlus },
});
