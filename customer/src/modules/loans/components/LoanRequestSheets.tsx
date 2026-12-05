import React, { useEffect, useState } from "react";
import { View, Pressable, StyleSheet } from "react-native";

import { BottomSheetModal } from "@/common/components/ui/BottomSheetModal";
import { GoldButton } from "@/common/components/ui/GoldButton";
import { GoldTextInput } from "@/common/components/ui/GoldTextInput";
import { Icon } from "@/common/components/ui/Icon";
import { IconButton } from "@/common/components/ui/IconButton";
import { StatusChip } from "@/common/components/ui/StatusChip";
import { ThemedText } from "@/common/components/ui/ThemedText";

import { PaySheet } from "@/common/components/PaySheet";

import { useRequestExtension, useRequestRelease } from "@/modules/loans/hooks/use-loan-request-mutations";
import { messageFrom } from "@/common/services/httpClient";
import { colors, fontSize, fontWeight, radius, spacing } from "@/common/theme/tokens";
import { interestDueOf, money, shortDate, weightText } from "@/common/utils/loanDisplay";

import type { Loan, LoanRequest } from "@/common/types/loan-types";

// --- Constants ---

// Same ceiling as the staff app's extend sheet (mobile/src/modules/loans/components/ExtendSheet.tsx).
const MAX_EXTENSION_MONTHS = 60;
const INTEREST_EPSILON = 0.01;

const SUBMIT_ERROR = "Could not submit the request.";
const CLOSE_DELAY_MS = 900;

// Mirrors backend/internal/loan/model.go's ApprovalStagePending* constants (Extension 3 stages, Release 2).
const EXTENSION_STAGES = ["Loan officer", "Branch manager", "Management"];
const RELEASE_STAGES = ["Manager", "Management"];

// --- Types ---

type SheetMessage = { text: string; error?: boolean } | null;
type ExtensionSheetProps = { visible: boolean; onClose: () => void; loan: Loan };
type ReleaseSheetProps = { visible: boolean; onClose: () => void; loan: Loan; outstanding: number };
type RequestStatusSheetProps = { visible: boolean; onClose: () => void; loan: Loan; request: LoanRequest };
export type StepState = "approved" | "rejected" | "pending" | "upcoming";

// --- Helpers ---

function addMonths(iso: string, months: number): string {
  const d = new Date(iso);
  d.setMonth(d.getMonth() + months);
  return d.toISOString();
}

export function stagesFor(type: LoanRequest["type"]): string[] {
  return type === "Extension" ? EXTENSION_STAGES : RELEASE_STAGES;
}

// Index of the stage that is (or was) pending; everything before it is done.
function pendingIndex(req: LoanRequest): number {
  switch (req.approvalStage) {
    case "PendingLoanOfficer":
    case "PendingManager":
      return 0;
    case "PendingBranchManager":
      return 1;
    case "PendingManagement":
      return req.type === "Extension" ? 2 : 1;
    default:
      return stagesFor(req.type).length;
  }
}

export function stepState(req: LoanRequest, index: number): StepState {
  const p = pendingIndex(req);
  if (req.status === "Approved") return "approved";
  // The customer API has no per-stage rows, so a rejection marks every stage up to the pending one as rejected.
  if (req.status === "Rejected") return index <= p ? "rejected" : "upcoming";
  if (index < p) return "approved";
  if (index === p) return "pending";
  return "upcoming";
}

/** "2 of 3 approvals · management pending" — the summary line on Loan detail. */
export function requestSummary(req: LoanRequest): string {
  const stages = stagesFor(req.type);
  if (req.status === "Approved") return "Approved by all stages";
  if (req.status === "Rejected") return "Rejected — contact your branch";
  const p = Math.min(pendingIndex(req), stages.length - 1);
  return `${p} of ${stages.length} approvals · ${stages[p].toLowerCase()} pending`;
}

