import { z, type ZodType } from "zod";

interface GroqMessage {
  role: "system" | "user";
  content: string;
}

export async function callGroqJson<T>(
  systemPrompt: string,
  userPrompt: string,
  schema: ZodType<T>,
  fallback: T
): Promise<T> {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) return fallback;

  try {
    const model =
      process.env.GROQ_MODEL?.trim() || "llama-3.3-70b-versatile";
    const messages: GroqMessage[] = [
      {
        role: "system",
        content:
          `${systemPrompt}\n\nReturn only a valid JSON object matching this shape: ` +
          `${JSON.stringify(schemaDescription(schema))}.`,
      },
      { role: "user", content: userPrompt },
    ];

    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.2,
          response_format: { type: "json_object" },
        }),
        signal: AbortSignal.timeout(20_000),
      }
    );

    if (!response.ok) {
      const detail = await response.text();
      console.error(
        `[Groq] Request failed (${response.status}): ${detail.slice(0, 500)}`
      );
      return fallback;
    }

    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = payload.choices?.[0]?.message?.content?.trim();
    if (!content) return fallback;

    const parsed = JSON.parse(content) as unknown;
    const validated = schema.safeParse(parsed);
    return validated.success ? validated.data : fallback;
  } catch (error) {
    console.error(
      "[Groq] Chat completion failed; using structured fallback.",
      error
    );
    return fallback;
  }
}

function schemaDescription(schema: ZodType<unknown>): unknown {
  try {
    return z.toJSONSchema(schema);
  } catch {
    // A textual prompt fallback is used below.
  }
  return {
    type: "object",
    description: "Use valid JSON. Include every requested field.",
  };
}
