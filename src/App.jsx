
import React, {
  useCallback,
  useEffect,
  useRef,
  useState
} from "react";

import {
  createGame,
  getLevel,
  moveGame,
  tickGame
} from "./game.js";

const CELL = 88;
const WIDTH = 9 * CELL;
const HEIGHT = 7 * CELL;

function GameCanvas({ game, onMove }) {
  const canvasRef = useRef(null);
  const level = getLevel(game.levelNumber);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    // Background
    const bg = ctx.createLinearGradient(
      0, 0, WIDTH, HEIGHT
    );

    bg.addColorStop(0, "#17142f");
    bg.addColorStop(1, "#211b3e");

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Grid
    ctx.strokeStyle = "rgba(177,159,231,0.15)";
    ctx.lineWidth = 1;

    for (let x = 0; x <= WIDTH; x += CELL) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, HEIGHT);
      ctx.stroke();
    }

    for (let y = 0; y <= HEIGHT; y += CELL) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(WIDTH, y);
      ctx.stroke();
    }

    const center = p => ({
      x: p.x * CELL + CELL / 2,
      y: p.y * CELL + CELL / 2
    });

    // Targets
    [
      level.playerTarget,
      level.cloneTarget
    ].forEach((p, i) => {
      const c = center(p);
      const color = i === 0 ? "#3de6ff" : "#ff64df";

      ctx.save();
      ctx.shadowBlur = 25;
      ctx.shadowColor = color;
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 5]);

      ctx.beginPath();
      ctx.arc(c.x, c.y, 27, 0, Math.PI * 2);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = color + "22";

      ctx.beginPath();
      ctx.arc(c.x, c.y, 20, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    });

    // Obstacles
    level.walls.forEach(w => {
      const x = w.x * CELL + 9;
      const y = w.y * CELL + 9;

      ctx.save();
      ctx.shadowBlur = 12;
      ctx.shadowColor = "#8f7bb8";

      ctx.fillStyle = "#554b70";
      ctx.strokeStyle = "#a99ac7";
      ctx.lineWidth = 2;

      ctx.beginPath();
      ctx.roundRect(
        x, y, CELL - 18, CELL - 18, 12
      );

      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    // Moving hazards
    game.hazards.forEach(h => {
      const p = h.path[h.index];
      const c = center(p);

      ctx.save();
      ctx.shadowBlur = 26;
      ctx.shadowColor = "#ff4f70";
      ctx.fillStyle = "#ff4f70";

      ctx.beginPath();
      ctx.arc(c.x, c.y, 20, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#ffd1da";
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.restore();
    });

    // Target labels
    ctx.fillStyle = "white";
    ctx.font = "12px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
      "GOAL A",
      level.playerTarget.x * CELL + CELL / 2,
      level.playerTarget.y * CELL + 8
    );

    ctx.fillText(
      "GOAL B",
      level.cloneTarget.x * CELL + CELL / 2,
      level.cloneTarget.y * CELL + 8
    );

    // Character drawing
    const drawOrb = (p, color, label, symbol) => {
      const c = center(p);

      ctx.save();
      ctx.shadowBlur = 30;
      ctx.shadowColor = color;

      const gradient = ctx.createRadialGradient(
        c.x - 7, c.y - 8, 2,
        c.x, c.y, 27
      );

      gradient.addColorStop(0, "#ffffff");
      gradient.addColorStop(0.3, color);
      gradient.addColorStop(1, color);

      ctx.fillStyle = gradient;

      ctx.beginPath();
      ctx.arc(c.x, c.y, 24, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "white";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.fillStyle = "#151126";
      ctx.font = "bold 20px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(symbol, c.x, c.y);

      ctx.fillStyle = "white";
      ctx.font = "bold 12px Arial";
      ctx.fillText(label, c.x, c.y + 39);

      ctx.restore();
    };

    drawOrb(game.clone, "#ff64df", "CLONE", "↔");
    drawOrb(game.player, "#3de6ff", "YOU", "◆");

  }, [game, level]);

  return (
    <canvas
      ref={canvasRef}
      width={WIDTH}
      height={HEIGHT}
      className="game-canvas"
      aria-label="Mirror Clone game board"
    />
  );
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60)
    .toString().padStart(2, "0");

  const secs = (seconds % 60)
    .toString().padStart(2, "0");

  return `${minutes}:${secs}`;
}