export function requestTone(req: LoanRequest): { label: string; tone: "amber" | "green" | "red" } {
  if (req.status === "Approved") return { label: "Approved", tone: "green" };
  if (req.status === "Rejected") return { label: "Rejected", tone: "red" };
  return { label: "In review", tone: "amber" };
}

// --- Sub-components ---

function SheetHead({ eyebrow, title, onClose }: { eyebrow: string; title: string; onClose: () => void }) {
  return (
    <View style={styles.head}>
      <View style={styles.flex}>
        <ThemedText style={styles.eyebrow} color={colors.muted}>
          {eyebrow}
        </ThemedText>
        <ThemedText variant="h2" style={styles.headTitle}>
          {title}
        </ThemedText>
      </View>
      <IconButton icon="close" variant="soft" size={40} onPress={onClose} accessibilityLabel="Close" />
    </View>
  );
}

function Message({ message }: { message: SheetMessage }) {
  if (!message) return null;
  return (
    <ThemedText variant="small" color={message.error ? colors.red : colors.green} style={styles.message}>
      {message.text}
    </ThemedText>
  );
}

// --- Request Extension ---

export function ExtensionSheet({ visible, onClose, loan }: ExtensionSheetProps) {
  const [months, setMonths] = useState("3");
  const [detail, setDetail] = useState("");
  const [message, setMessage] = useState<SheetMessage>(null);
  const [isPayOpen, setIsPayOpen] = useState(false);
  const extension = useRequestExtension(loan.id);

  const monthCount = /^\d+$/.test(months) ? Number(months) : 0;
  const isMonthsValid = monthCount >= 1 && monthCount <= MAX_EXTENSION_MONTHS;
  // The branch only extends a loan with no interest outstanding (backend SaveExtensionRequest), so it's paid here first.
  const interestDue = interestDueOf(loan);
  const needsInterest = interestDue > INTEREST_EPSILON;

  useEffect(() => {
    if (visible) {
      setMonths("3");
      setDetail("");
      setMessage(null);
      setIsPayOpen(false);
    }
  }, [visible]);

  function handleMonthsChange(text: string) {
    setMessage(null);
    setMonths(text.replace(/[^0-9]/g, "").slice(0, 2));
  }

  function submitRequest() {
    setMessage(null);
    extension.mutate(
      { months: monthCount, detail: detail.trim() || undefined },
      {
        onSuccess: () => {
          setMessage({ text: "Extension request sent to your branch." });
          setTimeout(onClose, CLOSE_DELAY_MS);
        },
        onError: (err) => setMessage({ text: messageFrom(err, SUBMIT_ERROR), error: true }),
      }
    );
  }

  function handleSubmit() {
    if (!isMonthsValid) return;
    if (needsInterest) setIsPayOpen(true);
    else submitRequest();
  }

  return (
    <>
      <BottomSheetModal visible={visible} onClose={onClose}>
        <SheetHead eyebrow={`${loan.loanNumber} · due ${shortDate(loan.dueDate)}`} title="Request extension" onClose={onClose} />
        <GoldTextInput
          label="Extend by"
          value={months}
          onChangeText={handleMonthsChange}
          keyboardType="number-pad"
          placeholder="Months"
          accessibilityLabel="Months to extend by"
          right={
            <ThemedText variant="small" color={colors.muted}>
              {monthCount === 1 ? "month" : "months"}
            </ThemedText>
          }
          containerStyle={styles.monthsInput}
        />
        <View style={[styles.goldBox, styles.dueBox]}>
          <ThemedText style={styles.fieldLabel} color={colors.muted}>
            New due date
          </ThemedText>
          <ThemedText style={styles.goldBoxValue} color={isMonthsValid ? colors.brandInk : colors.muted}>
            {isMonthsValid ? shortDate(addMonths(loan.dueDate, monthCount)) : "—"}
          </ThemedText>
        </View>
        {needsInterest ? (
          <View style={styles.interestBox}>
            <View style={styles.interestHead}>
              <ThemedText style={styles.fieldLabel} color={colors.amber}>
                Interest to pay first
              </ThemedText>
              <ThemedText style={styles.interestValue}>{money(interestDue)}</ThemedText>
            </View>
            <ThemedText variant="small" color={colors.muted}>
              A loan can be extended once interest is paid up to today. Pay it here and your request is sent straight after.
            </ThemedText>
          </View>
        ) : null}
        <GoldTextInput
          label="Note for the branch (optional)"
          value={detail}
          onChangeText={setDetail}
          placeholder="e.g. Harvest income expected next month"
          multiline
          numberOfLines={3}
          style={styles.noteInput}
        />
        <Message message={message} />
        <GoldButton
          title={needsInterest ? `Pay ${money(interestDue)} & submit` : "Submit request"}
          onPress={handleSubmit}
          loading={extension.isPending}
          disabled={!isMonthsValid}
        />
      </BottomSheetModal>

      <PaySheet
        visible={isPayOpen}
        onClose={() => setIsPayOpen(false)}
        loan={loan}
        mode="Interest"
        title="Pay interest to extend"
        onPaid={submitRequest}
      />
    </>
  );
}

