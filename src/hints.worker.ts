import { solve } from "./solver";
import type { Board } from "./engine";
self.onmessage = ({ data }: MessageEvent<Board>) => {
  const answer = solve(data, 400, true) ?? solve(data, 12000);
  self.postMessage(answer?.path ?? null);
};
