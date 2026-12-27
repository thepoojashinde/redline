export type DocumentTypeId =
  | "rent-agreement"
  | "internship-job-offer"
  | "freelance-contract"
  | "terms-of-service";

export interface DocumentTypeOption {
  id: DocumentTypeId;
  label: string;
  description: string;
  focusHint: string;
}

export const DOCUMENT_TYPES: DocumentTypeOption[] = [
  {
    id: "rent-agreement",
    label: "Rent Agreement",
    description: "Leases, deposits, lock-in & eviction terms",
    focusHint: "security deposits, lock-in periods, notice rules, and hidden fees",
  },
  {
    id: "internship-job-offer",
    label: "Internship/Job Offer",
    description: "Compensation, IP, non-compete & bonds",
    focusHint: "non-compete clauses, IP assignment, probation, and penalty bonds",
  },
  {
    id: "freelance-contract",
    label: "Freelance Contract",
    description: "Scope, payment schedules & ownership",
    focusHint: "scope creep, late-payment terms, kill fees, and copyright transfer",
  },
  {
    id: "terms-of-service",
    label: "Terms of Service",
    description: "Privacy, arbitration & unilateral changes",
    focusHint: "forced arbitration, data rights, auto-renewal, and liability waivers",
  },
];

export type RiskSeverity = "high" | "medium" | "low";

export interface RiskCard {
  id: string;
  severity: RiskSeverity;
  title: string;
  clause: string;
  explanation: string;
  suggestion: string;
}
