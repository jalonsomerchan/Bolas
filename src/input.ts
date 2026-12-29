import { useEffect, useRef } from "react";
export function useControls(escape: () => void) {
  const latest = useRef(escape);
  useEffect(() => {
    latest.current = escape;
  });
  useEffect(() => {
    function action(key: string) {
      if (key === "Escape") {
        latest.current();
        return;
      }
      const items = Array.from(
        document.querySelectorAll<HTMLButtonElement>(
          "dialog[open] button:enabled,body:not(:has(dialog[open])) button:enabled",
        ),
      );
      const current = document.activeElement as HTMLElement;
      if (key === "A") {
        if (items.some((b) => b === current)) current.click();
        else items[0]?.focus();
        return;
      }
      if (!key.startsWith("Arrow")) return;
      if (!items.some((b) => b === current)) {
        (items.find((b) => b.classList.contains("tube")) || items[0])?.focus();
        return;
      }
      const center = (b: HTMLElement) => {
        const r = b.getBoundingClientRect();
        return [r.left + r.width / 2, r.top + r.height / 2];
      };
      const [x, y] = center(current);
      function score(b: HTMLElement) {
        const [a, d] = center(b),
          v = key === "ArrowUp" || key === "ArrowDown";
        const along =
          (v ? d - y : a - x) *
          (["ArrowUp", "ArrowLeft"].includes(key) ? -1 : 1);
        return along > 5 ? along + Math.abs(v ? a - x : d - y) * 3 : Infinity;
      }
      const next = items.sort((a, b) => score(a) - score(b))[0];
      if (next && isFinite(score(next))) next.focus();
    }
    function down(e: KeyboardEvent) {
      if (e.key.startsWith("Arrow") || e.key === "Escape") {
        e.preventDefault();
        action(e.key);
      }
    }
    let last = "";
    const timer = setInterval(() => {
      const pad = navigator.getGamepads?.().find(Boolean);
      if (!pad) return;
      const k = pad.buttons[0]?.pressed
        ? "A"
        : pad.buttons[1]?.pressed
          ? "Escape"
          : ["Up", "Down", "Left", "Right"].find(
              (_, i) =>
                pad.buttons[12 + i]?.pressed ||
                pad.axes[i < 2 ? 1 : 0] * (i % 2 ? 1 : -1) > 0.6,
            );
      if (k && k !== last) {
        document.body.classList.add("controller");
        action(k.length <= 5 && k !== "A" ? "Arrow" + k : k);
      }
      last = k || "";
    }, 50);
    window.addEventListener("keydown", down);
    return () => {
      clearInterval(timer);
      window.removeEventListener("keydown", down);
    };
  }, []);
}
