import { Router, Response } from "express";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { requireAuth, AuthRequest } from "../middleware/auth";
import { logEvent } from "../lib/audit";

const router = Router();
router.use(requireAuth);

const DEFAULT_MODEL = "gemini-2.5-flash";
let cachedWorkingModel: string | null = null;

async function discoverAvailableModels(apiKey: string): Promise<string[]> {
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`
    );
    if (!res.ok) return [];
    const data = (await res.json()) as {
      models?: Array<{ name?: string; supportedGenerationMethods?: string[] }>;
    };
    const usable = (data.models || [])
      .filter(
        (m) =>
          typeof m.name === "string" &&
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes("generateContent")
      )
      .map((m) => (m.name as string).replace(/^models\//, ""))
      .filter(
        (name) =>
          !/tts|image|audio|live|embedding|robotics|computer-use/i.test(name)
      );

    // Prefer fastest models first: flash-lite -> stable flash -> other flash -> remaining
    const score = (name: string) => {
      const lower = name.toLowerCase();
      const isPreview = /preview|exp/.test(lower) ? 1 : 0;
      if (lower.includes("flash-lite")) return 0 + isPreview;
      if (lower.includes("flash")) return 2 + isPreview;
      return 4 + isPreview;
    };
    return [...usable].sort((a, b) => score(a) - score(b));
  } catch (err) {
    console.warn("Failed to list Gemini models:", err);
    return [];
  }
}

const PROMPTS: Record<string, (text: string) => string> = {
  SUMMARIZE: (text) =>
    `Summarize the following text concisely using plain "• " bullet points. Start each bullet with a unique, specific 1-3 word topic heading relevant to that point followed by a colon (for example: "• Overview:", "• Direction:", "• Music:", "• Takeaway:"). Never use generic labels like "Key Point:", markdown asterisks (* or **), hashtags (#), or introductory filler:\n\n${text}`,
  REWRITE: (text) =>
    `Rewrite the following text to sound more professional and clear, keeping the original meaning. Return ONLY the rewritten text with no markdown asterisks (* or **) and no introductory text:\n\n${text}`,
  GRAMMAR: (text) =>
    `Fix all grammar and spelling errors in the following text. Return ONLY the corrected text with no markdown asterisks (* or **) and no explanations:\n\n${text}`,
};

function cleanAiOutput(raw: string): string {
  return raw
    .replace(/^\s*[*•-]\s+/gm, "• ")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/\*/g, "")
    .replace(/^#{1,6}\s+/gm, "")
    .trim();
}

router.post("/generate", async (req: AuthRequest, res: Response) => {
  const { action, text } = req.body;
  const userId = req.user!.userId;

  if (!text || typeof text !== "string" || !text.trim()) {
    return res.status(400).json({ error: "No text provided" });
  }
  const buildPrompt = PROMPTS[action];
  if (!buildPrompt) {
    return res.status(400).json({ error: "Invalid action" });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return res.status(503).json({
      error: "SyncWrite AI is not configured. Missing GEMINI_API_KEY on the server.",
    });
  }

  const configuredModel = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  const initialCandidates = [
    ...(cachedWorkingModel ? [cachedWorkingModel] : []),
    configuredModel,
  ].filter((m, i, arr) => arr.indexOf(m) === i);

  const genAI = new GoogleGenerativeAI(apiKey);
  const prompt = buildPrompt(text.trim());
  let lastError: any = null;
  let lastModel = configuredModel;
  let tried = new Set<string>();

  const tryModels = async (models: string[]): Promise<string | null> => {
    for (const modelName of models) {
      if (tried.has(modelName)) continue;
      tried.add(modelName);
      lastModel = modelName;
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          generationConfig: { maxOutputTokens: 1024, temperature: 0.4 },
        });
        const result = await model.generateContent(prompt);
        cachedWorkingModel = modelName;
        return result.response.text();
      } catch (error: any) {
        lastError = error;
        const status = error?.status || error?.response?.status;
        if (status === 404) {
          console.warn(`Gemini model "${modelName}" returned 404, trying fallback...`);
          continue;
        }
        return null;
      }
    }
    return null;
  };

  let aiText = await tryModels(initialCandidates);
  const firstStatus = lastError?.status || lastError?.response?.status;
  if (aiText === null && firstStatus === 404) {
    const discovered = await discoverAvailableModels(apiKey);
    if (discovered.length > 0) {
      aiText = await tryModels(discovered);
    }
  }

  if (aiText !== null) {
    void logEvent(userId, `AI_${action}`, null, req.ip);
    return res.json({ text: cleanAiOutput(aiText) });
  }

  console.error("Gemini Error:", lastError);
  const status = lastError?.status || lastError?.response?.status;
  if (status === 429) {
    return res.status(429).json({
      error: "AI rate limit reached. Please try again in a moment.",
    });
  }
  if (status === 401 || status === 403) {
    return res.status(502).json({
      error: "Invalid or unauthorized Gemini API key on the server.",
    });
  }
  if (status === 404) {
    return res.status(502).json({
      error: `Configured Gemini model "${lastModel}" was not found.`,
    });
  }
  const detail =
    typeof lastError?.message === "string"
      ? lastError.message.replace(apiKey, "[REDACTED]").slice(0, 200)
      : "";
  return res.status(500).json({
    error: detail
      ? `AI generation failed (${lastModel}): ${detail}`
      : "AI generation failed. Please try again.",
  });
});

export default router;
