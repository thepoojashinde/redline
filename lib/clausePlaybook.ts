import type { RiskSeverity } from "./schema";
import type { DocumentTypeId } from "./types";

export interface ClauseRule {
  id: string;
  category: string;
  docTypes: DocumentTypeId[];
  keywords: string[];
  riskLevel: RiskSeverity;
  benchmark: string;
  redFlagSignal: string;
  negotiationStandard: string;
}

export const CLAUSE_PLAYBOOK: ClauseRule[] = [
  // --- Indian Rent Agreements (6) ---
  {
    id: "rent-security-deposit-forfeiture",
    category: "Security Deposit Forfeiture",
    docTypes: ["rent-agreement"],
    keywords: [
      "security deposit",
      "forfeit",
      "forfeiture",
      "forfeited",
      "non-refundable",
      "refund of deposit",
      "interest-free deposit",
      "withhold deposit",
    ],
    riskLevel: "high",
    benchmark:
      "Under standard Indian residential leases (and the Model Tenancy Act guideline), security deposits are refundable within 30 days of handover after itemized, receipt-backed deductions for actual damages or unpaid dues — typically capped at 2–3 months of rent (up to 6–10 months in some Bengaluru/Mumbai markets, though still refundable).",
    redFlagSignal:
      "Allows the landlord to forfeit the entire deposit for minor breaches, late notice, or vague 'dissatisfaction', or sets no deadline for refund after vacating.",
    negotiationStandard:
      "Require full refund within 15–30 days of key handover, limit deductions strictly to unpaid rent/utilities and documented damages beyond normal wear and tear, and remove blanket forfeiture clauses.",
  },
  {
    id: "rent-painting-repair-deductions",
    category: "Painting & Repair Deductions",
    docTypes: ["rent-agreement"],
    keywords: [
      "painting",
      "repaint",
      "whitewash",
      "one month rent",
      "deduct from deposit",
      "normal wear and tear",
      "wear and tear",
      "cleaning charges",
      "refurbish",
    ],
    riskLevel: "medium",
    benchmark:
      "Standard practice excludes normal wear and tear from tenant liability. While a flat 1-month painting deduction is commonly requested in cities like Bengaluru, it is negotiable and should not apply on short stays or if the unit was not freshly painted at move-in.",
    redFlagSignal:
      "Mandates a fixed 1+ month rent deduction for painting/cleaning regardless of stay duration, move-in condition, or actual invoice cost.",
    negotiationStandard:
      "Replace fixed deductions with actual itemized bills (only if freshly painted at move-in and supported by move-in photos), or cap painting at a prorated share after normal wear and tear is excluded.",
  },
  {
    id: "rent-lock-in-asymmetry",
    category: "Lock-In Period Asymmetry",
    docTypes: ["rent-agreement"],
    keywords: [
      "lock-in",
      "lock in",
      "minimum stay",
      "early termination",
      "vacate early",
      "remaining lock-in",
      "unexpired lock-in",
      "forfeit deposit",
    ],
    riskLevel: "high",
    benchmark:
      "Fair 11-month leave-and-license/rental agreements either omit a lock-in or cap it symmetrically at 3–6 months for both landlord and tenant, with the penalty capped at 1 month's rent or the duration until a replacement tenant moves in.",
    redFlagSignal:
      "Tenant is locked in for 6–12 months and owes the entire remaining rent (or full deposit) upon leaving early, while the landlord can terminate with short notice.",
    negotiationStandard:
      "Make the lock-in mutual, cap it at 3–6 months, and limit early-exit liability to 1 month's rent (or allow replacement tenant substitution without penalty).",
  },
  {
    id: "rent-escalation-high",
    category: "Rent Escalation Over 10%",
    docTypes: ["rent-agreement"],
    keywords: [
      "escalation",
      "rent increase",
      "enhanced by",
      "increased by",
      "annual hike",
      "renewal",
      "10%",
      "12%",
      "15%",
      "20%",
    ],
    riskLevel: "medium",
    benchmark:
      "In India, standard annual rent escalation upon renewal is typically 5%–8% (rarely exceeding 10% in Tier-1 metros). Mid-term increases during a fixed lease term are non-standard.",
    redFlagSignal:
      "Automatic annual rent hikes above 10%, unilateral increases at the landlord's sole discretion, or hikes triggered mid-term before the 11-month period ends.",
    negotiationStandard:
      "Cap annual renewal escalation at 5%–7% (mutually agreed in writing upon renewal), and explicitly lock rent fixed for the entire current term.",
  },
  {
    id: "rent-landlord-entry",
    category: "Landlord Entry Without Notice",
    docTypes: ["rent-agreement"],
    keywords: [
      "enter the premises",
      "right to enter",
      "inspect",
      "inspection",
      "enter at any time",
      "without prior notice",
      "unannounced",
      "duplicate key",
      "showing the property",
      "access the premises",
    ],
    riskLevel: "high",
    benchmark:
      "Standard tenancy norms require at least 24 hours' prior written notice and reasonable daytime hours for non-emergency inspections or prospective-tenant viewings, respecting quiet enjoyment.",
    redFlagSignal:
      "Grants the landlord or broker the right to enter 'at any time' or without notice, or allows retaining keys for unannounced visits.",
    negotiationStandard:
      "Require at least 24 hours' prior written notice and tenant presence/consent for inspections or viewings, limiting unannounced entry strictly to genuine emergencies (fire, flooding, safety hazard).",
  },
  {
    id: "rent-late-fee-penalty",
    category: "Late Fee & Daily Penalty",
    docTypes: ["rent-agreement", "freelance-contract", "terms-of-service"],
    keywords: [
      "late fee",
      "per day",
      "penalty",
      "interest",
      "delayed payment",
      "default",
      "overdue",
      "late payment",
      "daily fine",
    ],
    riskLevel: "high",
    benchmark:
      "Standard Indian leases allow a 3–5 day grace period and a modest capped fee or reasonable interest rather than uncapped daily penalties (which may be scrutinized as unreasonable penalties under Section 74 of the Indian Contract Act, 1872).",
    redFlagSignal:
      "Imposes uncapped per-day late fees (e.g., ₹500–₹1,000/day), steep compounding interest, or instant default penalties with no grace period.",
    negotiationStandard:
      "Add a 3–5 day grace period and replace uncapped daily fines with a modest capped late fee or reasonable interest (e.g., 1%–1.5%/month on the overdue amount only), capped below punitive thresholds.",
  },
  {
    id: "rent-maintenance-ambiguity",
    category: "Maintenance & Repair Ambiguity",
    docTypes: ["rent-agreement"],
    keywords: [
      "maintenance",
      "structural",
      "major repair",
      "minor repair",
      "plumbing",
      "electrical",
      "seepage",
      "leakage",
      "society charges",
      "repairs",
    ],
    riskLevel: "medium",
    benchmark:
      "Standard leases split responsibility clearly: tenants handle day-to-day minor consumables/repairs (bulbs, taps up to a small threshold like ₹1,000–₹2,000), while landlords cover structural repairs, seepage, built-in appliances, plumbing/electrical lines, and society sinking funds.",
    redFlagSignal:
      "Makes the tenant responsible for 'all repairs and maintenance' or omits who pays for society maintenance, sinking funds, seepage, or aging appliance replacement.",
    negotiationStandard:
      "Explicitly assign structural, seepage, major plumbing/electrical, and capital/sinking-fund costs to the landlord, capping routine tenant-borne repairs to minor issues (e.g., under ₹1,500 per incident).",
  },

  // --- Indian Offer Letters & Employment (5) ---
  {
    id: "emp-training-bond",
    category: "Training / Employment Bond",
    docTypes: ["internship-job-offer"],
    keywords: [
      "bond",
      "service agreement",
      "training cost",
      "liquidated damages",
      "minimum period of service",
      "repay",
      "penalty",
      "resign before",
      "committed period",
    ],
    riskLevel: "high",
    benchmark:
      "Under Indian employment law (Indian Contract Act Sec. 74), employers cannot enforce punitive flat penalties or arbitrary bond amounts — only reasonable, actual, documented training expenses incurred by the employer can be recovered, and even then only on a prorated basis.",
    redFlagSignal:
      "Requires signing a 1–3 year bond with a steep flat penalty (e.g., ₹1–5 lakhs) for resigning early without proof of external training expenditure.",
    negotiationStandard:
      "Remove the bond entirely, or restrict recovery strictly to documented external third-party training receipts, prorated downward each month and expiring within 6–12 months.",
  },
  {
    id: "emp-notice-buyout",
    category: "Excessive Notice Period & Buyout",
    docTypes: ["internship-job-offer"],
    keywords: [
      "notice period",
      "90 days",
      "three months",
      "buyout",
      "in lieu of notice",
      "gross salary",
      "absconding",
      "relieving letter",
      "garden leave",
    ],
    riskLevel: "medium",
    benchmark:
      "Standard Indian IT/corporate notice periods are 30–60 days (15–30 days during probation/internships). Ninety-day notice periods are restrictive for career transitions, and notice buyouts should be mutual and based on basic/net pay rather than inflated CTC.",
    redFlagSignal:
      "Imposes a 90-day notice period during/after probation, refuses buyout options, calculates buyout on gross CTC, or lets the employer terminate immediately while forcing the employee to serve full notice.",
    negotiationStandard:
      "Negotiate a symmetric 30–60 day notice period (7–15 days during probation), ensure a clear buyout option calculated on basic/monthly fixed pay, and confirm timely issuance of relieving/experience letters.",
  },
  {
    id: "emp-non-compete-sec27",
    category: "Post-Termination Non-Compete",
    docTypes: ["internship-job-offer", "freelance-contract"],
    keywords: [
      "non-compete",
      "non compete",
      "not compete",
      "competing business",
      "competitor",
      "restraint of trade",
      "after termination",
      "following termination",
      "direct or indirect",
      "12 months after",
    ],
    riskLevel: "high",
    benchmark:
      "Under Section 27 of the Indian Contract Act, 1872, post-termination non-compete agreements are generally void and unenforceable in India (courts protect trade secrets/confidentiality during employment, not blanket bans on working for competitors afterward).",
    redFlagSignal:
      "Prohibits joining competitors, working in the same industry, or freelancing in a broad field for 6–24 months after leaving the company.",
    negotiationStandard:
      "Request deletion of any post-termination non-compete (noting Sec. 27 of the Indian Contract Act), keeping only standard confidentiality and narrow non-solicitation provisions during employment.",
  },
  {
    id: "emp-overbroad-ip",
    category: "Overbroad IP Assignment",
    docTypes: ["internship-job-offer", "freelance-contract"],
    keywords: [
      "intellectual property",
      "ip assignment",
      "inventions",
      "moral rights",
      "work made for hire",
      "prior inventions",
      "personal projects",
      "open source",
      "side projects",
      "assign all right",
    ],
    riskLevel: "high",
    benchmark:
      "Fair IP clauses assign only work created during working hours, using company equipment/confidential data, or directly related to the employer's business — and explicitly carve out pre-existing/prior inventions and unrelated personal or open-source projects.",
    redFlagSignal:
      "Claims ownership over ALL inventions, code, designs, or content created 'at any time' during employment (including nights, weekends, personal devices, and unrelated open-source work) with no prior-inventions schedule.",
    negotiationStandard:
      "Limit IP assignment strictly to work created using company resources or directly related to assigned duties, and add an explicit carve-out/schedule for prior inventions and unrelated personal/open-source projects.",
  },
  {
    id: "emp-clawback",
    category: "Bonus & Relocation Clawback",
    docTypes: ["internship-job-offer"],
    keywords: [
      "clawback",
      "joining bonus",
      "sign-on bonus",
      "signing bonus",
      "relocation",
      "reimbursement",
      "recover",
      "refund",
      "within 12 months",
      "full and final",
    ],
    riskLevel: "medium",
    benchmark:
      "Standard joining-bonus or relocation clawbacks apply only if the employee voluntarily resigns or is terminated for cause within 6–12 months, and are prorated by months served (post-tax net amount, not gross).",
    redFlagSignal:
      "Requires 100% repayment of gross bonus/relocation even after 11+ months, or triggers clawback when terminated without cause / during layoffs.",
    negotiationStandard:
      "Ensure clawback applies only on voluntary resignation or termination for cause, is calculated on the net after-tax amount received, and is prorated monthly across a maximum 12-month window.",
  },

  // --- Freelance, ToS & General Contracts (9) ---
  {
    id: "gen-unilateral-termination",
    category: "Unilateral Termination Without Pay",
    docTypes: ["freelance-contract", "internship-job-offer", "terms-of-service"],
    keywords: [
      "terminate at any time",
      "termination for convenience",
      "without cause",
      "without notice",
      "no liability upon termination",
      "kill fee",
      "forfeit unpaid",
      "sole discretion",
    ],
    riskLevel: "high",
    benchmark:
      "Fair service/freelance contracts require mutual written notice (14–30 days), guaranteed payment for all work completed up to termination plus non-cancellable expenses, and a kill fee (15%–50% of remaining milestone) for termination for convenience.",
    redFlagSignal:
      "Lets the counterparty terminate immediately 'for convenience' with zero payment for in-progress work, no refund of prepaid fees, or no kill fee.",
    negotiationStandard:
      "Make termination notice mutual (14–30 days), require payment for all work completed and approved to date within 15 days, and add a modest kill fee (e.g., 25% of remaining milestone value).",
  },
  {
    id: "gen-unlimited-revisions",
    category: "Unlimited Revisions & Scope Creep",
    docTypes: ["freelance-contract"],
    keywords: [
      "unlimited revisions",
      "revisions",
      "until satisfied",
      "sole satisfaction",
      "to client's satisfaction",
      "additional work",
      "out of scope",
      "change request",
      "at no extra cost",
    ],
    riskLevel: "medium",
    benchmark:
      "Standard freelance agreements cap revisions at 2–3 consolidated rounds per deliverable, tie acceptance to objective written criteria (with deemed approval after 5–7 business days), and bill extra work under a written change order.",
    redFlagSignal:
      "Promises 'unlimited revisions', conditions payment on subjective 'client satisfaction', or obligates free extra deliverables without a change-order rate.",
    negotiationStandard:
      "Cap included revisions at 2–3 rounds per milestone, define a deemed-acceptance window (e.g., 7 business days after delivery), and state that out-of-scope requests are billed via written change order at an agreed hourly rate.",
  },
  {
    id: "gen-payment-delay",
    category: "Net-60 / Net-90 Payment Delays",
    docTypes: ["freelance-contract"],
    keywords: [
      "net 60",
      "net-60",
      "net 90",
      "net-90",
      "within 60 days",
      "within 90 days",
      "60 days from invoice",
      "90 days from invoice",
      "pay when paid",
      "pay-when-paid",
      "late fee",
      "withhold payment",
    ],
    riskLevel: "high",
    benchmark:
      "Industry standard for freelancers and independent contractors is Net-15 or Net-30 from invoice date, with upfront deposits (25%–50%), milestone billing, no 'pay-when-paid' dependency on third parties, and late-payment interest of 1%–1.5%/month.",
    redFlagSignal:
      "Forces Net-60 or Net-90 payout windows, ties contractor payment to the client collecting from an end customer ('pay-when-paid'), or includes zero late-fee protection.",
    negotiationStandard:
      "Move terms to Net-15 or Net-30 from invoice submission, remove any pay-when-paid condition, add milestone deposits, and include a 1.5%/month late-payment fee plus right to pause work on overdue invoices.",
  },
  {
    id: "gen-uncapped-liability",
    category: "Uncapped Liability & Indemnity",
    docTypes: ["freelance-contract", "terms-of-service", "internship-job-offer"],
    keywords: [
      "indemnify",
      "indemnification",
      "hold harmless",
      "unlimited liability",
      "uncapped",
      "consequential damages",
      "aggregate liability",
      "defend and indemnify",
      "any and all claims",
      "loss of profits",
    ],
    riskLevel: "high",
    benchmark:
      "Balanced contracts cap each party's aggregate liability at total fees paid in the preceding 6–12 months (or total contract value), mutually waive indirect/consequential damages, and limit indemnity strictly to third-party claims caused by gross negligence, willful misconduct, or IP infringement.",
    redFlagSignal:
      "Imposes one-sided, uncapped indemnification for 'any and all claims' or waives the counterparty's liability entirely while keeping the individual fully exposed.",
    negotiationStandard:
      "Cap aggregate liability at fees paid under the agreement in the last 12 months, add a mutual waiver of consequential damages, and narrow indemnification to direct third-party claims caused by your breach or gross negligence.",
  },
  {
    id: "gen-auto-renewal",
    category: "Automatic Renewal Trap",
    docTypes: ["terms-of-service", "freelance-contract", "rent-agreement"],
    keywords: [
      "auto-renew",
      "auto renew",
      "automatically renew",
      "automatic renewal",
      "evergreen",
      "successive terms",
      "cancellation notice",
      "unless cancelled",
      "non-cancellable",
    ],
    riskLevel: "medium",
    benchmark:
      "Consumer- and contractor-friendly agreements require clear advance renewal reminders (15–30 days prior), easy cancellation through the same channel used to sign up, and prorated refunds if cancellation terms aren't clearly surfaced.",
    redFlagSignal:
      "Silently auto-renews for another full year with a rigid 60–90 day cancellation window, punitive early-cancellation fees, or offline-only cancellation hurdles.",
    negotiationStandard:
      "Switch to opt-in manual renewal, or require a 30-day advance email reminder and shorten the cancellation notice window to 7–15 days (or anytime before the renewal date).",
  },
  {
    id: "gen-one-sided-arbitration",
    category: "One-Sided Arbitration & Jurisdiction",
    docTypes: [
      "terms-of-service",
      "freelance-contract",
      "internship-job-offer",
      "rent-agreement",
    ],
    keywords: [
      "arbitration",
      "sole arbitrator",
      "class action",
      "exclusive jurisdiction",
      "governing law",
      "dispute resolution",
      "waive trial",
      "appointed by",
      "seat of arbitration",
    ],
    riskLevel: "high",
    benchmark:
      "Under Indian arbitration norms (including Supreme Court rulings under the Arbitration and Conciliation Act, 1996), unilateral appointment of a sole arbitrator by one party is unenforceable. Fair clauses use a mutually appointed arbitrator, a local/neutral seat, and preserve small-claims/statutory rights.",
    redFlagSignal:
      "Allows one party to unilaterally appoint the sole arbitrator, forces disputes into a distant foreign city/country at your cost, or imposes a blanket class-action waiver.",
    negotiationStandard:
      "Require a mutually agreed arbitrator (or neutral institution), set the seat/jurisdiction to your city (or permit remote online proceedings), and allow each side to seek urgent relief in local courts.",
  },
  {
    id: "tos-perpetual-content-license",
    category: "Perpetual Content License",
    docTypes: ["terms-of-service", "freelance-contract"],
    keywords: [
      "perpetual",
      "irrevocable",
      "royalty-free",
      "sublicensable",
      "worldwide license",
      "derivative works",
      "user content",
      "train",
      "ai model",
      "machine learning",
    ],
    riskLevel: "high",
    benchmark:
      "Fair platforms request only a limited, non-exclusive license strictly necessary to host, display, and deliver the service to you — terminating when you delete your content or close your account.",
    redFlagSignal:
      "Grants a perpetual, irrevocable, transferable, royalty-free worldwide license to commercialize, modify, sublicense, or train AI models on your content even after deletion.",
    negotiationStandard:
      "Narrow the license strictly to providing and improving the service you use, make it revocable upon content/account deletion, and opt out of public marketing or AI-training reuse.",
  },
  {
    id: "tos-unilateral-modification",
    category: "Unilateral Terms Modification",
    docTypes: ["terms-of-service", "freelance-contract"],
    keywords: [
      "modify these terms",
      "change these terms",
      "at any time without notice",
      "sole discretion",
      "continued use",
      "update these terms",
      "reserve the right to change",
      "effective immediately",
    ],
    riskLevel: "medium",
    benchmark:
      "Standard fair agreements require at least 15–30 days' advance written/email notice for material changes to pricing or terms, with the right to terminate and receive a prorated refund if you disagree.",
    redFlagSignal:
      "Allows changing fees, privacy practices, or contract obligations silently at any time, binding you merely by continuing to access the site or service.",
    negotiationStandard:
      "Request 30 days' prior email notice for material changes, ensure changes never apply retroactively to paid terms, and reserve the right to cancel for a prorated refund if you reject them.",
  },
  {
    id: "gen-ip-before-payment",
    category: "IP Transfer Before Payment",
    docTypes: ["freelance-contract"],
    keywords: [
      "upon creation",
      "upon delivery",
      "regardless of payment",
      "all right, title",
      "transfer of ownership",
      "portfolio",
      "display the work",
      "work product",
      "prior to payment",
    ],
    riskLevel: "medium",
    benchmark:
      "Standard freelance best practice transfers final deliverable IP only upon receipt of full and final payment, while allowing the contractor to showcase non-confidential work in their portfolio.",
    redFlagSignal:
      "Assigns ownership 'upon creation' or immediately on delivery before payment clears, or bans any portfolio reference without exception.",
    negotiationStandard:
      "Make IP assignment strictly conditional on receipt of full payment for the deliverable, and add a limited right to display approved, launched work in your portfolio.",
  },
];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matchesKeyword(normalizedText: string, keyword: string): boolean {
  const kw = keyword.toLowerCase().trim();
  if (!kw) return false;

  // Use word boundaries for single short keywords so e.g. "ip" doesn't match "stipend".
  if (!kw.includes(" ") && kw.length <= 5 && /^[a-z0-9]+$/.test(kw)) {
    return new RegExp(`\\b${escapeRegex(kw)}\\b`, "i").test(normalizedText);
  }

  return normalizedText.includes(kw);
}

