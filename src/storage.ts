import { type Board, type Move, move, undo, won } from "./engine";
export type Game = {
  level: number;
  start: Board;
  board: Board;
  moves: Move[];
  seconds: number;
  solution: Move[];
};
export type Data = {
  game?: Game;
  seen: string[];
  stats: { wins: number; time: number; moves: number }[];
  sound: boolean;
  symbols: boolean;
  theme: number;
};
export const initial = (): Data => ({
  seen: [],
  stats: Array.from({ length: 4 }, () => ({ wins: 0, time: 0, moves: 0 })),
  sound: true,
  symbols: false,
  theme: 0,
});
const key = "bolas.v1";
export function load(): Data {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") ?? initial();
  } catch {
    return initial();
  }
}
export function save(data: Data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
export function play(g: Game, m: Move) {
  const board = move(g.board, m);
  return board === g.board ? g : { ...g, board, moves: [...g.moves, m] };
}
export function back(g: Game) {
  return g.moves.length
    ? {
        ...g,
        board: undo(g.board, g.moves.at(-1)!),
        moves: g.moves.slice(0, -1),
      }
    : g;
}
export function record(data: Data, g: Game) {
  if (!won(g.board)) return { ...data, game: g };
  return {
    ...data,
    game: undefined,
    stats: data.stats.map((s, i) =>
      i !== g.level
        ? s
        : {
            wins: s.wins + 1,
            time: s.wins ? Math.min(g.seconds, s.time) : g.seconds,
            moves: s.wins ? Math.min(g.moves.length, s.moves) : g.moves.length,
          },
    ),
  };
}
