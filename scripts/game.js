import { saveScore } from "./storage.js";

const canvas = document.getElementById("game-canvas");
const context = canvas.getContext("2d");
const nextCanvas = document.getElementById("next-canvas");
const nextContext = nextCanvas.getContext("2d");
const scoreElement = document.getElementById("score-value");
const statusElement = document.getElementById("game-status");
const restartButton = document.getElementById("restart-button");
const themeSelect = document.getElementById("theme-select");

const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30;
const PREVIEW_BLOCK_SIZE = 24;
const DROP_INTERVAL_MS = 550;

const THEMES = {
  classic: {
    I: "#06b6d4",
    O: "#facc15",
    T: "#a855f7",
    Z: "#ef4444",
  },
  ocean: {
    I: "#38bdf8",
    O: "#2dd4bf",
    T: "#0ea5e9",
    Z: "#f43f5e",
  },
  sunset: {
    I: "#fb7185",
    O: "#f97316",
    T: "#f59e0b",
    Z: "#be123c",
  },
  forest: {
    I: "#22c55e",
    O: "#84cc16",
    T: "#16a34a",
    Z: "#dc2626",
  },
  neonBright: {
    I: "#00f5ff",
    O: "#39ff14",
    T: "#ff00ff",
    Z: "#ff073a",
  },
};

let activeTheme = "classic";

const PIECES = [
  {
    type: "I",
    shape: [[1, 1, 1, 1]],
  },
  {
    type: "O",
    shape: [
      [1, 1],
      [1, 1],
    ],
  },
  {
    type: "T",
    shape: [
      [0, 1, 0],
      [1, 1, 1],
    ],
  },
  {
    type: "Z",
    shape: [
      [1, 1, 0],
      [0, 1, 1],
    ],
  },
];

function createBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

function cloneMatrix(matrix) {
  return matrix.map((row) => [...row]);
}

function rotateMatrix(matrix) {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const rotated = Array.from({ length: cols }, () => Array(rows).fill(0));

  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      rotated[x][rows - y - 1] = matrix[y][x];
    }
  }

  return rotated;
}

function randomPiece() {
  const base = PIECES[Math.floor(Math.random() * PIECES.length)];
  const shape = cloneMatrix(base.shape);
  return {
    type: base.type,
    shape,
    x: Math.floor((COLS - shape[0].length) / 2),
    y: 0,
  };
}

function canPlace(board, piece, offsetX = 0, offsetY = 0, testShape = piece.shape) {
  for (let y = 0; y < testShape.length; y += 1) {
    for (let x = 0; x < testShape[y].length; x += 1) {
      if (testShape[y][x] === 0) {
        continue;
      }

      const nextX = piece.x + x + offsetX;
      const nextY = piece.y + y + offsetY;

      if (nextX < 0 || nextX >= COLS || nextY >= ROWS) {
        return false;
      }
      if (nextY >= 0 && board[nextY][nextX] !== 0) {
        return false;
      }
    }
  }

  return true;
}

function mergePiece(board, piece) {
  piece.shape.forEach((row, y) => {
    row.forEach((cell, x) => {
      if (cell !== 0) {
        board[piece.y + y][piece.x + x] = piece.type;
      }
    });
  });
}

function clearLines(board) {
  let linesCleared = 0;
  for (let y = ROWS - 1; y >= 0; y -= 1) {
    if (board[y].every((cell) => cell !== 0)) {
      board.splice(y, 1);
      board.unshift(Array(COLS).fill(0));
      linesCleared += 1;
      y += 1;
    }
  }
  return linesCleared;
}

function drawCell(x, y, color) {
  context.fillStyle = color;
  context.fillRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
  context.strokeStyle = "#111827";
  context.strokeRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
}

function drawBoard(board) {
  context.clearRect(0, 0, canvas.width, canvas.height);
  const palette = THEMES[activeTheme];
  board.forEach((row, y) => {
    row.forEach((cell, x) => {
      if (cell !== 0) {
        drawCell(x, y, palette[cell]);
      }
    });
  });
}

function drawPiece(piece) {
  const palette = THEMES[activeTheme];
  piece.shape.forEach((row, y) => {
    row.forEach((cell, x) => {
      if (cell !== 0) {
        drawCell(piece.x + x, piece.y + y, palette[piece.type]);
      }
    });
  });
}

function setTheme(themeKey) {
  if (!Object.hasOwn(THEMES, themeKey)) {
    return;
  }
  activeTheme = themeKey;
}

const state = {
  board: createBoard(),
  currentPiece: randomPiece(),
  nextPiece: randomPiece(),
  score: 0,
  running: true,
  paused: false,
  dropAccumulator: 0,
  lastTimestamp: 0,
};

