import { GoogleGenAI } from "@google/genai";
import {
  applyApiSecurityHeaders,
  requireAdminRequest,
  safeJsonParseBody,
  sendMaskedError
} from "../_security.js";

const FIREBASE_API_KEY = process.env.VITE_FIREBASE_API_KEY || "AIzaSyBpRxsFugEu8RwO1PV7AkOPq_xfz8qgc9U";

export default async function handler(req, res) {
  applyApiSecurityHeaders(req, res, "POST, OPTIONS");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return sendMaskedError(res, 405, "Request method not allowed.");
  }

  try {
    const body = safeJsonParseBody(req.body);
    if (!body) {
      return sendMaskedError(res, 400, "Invalid request format.");
    }

    const admin = await requireAdminRequest(req, body, FIREBASE_API_KEY);
    if (!admin.authorized) {
      return sendMaskedError(res, 401, "Administrator sign-in is required.");
    }

    const caption = typeof body.caption === "string" ? body.caption.trim().slice(0, 5000) : "";
    const platform = typeof body.platform === "string" ? body.platform.trim().slice(0, 50) : "facebook";
    const category = typeof body.category === "string" ? body.category.trim().slice(0, 80) : "General Growth";

    if (!caption) {
      return sendMaskedError(res, 400, "Please provide a post caption.");
    }

    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      const mockMarkdown = `# Generated Content: ${category || "Leadership Mindset"}\n\nThis article was prepared using an automated editorial template.\n\n## Content Analysis\n* **Platform Origin**: ${platform.toUpperCase()}\n* **Summary**: *"${caption.slice(0, 100)}..."*\n\n## Core Principles\n1. **Purpose-Driven Execution**: Move from motivation to functional daily systems.\n2. **Clarity of Vision**: Define high-value priorities early and stick to them.\n\n*Join the Right Minds Africa Hub to keep growing!*`;
      return res.status(200).json({ article: mockMarkdown });
    }

    const ai = new GoogleGenAI({ apiKey: key });
    const systemPrompt = `You are the lead editor and content marketer for Right Minds Africa (RMA) Hub and Corper Impact Initiative (CII). 
Your task is to expand raw social media posts (from Facebook or Instagram) into beautiful, high-quality, professional blog articles.
Rules:
1. Always output the article in clear, well-structured Markdown format.
2. Provide an enticing article title as an H1 heading.
3. Structure keys sections with H2 or H3 subheadings.
4. Elaborate thoroughly on the concepts, using professional, inspiring, and clear tone suited for African youth, graduates, and professionals.
5. Keep sections: "Introduction", "The Core Principle", "Actionable Takeaways", and "Accountability Check".
6. Extract 3-5 relevant SEO keywords or tags and present them at the very end as a paragraph formatted like "Keywords: leadership, growth".`;

    const modelInput = `Please translate and write a professional blog article for a post on platform: '${platform}' under category: '${category}'.
Caption details:
"${caption}"`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: modelInput,
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.7
      }
    });

    return res.status(200).json({
      article: response.text || "Unable to draft article right now. Please try again."
    });
  } catch (error) {
    return sendMaskedError(res, 500, "Unable to generate article right now. Please try again.", "GenerateArticle", error);
  }
}
