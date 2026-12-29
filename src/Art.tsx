import { motion } from "motion/react";
import type { CSSProperties } from "react";
import { palette, symbols } from "./themes";
export function Ball({ c, mark = false }: { c: number; mark?: boolean }) {
  return (
    <span className="ball" style={{ "--c": palette[c] } as CSSProperties}>
      {mark && symbols[c]}
    </span>
  );
}
export function Glass({
  tube,
  lift = false,
  hide = false,
  mark = false,
}: {
  tube: number[];
  lift?: boolean;
  hide?: boolean;
  mark?: boolean;
}) {
  return (
    <div className="glass">
      {tube.map((c, i) => (
        <motion.div
          initial={false}
          className="slot"
          key={i}
          style={{
            visibility: hide && i === tube.length - 1 ? "hidden" : "visible",
          }}
          animate={{
            bottom: lift && i === tube.length - 1 ? "108%" : 3 + i * 23 + "%",
          }}
          transition={{ type: "spring", stiffness: 370, damping: 25 }}
        >
          <Ball c={c} mark={mark} />
        </motion.div>
      ))}
      <div className="shine" />
      <div className="rim" />
    </div>
  );
}
export function Sky() {
  return (
    <div className="sky" aria-hidden>
      {Array.from({ length: 110 }, (_, i) => (
        <i
          key={i}
          style={{
            left: ((i * 137.518) % 100) + "%",
            top: ((i * i * 1.117) % 100) + "%",
            opacity: 0.18 + (i % 7) * 0.09,
            width: i % 8 === 0 ? 3 : 1.6,
          }}
        />
      ))}
      <svg viewBox="0 0 1440 400" preserveAspectRatio="none">
        <path
          fill="#47429e"
          opacity=".29"
          d="M0 10Q210 30 460 219T990 200Q1300 0 1440 90V400H0"
        />
        <path
          fill="#222567"
          d="M0 155C380 80 460 480 957 260S1310 80 1440 76V400H0"
        />
        <path
          fill="#14194c"
          d="M0 182C295 275 486 365 784 343S1190 180 1440 230V400H0"
        />
        <path fill="#0c1239" d="M0 265Q200 218 500 350T1440 260V400H0" />
      </svg>
    </div>
  );
}
export function Logo() {
  return (
    <div className="hero" aria-label="Bolas">
      <div className="logo" aria-hidden>
        <svg viewBox="0 0 90 104">
          <path
            fill="white"
            fillRule="evenodd"
            d="M17 2H48Q83 2 83 29Q83 43 72 49Q88 55 88 74Q88 102 50 102H17Q2 102 2 87V17Q2 2 17 2M31 24V41H46Q56 41 56 32Q56 24 46 24ZM31 61V80H48Q60 80 60 70Q60 61 48 61Z"
          />
        </svg>
        <Ball c={2} />
        <b>l</b>
        <b>a</b>
        <b>s</b>
      </div>
      <div className="art" aria-hidden>
        {[
          [3, 2, 0],
          [4, 0, 1, 2],
          [1, 4, 3],
        ].map((t, i) => (
          <div className="sample" key={i}>
            <Glass tube={t} />
          </div>
        ))}
        {["12% 21%", "87% 45%", "27% 2%", "72% 81%", "6% 65%", "84% 7%"].map(
          (p, i) => (
            <em
              key={p}
              style={{
                left: p.split(" ")[0],
                top: p.split(" ")[1],
                fontSize: i % 2 ? "1em" : ".65em",
              }}
            >
              ✦
            </em>
          ),
        )}
      </div>
    </div>
  );
}
