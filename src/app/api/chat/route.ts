import { NextResponse } from "next/server";
import { z } from "zod";
import { runMedicalTriage } from "@/lib/openai-triage";

const chatRequestSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "Message is required")
    .max(2000, "Message must be at most 2000 characters"),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(4000),
      })
    )
    .optional()
    .default([]),
});

export async function POST(req: Request) {
  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON body" },
        { status: 400 }
      );
    }

    const parsed = chatRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { message, history } = parsed.data;
    const result = await runMedicalTriage(message, history);

    return NextResponse.json({
      message: result.message,
      department: result.triage.department,
      urgency: result.triage.urgency,
      confidence: result.triage.confidence,
      reason: result.triage.reason,
      symptoms: result.symptoms,
      followUpQuestion: result.followUpQuestion,
      triage: result.triage,
    });
  } catch (error) {
    console.error("[chat] triage error:", error);
    return NextResponse.json(
      { error: "Unable to process triage request. Please try again." },
      { status: 500 }
    );
  }
}
