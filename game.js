const boardEl = document.getElementById("board");
const minesCountEl = document.getElementById("mines-count");
const timerEl = document.getElementById("timer");
const statusMsgEl = document.getElementById("status-msg");
const resetBtn = document.getElementById("reset-btn");
const diffBtns = document.querySelectorAll(".diff-btn");

let rows = 9;
let cols = 9;
let totalMines = 10;
let grid = [];
let gameOver = false;
let firstClick = true;
let flagsPlaced = 0;
let timer = 0;
let timerInterval = null;

function initGame() {
  clearInterval(timerInterval);
  timer = 0;
  timerEl.textContent = "0";
  gameOver = false;
  firstClick = true;
  flagsPlaced = 0;
  minesCountEl.textContent = totalMines;
  statusMsgEl.textContent = "اضغط على أي مربع لبدء الفحص، وكليك يمين لوضع علم تحذير 🚩";

  boardEl.style.gridTemplateColumns = `repeat(${cols}, 32px)`;
  boardEl.innerHTML = "";
  grid = [];

  for (let r = 0; r < rows; r++) {
    const rowArr = [];
    for (let c = 0; c < cols; c++) {
      const cellEl = document.createElement("div");
      cellEl.classList.add("cell");
      cellEl.addEventListener("click", () => handleCellClick(r, c));
      cellEl.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        toggleFlag(r, c);
      });
      boardEl.appendChild(cellEl);
      rowArr.push({
        r, c,
        isMine: false,
        revealed: false,
        flagged: false,
        adjacent: 0,
        el: cellEl
      });
    }
    grid.push(rowArr);
  }
}

function placeMines(safeR, safeC) {
  let placed = 0;
  while (placed < totalMines) {
    const r = Math.floor(Math.random() * rows);
    const c = Math.floor(Math.random() * cols);
    if ((r === safeR && c === safeC) || grid[r][c].isMine) continue;
    grid[r][c].isMine = true;
    placed++;
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!grid[r][c].isMine) {
        grid[r][c].adjacent = countAdjacentMines(r, c);
      }
    }
  }
}

function countAdjacentMines(r, c) {
  let count = 0;
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc].isMine) {
        count++;
      }
    }
  }
  return count;
}

function handleCellClick(r, c) {
  if (gameOver) return;
  const cell = grid[r][c];
  if (cell.revealed || cell.flagged) return;

  if (firstClick) {
    firstClick = false;
    placeMines(r, c);
    timerInterval = setInterval(() => {
      timer++;
      timerEl.textContent = timer;
    }, 1000);
  }

  if (cell.isMine) {
    revealAllMines();
    gameOver = true;
    clearInterval(timerInterval);
    statusMsgEl.textContent = "💥 تم لمس برميل مضغوط في مستودع أسوان! حاول مرة تانية.";
    return;
  }

  revealCell(r, c);
  checkWin();
}

function revealCell(r, c) {
  const cell = grid[r][c];
  if (cell.revealed || cell.flagged) return;

  cell.revealed = true;
  cell.el.classList.add("revealed");

  if (cell.adjacent > 0) {
    cell.el.textContent = cell.adjacent;
  } else {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
          revealCell(nr, nc);
        }
      }
    }
  }
}

function toggleFlag(r, c) {
  if (gameOver) return;
  const cell = grid[r][c];
  if (cell.revealed) return;

  cell.flagged = !cell.flagged;
  cell.el.textContent = cell.flagged ? "🚩" : "";
  flagsPlaced += cell.flagged ? 1 : -1;
  minesCountEl.textContent = totalMines - flagsPlaced;
}

function revealAllMines() {
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c].isMine) {
        grid[r][c].el.classList.add("mine");
        grid[r][c].el.textContent = "🛢️";
      }
    }
  }
}

function checkWin() {
  let revealedCount = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c].revealed) revealedCount++;
    }
  }
  if (revealedCount === rows * cols - totalMines) {
    gameOver = true;
    clearInterval(timerInterval);
    statusMsgEl.textContent = `✅ تم تأمين مستودع أسوان بالكامل في ${timer} ثانية!`;
  }
}

resetBtn.addEventListener("click", initGame);

diffBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    diffBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    rows = Number(btn.dataset.rows);
    cols = Number(btn.dataset.cols);
    totalMines = Number(btn.dataset.mines);
    initGame();
  });
});

initGame();