// --- Request Gold Release ---

export function ReleaseSheet({ visible, onClose, loan, outstanding }: ReleaseSheetProps) {
  const [detail, setDetail] = useState("");
  const [message, setMessage] = useState<SheetMessage>(null);
  // Ornaments picked for release; null = every one still pledged (a full release).
  const [selectedIds, setSelectedIds] = useState<number[] | null>(null);
  const release = useRequestRelease(loan.id);

  const pledged = (loan.ornaments ?? []).filter((o) => !o.releasedAt);
  const selected = new Set(selectedIds ?? pledged.map((o) => o.id));
  const isFull = selected.size === pledged.length;
  const selectedWeight = pledged.filter((o) => selected.has(o.id)).reduce((s, o) => s + o.netWeight, 0);
  // Backend's partialReleaseDrift: the balance less what the gold left behind still covers at the loan's LTV.
  const remainingGold = pledged.filter((o) => !selected.has(o.id)).reduce((s, o) => s + o.goldValue, 0);
  const minAmount = isFull ? outstanding : Math.max(0, outstanding - (remainingGold * (loan.schemeLtvPercent ?? 0)) / 100);

  useEffect(() => {
    if (visible) {
      setDetail("");
      setMessage(null);
      setSelectedIds(null);
    }
  }, [visible]);

  function handleToggle(id: number) {
    setMessage(null);
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(Array.from(next));
  }

  function handleSubmit() {
    setMessage(null);
    release.mutate(
      { detail: detail.trim() || undefined, ornamentIds: Array.from(selected) },
      {
        onSuccess: (created) => {
          // The figure the branch worked out when it logged the request; it is checked again when the payment is recorded.
          setMessage({ text: `Release request sent to your branch · ${money(created.settlementAmount ?? minAmount)} to release.` });
          setTimeout(onClose, CLOSE_DELAY_MS);
        },
        onError: (err) => setMessage({ text: messageFrom(err, SUBMIT_ERROR), error: true }),
      }
    );
  }

  return (
    <BottomSheetModal visible={visible} onClose={onClose}>
      <SheetHead eyebrow={loan.loanNumber} title="Request gold release" onClose={onClose} />
      {pledged.length ? (
        <>
          <ThemedText style={styles.fieldLabel} color={colors.muted}>
            Ornaments to release · {selected.size} of {pledged.length}
          </ThemedText>
          <View style={styles.ornaments}>
            {pledged.map((o) => {
              const isChecked = selected.has(o.id);
              return (
                <Pressable
                  key={o.id}
                  onPress={() => handleToggle(o.id)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: isChecked }}
                  style={[styles.ornament, isChecked && styles.ornamentOn]}
                >
                  <View style={[styles.checkBox, isChecked && styles.checkBoxOn]}>
                    {isChecked ? <Icon name="check" size={14} color={colors.onGold} strokeWidth={2.6} /> : null}
                  </View>
                  <View style={styles.flex}>
                    <ThemedText style={styles.ornamentName} numberOfLines={1}>
                      {o.name}
                    </ThemedText>
                    <ThemedText variant="small" color={colors.muted}>
                      {weightText(o.netWeight, 2)} · {o.purity}
                    </ThemedText>
                  </View>
                  <ThemedText style={styles.ornamentValue}>{money(o.goldValue)}</ThemedText>
                </Pressable>
              );
            })}
          </View>
        </>
      ) : null}
      <View style={[styles.goldBox, styles.releaseBox]}>
        <ThemedText style={styles.fieldLabel} color={colors.muted}>
          Minimum amount to release
        </ThemedText>
        <ThemedText style={styles.bigValue}>{money(minAmount)}</ThemedText>
        <ThemedText variant="small" color={colors.muted} style={styles.releaseMeta}>
          {isFull ? `Settles the loan · releases ${weightText(loan.totalNetWeight)}` : `Partial release · ${weightText(selectedWeight)}; the rest stays pledged`}
        </ThemedText>
      </View>
      <GoldTextInput
        label="Note for the branch (optional)"
        value={detail}
        onChangeText={setDetail}
        placeholder="e.g. I'll collect on Saturday morning"
        multiline
        numberOfLines={3}
        style={styles.noteInput}
      />
      <View style={styles.noteRow}>
        <Icon name="pin" size={18} color={colors.brandDeep} />
        <ThemedText variant="small" color={colors.muted} style={styles.flex}>
          We'll notify you when your gold is ready to collect at your branch.
        </ThemedText>
      </View>
      <Message message={message} />
      <GoldButton
        title={isFull ? "Request full release" : "Request partial release"}
        onPress={handleSubmit}
        loading={release.isPending}
        disabled={pledged.length > 0 && selected.size === 0}
      />
    </BottomSheetModal>
  );
}

