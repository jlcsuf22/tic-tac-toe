(() => {
  const WIN_LINES = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ];

  const state = {
    board: Array(9).fill(null),
    currentPlayer: "X",
    mode: "ai", // "ai" | "pvp"
    difficulty: "medium", // "easy" | "medium" | "hard"
    humanMark: "X",
    gameOver: false,
    winningLine: null,
    aiTimer: null,
    scores: { X: 0, O: 0, draw: 0 },
  };

  const cells = Array.from(document.querySelectorAll(".cell"));
  const statusEl = document.getElementById("status");
  const modeButtons = Array.from(document.querySelectorAll("[data-mode]"));
  const markButtons = Array.from(document.querySelectorAll("[data-mark]"));
  const aiOptionsEl = document.getElementById("ai-options");
  const difficultySelect = document.getElementById("difficulty-select");
  const scoreXEl = document.getElementById("score-x");
  const scoreOEl = document.getElementById("score-o");
  const scoreDrawEl = document.getElementById("score-draw");
  const labelXEl = document.getElementById("label-x");
  const labelOEl = document.getElementById("label-o");
  const newRoundBtn = document.getElementById("new-round-btn");
  const resetScoreBtn = document.getElementById("reset-score-btn");

  function aiMark() {
    return state.humanMark === "X" ? "O" : "X";
  }

  function findWinner(board) {
    for (const line of WIN_LINES) {
      const [a, b, c] = line;
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        return { winner: board[a], line };
      }
    }
    return null;
  }

  function getAvailableMoves(board) {
    const moves = [];
    for (let i = 0; i < board.length; i++) {
      if (board[i] === null) moves.push(i);
    }
    return moves;
  }

  function minimax(board, depth, isMaximizing, aiPlayer, humanPlayer) {
    const result = findWinner(board);
    if (result) {
      return result.winner === aiPlayer ? 10 - depth : depth - 10;
    }

    const available = getAvailableMoves(board);
    if (available.length === 0) return 0;

    if (isMaximizing) {
      let bestScore = -Infinity;
      for (const idx of available) {
        board[idx] = aiPlayer;
        bestScore = Math.max(
          bestScore,
          minimax(board, depth + 1, false, aiPlayer, humanPlayer)
        );
        board[idx] = null;
      }
      return bestScore;
    }

    let bestScore = Infinity;
    for (const idx of available) {
      board[idx] = humanPlayer;
      bestScore = Math.min(
        bestScore,
        minimax(board, depth + 1, true, aiPlayer, humanPlayer)
      );
      board[idx] = null;
    }
    return bestScore;
  }

  function pickBestMove(board, aiPlayer, humanPlayer) {
    const available = getAvailableMoves(board);
    // Use center first on an empty board to avoid unnecessary full-tree search.
    if (available.length === 9) return 4;

    let bestScore = -Infinity;
    let bestMoves = [];

    for (const idx of available) {
      board[idx] = aiPlayer;
      const score = minimax(board, 0, false, aiPlayer, humanPlayer);
      board[idx] = null;

      if (score > bestScore) {
        bestScore = score;
        bestMoves = [idx];
      } else if (score === bestScore) {
        bestMoves.push(idx);
      }
    }

    return bestMoves[Math.floor(Math.random() * bestMoves.length)];
  }

  function pickImmediateWinOrBlock(board, aiPlayer, humanPlayer) {
    const available = getAvailableMoves(board);

    for (const player of [aiPlayer, humanPlayer]) {
      for (const idx of available) {
        board[idx] = player;
        const win = findWinner(board);
        board[idx] = null;
        if (win) return idx;
      }
    }
    return null;
  }

  function chooseAiMove() {
    const available = getAvailableMoves(state.board);
    if (available.length === 0) return null;

    const aiPlayer = aiMark();
    const humanPlayer = state.humanMark;

    if (state.difficulty === "easy") {
      return available[Math.floor(Math.random() * available.length)];
    }

    if (state.difficulty === "medium") {
      const tactical = pickImmediateWinOrBlock([...state.board], aiPlayer, humanPlayer);
      if (tactical !== null) return tactical;
      if (Math.random() < 0.5) {
        return pickBestMove([...state.board], aiPlayer, humanPlayer);
      }
      return available[Math.floor(Math.random() * available.length)];
    }

    return pickBestMove([...state.board], aiPlayer, humanPlayer);
  }

  function isAiTurn() {
    return (
      state.mode === "ai" &&
      !state.gameOver &&
      state.currentPlayer === aiMark()
    );
  }

  function clearPendingAi() {
    if (state.aiTimer !== null) {
      clearTimeout(state.aiTimer);
      state.aiTimer = null;
    }
  }

  function makeMove(index) {
    if (state.gameOver || state.board[index] !== null) return;

    state.board[index] = state.currentPlayer;
    const result = findWinner(state.board);

    if (result) {
      state.gameOver = true;
      state.winningLine = result.line;
      state.scores[result.winner] += 1;
    } else if (getAvailableMoves(state.board).length === 0) {
      state.gameOver = true;
      state.scores.draw += 1;
    } else {
      state.currentPlayer = state.currentPlayer === "X" ? "O" : "X";
    }

    render();
    scheduleAiIfNeeded();
  }

  function scheduleAiIfNeeded() {
    clearPendingAi();
    if (!isAiTurn()) return;

    state.aiTimer = window.setTimeout(() => {
      state.aiTimer = null;
      const move = chooseAiMove();
      if (move !== null) {
        makeMove(move);
      }
    }, 260);
  }

  function startNewRound() {
    clearPendingAi();
    state.board = Array(9).fill(null);
    state.currentPlayer = "X";
    state.gameOver = false;
    state.winningLine = null;
    render();
    scheduleAiIfNeeded();
  }

  function resetScores() {
    state.scores = { X: 0, O: 0, draw: 0 };
    startNewRound();
  }

  function updateLabels() {
    if (state.mode === "ai") {
      labelXEl.textContent = state.humanMark === "X" ? "You (X)" : "Computer (X)";
      labelOEl.textContent = state.humanMark === "O" ? "You (O)" : "Computer (O)";
    } else {
      labelXEl.textContent = "Player X";
      labelOEl.textContent = "Player O";
    }
  }

  function formatPlayerName(mark) {
    if (state.mode === "pvp") return `Player ${mark}`;
    return mark === state.humanMark ? `You (${mark})` : `Computer (${mark})`;
  }

  function render() {
    updateLabels();
    scoreXEl.textContent = String(state.scores.X);
    scoreOEl.textContent = String(state.scores.O);
    scoreDrawEl.textContent = String(state.scores.draw);

    const winSet = new Set(state.winningLine || []);
    const lockBoard = state.gameOver || isAiTurn();

    cells.forEach((cell, idx) => {
      const value = state.board[idx];
      const row = Math.floor(idx / 3) + 1;
      const col = (idx % 3) + 1;

      cell.textContent = value || "";
      cell.classList.toggle("x", value === "X");
      cell.classList.toggle("o", value === "O");
      cell.classList.toggle("win-cell", winSet.has(idx));
      cell.disabled = lockBoard || value !== null;
      cell.setAttribute(
        "aria-label",
        `Row ${row}, Column ${col}, ${value ? value : "empty"}`
      );
    });

    statusEl.className = "status";
    if (state.winningLine) {
      const winner = state.board[state.winningLine[0]];
      statusEl.classList.add("win");
      statusEl.textContent =
        state.mode === "ai" && winner === state.humanMark
          ? "You win!"
          : state.mode === "ai"
          ? "Computer wins!"
          : `Player ${winner} wins!`;
    } else if (state.gameOver) {
      statusEl.classList.add("draw");
      statusEl.textContent = "It's a draw!";
    } else {
      statusEl.classList.add(state.currentPlayer === "X" ? "x-turn" : "o-turn");
      statusEl.textContent = isAiTurn()
        ? `${formatPlayerName(state.currentPlayer)} is thinking...`
        : `${formatPlayerName(state.currentPlayer)}'s turn`;
    }
  }

  cells.forEach((cell) => {
    cell.addEventListener("click", () => {
      if (isAiTurn()) return;
      const idx = Number(cell.dataset.index);
      makeMove(idx);
    });
  });

  modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextMode = btn.dataset.mode;
      if (nextMode === state.mode) return;
      state.mode = nextMode;
      modeButtons.forEach((b) => b.classList.toggle("active", b === btn));
      aiOptionsEl.classList.toggle("hidden", state.mode === "pvp");
      resetScores();
    });
  });

  markButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextMark = btn.dataset.mark;
      if (nextMark === state.humanMark) return;
      state.humanMark = nextMark;
      markButtons.forEach((b) => b.classList.toggle("active", b === btn));
      resetScores();
    });
  });

  difficultySelect.addEventListener("change", () => {
    state.difficulty = difficultySelect.value;
    startNewRound();
  });

  newRoundBtn.addEventListener("click", startNewRound);
  resetScoreBtn.addEventListener("click", resetScores);

  render();
})();
