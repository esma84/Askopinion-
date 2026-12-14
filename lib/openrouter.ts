import { parseModelJson } from "./json";

const MODELS = ["openrouter/free", "google/gemma-4-26b-a4b-it:free"];

export class ResearchError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

function answerText(content: unknown): string {
  if (typeof content === "string") return content.trim();
  if (!Array.isArray(content)) return "";
  return content
    .map((part) => {
      if (typeof part === "string") return part;
      if (part && typeof part === "object" && typeof (part as { text?: unknown }).text === "string") {
        return (part as { text: string }).text;
      }
      return "";
    })
    .join("")
    .trim();
}

export async function complete(system: string, user: string): Promise<{ text: string; model: string }> {
  const key = process.env.OPENROUTER_API_KEY?.trim();
  if (!key) {
    throw new ResearchError(
      "missing-key",
      "OPENROUTER_API_KEY yok. Ücretsiz anahtarı .env.local dosyasına ekleyin.",
    );
  }

  let lastBody = "";
  const attempts = [
    { model: MODELS[0], maxTokens: 8000 },
    { model: MODELS[1], maxTokens: 2000 },
  ];

  for (const attempt of attempts) {
    try {
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "http://localhost:3000",
          "X-Title": "İdeaResearch",
        },
        body: JSON.stringify({
          model: attempt.model,
          temperature: 0.2,
          max_tokens: attempt.maxTokens,
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
        }),
        signal: AbortSignal.timeout(55000),
      });

      if (!response.ok) {
        lastBody = await response.text();
        continue;
      }

      const payload = (await response.json()) as {
        choices?: { message?: { content?: unknown } }[];
      };
      const text = answerText(payload.choices?.[0]?.message?.content);
      if (text.includes("{") && text.includes("}")) return { text, model: attempt.model };
      lastBody = "empty-content";
    } catch {
      lastBody = "timeout";
    }
  }

  if (/free-models-per-day|daily limit exceeded/i.test(lastBody)) {
    throw new ResearchError(
      "quota",
      "OpenRouter ücretsiz günlük isteği doldu. Yarın yeniden deneyin veya aynı girdinin önbellekteki raporunu açın.",
    );
  }

  throw new ResearchError(
    "model",
    "Ücretsiz model şu an yanıt vermedi. Biraz sonra yeniden deneyin.",
  );
}

export async function completeJson(system: string, user: string): Promise<{ data: unknown; model: string }> {
  const { text, model } = await complete(
    `${system}\nYanıtın yalnızca bir JSON nesnesi olsun. Markdown kullanma.`,
    user,
  );
  try {
    return { data: parseModelJson(text), model };
  } catch {
    throw new ResearchError("model", "Model JSON döndürmedi. Yeniden deneyin.");
  }
}
