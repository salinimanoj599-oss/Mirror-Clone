
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const TILE = 72;
const COLS = 10;
const ROWS = 7;

const levels = {
    1: {
        name: "The First Reflection",
        difficulty: "BEGINNER",
        start: { x: 1, y: 3 },
        goal: { x: 2, y: 1 },
        walls: [
            [3,1],[3,2],[3,3],[3,4],[3,5],
            [6,1],[6,2],[6,3],[6,4],[6,5]
        ],
        hazards: []
    },

    2: {
        name: "Shifting Shadows",
        difficulty: "ADVANCED",
        start: { x: 1, y: 3 },
        goal: { x: 2, y: 1 },
        walls: [
            [3,0],[3,1],[3,2],[3,4],[3,5],[3,6],
            [6,0],[6,1],[6,2],[6,4],[6,5],[6,6],
            [4,3],[5,3]
        ],
        hazards: [
            { x: 4, y: 2, min: 4, max: 5, dir: 1 },
            { x: 1, y: 5, min: 1, max: 2, dir: 1 }
        ]
    }
};

let level = 1;
let player = { x: 1, y: 3 };
let moves = 0;
let elapsed = 0;
let startedAt = 0;
let running = false;
let paused = false;
let completed = false;
let lastHazardMove = 0;

let completedLevels = new Set();
let bestTimes = JSON.parse(
    localStorage.getItem("mirrorCloneBest") || "{}"
);

function mirrorX(x) {
    return COLS - 1 - x;
}

function getClone() {
    return {
        x: mirrorX(player.x),
        y: player.y
    };
}

function positionKey(p) {
    return `${p.x},${p.y}`;
}

function loadLevel(n) {
    level = n;

    const data = levels[level];

    player = { ...data.start };
    moves = 0;
    elapsed = 0;
    startedAt = performance.now();

    running = false;
    paused = false;
    completed = false;

    document.getElementById("levelTitle").textContent = data.name;

    document.getElementById("levelEyebrow").textContent =
        `TRIAL 0${level} / ${data.difficulty}`;

    document.getElementById("level1Btn").classList.toggle("active", level === 1);
    document.getElementById("level2Btn").classList.toggle("active", level === 2);

    document.getElementById("runes").textContent =
        `0 / ${level === 1 ? 1 : 2}`;

    updateStats();
    showOverlay(
        "TRIAL READY",
        data.name,
        "Move carefully. Your mirror follows every step in reverse.",
        "Begin Trial",
        startGame
    );

    draw();
}

function showOverlay(eyebrow, title, message, button, callback) {
    document.getElementById("overlayEyebrow").textContent = eyebrow;
    document.getElementById("overlayTitle").textContent = title;
    document.getElementById("overlayText").textContent = message;
    document.getElementById("overlayAction").textContent = button + " →";

    document.getElementById("overlay").classList.remove("hidden");

    document.getElementById("overlayAction").onclick = callback;
}

function hideOverlay() {
    document.getElementById("overlay").classList.add("hidden");
}

function startGame() {
    running = true;
    paused = false;
    startedAt = performance.now() - elapsed * 1000;

    hideOverlay();

    document.getElementById("pauseBtn").textContent = "Ⅱ Pause";
}

