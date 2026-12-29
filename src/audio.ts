let ctx: AudioContext | undefined;
export function tone(kind: "pick" | "drop" | "no" | "win" | "full") {
  try {
    const a = (ctx ??= new AudioContext());
    if (a.state === "suspended") void a.resume();
    const f = { pick: 650, drop: 490, no: 145, win: 990, full: 830 }[kind];
    for (const partial of [1, 2.01, 3.8]) {
      const o = a.createOscillator(),
        g = a.createGain(),
        t = a.currentTime,
        d = kind === "win" ? 0.95 : kind === "full" ? 0.52 : 0.16;
      o.frequency.setValueAtTime(f * partial, t);
      o.frequency.exponentialRampToValueAtTime(
        f * partial * (kind === "pick" ? 1.44 : kind === "no" ? 0.48 : 0.98),
        t + 0.09,
      );
      g.gain.setValueAtTime(0.055 / partial, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(a.destination);
      o.start();
      o.stop(t + d);
    }
  } catch {
    /* Audio unavailable */
  }
}
