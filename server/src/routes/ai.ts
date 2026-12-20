import { Router, Response } from "express";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { requireAuth, AuthRequest } from "../middleware/auth";
import { logEvent } from "../lib/audit";

const router = Router();
router.use(requireAuth);

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");
const model = genAI.getGenerativeModel({ model: "gemini-3.5-flash-lite" });

const PROMPTS: Record<string, (text: string) => string> = {
  SUMMARIZE: (text) => `Summarize the following text concisely in bullet points:\n\n${text}`,
  REWRITE: (text) => `Rewrite the following text to sound more professional and clear, keeping the original meaning:\n\n${text}`,
  GRAMMAR: (text) => `Fix all grammar and spelling errors in the following text. Return ONLY the corrected text, no explanations:\n\n${text}`,
};

router.post("/generate", async (req: AuthRequest, res: Response) => {
  const { action, text } = req.body;
  const userId = req.user!.userId;

  if (!text || typeof text !== "string") {
    return res.status(400).json({ error: "No text provided" });
  }
  const buildPrompt = PROMPTS[action];
  if (!buildPrompt) {
    return res.status(400).json({ error: "Invalid action" });
  }

  try {
    const result = await model.generateContent(buildPrompt(text));
    const aiText = result.response.text();

    await logEvent(userId, `AI_${action}`, null, req.ip);
    return res.json({ text: aiText });
  } catch (error) {
    console.error("Gemini Error:", error);
    return res.status(500).json({ error: "AI generation failed" });
  }
});

export default router;
