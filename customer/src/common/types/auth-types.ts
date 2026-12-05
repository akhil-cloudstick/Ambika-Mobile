import type { Customer } from "@/common/types/customer-types";

export type SessionResponse = {
  token: string;
  customer: Customer;
};
