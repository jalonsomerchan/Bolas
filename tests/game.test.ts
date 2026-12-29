import { it, expect, vi } from "vitest";
import { legal, move, undo, won, type Board } from "../src/engine";
import { bound, solve } from "../src/solver";
import { fingerprint, generate } from "../src/generator";
import { initial, load, save, record, back, play } from "../src/storage";
import { levels } from "../src/difficulty";

it("solo mueve una bola a un destino válido y permite deshacer sobre otro color", () => {
  const b = [[2, 1], [1], [2, 2, 2, 1], [], [3]];
  expect(legal(b, [0, 1])).toBe(true);
  expect(legal(b, [0, 3])).toBe(true);
  for (const i of [0, 2, 4, 5]) expect(move(b, [0, i])).toBe(b);
  expect(move(b, [3, 1])).toBe(b);
  const next = move(b, [0, 1]);
  expect(next[0]).toEqual([2]);
  expect(next[1]).toEqual([1, 1]);
  expect(undo(next, [0, 1])).toEqual(b);
});
it("exige tubos completos o vacíos", () => {
  expect(won([[], [0, 0, 0, 0]])).toBe(true);
  expect(won([[1, 1, 1], [1]])).toBe(false);
  expect(won([[1, 1, 1, 0]])).toBe(false);
});
it("detecta permutaciones de tubos y colores", () => {
  expect(fingerprint([[1, 2], [2, 1], []])).toBe(
    fingerprint([[4, 5], [], [5, 4]]),
  );
});
levels.forEach((level, i) =>
  it("certifica soluciones óptimas y pistas en " + level.name, () => {
    const ids: string[] = [];
    for (let k = 0; k < 32; k++) {
      const { board, path, id, choices } = generate(i, ids);
      expect(ids).not.toContain(id);
      ids.push(id);
      expect(level.colors).toContain(board.length - 2);
      expect(board.filter((t) => !t.length)).toHaveLength(2);
      expect(choices).toBeGreaterThanOrEqual(level.minChoices);
      expect(choices).toBeLessThanOrEqual(level.maxChoices);
      expect(path.length).toBe(bound(board));
      let b: Board = board;
      for (const m of path) {
        expect(legal(b, m)).toBe(true);
        b = move(b, m);
      }
      expect(won(b)).toBe(true);
      const mid = path.slice(0, 4).reduce(move, board);
      const hint = solve(mid, 1000, true);
      expect(hint).not.toBeNull();
      expect(won(hint!.path.reduce(move, mid))).toBe(true);
    }
  }),
);
it("persiste tablero, reloj, historial y marcas independientes", () => {
  let raw = "";
  vi.stubGlobal("localStorage", {
    getItem: () => raw,
    setItem: (_: string, s: string) => {
      raw = s;
    },
  });
  const { board, path } = generate(0);
  const game = {
    level: 0,
    start: board,
    board,
    solution: path,
    moves: [],
    seconds: 17,
  };
  const data = record(initial(), play(game, path[0]));
  expect(save(data)).toBe(true);
  expect(load()).toEqual(data);
  expect(back(load().game!)).toEqual(game);
  const end = path.reduce<ReturnType<typeof play>>(play, game);
  const win = record(data, end);
  expect(win.game).toBeUndefined();
  expect(win.stats[0]).toEqual({ wins: 1, moves: path.length, time: 17 });
  expect(record(win, { ...end, seconds: 40 }).stats[0].time).toBe(17);
  vi.unstubAllGlobals();
});