function updateStats() {
    document.getElementById("timer").textContent =
        `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;

    document.getElementById("moves").textContent = moves;

    document.getElementById("best").textContent =
        bestTimes[level] !== undefined
            ? formatTime(bestTimes[level])
            : "—";
}

function formatTime(seconds) {
    return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

function isWall(p) {
    if (
        p.x < 0 || p.x >= COLS ||
        p.y < 0 || p.y >= ROWS
    ) {
        return true;
    }

    return levels[level].walls.some(
        ([x, y]) => x === p.x && y === p.y
    );
}

function movePlayer(dx, dy) {
    if (!running || paused || completed) return;

    const next = {
        x: player.x + dx,
        y: player.y + dy
    };

    const nextClone = {
        x: mirrorX(next.x),
        y: next.y
    };

    if (isWall(next) || isWall(nextClone)) return;

    player = next;
    moves++;

    if (level === 2) {
        const hit = levels[2].hazards.some(
            h =>
                positionKey(h) === positionKey(player) ||
                positionKey(h) === positionKey(getClone())
        );

        if (hit) {
            resetPositions();
            return;
        }
    }

    updateStats();
    checkWin();
    draw();
}

function resetPositions() {
    player = { ...levels[level].start };

    moves++;
    updateStats();

    showOverlay(
        "SHADOW STRIKE",
        "The mirror has shattered",
        "A moving hazard caught one of the pair. Your positions have been reset.",
        "Try Again",
        startGame
    );

    draw();
}

function checkWin() {
    const clone = getClone();
    const goal = levels[level].goal;

    const cloneGoal = {
        x: mirrorX(goal.x),
        y: goal.y
    };

    if (
        positionKey(player) === positionKey(goal) &&
        positionKey(clone) === positionKey(cloneGoal)
    ) {
        completed = true;
        running = false;

        completedLevels.add(level);

        if (
            bestTimes[level] === undefined ||
            elapsed < bestTimes[level]
        ) {
            bestTimes[level] = elapsed;

            localStorage.setItem(
                "mirrorCloneBest",
                JSON.stringify(bestTimes)
            );
        }

        document.getElementById("runes").textContent = "2 / 2";

        const next = level === 1;

        showOverlay(
            "RUNE PAIR RESTORED",
            "Trial Complete!",
            `You completed the level in ${formatTime(elapsed)} with ${moves} moves.`,
            next ? "Next Level" : "Play Again",
            () => {
                loadLevel(next ? 2 : 1);
            }
        );
    }
}

function moveHazards(now) {
    if (
        level !== 2 ||
        !running ||
        paused ||
        completed ||
        now - lastHazardMove < 850
    ) return;

    lastHazardMove = now;

    levels[2].hazards.forEach(h => {
        const next = h.x + h.dir;

        if (next > h.max || next < h.min) {
            h.dir *= -1;
        }

        h.x += h.dir;
    });

    const clone = getClone();

    const hit = levels[2].hazards.some(
        h =>
            positionKey(h) === positionKey(player) ||
            positionKey(h) === positionKey(clone)
    );

    if (hit) resetPositions();
}

function drawTile(x, y, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(
        x * TILE + 3,
        y * TILE + 3,
        TILE - 6,
        TILE - 6,
        8
    );
    ctx.fill();
}

function drawCharacter(x, y, isPlayer) {
    const cx = x * TILE + TILE / 2;
    const cy = y * TILE + TILE / 2;

    ctx.save();

    ctx.shadowColor = isPlayer ? "#edc875" : "#76c7ff";
    ctx.shadowBlur = 18;

    ctx.beginPath();
    ctx.arc(cx, cy, 20, 0, Math.PI * 2);

    ctx.fillStyle = isPlayer ? "#d8ae63" : "#6baedb";
    ctx.fill();

    ctx.shadowBlur = 0;

    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);

    ctx.fillStyle = isPlayer ? "#49354a" : "#243c59";
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 17px serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillText(isPlayer ? "✧" : "◇", cx, cy);

    ctx.restore();
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#100d1c";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
            drawTile(
                x,
                y,
                (x + y) % 2 ? "#1b1730" : "#201a36"
            );
        }
    }

    levels[level].walls.forEach(([x, y]) => {
        drawTile(x, y, "#514963");
    });

    const goal = levels[level].goal;

    drawGoal(goal.x, goal.y);
    drawGoal(mirrorX(goal.x), goal.y);

    if (level === 2) {
        levels[2].hazards.forEach(h => {
            drawHazard(h.x, h.y);
        });
    }

    const clone = getClone();

    drawCharacter(clone.x, clone.y, false);
    drawCharacter(player.x, player.y, true);

    ctx.strokeStyle = "#8c7ca8";
    ctx.setLineDash([5, 7]);

    ctx.beginPath();
    ctx.moveTo(canvas.width / 2, 12);
    ctx.lineTo(canvas.width / 2, canvas.height - 12);
    ctx.stroke();

    ctx.setLineDash([]);
}

function drawGoal(x, y) {
    const cx = x * TILE + TILE / 2;
    const cy = y * TILE + TILE / 2;

    ctx.save();

    ctx.shadowColor = "#edc975";
    ctx.shadowBlur = 18;

    ctx.beginPath();
    ctx.arc(cx, cy, 19, 0, Math.PI * 2);
    ctx.fillStyle = "#d5a84c";
    ctx.fill();

    ctx.shadowBlur = 0;

    ctx.fillStyle = "#f7d98d";
    ctx.font = "bold 20px serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("✦", cx, cy);

    ctx.restore();
}

function drawHazard(x, y) {
    const cx = x * TILE + TILE / 2;
    const cy = y * TILE + TILE / 2;

    ctx.save();

    ctx.shadowColor = "#ff527e";
    ctx.shadowBlur = 15;

    ctx.beginPath();
    ctx.arc(cx, cy, 17, 0, Math.PI * 2);

    ctx.fillStyle = "#d94d78";
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = "white";
    ctx.font = "bold 17px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("!", cx, cy);
// Added restart button
    ctx.restore();
}
// Added game over screen
// Added pause game feature
let isPaused = false;
// Added restart button
// Added game over screen
// Improved player movement
function gameLoop(now) {
    if (running && !paused && !completed) {
        elapsed = Math.floor((now - startedAt) / 1000);

        moveHazards(now);
        updateStats();
    }

    draw();

    requestAnimationFrame(gameLoop);
}

document.addEventListener("keydown", event => {
    const keys = {
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        w: [0, -1],
        s: [0, 1],
        a: [-1, 0],
        d: [1, 0]
    };

    if (keys[event.key]) {
        event.preventDefault();
        movePlayer(...keys[event.key]);
    }

    if (event.code === "Space") {
        event.preventDefault();
        togglePause();
    }
});

function togglePause() {
    if (completed) return;

    if (!running) {
        startGame();
        return;
    }

    paused = !paused;

    if (paused) {
        showOverlay(
            "TRIAL PAUSED",
            "Take a breath",
            "Your positions are safe. Resume when ready.",
            "Resume",
            () => {
                paused = false;
                startedAt = performance.now() - elapsed * 1000;
                hideOverlay();

                document.getElementById("pauseBtn").textContent = "Ⅱ Pause";
            }
        );

        document.getElementById("pauseBtn").textContent = "▶ Resume";
    } else {
        startedAt = performance.now() - elapsed * 1000;
        hideOverlay();
    }
}
const winSound = new Audio("win.mp3");

function gameWon() {
    winSound.play();
}
let highScore = localStorage.getItem("highScore") || 0;

if (score > highScore) {
    highScore = score;
    localStorage.setItem("highScore", highScore);
}
document.getElementById("restartBtn").addEventListener("click", () => {
    location.reload();
});

function gameWon() {
    winSound.play();
}
if (
    player.x < obstacle.x + obstacle.width &&
    player.x + player.width > obstacle.x &&
    player.y < obstacle.y + obstacle.height &&
    player.y + player.height > obstacle.y
) {
    gameOver();
}
let lastFrameTime = 0;

function gameLoop(timestamp) {
    if (timestamp - lastFrameTime < 16) return;
    lastFrameTime = timestamp;

    updateGame();
    requestAnimationFrame(gameLoop);
}

if (score > highScore) {
    highScore = score;
    localStorage.setItem("highScore", highScore);
}
document.getElementById("highScore").textContent =
    "High Score: " + highScore;
document.getElementById("restartBtn").addEventListener("click", () => {
    loadLevel(level);
});

document.getElementById("level1Btn").addEventListener("click", () => {
    loadLevel(1);
});

document.getElementById("level2Btn").addEventListener("click", () => {
    loadLevel(2);
});

document.querySelectorAll("[data-dir]").forEach(button => {
    button.addEventListener("click", () => {
        const directions = {
            up: [0, -1],
            down: [0, 1],
            left: [-1, 0],
            right: [1, 0]
        };

        movePlayer(...directions[button.dataset.dir]);
    });
});

loadLevel(1);
requestAnimationFrame(gameLoop);

