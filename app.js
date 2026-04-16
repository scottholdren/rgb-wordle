const WORDS = [
  "apple", "beach", "bloom", "brave", "brick", "cabin", "candy", "charm",
  "chess", "cloud", "coral", "crane", "crown", "dance", "delta", "dream",
  "eager", "earth", "ember", "fable", "flame", "flora", "frame", "fresh",
  "giant", "glade", "glint", "grape", "grasp", "green", "happy", "harsh",
  "honey", "ivory", "jazzy", "jelly", "knack", "label", "laser", "lemon",
  "light", "lucky", "lunar", "magic", "maple", "metal", "miner", "mirth",
  "model", "movie", "noble", "north", "ocean", "olive", "orbit", "paint",
  "pearl", "phase", "piano", "pilot", "plaid", "plant", "plume", "prism",
  "quest", "quick", "quiet", "rally", "raven", "river", "robot", "royal",
  "scale", "shine", "shore", "skill", "smile", "sound", "spice", "spore",
  "stack", "stare", "stone", "storm", "table", "tempo", "tiger", "torch",
  "trace", "trail", "ultra", "vivid", "whale", "wheat", "world", "yacht",
  "young", "zesty"
];

const MAX_GUESSES = 6;
const WORD_LENGTH = 5;
const MAX_DISTANCE = WORD_LENGTH - 1;
const KEYBOARD_ROWS = [
  ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
  ["a", "s", "d", "f", "g", "h", "j", "k", "l"],
  ["enter", "z", "x", "c", "v", "b", "n", "m", "backspace"]
];

const boardEl = document.querySelector("#board");
const keyboardEl = document.querySelector("#keyboard");
const statusEl = document.querySelector("#status");
const newGameEl = document.querySelector("#new-game");

let solution = "";
let currentRow = 0;
let currentGuess = "";
let guesses = [];
let gameOver = false;
let keyboardHints = new Map();

function pickWord() {
  return WORDS[Math.floor(Math.random() * WORDS.length)];
}

function buildBoard() {
  boardEl.innerHTML = "";

  for (let row = 0; row < MAX_GUESSES; row += 1) {
    const rowEl = document.createElement("div");
    rowEl.className = "row";

    for (let col = 0; col < WORD_LENGTH; col += 1) {
      const tile = document.createElement("div");
      tile.className = "tile";
      tile.dataset.row = String(row);
      tile.dataset.col = String(col);
      rowEl.appendChild(tile);
    }

    boardEl.appendChild(rowEl);
  }
}

function buildKeyboard() {
  keyboardEl.innerHTML = "";

  KEYBOARD_ROWS.forEach((row) => {
    const rowEl = document.createElement("div");
    rowEl.className = "key-row";

    row.forEach((key) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `key${key.length > 1 ? " wide" : ""}`;
      button.dataset.key = key;
      button.textContent = key === "backspace" ? "del" : key;
      rowEl.appendChild(button);
    });

    keyboardEl.appendChild(rowEl);
  });
}

function setStatus(message) {
  statusEl.textContent = message;
}

function resetGame() {
  solution = pickWord();
  currentRow = 0;
  currentGuess = "";
  guesses = [];
  gameOver = false;
  keyboardHints = new Map();
  buildBoard();
  buildKeyboard();
  setStatus("Enter a five-letter word.");
}

function getTile(row, col) {
  return boardEl.querySelector(`[data-row="${row}"][data-col="${col}"]`);
}

function updateBoardPreview() {
  for (let row = 0; row < MAX_GUESSES; row += 1) {
    const guess = row === currentRow ? currentGuess : guesses[row]?.guess ?? "";

    for (let col = 0; col < WORD_LENGTH; col += 1) {
      const tile = getTile(row, col);
      const char = guess[col] ?? "";
      tile.textContent = char;
      tile.classList.toggle("filled", Boolean(char));
    }
  }
}

function scoreDistance(distance) {
  if (MAX_DISTANCE === 0) {
    return 255;
  }

  return Math.round(255 * (1 - distance / MAX_DISTANCE));
}

function scoreDirection(distance) {
  if (MAX_DISTANCE === 0) {
    return 255;
  }

  return Math.round(128 + (distance / MAX_DISTANCE) * 127);
}

