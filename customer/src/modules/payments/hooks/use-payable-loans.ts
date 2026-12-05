import { useMemo } from "react";

import { useAllLoans } from "@/common/hooks/use-loans";
import { isOpenLoan } from "@/common/utils/loanDisplay";

import type { Loan } from "@/common/types/loan-types";

function byOverdueThenDue(a: Loan, b: Loan): number {
  const ao = a.isOverdue ? 1 : 0;
  const bo = b.isOverdue ? 1 : 0;
  if (ao !== bo) return bo - ao;
  return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
}

// Any loan that still carries a balance is payable, not only "Active" ones.
export function usePayableLoans() {
  const query = useAllLoans();
  const loans = useMemo(() => (query.data ?? []).filter(isOpenLoan).sort(byOverdueThenDue), [query.data]);
  return { ...query, loans };
}
