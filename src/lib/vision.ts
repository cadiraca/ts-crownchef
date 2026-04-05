/**
 * Vision utility module for CrownChef
 * Uses Ollama Gemma4 E2B for image analysis (kitchen inventory & receipt OCR)
 */

const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434";
const OLLAMA_MODEL = "gemma4:e2b";
const TIMEOUT_MS = 120_000; // 2 minutes — receipts can take longer

export interface OllamaResponse {
  model: string;
  created_at: string;
  message: {
    role: string;
    content: string;
  };
  done: boolean;
  total_duration?: number;
}

/**
 * Send an image to Ollama Gemma4 E2B for analysis.
 * @param prompt - The instruction prompt
 * @param imageBase64 - Base64-encoded image (no data: prefix)
 * @returns The model's text response
 */
export async function analyzeImage(
  prompt: string,
  imageBase64: string
): Promise<string> {
  const url = `${OLLAMA_URL}/api/chat`;

  const body = {
    model: OLLAMA_MODEL,
    messages: [
      {
        role: "user",
        content: prompt,
        images: [imageBase64],
      },
    ],
    stream: false,
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Ollama respondió con error ${response.status}: ${errorText}`
      );
    }

    const data = (await response.json()) as OllamaResponse;
    return data.message.content;
  } catch (error: unknown) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error(
        `⏱️ Tiempo de espera agotado (${TIMEOUT_MS / 1000}s) al analizar la imagen con Ollama`
      );
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Parse a JSON response from the vision model.
 * Handles raw JSON and markdown code blocks (```json ... ```)
 */
export function parseJsonResponse<T>(text: string): T {
  // First try raw JSON parse
  const trimmed = text.trim();

  // Try direct parse
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    // Continue to try extracting from markdown
  }

  // Try extracting from markdown code blocks
  const codeBlockMatch = trimmed.match(/```(?:json)?\s*\n?([\s\S]*?)\n?\s*```/);
  if (codeBlockMatch) {
    try {
      return JSON.parse(codeBlockMatch[1].trim()) as T;
    } catch {
      // Continue to try other patterns
    }
  }

  // Try finding JSON array or object in the text
  const jsonMatch = trimmed.match(/(\[[\s\S]*\]|\{[\s\S]*\})/);
  if (jsonMatch) {
    try {
      return JSON.parse(jsonMatch[1]) as T;
    } catch {
      // Fall through
    }
  }

  throw new Error(
    `No se pudo parsear la respuesta JSON del modelo. Respuesta raw:\n${trimmed}`
  );
}

/**
 * Strip the data:image/xxx;base64, prefix if present
 */
export function stripBase64Prefix(base64: string): string {
  const match = base64.match(/^data:image\/[^;]+;base64,(.+)$/);
  return match ? match[1] : base64;
}
