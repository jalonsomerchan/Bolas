import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { motion } from "motion/react";
import confetti from "canvas-confetti";
import {
  Settings,
  Trophy,
  Volume2,
  VolumeX,
  CircleHelp,
  ArrowLeft,
  Undo2,
  Lightbulb,
  RotateCcw,
  X,
  Timer,
  Footprints,
  Play,
  Check,
  ArrowDown,
} from "lucide-react";
import { Glass, Ball, Sky, Logo } from "./Art";
import { legal, full, won, type Move } from "./engine";
import { generate } from "./generator";

import { levels } from "./difficulty";
import { load, save, play, back, record, type Game } from "./storage";
import { names, palette, themes } from "./themes";
import { tone } from "./audio";
import { useControls } from "./input";
import "./App.css";

const clock = (s: number) =>
  [Math.floor(s / 60), s % 60].map((x) => String(x).padStart(2, "0")).join(":");
const demo = [[0, 0, 0, 3], [3, 3, 3], [0]];
function Modal({
  children,
  close,
}: {
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <button className="close" aria-label="Cerrar" onClick={close}>
        <X />
      </button>
      {children}
    </dialog>
  );
}
function useLayout(count: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, set] = useState({ columns: 5, width: 40 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    function measure() {
      const { clientWidth: w, clientHeight: h } = el!;
      let width = 0,
        columns = 1;
      for (let rows = 1; rows <= count; rows++) {
        const cols = Math.ceil(count / rows),
          s = Math.min(w / (cols * 1.29), h / (rows * 5.25), 99);
        if (s > width) {
          width = s;
          columns = cols;
        }
      }
      set({ columns, width });
    }
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [count]);
  return { ref, ...size };
}
type Flight = {
  from: DOMRect;
  to: DOMRect;
  c: number;
  d: number;
  complete: boolean;
};
export default function App() {
  const [data, set] = useState(load),
    [active, show] = useState(false),
    [tutorial, teach] = useState<Game>(),
    [result, finish] = useState<Game>();
  const [modal, open] = useState(""),
    [pending, ask] = useState(0),
    [selected, select] = useState(-1),
    [hint, point] = useState<Move>(),
    [error, shake] = useState(-1),
    [flight, fly] = useState<Flight>(),
    [stuck, warn] = useState(false),
    [failed, fail] = useState(false);
  const game = tutorial || (active ? data.game : undefined) || result;
  const { ref, width, columns } = useLayout(game?.board.length || 0);
  const busy = useRef(false);
  const search = useRef<Worker | null>(null);
  const [thinking, think] = useState(false);
  const plans = useRef(new WeakMap<Game["board"], Move[]>());
  useEffect(() => () => search.current?.terminate(), []);
  const audio = (kind: Parameters<typeof tone>[0]) => {
    if (data.sound) tone(kind);
  };
  useEffect(() => {
    const ok = save(data);
    if (!ok === failed) return;
    queueMicrotask(() => fail(!ok));
  }, [data, failed]);
  useEffect(() => {
    if (!active || modal || result || tutorial) return;
    const id = setInterval(() => {
      if (!document.hidden)
        set((d) =>
          d.game
            ? { ...d, game: { ...d.game, seconds: d.game.seconds + 1 } }
            : d,
        );
    }, 1000);
    return () => clearInterval(id);
  }, [active, modal, result, tutorial]);
  function clear() {
    search.current?.terminate();
    search.current = null;
    think(false);
    select(-1);
    point(undefined);
    warn(false);
    shake(-1);
  }
  function home() {
    if (busy.current) return;
    clear();
    show(false);
    finish(undefined);
    teach(undefined);
    open("");
  }
  function close() {
    if (result || modal === "done") home();
    else open("");
  }
  useControls(() => {
    if (busy.current) return;
    if (modal) close();
    else if (selected >= 0) clear();
    else home();
  });
  function start(level: number) {
    const { board, path, id } = generate(level, data.seen);
    set({
      ...data,
      seen: [id, ...data.seen].slice(0, 500),
      game: {
        level,
        board,
        start: board,
        moves: [],
        solution: path,
        seconds: 0,
      },
    });
    clear();
    finish(undefined);
    show(true);
    open("");
    audio("pick");
  }
  function update(g: Game) {
    if (tutorial) {
      teach(g);
      return;
    }
    set(record(data, g));
    if (won(g.board)) finish(g);
  }
  function help() {
    clear();
    const g = game!;
    const path =
      plans.current.get(g.board) ??
      (g.moves.every((m, i) => String(m) === String(g.solution[i]))
        ? g.solution.slice(g.moves.length)
        : undefined);
    function suggest(route: Move[] | null) {
      think(false);
      if (!route?.length) {
        warn(true);
        return;
      }
      plans.current.set(g.board, route);
      point(route[0]);
      select(route[0][0]);
      audio("pick");
    }
    if (path) return suggest(path);
    think(true);
    const worker = new Worker(new URL("./hints.worker.ts", import.meta.url), {
      type: "module",
    });
    search.current = worker;
    function done(route: Move[] | null) {
      if (search.current !== worker) return;
      worker.terminate();
      search.current = null;
      suggest(route);
    }
    worker.onmessage = (e) => done(e.data);
    worker.onerror = () => done(null);
    worker.postMessage(g.board);
  }
  function tap(i: number) {
    if (busy.current || !game || result) return;
    const g = game,
      t = g.board[i],
      a = selected;
    function invalid() {
      audio("no");
      shake(i);
      setTimeout(() => shake(-1), 330);
    }
    if (tutorial && i !== g.solution[g.moves.length]?.[a < 0 ? 0 : 1])
      return invalid();
    if (a === i) {
      clear();
      return;
    }
    if (a < 0) {
      if (!t.length) return invalid();
      clear();
      select(i);
      audio("pick");
      return;
    }
    if (!legal(g.board, [a, i])) return invalid();
    const next = play(g, [a, i]),
      els = ref.current!.querySelectorAll(".glass");
    const from = els[a]
      .querySelectorAll(".slot")
      [g.board[a].length - 1].getBoundingClientRect();
    const to = els[i].getBoundingClientRect();
    const plan = plans.current.get(g.board);
    if (plan && String(plan[0]) === String([a, i]))
      plans.current.set(next.board, plan.slice(1));
    busy.current = true;
    clear();
    update(next);
    fly({
      from,
      to,
      c: g.board[a].at(-1)!,
      d: i,
      complete: full(next.board[i]),
    });
  }
  function land() {
    if (!busy.current || !flight) return;
    busy.current = false;
    fly(undefined);
    const { complete, c, to } = flight;
    audio(result ? "win" : complete ? "full" : "drop");
    if (complete)
      void confetti({
        particleCount: 38,
        spread: 80,
        startVelocity: 22,
        gravity: 1.6,
        ticks: 65,
        colors: [palette[c], "#ffffff"],
        origin: {
          x: (to.x + to.width / 2) / innerWidth,
          y: to.y / innerHeight,
        },
      });
    if (result) {
      open("win");
      void confetti({
        particleCount: 175,
        spread: 125,
        origin: { y: 0.63 },
        zIndex: 9999,
      });
    }
    if (tutorial && won(tutorial.board)) open("done");
  }
  const settleFlight = useEffectEvent(land);
  useEffect(() => {
    if (!flight) return;
    const resize = () => settleFlight();
    window.addEventListener("resize", resize);
    const fallback = setTimeout(resize, 900);
    return () => {
      window.removeEventListener("resize", resize);
      clearTimeout(fallback);
    };
  }, [flight]);
  const target =
    flight && game
      ? flight.to.bottom -
        flight.to.height * (0.03 + (game.board[flight.d].length - 1) * 0.23) -
        flight.from.width
      : 0;
  const top = flight
    ? Math.min(flight.from.y, flight.to.y - flight.from.width * 1.22)
    : 0;
  const sound = (
    <button
      className="round"
      aria-label={data.sound ? "Silenciar" : "Activar sonido"}
      onClick={() => {
        if (!data.sound) tone("pick");
        set({ ...data, sound: !data.sound });
      }}
    >
      {data.sound ? <Volume2 /> : <VolumeX />}
    </button>
  );
  const settings = (
    <button
      className="round"
      aria-label="Ajustes"
      disabled={!!flight}
      onClick={() => open("settings")}
    >
      <Settings />
    </button>
  );
  return (
    <main
      className={"theme" + data.theme}
      onPointerDown={() => document.body.classList.remove("controller")}
    >
      <Sky />
      {!game ? (
        <section className={"home " + (data.game ? "saved" : "")}>
          <header>
            <button
              className="round trophy"
              aria-label="Marcas"
              onClick={() => open("stats")}
            >
              <Trophy />
            </button>
            <div>
              {sound}
              {settings}
            </div>
          </header>
          <Logo />
          <div className="menu">
            {data.game && (
              <button className="resume" onClick={() => show(true)}>
                <Play size={18} fill="currentColor" />
                Continuar · {levels[data.game.level].name} ·{" "}
                {clock(data.game.seconds)}
              </button>
            )}
            <h2>{data.game ? "Nueva partida" : "Elige dificultad"}</h2>
            <div className="options">
              {levels.map(({ name }, i) => (
                <button
                  className={"level l" + i}
                  key={name}
                  onClick={() => {
                    if (data.game) {
                      ask(i);
                      open("replace");
                    } else start(i);
                  }}
                >
                  <span>
                    {[0, 1, 2, 3].map((k) => (
                      <i
                        style={{
                          height: 10 + 5 * k,
                          opacity: k <= i ? 1 : 0.27,
                        }}
                        key={k}
                      />
                    ))}
                  </span>
                  {name}
                </button>
              ))}
            </div>
          </div>
          <button
            className="how"
            onClick={() => {
              teach({
                start: demo,
                board: demo,
                level: 0,
                moves: [],
                seconds: 0,
                solution: [
                  [0, 1],
                  [2, 0],
                ],
              });
            }}
          >
            <CircleHelp size={21} />
            Cómo jugar
          </button>
        </section>
      ) : (
        <section className="game">
          <header>
            <button
              className="round"
              aria-label="Inicio"
              disabled={!!flight}
              onClick={home}
            >
              <ArrowLeft />
            </button>
            <div className="metrics">
              <Timer />
              {clock(game.seconds)}
              <Footprints />
              {game.moves.length}
            </div>
            {settings}
          </header>
          <div className="notice" aria-live="polite">
            {tutorial
              ? [
                  "Toca el tubo de la izquierda para elevar la bola azul",
                  "Toca el centro para juntar las azules",
                  "Selecciona la bola roja de la derecha",
                  "Colócala a la izquierda para terminar",
                ][game.moves.length * 2 + Number(selected >= 0)]
              : thinking
                ? "Buscando una solución…"
                : stuck
                  ? "No encontré una solución. Prueba a deshacer."
                  : hint
                    ? "Mueve la bola al tubo señalado"
                    : levels[game.level].name}
          </div>
          <div
            className="board"
            ref={ref}
            style={{ "--w": width + "px" } as CSSProperties}
          >
            {Array.from(
              { length: Math.ceil(game.board.length / columns) },
              (_, r) => (
                <div className="row" key={r}>
                  {game.board
                    .slice(r * columns, (r + 1) * columns)
                    .map((t, k) => {
                      const i = r * columns + k,
                        lit =
                          hint?.[1] === i ||
                          (tutorial &&
                            game.solution[game.moves.length]?.[
                              selected < 0 ? 0 : 1
                            ] === i);
                      return (
                        <button
                          key={i}
                          aria-label={
                            "Tubo " +
                            (i + 1) +
                            ", " +
                            (t.map((c) => names[c]).join(", ") || "vacío")
                          }
                          aria-pressed={selected === i}
                          onClick={() => tap(i)}
                          className={
                            "tube " +
                            (lit ? "lit " : "") +
                            (error === i ? "error " : "") +
                            (full(t) && flight?.d !== i ? "complete" : "")
                          }
                          style={{ "--glow": palette[t[0]] } as CSSProperties}
                        >
                          {lit && <ArrowDown className="pointer" />}
                          <Glass
                            tube={t}
                            lift={selected === i}
                            hide={flight?.d === i}
                            mark={data.symbols}
                          />
                        </button>
                      );
                    })}
                </div>
              ),
            )}
          </div>
          <footer>
            {tutorial ? (
              <button onClick={home} disabled={!!flight}>
                Salir del tutorial
              </button>
            ) : (
              <>
                <button
                  disabled={!game.moves.length || !!flight}
                  onClick={() => {
                    clear();
                    update(back(game));
                    audio("drop");
                  }}
                >
                  <Undo2 />
                  Deshacer
                </button>
                <button disabled={!!flight || thinking} onClick={help}>
                  <Lightbulb color="#ffda64" />
                  Pista
                </button>
                <button disabled={!!flight} onClick={() => open("restart")}>
                  <RotateCcw />
                  Reiniciar
                </button>
              </>
            )}
          </footer>
        </section>
      )}
      {flight && (
        <motion.div
          className="flight"
          style={{ width: flight.from.width, fontSize: flight.from.width }}
          initial={{ x: flight.from.x, y: flight.from.y }}
          animate={{
            x: [
              flight.from.x,
              flight.from.x,
              (flight.from.x + flight.to.x) / 2,
              flight.to.x + (flight.to.width - flight.from.width) / 2,
            ],
            y: [flight.from.y, top, top - 12, top, target, target - 7, target],
          }}
          transition={{
            duration: 0.55,
            x: { duration: 0.32, times: [0, 0.12, 0.55, 1], ease: "easeInOut" },
            y: {
              duration: 0.55,
              times: [0, 0.15, 0.36, 0.59, 0.85, 0.93, 1],
              ease: [
                "easeOut",
                "easeOut",
                "easeIn",
                "easeIn",
                "easeOut",
                "easeIn",
              ],
            },
          }}
          onAnimationComplete={land}
        >
          <Ball c={flight.c} mark={data.symbols} />
        </motion.div>
      )}
      {failed && <small>No se pudo guardar en este dispositivo</small>}
      {modal && (
        <Modal close={close}>
          {modal === "settings" ? (
            <>
              <h1>Ajustes</h1>
              <label>Sonido{sound}</label>
              <label>
                Símbolos en las bolas
                <button
                  className="round"
                  aria-label="Símbolos"
                  aria-pressed={data.symbols}
                  onClick={() => set({ ...data, symbols: !data.symbols })}
                >
                  {data.symbols ? <Check /> : "−"}
                </button>
              </label>
              <h3>Tema</h3>
              <div className="themes">
                {themes.map((name, i) => (
                  <button
                    className={"theme" + i}
                    key={name}
                    aria-pressed={data.theme === i}
                    onClick={() => set({ ...data, theme: i })}
                  >
                    <Ball c={i} />
                    {name}
                  </button>
                ))}
              </div>
            </>
          ) : modal === "stats" ? (
            <>
              <h1>Mejores marcas</h1>
              <table>
                <thead>
                  <tr>
                    <th>Nivel</th>
                    <th>Victorias</th>
                    <th>Tiempo</th>
                    <th>Mov.</th>
                  </tr>
                </thead>
                <tbody>
                  {data.stats.map((s, i) => (
                    <tr key={i}>
                      <td>{levels[i].name}</td>
                      <td>{s.wins}</td>
                      <td>{s.wins ? clock(s.time) : "—"}</td>
                      <td>{s.moves || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : result ? (
            <>
              <Trophy className="prize" />
              <h1>¡Victoria!</h1>
              <p>
                {levels[result.level].name} · {clock(result.seconds)} ·{" "}
                {result.moves.length} movimientos
              </p>
              <p>Mínimo posible · {result.solution.length}</p>
              <button className="primary" onClick={() => start(result.level)}>
                Otra partida
              </button>
              <button onClick={home}>Inicio</button>
            </>
          ) : modal === "done" ? (
            <>
              <h1>¡Lo tienes!</h1>
              <p>
                Completa cada tubo con cuatro bolas del mismo color o déjalo
                vacío.
              </p>
              <button className="primary" onClick={home}>
                Elegir dificultad
              </button>
            </>
          ) : (
            <>
              <h1>{modal === "restart" ? "¿Reiniciar?" : "¿Nueva partida?"}</h1>
              <p>Perderás el progreso de la partida actual.</p>
              <button
                className="primary"
                onClick={() => {
                  if (modal === "restart" && game) {
                    update({
                      ...game,
                      board: game.start,
                      moves: [],
                      seconds: 0,
                    });
                    clear();
                    open("");
                  } else start(pending);
                }}
              >
                {modal === "restart" ? "Reiniciar" : "Empezar"}
              </button>
              <button onClick={close}>Cancelar</button>
            </>
          )}
        </Modal>
      )}
    </main>
  );
}
