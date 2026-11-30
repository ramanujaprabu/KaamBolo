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

export function loadLLMConfig(): LLMConfig | null {
  const apiKey = process.env.LLM_API_KEY?.trim();
  if (!apiKey) return null;
  return {
    provider: process.env.LLM_PROVIDER?.trim() || "anthropic",
    apiKey,
    model: process.env.LLM_MODEL?.trim() || "claude-sonnet-5",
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

export function createLLMClient(): LLMClient | null {
  const config = loadLLMConfig();
  if (!config) return null;
  if (config.provider === "anthropic") return new AnthropicClient(config);
  console.warn(`Unknown LLM_PROVIDER "${config.provider}", falling back to offline mode.`);
  return null;
}
