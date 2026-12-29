export type Board = number[][];
export type Move = [number, number];
export const pure = (t: number[]) => t.every((c) => c === t[0]);
export const full = (t: number[]) => t.length === 4 && pure(t);
export const won = (b: Board) => b.every((t) => !t.length || full(t));
export function legal(b: Board, [a, d]: Move) {
  const s = b[a],
    t = b[d];
  return (
    a !== d &&
    !!s?.length &&
    t?.length < 4 &&
    (!t.length || t.at(-1) === s.at(-1))
  );
}
export function move(b: Board, m: Move) {
  if (!legal(b, m)) return b;
  const [a, d] = m,
    r = b.slice();
  r[a] = b[a].slice(0, -1);
  r[d] = [...b[d], b[a].at(-1)!];
  return r;
}
export function undo(b: Board, [a, d]: Move) {
  const r = b.slice();
  r[d] = b[d].slice(0, -1);
  r[a] = [...b[a], b[d].at(-1)!];
  return r;
}
