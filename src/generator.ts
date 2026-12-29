import { levels } from "./difficulty.ts";
import { solve } from "./solver.ts";
import type { Board } from "./engine.ts";
function shuffle<T>(a: T[]) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
// Colour-independent fingerprint by iterative refinement of neighbourhoods.
export function fingerprint(b: Board) {
  const rows = b.filter((t) => t.length);
  let ids = Array<number>(16).fill(0);
  for (let k = 0; k < 4; k++) {
    const sig = ids.map((_, c) =>
      rows
        .flatMap((t) =>
          t.flatMap((x, i) =>
            x === c ? [i + ":" + t.map((v) => ids[v]).join(".")] : [],
          ),
        )
        .sort()
        .join("|"),
    );
    const sorted = [...new Set(sig)].sort();
    ids = sig.map((s) => sorted.indexOf(s));
  }
  return rows
    .map((t) => t.map((c) => ids[c]).join("."))
    .sort()
    .join("/");
}
export function generate(level: number, history: string[] = []) {
  const config = levels[level];
  for (;;) {
    const n = shuffle([...config.colors])[0];
    const colors = shuffle(Array.from({ length: n }, (_, i) => i));
    // Unstack solved tubes into two buffers. Two colours donate all four balls last.
    const board: Board = colors.map((c) => [c, c, c, c]);
    board.push([board[2].pop()!], [board[3].pop()!]);
    const donors = colors.slice(2).map((_, i) => i + 2);
    const open = [n, n + 1];
    while (donors.length) {
      const i = shuffle(donors)[0],
        src = board[i];
      const j = shuffle(open).find(
        (j) =>
          board[j].length < 4 &&
          (board[j].length > 1 || board[j][0] !== src[0]),
      );
      if (j === undefined) break;
      board[j].push(src.pop()!);
      if (src.length === 1) {
        open.push(i);
        donors.shift();
      }
    }
    if (donors.length) continue;
    const rest = shuffle([...board.shift()!, ...board.shift()!]);
    for (const t of board) while (t.length < 4) t.push(rest.pop()!);
    // Swap upper balls to vary dependencies, then independently certify the result.
    for (let k = 0; k < (level === 0 ? 6 : 1); k++) {
      const a = board[Math.floor(Math.random() * n)],
        b = board[Math.floor(Math.random() * n)];
      const x = 1 + Math.floor(Math.random() * 3),
        y = 1 + Math.floor(Math.random() * 3);
      if ((x !== 1 || a[0] !== b[y]) && (y !== 1 || b[0] !== a[x]))
        [a[x], b[y]] = [b[y], a[x]];
    }
    shuffle(board);
    board.push([], []);
    const solution = solve(board, 180, true);
    if (
      !solution ||
      solution.choices < config.minChoices ||
      solution.choices > config.maxChoices
    )
      continue;
    const id = fingerprint(board);
    if (history.includes(id)) continue;
    return { board, id, ...solution };
  }
}
