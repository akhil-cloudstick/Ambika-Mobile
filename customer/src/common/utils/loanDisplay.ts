import { colors } from "@/common/theme/tokens";

import type { SurfaceTone } from "@/common/components/ui/GoldSurface";
import type { Loan } from "@/common/types/loan-types";
import type { StatusTone } from "@/common/utils/statusColors";

const DAY = 86_400_000;

export function money(n: number | undefined | null): string {
  return `₹${Math.round(n ?? 0).toLocaleString("en-IN")}`;
}

export function shortDate(iso: string | undefined | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export function dayMonth(iso: string | undefined | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

export function monthYear(iso: string | undefined | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", { month: "short", year: "numeric" });
}

/** Terminal states — a loan in any of these carries no live balance. */
export function isOpenLoan(l: Loan): boolean {
  return l.status !== "Closed" && l.status !== "Rejected" && l.status !== "Auctioned";
}

/** The one display state everything keys off: card colour, chip, ring. */
export type LoanState = "over" | "soon" | "active" | "closed";

export function loanState(l: Loan): LoanState {
  if (!isOpenLoan(l)) return "closed";
  if (l.isOverdue) return "over";
  if (l.isDueSoon) return "soon";
  return "active";
}

export const STATE_META: Record<LoanState, { label: string; tone: StatusTone; dot: string; surface: SurfaceTone }> = {
  over: { label: "Overdue", tone: "red", dot: colors.red, surface: "night" },
  soon: { label: "Due soon", tone: "amber", dot: colors.brand, surface: "gold" },
  active: { label: "Active", tone: "green", dot: colors.rest, surface: "gold" },
  closed: { label: "Closed", tone: "muted", dot: colors.closed, surface: "grey" },
};

/** Not yet sanctioned — nothing to pay, extend or release until the branch approves it. */
export function isPendingApproval(l: Loan): boolean {
  return l.status === "Pending Approval";
}

/** The status chip: STATE_META's, except for statuses the four display states would hide. */
export function statusChip(l: Loan): { label: string; tone: StatusTone } {
  if (isPendingApproval(l)) return { label: "Pending approval", tone: "amber" };
  if (l.status === "Rejected") return { label: "Rejected", tone: "red" };
  if (l.isDefaulted && isOpenLoan(l)) return { label: "Defaulted", tone: "red" };
  const m = STATE_META[loanState(l)];
  return { label: m.label, tone: m.tone };
}

/** Amount text for a loan with no live balance: a rejected one was never issued, everything else was settled. */
export function closedAmountText(l: Loan): string {
  return l.status === "Rejected" ? "Not issued" : "Settled";
}

export function outstandingOf(l: Loan): number {
  return l.totalOutstandingBalance ?? l.outstandingAmount ?? 0;
}

/** Charges + penal interest + interest due now — what an "Interest" payment clears (charges are taken first). */
export function interestDueOf(l: Loan): number {
  return (l.outstandingProcessingFee ?? 0) + (l.outstandingInterest ?? 0) + (l.outstandingPenalInterest ?? 0);
}

/** Whole days until the due date (negative once overdue). */
export function daysLeft(l: Loan, now = Date.now()): number {
  return Math.ceil((new Date(l.dueDate).getTime() - now) / DAY);
}

/** 0..1 share of the loan term that has elapsed — drives the card's ring. */
export function termProgress(l: Loan, now = Date.now()): number {
  const start = new Date(l.openedDate).getTime();
  const end = new Date(l.dueDate).getTime();
  if (!(end > start)) return 1;
  return Math.min(1, Math.max(0, (now - start) / (end - start)));
}

/** "Due in 27 days" / "Overdue 6 days" / "Due today" — the card chip text. */
export function dueLabel(l: Loan): string {
  const state = loanState(l);
  if (state === "closed") return "Closed";
  if (state === "over") return `Overdue ${l.daysOverdue ?? Math.abs(daysLeft(l))} days`;
  const d = daysLeft(l);
  if (d <= 0) return "Due today";
  return d === 1 ? "Due tomorrow" : `Due in ${d} days`;
}

/** Last 5 characters of a loan number — the legend label on Home's split bar. */
export function shortLoanNo(n: string): string {
  return n.length > 5 ? n.slice(-5) : n;
}

export function weightText(g: number | undefined | null, digits = 3): string {
  return `${(g ?? 0).toFixed(digits)} g`;
}
