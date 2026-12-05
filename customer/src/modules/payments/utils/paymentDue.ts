import { interestDueOf, loanState, outstandingOf, shortDate } from "@/common/utils/loanDisplay";

import type { Loan } from "@/common/types/loan-types";

// Paying "now" means the whole balance once overdue, otherwise the interest due (or the balance when none is due).
export function amountDue(l: Loan): number {
  return loanState(l) === "over" ? outstandingOf(l) : interestDueOf(l) || outstandingOf(l);
}

export function dueNote(l: Loan): string {
  const s = loanState(l);
  if (s === "over") return `Was due ${shortDate(l.dueDate)} · includes penal interest`;
  return `${s === "soon" ? "Due" : "Next due"} ${shortDate(l.dueDate)} · pay early anytime`;
}
