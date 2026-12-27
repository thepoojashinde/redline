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

export type RiskSeverity = z.infer<typeof RiskSeveritySchema>;
export type RiskFlag = z.infer<typeof RiskFlagSchema>;
export type AnalysisResult = z.infer<typeof AnalysisResultSchema>;
export type AnalyzeRequest = z.infer<typeof AnalyzeRequestSchema>;
