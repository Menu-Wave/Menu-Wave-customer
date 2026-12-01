let context: AudioContext | undefined;

export function playTone(enabled: boolean, success = false) {
  if (!enabled || !window.AudioContext) return;
  try {
    context ??= new AudioContext();
    void context.resume().catch(() => {});
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const at = context.currentTime;
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(success ? 523 : 360, at);
    oscillator.frequency.exponentialRampToValueAtTime(success ? 784 : 440, at + 0.13);
    gain.gain.setValueAtTime(0.12, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.2);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(at);
    oscillator.stop(at + 0.2);
  } catch {
    // Audio is optional when a device blocks Web Audio.
  }
}
