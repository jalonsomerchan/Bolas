import {
  type Board,
  type Move,
  legal,
  move,
  pure,
  full,
  won,
} from "./engine.ts";
// Only one uninterrupted bottom run per colour can stay in place.
export function bound(b: Board) {
  const keep: number[] = [];
  let total = 0;
  for (const t of b)
    if (t.length) {
      total += t.length;
      let n = 1;
      while (t[n] === t[0]) n++;
      keep[t[0]] = Math.max(keep[t[0]] || 0, n);
    }
  return total - keep.reduce((a, x) => a + x, 0);
}
export function solve(board: Board, budget = 1500, optimal = false) {
  const seen = new Set<string>(),
    path: Move[] = [];
  let nodes = 0,
    choices = 0;
  function visit(b: Board): boolean {
    if (won(b)) return true;
    if (++nodes > budget || path.length > 150) return false;
    const key = b
      .map((t) => t.join("."))
      .sort()
      .join("/");
    if (seen.has(key)) return false;
    seen.add(key);
    const options: { m: Move; s: number; next: Board }[] = [];
    const h = bound(b);
    for (let i = 0; i < b.length; i++) {
      const t = b[i];
      if (!t.length || full(t)) continue;
      let empty = false;
      for (let j = 0; j < b.length; j++) {
        const m: Move = [i, j],
          d = b[j];
        if (!legal(b, m)) continue;
        if (!d.length) {
          if (empty || pure(t)) continue;
          empty = true;
        }
        const next = move(b, m),
          delta = h - bound(next);
        if (optimal && delta !== 1) continue;
        options.push({
          m,
          next,
          s:
            delta * 20 +
            (pure(d) && d.length ? 8 : 0) +
            (pure(next[i]) ? 4 : 0) +
            d.length,
        });
      }
    }
    options.sort((a, b) => b.s - a.s);
    const forks = Number(options.length > 1);
    for (const o of options) {
      if (nodes >= budget) break;
      path.push(o.m);
      if (visit(o.next)) {
        choices += forks;
        return true;
      }
      path.pop();
    }
    return false;
  }
  return visit(board) ? { path, nodes, choices } : null;
}