function evaluateGuess(guess, answer) {
  const result = Array.from({ length: WORD_LENGTH }, (_, index) => ({
    letter: guess[index],
    matchedIndex: -1,
    distance: null,
    color: { r: 18, g: 26, b: 36 }
  }));

  const answerChars = answer.split("");
  const unmatchedAnswer = new Set();

  for (let index = 0; index < WORD_LENGTH; index += 1) {
    if (guess[index] === answerChars[index]) {
      result[index].matchedIndex = index;
      result[index].distance = 0;
    } else {
      unmatchedAnswer.add(index);
    }
  }

  for (let guessIndex = 0; guessIndex < WORD_LENGTH; guessIndex += 1) {
    if (result[guessIndex].matchedIndex !== -1) {
      continue;
    }

    const letter = guess[guessIndex];
    let bestIndex = -1;
    let bestDistance = Number.POSITIVE_INFINITY;

    unmatchedAnswer.forEach((answerIndex) => {
      if (answerChars[answerIndex] !== letter) {
        return;
      }

      const distance = Math.abs(answerIndex - guessIndex);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestIndex = answerIndex;
      }
    });

    if (bestIndex !== -1) {
      unmatchedAnswer.delete(bestIndex);
      result[guessIndex].matchedIndex = bestIndex;
      result[guessIndex].distance = bestDistance;
    }
  }

  result.forEach((entry, index) => {
    if (entry.matchedIndex === -1 || entry.distance === null) {
      return;
    }

    const distance = entry.distance;
    const blue = scoreDistance(distance);

    if (distance === 0) {
      entry.color = { r: 128, g: 128, b: 255 };
      return;
    }

    if (entry.matchedIndex < index) {
      entry.color = { r: scoreDirection(distance), g: 0, b: blue };
      return;
    }

    entry.color = { r: 0, g: scoreDirection(distance), b: blue };
  });

  return result;
}

function colorToCss(color) {
  return `rgb(${color.r}, ${color.g}, ${color.b})`;
}

function applyRevealedRow(rowIndex, evaluation) {
  evaluation.forEach((entry, colIndex) => {
    const tile = getTile(rowIndex, colIndex);
    tile.classList.add("revealed");
    tile.style.backgroundColor = colorToCss(entry.color);
    tile.style.borderColor = colorToCss(entry.color);
    tile.style.color = entry.color.b > 150 || entry.color.r + entry.color.g > 250 ? "#08111f" : "#f3f8ff";

    const previous = keyboardHints.get(entry.letter);
    const previousStrength = previous ? previous.color.r + previous.color.g + previous.color.b : -1;
    const nextStrength = entry.color.r + entry.color.g + entry.color.b;

    if (!previous || nextStrength >= previousStrength) {
      keyboardHints.set(entry.letter, entry);
    }
  });

  keyboardEl.querySelectorAll(".key").forEach((button) => {
    const hint = keyboardHints.get(button.dataset.key);
    if (!hint) {
      return;
    }

    button.classList.add("revealed");
    button.style.backgroundColor = colorToCss(hint.color);
    button.style.color = hint.color.b > 150 || hint.color.r + hint.color.g > 250 ? "#08111f" : "#f3f8ff";
  });
}

function submitGuess() {
  if (currentGuess.length !== WORD_LENGTH) {
    setStatus("Five letters required.");
    return;
  }

  const evaluation = evaluateGuess(currentGuess, solution);
  guesses.push({ guess: currentGuess, evaluation });
  applyRevealedRow(currentRow, evaluation);

  if (currentGuess === solution) {
    gameOver = true;
    setStatus(`Solved in ${currentRow + 1} ${currentRow === 0 ? "guess" : "guesses"}.`);
    return;
  }

  currentRow += 1;
  currentGuess = "";

  if (currentRow === MAX_GUESSES) {
    gameOver = true;
    setStatus(`Out of guesses. The word was ${solution.toUpperCase()}.`);
    return;
  }

  setStatus(`${MAX_GUESSES - currentRow} guesses left.`);
  updateBoardPreview();
}

function addLetter(letter) {
  if (gameOver || currentGuess.length >= WORD_LENGTH) {
    return;
  }

  currentGuess += letter;
  updateBoardPreview();
}

function removeLetter() {
  if (gameOver || currentGuess.length === 0) {
    return;
  }

  currentGuess = currentGuess.slice(0, -1);
  updateBoardPreview();
}

function handleKey(key) {
  const normalized = key.toLowerCase();

  if (normalized === "enter") {
    submitGuess();
    return;
  }

  if (normalized === "backspace") {
    removeLetter();
    return;
  }

  if (/^[a-z]$/.test(normalized)) {
    addLetter(normalized);
  }
}

document.addEventListener("keydown", (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) {
    return;
  }

  handleKey(event.key);
});

keyboardEl.addEventListener("click", (event) => {
  const key = event.target.closest(".key");
  if (!key) {
    return;
  }

  handleKey(key.dataset.key);
});

newGameEl.addEventListener("click", resetGame);

resetGame();
