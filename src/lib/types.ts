export const DEPARTMENTS = [
  "Cardiology",
  "Neurology",
  "Dermatology",
  "Pulmonology",
  "Orthopedics",
  "ENT",
  "Psychiatry",
  "Gastroenterology",
  "Emergency Medicine",
  "General Medicine",
] as const;

export type Department = (typeof DEPARTMENTS)[number];

export type Urgency = "critical" | "high" | "medium" | "low";

export interface ClassificationResult {
  department: Department;
  urgency: Urgency;
  confidence: number;
  reason: string;
  detectedSymptoms: string[];
}

export interface ChatHistoryMessage {
  role: "user" | "assistant";
  content: string;
}

export interface TriageApiResponse {
  message: string;
  triage: ClassificationResult;
  followUpQuestion: string | null;
  symptoms: string[];
}
