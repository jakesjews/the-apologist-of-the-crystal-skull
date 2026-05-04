export type DictationStatus = "idle" | "listening" | "error";
export type BrowserDictation = ReturnType<typeof createBrowserDictation>;

type SpeechRecognitionWindow = Window &
  typeof globalThis & {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

type SpeechRecognitionResultAlternative = {
  transcript: string;
};

type SpeechRecognitionResultItem = {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: SpeechRecognitionResultAlternative | undefined;
};

type SpeechRecognitionResultList = {
  readonly length: number;
  [index: number]: SpeechRecognitionResultItem | undefined;
};

type SpeechRecognitionResultEvent = Event & {
  resultIndex: number;
  results: SpeechRecognitionResultList;
};

type SpeechRecognitionErrorEvent = Event & {
  error?: string;
};

type BrowserSpeechRecognition = EventTarget & {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  abort: () => void;
  start: () => void;
  stop: () => void;
};

const ERROR_MESSAGES: Record<string, string> = {
  "audio-capture": "Microphone unavailable.",
  "not-allowed": "Microphone permission was blocked.",
  "no-speech": "No speech was detected.",
  aborted: "Dictation stopped.",
  network: "Dictation service unavailable.",
};

function speechRecognitionCtor() {
  if (typeof window === "undefined") return null;
  const speechWindow = window as SpeechRecognitionWindow;
  return (
    speechWindow.SpeechRecognition ??
    speechWindow.webkitSpeechRecognition ??
    null
  );
}

export function browserDictationSupported() {
  return speechRecognitionCtor() !== null;
}

function appendTranscript(base: string, addition: string) {
  const cleanAddition = addition.replace(/\s+/g, " ").trim();
  if (!cleanAddition) return base;

  const cleanBase = base.replace(/\s+$/g, "");
  return cleanBase ? `${cleanBase} ${cleanAddition}` : cleanAddition;
}

function recognitionErrorMessage(error: string | undefined) {
  if (!error) return "Dictation failed.";
  return ERROR_MESSAGES[error] ?? `Dictation failed: ${error}.`;
}

export function createBrowserDictation({
  currentText,
  onError,
  onStatus,
  onText,
}: {
  currentText: () => string;
  onError: (message: string | null) => void;
  onStatus: (status: DictationStatus) => void;
  onText: (text: string) => void;
}) {
  let recognition: BrowserSpeechRecognition | null = null;
  let baseText = "";
  let finalTranscript = "";

  function stop({ abort = false }: { abort?: boolean } = {}) {
    const active = recognition;
    if (!active) return;

    recognition = null;
    try {
      if (abort) {
        active.abort();
      } else {
        active.stop();
      }
    } catch {
      // The browser may already have ended the session between the click and
      // this stop call.
    }
    onStatus("idle");
  }

  function start() {
    const Ctor = speechRecognitionCtor();
    if (!Ctor) {
      onError("Dictation is not supported in this browser.");
      onStatus("error");
      return false;
    }

    stop({ abort: true });
    const active = new Ctor();
    recognition = active;
    baseText = currentText();
    finalTranscript = "";

    active.continuous = true;
    active.interimResults = true;
    active.lang = navigator.language || "en-US";
    active.onresult = (event) => {
      let finalChunk = "";
      let interimChunk = "";

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const transcript = result?.[0]?.transcript ?? "";
        if (!transcript) continue;
        if (result?.isFinal) {
          finalChunk = appendTranscript(finalChunk, transcript);
        } else {
          interimChunk = appendTranscript(interimChunk, transcript);
        }
      }

      if (finalChunk) {
        finalTranscript = appendTranscript(finalTranscript, finalChunk);
      }

      onText(
        appendTranscript(
          baseText,
          appendTranscript(finalTranscript, interimChunk),
        ),
      );
    };
    active.onerror = (event) => {
      if (recognition !== active) return;
      recognition = null;
      onError(recognitionErrorMessage(event.error));
      onStatus("error");
    };
    active.onend = () => {
      if (recognition !== active) return;
      recognition = null;
      onStatus("idle");
    };

    try {
      onError(null);
      onStatus("listening");
      active.start();
      return true;
    } catch {
      if (recognition === active) recognition = null;
      onError("Dictation could not start.");
      onStatus("error");
      return false;
    }
  }

  function listening() {
    return recognition !== null;
  }

  return { listening, start, stop };
}