export default function App() {
  const [game, setGame] = useState(
    () => createGame(1)
  );

  const [screen, setScreen] = useState("menu");
  const [paused, setPaused] = useState(false);
  const [selectedLevel, setSelectedLevel] = useState(1);

  const startLevel = useCallback((number) => {
    setSelectedLevel(number);
    setGame(createGame(number));
    setPaused(false);
    setScreen("game");
  }, []);

  const move = useCallback((dx, dy) => {
    if (screen !== "game" || paused) return;

    setGame(current =>
      moveGame(current, dx, dy)
    );
  }, [screen, paused]);

  // Keyboard controls
  useEffect(() => {
    function handleKeyDown(e) {
      const key = e.key.toLowerCase();

      const directions = {
        arrowup: [0, -1],
        w: [0, -1],

        arrowdown: [0, 1],
        s: [0, 1],

        arrowleft: [-1, 0],
        a: [-1, 0],

        arrowright: [1, 0],
        d: [1, 0]
      };

      if (directions[key]) {
        e.preventDefault();
        move(...directions[key]);
      }

      if (
        (key === "p" || key === "escape") &&
        screen === "game" &&
        game.status === "playing"
      ) {
        setPaused(value => !value);
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [move, screen, game.status]);

  // Countdown timer
  useEffect(() => {
    if (
      screen !== "game" ||
      paused ||
      game.status !== "playing"
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setGame(current => tickGame(current));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [screen, paused, game.status]);

  const restart = () => {
    startLevel(game.levelNumber);
  };

  const level = getLevel(game.levelNumber);
  const won = game.status === "won";

  return (
    <main className="app-shell">

      <header className="topbar">
        <div className="brand-mark">
          <span className="brand-glyph">◈</span>

          <div>
            <strong>MIRROR CLONE</strong>
            <small>PUZZLE PROTOCOL · G0518</small>
          </div>
        </div>

        <div className="top-status">
          <span className="live-dot"></span>
          SYSTEM ONLINE
        </div>
      </header>

      {screen === "menu" ? (

        <section className="menu-panel">

          <div className="eyebrow">
            A REFLECTION-BASED PUZZLE
          </div>

          <h1>
            Two sides.<br />
            <em>One mind.</em>
          </h1>

          <p className="menu-copy">
            Every move you make is mirrored.
            Guide both forms through the maze
            and synchronize them with their target gates.
          </p>

          <div className="level-picks">

            {[1, 2].map(number => (
              <button
                key={number}
                className={
                  `level-card ${
                    selectedLevel === number ? "chosen" : ""
                  }`
                }
                onClick={() => setSelectedLevel(number)}
              >
                <span className="level-kicker">
                  LEVEL 0{number}
                </span>

                <strong>
                  {number === 1
                    ? "The First Reflection"
                    : "Twin Peril"}
                </strong>

                <small>
                  {number === 1
                    ? "Learn the mirror controls"
                    : "Two targets · Moving hazards"}
                </small>
              </button>
            ))}

          </div>

          <button
            className="primary-btn start-btn"
            onClick={() => startLevel(selectedLevel)}
          >
            START GAME <span>→</span>
          </button>

          <div className="menu-foot">
            ARROW KEYS / WASD TO MOVE · P OR ESC TO PAUSE
          </div>

        </section>

      ) : (

        <section className="game-layout">

          <div className="game-heading">

            <div>
              <div className="eyebrow">
                LEVEL 0{game.levelNumber} · {level.name.toUpperCase()}
              </div>

              <h1>
                MIRROR <em>CLONE</em>
              </h1>
            </div>

            <div className="heading-actions">

              <button
                className="ghost-btn"
                onClick={() => setPaused(v => !v)}
              >
                {paused ? "▶ RESUME" : "Ⅱ PAUSE"}
              </button>

              <button
                className="ghost-btn"
                onClick={restart}
              >
                ↻ RESTART
              </button>

            </div>
          </div>

          <div className="stats-row">

            <div className="stat-card">
              <small>TIME LEFT</small>
              <strong className={
                game.timeLeft < 25 ? "danger-text" : ""
              }>
                {formatTime(game.timeLeft)}
              </strong>
            </div>

            <div className="stat-card">
              <small>MOVES</small>
              <strong>{game.moves}</strong>
            </div>

            <div className="stat-card">
              <small>SCORE</small>
              <strong>
                {won
                  ? game.score
                  : Math.max(0, 1000 - game.moves * 10)}
              </strong>
            </div>

            <div className="stat-card">
              <small>MIRROR AXIS</small>
              <strong>HORIZONTAL</strong>
            </div>

          </div>

          <div className="board-frame">

            <div className="board-label">
              <span>◈ SIMULATION GRID</span>
              <span>9 × 7</span>
            </div>

            <div className="canvas-wrap">
              <GameCanvas
                game={game}
                onMove={move}
              />
            </div>

            {(paused || game.status !== "playing") && (

              <div className="overlay">

                <div className="overlay-card">

                  <div className="overlay-symbol">
                    {paused ? "Ⅱ" : won ? "✦" : "!"}
                  </div>

                  <h2>
                    {paused
                      ? "PAUSED"
                      : won
                        ? "PUZZLE SOLVED"
                        : "GAME OVER"}
                  </h2>

                  <p>
                    {paused
                      ? "Your reflections are waiting."
                      : game.message}
                  </p>

                  {paused ? (

                    <button
                      className="primary-btn"
                      onClick={() => setPaused(false)}
                    >
                      RESUME
                    </button>

                  ) : won && game.levelNumber === 1 ? (

                    <button
                      className="primary-btn"
                      onClick={() => startLevel(2)}
                    >
                      NEXT LEVEL →
                    </button>

                  ) : won ? (

                    <button
                      className="primary-btn"
                      onClick={() => setScreen("menu")}
                    >
                      BACK TO LEVELS
                    </button>

                  ) : (

                    <button
                      className="primary-btn"
                      onClick={restart}
                    >
                      TRY AGAIN
                    </button>

                  )}

                  {!paused && (
                    <button
                      className="text-btn"
                      onClick={() => setScreen("menu")}
                    >
                      LEVEL SELECT
                    </button>
                  )}

                </div>

              </div>
            )}

          </div>

          <div className="info-grid">

            <article className="info-card">
              <span className="info-icon cyan">⌖</span>
              <div>
                <strong>MOVEMENT</strong>
                <p>W A S D or Arrow Keys</p>
              </div>
            </article>

            <article className="info-card">
              <span className="info-icon pink">◈</span>
              <div>
                <strong>MIRROR RULE</strong>
                <p>Left ↔ Right · Up ↕ Up</p>
              </div>
            </article>

            <article className="info-card">
              <span className="info-icon gold">◎</span>
              <div>
                <strong>OBJECTIVE</strong>
                <p>Both forms must reach their matching gates.</p>
              </div>
            </article>

          </div>

          {/* Mobile touch controls */}
          <div className="touch-controls">

            <button onClick={() => move(0, -1)}>▲</button>

            <div>
              <button onClick={() => move(-1, 0)}>◀</button>
              <button onClick={() => move(0, 1)}>▼</button>
              <button onClick={() => move(1, 0)}>▶</button>
            </div>

          </div>

        </section>
      )}

      <footer className="footer">
        <span>MIRROR CLONE <b>G0518</b></span>
        <span>REFLECTION ENGINE v1.0</span>
      </footer>

    </main>
  );
}
