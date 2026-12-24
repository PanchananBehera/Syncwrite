import { Router, Response } from "express";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { requireAuth, AuthRequest } from "../middleware/auth";
import { logEvent } from "../lib/audit";

const router = Router();
router.use(requireAuth);

const DEFAULT_MODEL = "gemini-2.5-flash";
const FALLBACK_MODELS = ["gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.0-flash-lite"];

const PROMPTS: Record<string, (text: string) => string> = {
  SUMMARIZE: (text) => `Summarize the following text concisely in bullet points:\n\n${text}`,
  REWRITE: (text) => `Rewrite the following text to sound more professional and clear, keeping the original meaning:\n\n${text}`,
  GRAMMAR: (text) => `Fix all grammar and spelling errors in the following text. Return ONLY the corrected text, no explanations:\n\n${text}`,
};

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
  const candidateModels = [
    configuredModel,
    ...FALLBACK_MODELS.filter((m) => m !== configuredModel),
  ];

  const genAI = new GoogleGenerativeAI(apiKey);
  const prompt = buildPrompt(text.trim());
  let lastError: any = null;
  let lastModel = configuredModel;

  for (const modelName of candidateModels) {
    lastModel = modelName;
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await model.generateContent(prompt);
      const aiText = result.response.text();

      await logEvent(userId, `AI_${action}`, null, req.ip);
      return res.json({ text: aiText });
    } catch (error: any) {
      lastError = error;
      const status = error?.status || error?.response?.status;
      if (status === 404) {
        console.warn(`Gemini model "${modelName}" returned 404, trying fallback...`);
        continue;
      }
      break;
    }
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
  return res.status(500).json({ error: "AI generation failed. Please try again." });
});

export default router;
