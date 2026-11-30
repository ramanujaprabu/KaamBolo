// Swappable speech-to-text interface. The only implementation shipped here
// uses the browser's Web Speech API, but anything satisfying this interface
// (a cloud STT API, a wrapped native SDK, etc.) could be dropped in --
// RecordScreen only talks to `SpeechProvider`, never to `SpeechRecognition`
// directly.
export interface SpeechProvider {
  readonly isSupported: boolean;
  start(language: string, onResult: (text: string, isFinal: boolean) => void, onEnd: (reason: "done" | "no-speech" | "error") => void): void;
  stop(): void;
}

// Minimal ambient typing for the non-standard Web Speech API (not in TS DOM
// lib). Kept local rather than pulling in a @types package.
type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: any) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: any) => void) | null;
  onnomatch: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function getRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  const w = window as any;
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export class WebSpeechProvider implements SpeechProvider {
  private recognition: SpeechRecognitionLike | null = null;
  readonly isSupported: boolean;

  constructor() {
    this.isSupported = getRecognitionCtor() !== null;
  }

  start(
    language: string,
    onResult: (text: string, isFinal: boolean) => void,
    onEnd: (reason: "done" | "no-speech" | "error") => void
  ): void {
    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      onEnd("error");
      return;
    }
    const recognition = new Ctor();
    recognition.lang = language;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    let finalTranscript = "";
    let gotAnyResult = false;

    recognition.onresult = (event: any) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const text = result[0].transcript;
        if (result.isFinal) {
          finalTranscript += text;
          gotAnyResult = true;
        } else {
          interim += text;
        }
      }
      onResult(finalTranscript + interim, false);
    };

    recognition.onerror = (event: any) => {
      if (event?.error === "no-speech") {
        onEnd("no-speech");
      } else {
        onEnd("error");
      }
    };

    recognition.onnomatch = () => onEnd("no-speech");

    recognition.onend = () => {
      if (gotAnyResult && finalTranscript.trim()) {
        onResult(finalTranscript.trim(), true);
        onEnd("done");
      } else if (gotAnyResult) {
        onEnd("done");
      } else {
        onEnd("no-speech");
      }
    };

    this.recognition = recognition;
    try {
      recognition.start();
    } catch {
      onEnd("error");
    }
  }

  stop(): void {
    this.recognition?.stop();
  }
}
