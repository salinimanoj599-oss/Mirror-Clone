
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
// Level 2 completed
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
// game
function same(a, b) {
  return a.x === b.x && a.y === b.y;
}
// TODO: Add score bonus system
function blocked(position, level) {
  return (
    position.x < 0 ||
    position.x >= level.cols ||
    position.y < 0 ||
    position.y >= level.rows ||
    level.walls.some(w => same(w, position))
  );
}

function hazardCollision(game, player, clone) {
  return game.hazards.some(h => {
    const position = h.path[h.index];

    return (
      same(position, player) ||
      same(position, clone)
    );
  });
}

function moveHazards(hazards) {
  return hazards.map(h => ({
    ...h,
    index:
      (h.index + h.direction + h.path.length) %
      h.path.length
  }));
}

function checkWin(player, clone, level) {
  return (
    same(player, level.playerTarget) &&
    same(clone, level.cloneTarget)
  );
}

export function moveGame(game, dx, dy) {
  if (game.status !== "playing") return game;

  const level = LEVELS[game.levelNumber];

  const nextPlayer = {
    x: game.player.x + dx,
    y: game.player.y + dy
  };

  const cloneDx = level.mirrorX ? -dx : dx;
  const cloneDy = level.mirrorY ? -dy : dy;

  const nextClone = {
    x: game.clone.x + cloneDx,
    y: game.clone.y + cloneDy
  };

  if (
    blocked(nextPlayer, level) ||
    blocked(nextClone, level) ||
    same(nextPlayer, nextClone)
  ) {
    return game;
  }

  const nextGame = {
    ...game,
    player: nextPlayer,
    clone: nextClone,
    moves: game.moves + 1
  };

  if (hazardCollision(nextGame, nextPlayer, nextClone)) {
    return {
      ...nextGame,
      status: "lost",
      message: "An energy hazard caught a reflection!"
    };
  }

  const won = checkWin(nextPlayer, nextClone, level);

  return {
    ...nextGame,
    status: won ? "won" : "playing",
    score: won
      ? Math.max(100, game.timeLeft * 10 - nextGame.moves * 5)
      : game.score,
    message: won
      ? "Both reflections reached their targets!"
      : ""
  };
}

export function tickGame(game) {
  if (game.status !== "playing") return game;

  const hazards = moveHazards(game.hazards);

  const nextGame = {
    ...game,
    hazards,
    timeLeft: Math.max(0, game.timeLeft - 1)
  };

  if (hazardCollision(nextGame, game.player, game.clone)) {
    return {
      ...nextGame,
      status: "lost",
      message: "An energy hazard caught a reflection!"
    };
  }

  if (nextGame.timeLeft === 0) {
    return {
      ...nextGame,
      status: "lost",
      message: "Time ran out! Try again."
    };
  }

  return nextGame;
}

export function getLevel(levelNumber) {
  return LEVELS[levelNumber];
}
