import { z } from "zod";

export const RiskSeveritySchema = z.enum(["high", "medium", "low"]);

export const DocumentTypeSchema = z.enum([
  "rent-agreement",
  "internship-job-offer",
  "freelance-contract",
  "terms-of-service",
]);

export const RiskFlagSchema = z.object({
  id: z.string().min(1),
  severity: RiskSeveritySchema,
  category: z.string().min(1),
  exactQuote: z
    .string()
    .min(1)
    .describe("Verbatim quote copied word-for-word from the input text."),
  plainEnglish: z.string().min(1),
  whyUnusual: z.string().min(1),
  negotiationTip: z.string().min(1),
});

export const AnalysisResultSchema = z.object({
  summary: z
    .string()
    .min(1)
    .describe("2-3 crisp sentences summarizing the document's main risks."),
  overallRisk: RiskSeveritySchema,
  flags: z.array(RiskFlagSchema),
  missingClauses: z
    .array(z.string().min(1))
    .max(5)
    .optional()
    .describe(
      "3-5 critical standard clauses omitted from this document type."
    ),
  matchedRulesCount: z.number().int().min(0).optional(),
});

export const AnalyzeRequestSchema = z.object({
  text: z
    .string()
    .trim()
    .min(
      50,
      "Please provide at least 50 characters of contract text to analyze."
    )
    .max(120_000, "Document text exceeds the 120,000 character limit."),
  docType: DocumentTypeSchema,
});

export const NegotiateToneSchema = z.enum(["polite", "firm"]);

export const NegotiateRequestSchema = z.object({
  docType: DocumentTypeSchema,
  exactQuote: z.string().trim().min(1, "Clause quote is required.").max(4_000),
  plainEnglish: z.string().trim().min(1).max(2_000),
  negotiationTip: z.string().trim().min(1).max(2_000),
  tone: NegotiateToneSchema,
});

export const NegotiateResponseSchema = z.object({
  subject: z
    .string()
    .min(1)
    .describe("Concise, professional email subject line."),
  body: z
    .string()
    .min(1)
    .describe("Ready-to-send email body addressing the specific clause."),
});

export type RiskSeverity = z.infer<typeof RiskSeveritySchema>;
export type RiskFlag = z.infer<typeof RiskFlagSchema>;
export type AnalysisResult = z.infer<typeof AnalysisResultSchema>;
export type AnalyzeRequest = z.infer<typeof AnalyzeRequestSchema>;
export type NegotiateTone = z.infer<typeof NegotiateToneSchema>;
export type NegotiateRequest = z.infer<typeof NegotiateRequestSchema>;
export type NegotiateResponse = z.infer<typeof NegotiateResponseSchema>;
