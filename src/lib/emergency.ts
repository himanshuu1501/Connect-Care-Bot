import type { ClassificationResult } from "./types";

const CRITICAL_PATTERNS: { pattern: RegExp; label: string }[] = [
  { pattern: /\b(unconscious|unresponsive|not breathing|stopped breathing)\b/i, label: "altered consciousness or breathing" },
  { pattern: /\b(severe bleeding|heavy bleeding|hemorrhage)\b/i, label: "severe bleeding" },
  { pattern: /\b(choking|can't breathe|cannot breathe|struggling to breathe)\b/i, label: "airway difficulty" },
  { pattern: /\b(cardiac arrest|heart stopped|no pulse)\b/i, label: "cardiac emergency" },
  { pattern: /\b(seizure|seizing|convulsions)\b/i, label: "active seizure" },
  { pattern: /\b(chest pain.{0,30}(radiat|crushing|sudden)|sudden.{0,20}chest pain)\b/i, label: "acute chest pain" },
  { pattern: /\b(stroke|face droop|slurred speech|sudden weakness|sudden numbness)\b/i, label: "possible stroke" },
  { pattern: /\b(anaphylaxis|throat swelling|tongue swelling)\b/i, label: "severe allergic reaction" },
  { pattern: /\b(suicidal|want to die|kill myself|end my life)\b/i, label: "mental health emergency" },
  { pattern: /\b(blue lips|cyanosis|gasping)\b/i, label: "respiratory distress" },
];

export function detectEmergency(text: string): ClassificationResult | null {
  const detected: string[] = [];

  for (const { pattern, label } of CRITICAL_PATTERNS) {
    if (pattern.test(text)) {
      detected.push(label);
    }
  }

  if (detected.length === 0) {
    return null;
  }

  return {
    department: "Emergency Medicine",
    urgency: "critical",
    confidence: Math.min(0.95, 0.75 + detected.length * 0.08),
    reason:
      "Potential emergency indicators detected. Seek immediate emergency care or call your local emergency number.",
    detectedSymptoms: detected,
  };
}
