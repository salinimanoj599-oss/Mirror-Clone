
export const LEVELS = {
  1: {
    name: "The First Reflection",
    time: 120,
    cols: 9,
    rows: 7,
    mirrorX: true,
    mirrorY: false,

    playerStart: { x: 1, y: 5 },
    cloneStart: { x: 7, y: 5 },

    playerTarget: { x: 7, y: 1 },
    cloneTarget: { x: 1, y: 1 },

    walls: [
      { x: 3, y: 4 },
      { x: 5, y: 4 },
      { x: 3, y: 3 },
      { x: 5, y: 3 }
    ],

    hazards: []
  },

  2: {
    name: "Twin Peril",
    time: 150,
    cols: 9,
    rows: 7,
    mirrorX: true,
    mirrorY: false,

    playerStart: { x: 1, y: 5 },
    cloneStart: { x: 7, y: 5 },

    playerTarget: { x: 7, y: 1 },
    cloneTarget: { x: 1, y: 1 },

    walls: [
      { x: 2, y: 4 },
      { x: 6, y: 4 },
      { x: 2, y: 2 },
      { x: 6, y: 2 },
      { x: 4, y: 5 },
      { x: 4, y: 1 }
    ],

    hazards: [
      {
        path: [
          { x: 3, y: 3 },
          { x: 4, y: 3 },
          { x: 5, y: 3 }
        ],
        index: 0,
        direction: 1
      },
      {
        path: [
          { x: 5, y: 4 },
          { x: 5, y: 5 },
          { x: 5, y: 6 }
        ],
        index: 0,
        direction: 1
      }
    ]
  }
};

export function createGame(levelNumber) {
  const level = LEVELS[levelNumber];

  return {
    levelNumber,
    player: { ...level.playerStart },
    clone: { ...level.cloneStart },

    hazards: level.hazards.map(h => ({
      ...h,
      path: h.path.map(p => ({ ...p }))
    })),

    moves: 0,
    timeLeft: level.time,
    status: "playing",
    score: 0,
    message: ""
  };
}

function same(a, b) {
  return a.x === b.x && a.y === b.y;
}

function blocked(p, level) {
  return (
    p.x < 0 ||
    p.x >= level.cols ||
    p.y < 0 ||
    p.y >= level.rows ||
    level.walls.some(w => same(w, p))
  );
}

export function moveGame(game, dx, dy) {
  if (game.status !== "playing") return game;

  const level = LEVELS[game.levelNumber];

  const nextPlayer = {
    x: game.player.x + dx,
    y: game.player.y + dy
  };

  // Mirror movement
  const cloneDx = level.mirrorX ? -dx : dx;
  const cloneDy = level.mirrorY ? -dy : dy;

  const nextClone = {
    x: game.clone.x + cloneDx,
    y: game.clone.y + cloneDy
  };

  // Both characters must be able to move
  if (
    blocked(nextPlayer, level) ||
    blocked(nextClone, level)
  ) {
    return game;
  }

  // Prevent the characters from occupying the same cell
  if (same(nextPlayer, nextClone)) {
    return game;
  }

  // Move hazards
  const nextHazards = game.hazards.map(h => {
    const nextIndex =
      (h.index + h.direction + h.path.length) %
      h.path.length;

    return {
      ...h,
      index: nextIndex
    };
  });

  // Hazard collision
  const hazardPositions = nextHazards.map(
    h => h.path[h.index]
  );

  if (
    hazardPositions.some(
      h =>
        same(h, nextPlayer) ||
        same(h, nextClone)
    )
  ) {
    return {
      ...game,
      hazards: nextHazards,
      status: "lost",
      message: "An energy hazard caught a reflection!"
    };
  }

  const moves = game.moves + 1;

  const won =
    same(nextPlayer, level.playerTarget) &&
    same(nextClone, level.cloneTarget);

  return {
    ...game,
    player: nextPlayer,
    clone: nextClone,
    hazards: nextHazards,
    moves,

    status: won ? "won" : "playing",

    score: won
      ? Math.max(100, game.timeLeft * 10 - moves * 5)
      : game.score,

    message: won
      ? "Both reflections reached their targets!"
      : ""
  };
}

export function tickGame(game) {
  if (game.status !== "playing") return game;

  const timeLeft = Math.max(0, game.timeLeft - 1);

  return {
    ...game,
    timeLeft,

    status: timeLeft === 0 ? "lost" : "playing",

    message:
      timeLeft === 0
        ? "Time ran out! Try again."
        : ""
  };
}

export function getLevel(levelNumber) {
  return LEVELS[levelNumber];
}
