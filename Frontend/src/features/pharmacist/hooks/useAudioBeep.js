import { useCallback, useEffect, useRef } from "react";

export default function useAudioBeep() {
  const audioContextRef = useRef(null);

  const getAudioContext = useCallback(() => {
    let audioContext = audioContextRef.current;
    if (audioContext) {
      return audioContext;
    }

    // Support older browsers so notification sound works more reliably on hospital devices.
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) {
      throw new Error("Web Audio API not supported");
    }

    audioContext = new Ctor();
    audioContextRef.current = audioContext;
    return audioContext;
  }, []);

  const ensureResumed = useCallback(async () => {
    const audioContext = getAudioContext();
    if (
      audioContext.state === "suspended" &&
      typeof audioContext.resume === "function"
    ) {
      await audioContext.resume();
    }
    return audioContext;
  }, [getAudioContext]);

  const playBeep = useCallback(
    async ({ frequency = 880, duration = 0.08, gain = 0.02 } = {}) => {
      const audioContext = await ensureResumed();

      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
      gainNode.gain.setValueAtTime(gain, audioContext.currentTime);

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.start();
      oscillator.stop(audioContext.currentTime + duration);
    },
    [ensureResumed]
  );

  useEffect(() => {
    const unlock = () => {
      ensureResumed().catch(() => {});
    };

    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("click", unlock, { once: true });

    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("click", unlock);
    };
  }, [ensureResumed]);

  return { playBeep };
}