const RISK_ORDER: Record<RiskSeverity, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export function retrieveRelevantRules(
  text: string,
  maxRules: number = 8,
  docType?: DocumentTypeId
): ClauseRule[] {
  const normalized = text.toLowerCase().replace(/\s+/g, " ").trim();
  if (!normalized || maxRules <= 0) return [];

  const scored: Array<{ rule: ClauseRule; score: number }> = [];

  for (const rule of CLAUSE_PLAYBOOK) {
    let keywordScore = 0;

    for (const keyword of rule.keywords) {
      if (matchesKeyword(normalized, keyword)) {
        keywordScore += keyword.includes(" ") ? 3 : 1.5;
      }
    }

    if (keywordScore === 0) continue;

    // Gentle tie-breaker boost when the rule targets the selected document type.
    const docTypeBoost = docType && rule.docTypes.includes(docType) ? 1.5 : 0;
    scored.push({ rule, score: keywordScore + docTypeBoost });
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return RISK_ORDER[a.rule.riskLevel] - RISK_ORDER[b.rule.riskLevel];
  });

  return scored.slice(0, maxRules).map((entry) => entry.rule);
}

export function formatPlaybookForPrompt(rules: ClauseRule[]): string {
  if (rules.length === 0) return "";

  return rules
    .map(
      (rule, index) =>
        [
          `${index + 1}. [${rule.riskLevel.toUpperCase()}] ${rule.category} (${rule.id})`,
          `   - Benchmark: ${rule.benchmark}`,
          `   - Red-flag signal: ${rule.redFlagSignal}`,
          `   - Negotiation standard: ${rule.negotiationStandard}`,
        ].join("\n")
    )
    .join("\n\n");
}
