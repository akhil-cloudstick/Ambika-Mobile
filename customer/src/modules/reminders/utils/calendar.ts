import { interestDueOf, isOpenLoan, outstandingOf } from "@/common/utils/loanDisplay";

import type { Loan } from "@/common/types/loan-types";

export type ReminderEvent = { loan: Loan; date: Date; amount: number; isOverdue: boolean };
export type MonthCell = { date: Date; inMonth: boolean };

/** Local-date key so a due date lands on the day the customer sees, whatever the timezone. */
export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

// What the customer owes on the day: everything once overdue, otherwise the interest due.
export function buildEvents(loans: Loan[]): ReminderEvent[] {
  return loans
    .filter(isOpenLoan)
    .map((loan) => ({
      loan,
      date: startOfDay(new Date(loan.dueDate)),
      amount: loan.isOverdue ? outstandingOf(loan) : interestDueOf(loan) || outstandingOf(loan),
      isOverdue: !!loan.isOverdue,
    }))
    .sort((a, b) => a.date.getTime() - b.date.getTime());
}

export function groupByDay(events: ReminderEvent[]): Map<string, ReminderEvent[]> {
  const map = new Map<string, ReminderEvent[]>();
  for (const e of events) {
    const key = dayKey(e.date);
    map.set(key, [...(map.get(key) ?? []), e]);
  }
  return map;
}

/** Sunday-first grid of whole weeks covering the month. */
export function monthCells(year: number, month: number): MonthCell[] {
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  const lead = first.getDay();
  const total = Math.ceil((lead + last.getDate()) / 7) * 7;
  // Day offsets past the 1st: negative for the previous month's tail, beyond the end for the next month's head.
  return Array.from({ length: total }, (_, i) => {
    const date = new Date(year, month, 1 - lead + i);
    return { date, inMonth: date.getMonth() === month };
  });
}
