import { NextResponse } from "next/server";
import { generateAssistantAnswer } from "@/lib/openai";
import { assistantRequestSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = assistantRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Invalid assistant request payload.",
        },
        { status: 400 }
      );
    }

    const { answer, model } = await generateAssistantAnswer(parsed.data);
    return NextResponse.json({ answer, model });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to get a response from the AI Travel Assistant.";

    const status = message.includes("OPENAI_API_KEY")
      ? 503
      : message.toLowerCase().includes("rate limit") ||
          message.includes("429")
        ? 429
        : 500;

    return NextResponse.json({ error: message }, { status });
  }
}
