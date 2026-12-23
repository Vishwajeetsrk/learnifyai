import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const AI_ACTIONS: Record<string, string> = {
  explain:
    "Explain the following code in detail, line by line. Include what each part does and why it works that way.",
  fix: "Find and fix bugs in the following code. Explain what was wrong and how you fixed it. Return ONLY the fixed code.",
  optimize:
    "Optimize the following code for better performance, readability, and best practices. Explain the changes made. Return ONLY the optimized code.",
  comment:
    "Add detailed comments to the following code explaining each section. Return the code with comments added.",
  convert:
    "Convert the following code from one language to another. Preserve the exact same logic and functionality.",
  unittest:
    "Write comprehensive unit tests for the following code. Include edge cases, happy paths, and error cases.",
  complete:
    "Complete the following code. Infer the developer's intent from context and fill in missing parts.",
};

const AISchema = z.object({
  action: z.enum(["explain", "fix", "optimize", "comment", "convert", "unittest", "complete"]),
  code: z.string().min(1).max(50000),
  language: z.string().optional(),
  targetLanguage: z.string().optional(),
  context: z.string().max(4000).optional(),
});

import { callUserAiChat } from "@/lib/user-ai";
import { reserveAiCredits, settleAiCredits, releaseAiCredits } from "@/lib/ai-credits.server";

export const aiCodeAssistant = createServerFn({ method: "POST" })
  .validator((data: unknown) => AISchema.parse(data))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const prompt = AI_ACTIONS[data.action] || AI_ACTIONS.explain;
    const systemPrompt = `You are an expert programming mentor. Your job is to help developers understand and improve their code. CRITICAL: Do NOT use any emojis under any circumstances.`;

    let userPrompt = `${prompt}\n\nLanguage: ${data.language || "unknown"}\n\nCode:\n\`\`\`\n${data.code}\n\`\`\``;

    if (data.targetLanguage) {
      userPrompt += `\n\nConvert to: ${data.targetLanguage}`;
    }
    if (data.context) {
      userPrompt += `\n\nAdditional context: ${data.context}`;
    }

    if (["fix", "optimize", "convert", "comment"].includes(data.action)) {
      userPrompt += `\n\nIMPORTANT: Return ONLY the ${data.action === "convert" ? "converted" : data.action === "comment" ? "commented" : "resulting"} code wrapped in a code block. No explanations before or after.`;
    }

    const requestId = `pg_${data.action}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const CREDIT_COST = 5;
    const reservation = await reserveAiCredits({
      userId: context.userId,
      amount: CREDIT_COST,
      requestId,
      feature: `playground_${data.action}`,
    });
    if (!reservation.ok) {
      throw new Error(reservation.error || "Insufficient AI credits.");
    }

    try {
      const res = await callUserAiChat(
        {
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          max_tokens: 4096,
        },
        "fast",
      );

      if (!res.ok) {
        const text = await res.text().catch(() => "Unknown");
        throw new Error(`AI provider error (${res.status}): ${text}`);
      }

      const json = await res.json();
      const content = json.choices?.[0]?.message?.content || "";
      await settleAiCredits({
        userId: context.userId,
        requestId,
        reservedAmount: CREDIT_COST,
        feature: `playground_${data.action}`,
      });
      return { content };
    } catch (err: any) {
      await releaseAiCredits({
        userId: context.userId,
        requestId,
        amount: CREDIT_COST,
        feature: `playground_${data.action}`,
        reason: err?.message || "playground_ai_failed",
      });
      throw err;
    }
  });
