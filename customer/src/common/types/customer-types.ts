// Mirrors backend/internal/customer/model.go's CustomerResponse (raw fields like aadhaarEncrypted are never exposed).
export type KYCStatusValue = "Pending" | "Verified" | "Failed" | "Name Mismatch";

export type Customer = {
  id: number;
  code: string;
  name: string;
  phone: string;
  address?: string;

  branchId: number;
  branch?: { id: number; name: string };

  photoUrl?: string;
  identityProofUrl?: string;
  addressProofUrl?: string;
  kycDocumentUrl?: string;

  pan?: string;
  aadhaarLast4?: string;

  nomineeName?: string;
  nomineeRelation?: string;
  nomineePhone?: string;

  kycStatus: KYCStatusValue;
  panStatus: KYCStatusValue;
  aadhaarStatus: KYCStatusValue;

  createdAt?: string;
  updatedAt?: string;
  [key: string]: unknown;
};

export type PanVerifyResult = { customer: Customer; message: string; matchedName?: string; traceId?: string };

export type AadhaarStartResult = { id: string; url: string; status: string; validUpto?: string };

export type AadhaarStatusResult = { customer?: Customer; status: string; matchedName?: string; dob?: string };
