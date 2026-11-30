// Swappable text-to-speech interface, mirroring SpeechProvider. Ships one
// implementation on the browser's SpeechSynthesis API, with a silent no-op
// fallback when unsupported or when no voice exists for the requested
// language -- speaking is always best-effort and must never block the UI.
export interface TTSProvider {
  readonly isSupported: boolean;
  speak(text: string, language: string): void;
  cancel(): void;
}

export class WebSpeechTTSProvider implements TTSProvider {
  readonly isSupported: boolean;

  constructor() {
    this.isSupported = typeof window !== "undefined" && "speechSynthesis" in window;
  }

  speak(text: string, language: string): void {
    if (!this.isSupported || !text.trim()) return;
    try {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = language;
      const voices = window.speechSynthesis.getVoices();
      const match = voices.find((v) => v.lang === language) || voices.find((v) => v.lang.startsWith(language.split("-")[0]));
      if (match) utterance.voice = match;
      // If there's genuinely no matching voice installed, browsers often
      // still speak with a default voice/accent rather than fail -- that's
      // an acceptable degraded experience, so we don't block on `match`.
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    } catch {
      // Speaking is always best-effort; swallow and continue silently.
    }
  }

  cancel(): void {
    if (this.isSupported) window.speechSynthesis.cancel();
  }
}
