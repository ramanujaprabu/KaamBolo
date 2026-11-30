// Provider-agnostic LLM client interface. KaamBolo ships one implementation
// (Anthropic) but swapping providers means writing a new class that
// satisfies this interface -- nothing else in the pipeline changes.
export interface LLMClient {
  readonly providerName: string;
  /**
   * Given a raw transcript, return the LLM's best-effort JSON extraction as
   * a string. The caller (llmExtractor.ts) is responsible for parsing and
   * validating the result against ExtractionResultSchema -- this method
   * does no validation of its own.
   */
  complete(prompt: string): Promise<string>;
}

export interface LLMConfig {
  provider: string;
  apiKey: string;
  model: string;
}

const DEFAULT_MODEL: Record<string, string> = {
  anthropic: "claude-sonnet-5",
  // Both below have a genuinely free tier (no credit card) as of writing --
  // see README "Free LLM options" for signup links. Defaults picked for
  // low latency / low cost on a small JSON-extraction task, not top quality.
  groq: "llama-3.1-8b-instant",
  gemini: "gemini-3.8-flash",
};

export function loadLLMConfig(): LLMConfig | null {
  const apiKey = process.env.LLM_API_KEY?.trim();
  if (!apiKey) return null;
  const provider = process.env.LLM_PROVIDER?.trim() || "groq";
  return {
    provider,
    apiKey,
    model: process.env.LLM_MODEL?.trim() || DEFAULT_MODEL[provider] || "llama-3.1-8b-instant",
  };
}

export class AnthropicClient implements LLMClient {
  readonly providerName = "anthropic";
  private apiKey: string;
  private model: string;

  constructor(config: LLMConfig) {
    this.apiKey = config.apiKey;
    this.model = config.model;
  }

  async complete(prompt: string): Promise<string> {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": this.apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: 1024,
        messages: [{ role: "user", content: prompt }],
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Anthropic API error ${res.status}: ${body}`);
    }
    const json: any = await res.json();
    const text = json?.content?.[0]?.text;
    if (typeof text !== "string") throw new Error("Unexpected Anthropic response shape");
    return text;
  }
}

// Groq: OpenAI-compatible chat completions API, generous free tier, no
// credit card required. Get a key at https://console.groq.com/keys.
export class GroqClient implements LLMClient {
  readonly providerName = "groq";
  private apiKey: string;
  private model: string;

  constructor(config: LLMConfig) {
    this.apiKey = config.apiKey;
    this.model = config.model;
  }

  async complete(prompt: string): Promise<string> {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages: [{ role: "user", content: prompt }],
        temperature: 0,
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Groq API error ${res.status}: ${body}`);
    }
    const json: any = await res.json();
    const text = json?.choices?.[0]?.message?.content;
    if (typeof text !== "string") throw new Error("Unexpected Groq response shape");
    return text;
  }
}

// Google Gemini: free tier via AI Studio, no credit card required.
// Get a key at https://aistudio.google.com/app/apikey.
export class GeminiClient implements LLMClient {
  readonly providerName = "gemini";
  private apiKey: string;
  private model: string;

  constructor(config: LLMConfig) {
    this.apiKey = config.apiKey;
    this.model = config.model;
  }

  async complete(prompt: string): Promise<string> {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${this.apiKey}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0 },
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Gemini API error ${res.status}: ${body}`);
    }
    const json: any = await res.json();
    const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof text !== "string") throw new Error("Unexpected Gemini response shape");
    return text;
  }
}

export function createLLMClient(): LLMClient | null {
  const config = loadLLMConfig();
  if (!config) return null;
  if (config.provider === "anthropic") return new AnthropicClient(config);
  if (config.provider === "groq") return new GroqClient(config);
  if (config.provider === "gemini") return new GeminiClient(config);
  console.warn(`Unknown LLM_PROVIDER "${config.provider}", falling back to offline mode.`);
  return null;
}