// --- Request status (approval chain) ---

export function RequestStatusSheet({ visible, onClose, loan, request }: RequestStatusSheetProps) {
  const stages = stagesFor(request.type);
  const t = requestTone(request);
  return (
    <BottomSheetModal visible={visible} onClose={onClose}>
      <SheetHead eyebrow={loan.loanNumber} title={`${request.type} request`} onClose={onClose} />
      <View style={[styles.goldBox, styles.statusBox]}>
        <View style={styles.flex}>
          <ThemedText style={styles.fieldLabel} color={colors.muted}>
            {request.type === "Extension" && request.requestedExtensionMonths
              ? `Extend by ${request.requestedExtensionMonths} ${request.requestedExtensionMonths === 1 ? "month" : "months"}`
              : `Requested ${shortDate(request.requestedAt)}`}
          </ThemedText>
          {request.newDueDate ? (
            <ThemedText style={styles.goldBoxValue} color={colors.brandInk}>
              New due date {shortDate(request.newDueDate)}
            </ThemedText>
          ) : null}
        </View>
        <StatusChip label={t.label} tone={t.tone} />
      </View>

      <View style={styles.steps}>
        {stages.map((label, i) => {
          const s = stepState(request, i);
          const isLast = i === stages.length - 1;
          return (
            <View key={label} style={styles.step}>
              <View style={styles.stepRail}>
                {s === "approved" ? (
                  <View style={[styles.stepDot, styles.stepApproved]}>
                    <Icon name="check" size={14} color={colors.green} strokeWidth={2.6} />
                  </View>
                ) : s === "rejected" ? (
                  <View style={[styles.stepDot, styles.stepRejected]}>
                    <Icon name="close" size={14} color={colors.red} strokeWidth={2.6} />
                  </View>
                ) : (
                  <View style={[styles.stepDot, s === "pending" ? styles.stepPending : styles.stepUpcoming]} />
                )}
                {!isLast ? <View style={[styles.stepLine, s === "approved" && styles.stepLineDone]} /> : null}
              </View>
              <View style={styles.stepText}>
                <ThemedText style={styles.stepTitle}>{label}</ThemedText>
                <ThemedText
                  variant="small"
                  color={s === "pending" ? colors.amber : s === "rejected" ? colors.red : colors.muted}
                  style={s === "pending" ? styles.stepStatusPending : undefined}
                >
                  {s === "approved" ? "Approved" : s === "rejected" ? "Rejected" : s === "pending" ? "Pending" : "Waiting"}
                </ThemedText>
              </View>
            </View>
          );
        })}
      </View>
      <ThemedText variant="small" color={colors.muted} style={styles.hint}>
        You'll get a notification when a decision is made.
      </ThemedText>
      <GoldButton title="Close" variant="outline" onPress={onClose} />
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md, marginBottom: spacing.lg },
  headTitle: { marginTop: spacing.hairline },
  eyebrow: { fontSize: fontSize.sm, fontWeight: fontWeight.bold },
  message: { marginBottom: spacing.smPlus },
  fieldLabel: { fontSize: fontSize.md, fontWeight: fontWeight.bold, marginBottom: spacing.xs },
  goldBox: {
    borderRadius: radius.xl,
    backgroundColor: colors.brandFaint,
    borderWidth: 1,
    borderColor: colors.brandPale,
    padding: spacing.lg,
    marginBottom: spacing.mdPlus,
  },
  goldBoxValue: { fontSize: fontSize.h3, fontWeight: fontWeight.heavy },
  monthsInput: { marginBottom: spacing.sm },
  dueBox: { marginTop: spacing.mdPlus },
  interestBox: { borderRadius: radius.xl, backgroundColor: colors.amberBg, padding: spacing.lg, marginBottom: spacing.mdPlus, gap: spacing.xs },
  interestHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  interestValue: { fontSize: fontSize.h3, fontWeight: fontWeight.heavy },
  releaseBox: { marginTop: spacing.xxs },
  releaseMeta: { marginTop: spacing.hairline },
  ornaments: { gap: spacing.sm, marginBottom: spacing.mdPlus },
  ornament: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
  },
  ornamentOn: { borderColor: colors.brand, backgroundColor: colors.brandFaint },
  checkBox: { width: 22, height: 22, borderRadius: radius.sm, borderWidth: 2, borderColor: colors.radioBorder, alignItems: "center", justifyContent: "center" },
  checkBoxOn: { borderColor: colors.brand, backgroundColor: colors.brand },
  ornamentName: { fontSize: fontSize.base, fontWeight: fontWeight.heavy },
  ornamentValue: { fontSize: fontSize.base, fontWeight: fontWeight.heavy },
  bigValue: { fontSize: fontSize.h1, fontWeight: fontWeight.heavy, letterSpacing: -0.5 },
  noteInput: { minHeight: 84, textAlignVertical: "top", paddingTop: spacing.md },
  hint: { marginBottom: spacing.mdPlus },
  statusBox: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  noteRow: { flexDirection: "row", gap: spacing.smPlus, alignItems: "flex-start", marginBottom: spacing.mdPlus },
  steps: { paddingHorizontal: spacing.xxs, marginBottom: spacing.md },
  step: { flexDirection: "row", gap: spacing.md },
  stepRail: { alignItems: "center", width: 28 },
  stepDot: { width: 28, height: 28, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  stepApproved: { backgroundColor: colors.greenBg },
  stepRejected: { backgroundColor: colors.redBg },
  stepPending: { borderWidth: 2, borderStyle: "dashed", borderColor: colors.brand },
  stepUpcoming: { borderWidth: 2, borderColor: colors.line },
  stepLine: { width: 2, height: 26, backgroundColor: colors.line },
  stepLineDone: { backgroundColor: colors.green },
  stepText: { flex: 1, flexDirection: "row", justifyContent: "space-between", paddingTop: spacing.xxs },
  stepTitle: { fontSize: fontSize.base, fontWeight: fontWeight.heavy },
  stepStatusPending: { fontWeight: fontWeight.bold },
});
