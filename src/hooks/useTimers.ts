import { useCallback, useEffect, useRef, useState } from "react";

export interface KitchenTimer {
  /** One timer per step and time phrase: tapping it again doesn't stack a second. */
  id: string;
  step: number;
  /** The time as the step wrote it, e.g. "10–12 minutes". */
  label: string;
  endsAt: number;
}

/** Ring again while a finished timer is left showing, up to this many times. */
const MAX_RINGS = 4;
const RING_EVERY_MS = 20_000;

/**
 * Kitchen timers that outlive the slide they were started on. Several can run
 * at once; a finished one beeps and buzzes until it's dismissed.
 */
export function useTimers() {
  const [timers, setTimers] = useState<KitchenTimer[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const rings = useRef(new Map<string, { count: number; at: number }>());
  const audio = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (timers.length === 0) return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [timers.length]);

  useEffect(() => {
    for (const t of timers) {
      if (t.endsAt > now) continue;
      const last = rings.current.get(t.id);
      if (last && (last.count >= MAX_RINGS || now - last.at < RING_EVERY_MS)) continue;
      rings.current.set(t.id, { count: (last?.count ?? 0) + 1, at: now });
      ring(audio.current);
    }
  }, [now, timers]);

  const start = useCallback((step: number, label: string, seconds: number) => {
    // Made inside the tap, so the browser lets it make sound later.
    audio.current ??= makeAudio();
    void audio.current?.resume();
    const id = `${step}:${label}`;
    const at = Date.now();
    rings.current.delete(id);
    setNow(at);
    setTimers((prev) => {
      const running = prev.find((t) => t.id === id && t.endsAt > at);
      if (running) return prev;
      return [...prev.filter((t) => t.id !== id), { id, step, label, endsAt: at + seconds * 1000 }];
    });
  }, []);

  const addMinute = useCallback((id: string) => {
    rings.current.delete(id);
    setTimers((prev) =>
      prev.map((t) => (t.id === id ? { ...t, endsAt: Math.max(t.endsAt, Date.now()) + 60_000 } : t)),
    );
  }, []);

  const dismiss = useCallback((id: string) => {
    rings.current.delete(id);
    setTimers((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const secondsLeft = useCallback((t: KitchenTimer) => Math.max(0, (t.endsAt - now) / 1000), [now]);

  return { timers, start, addMinute, dismiss, secondsLeft };
}

export type Timers = ReturnType<typeof useTimers>;

function makeAudio(): AudioContext | null {
  const Ctx =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  return Ctx ? new Ctx() : null;
}

/** Three short beeps and a buzz on phones that can. */
function ring(ctx: AudioContext | null) {
  navigator.vibrate?.([300, 150, 300, 150, 300]);
  if (!ctx) return;
  for (let i = 0; i < 3; i++) {
    const at = ctx.currentTime + i * 0.35;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.25, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.22);
    osc.connect(gain).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + 0.25);
  }
}