function updateStatus() {
  if (!state.running) {
    statusElement.textContent = "Game Over";
    return;
  }
  statusElement.textContent = state.paused ? "Paused" : "Running";
}

function updateScore() {
  scoreElement.textContent = String(state.score);
}

function spawnNextPiece() {
  state.currentPiece = state.nextPiece;
  state.nextPiece = randomPiece();
  if (!canPlace(state.board, state.currentPiece)) {
    state.running = false;
    saveScore(state.score);
    updateStatus();
  }
}

function drawNextPiece(piece) {
  nextContext.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
  const palette = THEMES[activeTheme];
  const shape = piece.shape;
  const shapeRows = shape.length;
  const shapeCols = shape[0].length;
  const offsetX = Math.floor((nextCanvas.width - shapeCols * PREVIEW_BLOCK_SIZE) / 2);
  const offsetY = Math.floor((nextCanvas.height - shapeRows * PREVIEW_BLOCK_SIZE) / 2);

  shape.forEach((row, y) => {
    row.forEach((cell, x) => {
      if (cell === 0) {
        return;
      }
      nextContext.fillStyle = palette[piece.type];
      nextContext.fillRect(
        offsetX + x * PREVIEW_BLOCK_SIZE,
        offsetY + y * PREVIEW_BLOCK_SIZE,
        PREVIEW_BLOCK_SIZE,
        PREVIEW_BLOCK_SIZE
      );
      nextContext.strokeStyle = "#111827";
      nextContext.strokeRect(
        offsetX + x * PREVIEW_BLOCK_SIZE,
        offsetY + y * PREVIEW_BLOCK_SIZE,
        PREVIEW_BLOCK_SIZE,
        PREVIEW_BLOCK_SIZE
      );
    });
  });
}

function lockCurrentPiece() {
  mergePiece(state.board, state.currentPiece);
  const lines = clearLines(state.board);
  if (lines > 0) {
    state.score += lines * 100;
    updateScore();
  }
  spawnNextPiece();
}

function tryMove(dx, dy) {
  if (!state.running || state.paused) {
    return false;
  }
  if (canPlace(state.board, state.currentPiece, dx, dy)) {
    state.currentPiece.x += dx;
    state.currentPiece.y += dy;
    return true;
  }
  if (dy > 0) {
    lockCurrentPiece();
  }
  return false;
}

function tryRotate() {
  if (!state.running || state.paused) {
    return;
  }
  const rotated = rotateMatrix(state.currentPiece.shape);
  if (canPlace(state.board, state.currentPiece, 0, 0, rotated)) {
    state.currentPiece.shape = rotated;
  }
}

function handleKeyDown(event) {
  switch (event.key) {
    case "ArrowLeft":
      event.preventDefault();
      tryMove(-1, 0);
      break;
    case "ArrowRight":
      event.preventDefault();
      tryMove(1, 0);
      break;
    case "ArrowDown":
      event.preventDefault();
      tryMove(0, 1);
      break;
    case "ArrowUp":
    case " ":
      event.preventDefault();
      tryRotate();
      break;
    case "p":
    case "P":
      if (state.running) {
        state.paused = !state.paused;
        updateStatus();
      }
      break;
    default:
      break;
  }
}

function resetGame() {
  state.board = createBoard();
  state.currentPiece = randomPiece();
  state.nextPiece = randomPiece();
  state.score = 0;
  state.running = true;
  state.paused = false;
  state.dropAccumulator = 0;
  state.lastTimestamp = 0;
  updateScore();
  updateStatus();
}

function handleThemeChange(event) {
  setTheme(event.target.value);
}

function tick(timestamp) {
  if (state.lastTimestamp === 0) {
    state.lastTimestamp = timestamp;
  }
  const delta = timestamp - state.lastTimestamp;
  state.lastTimestamp = timestamp;

  if (state.running && !state.paused) {
    state.dropAccumulator += delta;
    if (state.dropAccumulator >= DROP_INTERVAL_MS) {
      state.dropAccumulator = 0;
      tryMove(0, 1);
    }
  }

  drawBoard(state.board);
  if (state.running) {
    drawPiece(state.currentPiece);
  }
  drawNextPiece(state.nextPiece);

  requestAnimationFrame(tick);
}

document.addEventListener("keydown", handleKeyDown);
restartButton.addEventListener("click", resetGame);
themeSelect.addEventListener("change", handleThemeChange);

themeSelect.value = activeTheme;

updateScore();
updateStatus();
requestAnimationFrame(tick);
