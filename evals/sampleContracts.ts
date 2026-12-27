import type { DocumentTypeId } from "@/lib/types";

export interface EvalContractSample {
  id: string;
  title: string;
  docType: DocumentTypeId;
  text: string;
  expectedRuleIds: string[];
  expectedCategories: string[];
}

export const SAMPLE_CONTRACTS: EvalContractSample[] = [
  {
    id: "rent-01-deposit-lockin",
    title: "Bengaluru Lease — Deposit Forfeiture & Lock-In",
    docType: "rent-agreement",
    text: "The Lessee shall pay an interest-free security deposit equal to 10 months rent. There is a strict 11-month lock-in period on the Lessee only. If the Lessee chooses to vacate early before the unexpired lock-in period ends, the Lessor may forfeit the entire security deposit without refund. Upon normal exit, one month rent will automatically be deducted as painting charges regardless of wear and tear.",
    expectedRuleIds: [
      "rent-security-deposit-forfeiture",
      "rent-lock-in-asymmetry",
      "rent-painting-repair-deductions",
    ],
    expectedCategories: [
      "Security Deposit Forfeiture",
      "Lock-In Period Asymmetry",
      "Painting & Repair Deductions",
    ],
  },
  {
    id: "rent-02-entry-escalation-maint",
    title: "Mumbai Leave & License — Entry, 15% Hike & Repairs",
    docType: "rent-agreement",
    text: "Monthly license fee shall face an annual hike and escalation of 15% upon renewal. The Landlord reserves the right to enter the premises and conduct an inspection at any time with a duplicate key and without prior notice. All repairs and maintenance, including structural seepage, leakage, major plumbing, electrical lines, and society charges, shall be borne exclusively by the Tenant.",
    expectedRuleIds: [
      "rent-escalation-high",
      "rent-landlord-entry",
      "rent-maintenance-ambiguity",
    ],
    expectedCategories: [
      "Rent Escalation Over 10%",
      "Landlord Entry Without Notice",
      "Maintenance & Repair Ambiguity",
    ],
  },
  {
    id: "offer-01-bond-notice",
    title: "IT Services Offer — Training Bond & 90-Day Notice",
    docType: "internship-job-offer",
    text: "As a condition of joining, the Candidate must sign a 2-year service agreement and bond with a minimum period of service. If you resign before completing 24 months, you must repay liquidated damages of ₹3,00,000 toward alleged training cost. Following confirmation, the notice period shall be 90 days (three months) with buyout calculated on gross salary, and failure to serve may result in withholding your relieving letter.",
    expectedRuleIds: ["emp-training-bond", "emp-notice-buyout"],
    expectedCategories: [
      "Training / Employment Bond",
      "Excessive Notice Period & Buyout",
    ],
  },
  {
    id: "offer-02-noncompete-ip-clawback",
    title: "Startup Offer — Non-Compete, Overbroad IP & Clawback",
    docType: "internship-job-offer",
    text: "During employment and for 12 months after termination, the Employee agrees not to join any competing business or engage in any non-compete activity, directly or indirectly. The Employee shall assign all right, title, and interest in all inventions, software, and personal projects or open source side projects created at any time. Any joining bonus or relocation reimbursement is subject to full clawback and refund if employment ends within 12 months for any reason.",
    expectedRuleIds: [
      "emp-non-compete-sec27",
      "emp-overbroad-ip",
      "emp-clawback",
    ],
    expectedCategories: [
      "Post-Termination Non-Compete",
      "Overbroad IP Assignment",
      "Bonus & Relocation Clawback",
    ],
  },
  {
    id: "offer-03-arbitration-termination",
    title: "Internship Agreement — Termination & Sole Arbitrator",
    docType: "internship-job-offer",
    text: "The Company may terminate this internship at any time without cause and without notice, with no liability upon termination for pending stipends. All dispute resolution shall be referred to arbitration before a sole arbitrator appointed by the Company alone, with exclusive jurisdiction in a city other than the intern's residence.",
    expectedRuleIds: [
      "gen-unilateral-termination",
      "gen-one-sided-arbitration",
    ],
    expectedCategories: [
      "Unilateral Termination Without Pay",
      "One-Sided Arbitration & Jurisdiction",
    ],
  },
  {
    id: "freelance-01-revisions-payment",
    title: "Design Retainer — Unlimited Revisions & Net-90",
    docType: "freelance-contract",
    text: "The Contractor agrees to provide unlimited revisions until work is completed to client's satisfaction, including any out of scope change request at no extra cost. Invoices submitted by the Contractor are payable on Net-90 terms (within 90 days from invoice date) on a pay-when-paid basis, with no late fee accruing on overdue amounts.",
    expectedRuleIds: ["gen-unlimited-revisions", "gen-payment-delay"],
    expectedCategories: [
      "Unlimited Revisions & Scope Creep",
      "Net-60 / Net-90 Payment Delays",
    ],
  },
  {
    id: "freelance-02-ip-liability-killfee",
    title: "Dev Contract — IP Before Pay, Indemnity & No Kill Fee",
    docType: "freelance-contract",
    text: "Client may execute termination for convenience at any time without notice and without any kill fee or payment for incomplete milestones. All work product and transfer of ownership shall vest in the Client upon creation, regardless of payment status, and Contractor may not display the work in any portfolio. Contractor agrees to defend and indemnify and hold harmless the Client with unlimited liability for any and all claims.",
    expectedRuleIds: [
      "gen-unilateral-termination",
      "gen-ip-before-payment",
      "gen-uncapped-liability",
    ],
    expectedCategories: [
      "Unilateral Termination Without Pay",
      "IP Transfer Before Payment",
      "Uncapped Liability & Indemnity",
    ],
  },
  {
    id: "tos-01-renew-license-modify",
    title: "SaaS Terms of Service — Auto-Renew, AI License & Changes",
    docType: "terms-of-service",
    text: "Your subscription will automatically renew for successive terms unless cancelled at least 60 days prior, and all fees are non-cancellable. You grant the Platform a perpetual, irrevocable, royalty-free, sublicensable worldwide license to use your user content, including to create derivative works and train AI models. We reserve the right to change and modify these terms at any time without notice, effective immediately upon continued use.",
    expectedRuleIds: [
      "gen-auto-renewal",
      "tos-perpetual-content-license",
      "tos-unilateral-modification",
    ],
    expectedCategories: [
      "Automatic Renewal Trap",
      "Perpetual Content License",
      "Unilateral Terms Modification",
    ],
  },
];
