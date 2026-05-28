import OpenAI from "openai";
import { classifySymptoms, isSymptomsUnclear } from "./classifier";
import type { ChatHistoryMessage, ClassificationResult, TriageApiResponse } from "./types";

const SYSTEM_PROMPT = `You are Connect Care, a hospital triage assistant.

STRICT RULES:
- NEVER diagnose diseases or prescribe medications.
- ONLY recommend a department and urgency for routing.
- Keep "message" short (1-3 plain sentences, no markdown, no bullet lists).
- Do NOT require location, duration, or severity — work with whatever the patient shares.
- Only ask a brief follow-up if symptoms are truly unclear (e.g. "What bothers you most?"). Never ask for location, duration, or severity as required fields.
- If emergency signs are present, urge immediate emergency care in the message.

Respond ONLY with valid JSON:
{
  "message": "string — short plain reply",
  "department": "Cardiology | Neurology | Dermatology | Pulmonology | Orthopedics | ENT | Psychiatry | Gastroenterology | Emergency Medicine | General Medicine",
  "urgency": "critical | high | medium | low",
  "confidence": number between 0 and 1,
  "reason": "string — one short line, non-diagnostic",
  "detectedSymptoms": ["string"],
  "followUpQuestion": "string or null"
}`;

function getClient(): OpenAI | null {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey?.trim()) return null;
  return new OpenAI({ apiKey });
}

interface OpenAIJsonPayload {
  message?: string;
  department?: string;
  urgency?: string;
  confidence?: number;
  reason?: string;
  detectedSymptoms?: string[];
  followUpQuestion?: string | null;
}

function mergeWithLocal(
  local: ClassificationResult,
  ai: OpenAIJsonPayload
): ClassificationResult {
  const validDepartments = new Set([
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
  ]);

  const department =
    ai.department && validDepartments.has(ai.department)
      ? (ai.department as ClassificationResult["department"])
      : local.department;

  const urgencies = new Set(["critical", "high", "medium", "low"]);
  let urgency = local.urgency;
  if (ai.urgency && urgencies.has(ai.urgency)) {
    urgency = ai.urgency as ClassificationResult["urgency"];
  }
  if (local.urgency === "critical") urgency = "critical";

  const confidence =
    typeof ai.confidence === "number" && ai.confidence >= 0 && ai.confidence <= 1
      ? Math.round(ai.confidence * 100) / 100
      : local.confidence;

  return {
    department,
    urgency,
    confidence: Math.max(confidence, local.confidence),
    reason: ai.reason?.trim() || local.reason,
    detectedSymptoms:
      Array.isArray(ai.detectedSymptoms) && ai.detectedSymptoms.length > 0
        ? ai.detectedSymptoms
        : local.detectedSymptoms,
  };
}

function buildFallbackResponse(
  message: string,
  local: ClassificationResult
): TriageApiResponse {
  const unclear = isSymptomsUnclear(message, local);
  const followUp = unclear ? "What symptom bothers you most right now?" : null;

  let assistantMessage =
    local.urgency === "critical"
      ? "Please seek emergency care or call your local emergency number now."
      : "Thanks for sharing. Here is where we suggest you go:";

  if (followUp) {
    assistantMessage += ` ${followUp}`;
  }

  return {
    message: assistantMessage,
    triage: local,
    followUpQuestion: followUp,
    symptoms: local.detectedSymptoms,
  };
}

export async function runMedicalTriage(
  message: string,
  history: ChatHistoryMessage[]
): Promise<TriageApiResponse> {
  const local = classifySymptoms(message);
  const client = getClient();

  if (!client) {
    return buildFallbackResponse(message, local);
  }

  const historyContext = history
    .slice(-8)
    .map((m) => `${m.role}: ${m.content}`)
    .join("\n");

  try {
    const completion = await client.chat.completions.create({
      model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
      temperature: 0.3,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: `Conversation history:\n${historyContext || "(none)"}\n\nLatest patient message: ${message}\n\nLocal classifier suggestion: ${JSON.stringify(local)}`,
        },
      ],
    });

    const raw = completion.choices[0]?.message?.content;
    if (!raw) {
      return buildFallbackResponse(message, local);
    }

    const parsed = JSON.parse(raw) as OpenAIJsonPayload;
    const triage = mergeWithLocal(local, parsed);

    const followUp =
      typeof parsed.followUpQuestion === "string" && parsed.followUpQuestion.trim()
        ? parsed.followUpQuestion.trim()
        : isSymptomsUnclear(message, triage)
          ? "What symptom bothers you most right now?"
          : null;

    let assistantMessage = parsed.message?.trim();
    if (!assistantMessage) {
      return buildFallbackResponse(message, triage);
    }

    if (triage.urgency === "critical" && !assistantMessage.toLowerCase().includes("emergency")) {
      assistantMessage = `Please seek emergency care immediately. ${assistantMessage}`;
    }

    if (followUp && !assistantMessage.includes(followUp)) {
      assistantMessage += `\n\n${followUp}`;
    }

    return {
      message: assistantMessage,
      triage,
      followUpQuestion: followUp,
      symptoms: triage.detectedSymptoms,
    };
  } catch {
    return buildFallbackResponse(message, local);
  }
}
