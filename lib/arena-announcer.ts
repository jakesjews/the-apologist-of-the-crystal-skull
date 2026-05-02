export type RoundLoser = "player" | "jared";
export type ArenaAnnouncer = ReturnType<typeof createArenaAnnouncer>;

type WebAudioWindow = Window &
  typeof globalThis & {
    webkitAudioContext?: typeof AudioContext;
  };

const ANNOUNCER_LINES: Record<RoundLoser, readonly string[]> = {
  player: [
    "You lose.",
    "Argument lost.",
    "Jared wins.",
    "Critical failure.",
  ],
  jared: [
    "Jared humiliated.",
    "Argument won.",
    "Jared denied.",
    "Critical hit.",
  ],
};

const LOW_VOICE_HINTS = [
  "aaron",
  "alex",
  "bruce",
  "daniel",
  "david",
  "fred",
  "google uk english male",
  "google us english",
  "mark",
  "ralph",
  "thomas",
];

const HIGH_VOICE_HINTS = [
  "allison",
  "ava",
  "female",
  "karen",
  "moira",
  "samantha",
  "susan",
  "tessa",
  "victoria",
  "zira",
];

function randomLine(loser: RoundLoser) {
  const lines = ANNOUNCER_LINES[loser];
  return lines[Math.floor(Math.random() * lines.length)];
}

function voiceScore(voice: SpeechSynthesisVoice) {
  const haystack = `${voice.name} ${voice.lang}`.toLowerCase();
  let score = voice.lang.toLowerCase().startsWith("en") ? 40 : 0;
  if (voice.localService) score += 4;
  for (const hint of LOW_VOICE_HINTS) {
    if (haystack.includes(hint)) score += 18;
  }
  for (const hint of HIGH_VOICE_HINTS) {
    if (haystack.includes(hint)) score -= 20;
  }
  if (haystack.includes("male")) score += 20;
  if (haystack.includes("premium")) score += 3;
  return score;
}

function announcerVoice() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return null;
  }

  return (
    window.speechSynthesis
      .getVoices()
      .filter((voice) => voice.lang.toLowerCase().startsWith("en"))
      .toSorted((a, b) => voiceScore(b) - voiceScore(a))[0] ?? null
  );
}

function audioContextCtor() {
  if (typeof window === "undefined") return null;
  const audioWindow = window as WebAudioWindow;
  return audioWindow.AudioContext ?? audioWindow.webkitAudioContext ?? null;
}

function scheduleOscillator({
  context,
  destination,
  type,
  start,
  duration,
  from,
  to,
  peak,
}: {
  context: AudioContext;
  destination: AudioNode;
  type: OscillatorType;
  start: number;
  duration: number;
  from: number;
  to: number;
  peak: number;
}) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const attackEnd = start + Math.min(0.035, duration * 0.25);
  const end = start + duration;

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(from, start);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, to), end);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, attackEnd);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);

  oscillator.connect(gain).connect(destination);
  oscillator.start(start);
  oscillator.stop(end + 0.03);
}

function scheduleNoiseBurst({
  context,
  destination,
  start,
  duration,
  peak,
}: {
  context: AudioContext;
  destination: AudioNode;
  start: number;
  duration: number;
  peak: number;
}) {
  const frameCount = Math.max(1, Math.floor(context.sampleRate * duration));
  const buffer = context.createBuffer(1, frameCount, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frameCount; i += 1) {
    const falloff = 1 - i / frameCount;
    data[i] = (Math.random() * 2 - 1) * falloff;
  }

  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  const end = start + duration;

  source.buffer = buffer;
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(850, start);
  filter.Q.setValueAtTime(0.9, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);

  source.connect(filter).connect(gain).connect(destination);
  source.start(start);
  source.stop(end);
}

function playArenaStinger(context: AudioContext, loser: RoundLoser) {
  const start = context.currentTime + 0.015;
  const compressor = context.createDynamicsCompressor();
  const master = context.createGain();

  compressor.threshold.setValueAtTime(-26, start);
  compressor.knee.setValueAtTime(20, start);
  compressor.ratio.setValueAtTime(7, start);
  compressor.attack.setValueAtTime(0.004, start);
  compressor.release.setValueAtTime(0.22, start);
  master.gain.setValueAtTime(loser === "player" ? 0.55 : 0.48, start);
  master.connect(compressor).connect(context.destination);

  scheduleOscillator({
    context,
    destination: master,
    type: "sine",
    start,
    duration: loser === "player" ? 0.82 : 0.62,
    from: loser === "player" ? 92 : 58,
    to: loser === "player" ? 34 : 96,
    peak: 0.75,
  });
  scheduleOscillator({
    context,
    destination: master,
    type: "sawtooth",
    start: start + 0.02,
    duration: 0.22,
    from: loser === "player" ? 138 : 196,
    to: loser === "player" ? 64 : 392,
    peak: loser === "player" ? 0.2 : 0.16,
  });
  scheduleNoiseBurst({
    context,
    destination: master,
    start: start + 0.01,
    duration: 0.18,
    peak: loser === "player" ? 0.18 : 0.13,
  });

  window.setTimeout(() => {
    master.disconnect();
    compressor.disconnect();
  }, 1400);
}

function speakArenaLine(loser: RoundLoser, onSpeak: () => void) {
  if (
    typeof window === "undefined" ||
    !("speechSynthesis" in window) ||
    !("SpeechSynthesisUtterance" in window)
  ) {
    return null;
  }

  const synth = window.speechSynthesis;
  const voice = announcerVoice();
  const utterance = new window.SpeechSynthesisUtterance(randomLine(loser));

  if (voice) {
    utterance.voice = voice;
    utterance.lang = voice.lang;
  } else {
    utterance.lang = "en-US";
  }
  utterance.pitch = loser === "player" ? 0.42 : 0.36;
  utterance.rate = loser === "player" ? 0.76 : 0.72;
  utterance.volume = 1;

  synth.cancel();
  return window.setTimeout(() => {
    onSpeak();
    synth.speak(utterance);
  }, 120);
}

export function createArenaAnnouncer() {
  let context: AudioContext | null = null;
  let speechTimer: number | null = null;

  function clearSpeechTimer() {
    if (typeof window === "undefined" || speechTimer === null) return;
    window.clearTimeout(speechTimer);
    speechTimer = null;
  }

  function prime() {
    const Ctor = audioContextCtor();
    if (!Ctor) return null;

    context = context && context.state !== "closed" ? context : new Ctor();
    if (context.state === "suspended") void context.resume();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
    }
    return context;
  }

  function play(loser: RoundLoser) {
    clearSpeechTimer();
    const primedContext = prime();
    if (primedContext) playArenaStinger(primedContext, loser);
    const timer = speakArenaLine(loser, () => {
      if (speechTimer === timer) speechTimer = null;
    });
    speechTimer = timer;
  }

  function stop() {
    clearSpeechTimer();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (context && context.state !== "closed") void context.close();
    context = null;
  }

  return { play, prime, stop };
}
