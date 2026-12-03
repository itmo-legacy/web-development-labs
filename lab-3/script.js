// 0. LocalStorage
// Records
function saveRecords() {
    localStorage.setItem("records", JSON.stringify(records));
}
function loadRecords() {
    const saved_records = localStorage.getItem("records");
    if (saved_records === null) { return; }
        const parsed_records = JSON.parse(saved_records);

    if (Array.isArray(parsed_records)) {
        records = parsed_records.filter(value => Number.isFinite(value) && value >= 0);
    }    
}

// Board
function saveGame() {
    localStorage.setItem("game_board", JSON.stringify(board));
    localStorage.setItem("game_score", String(score));
    localStorage.setItem("game_history", JSON.stringify(history));
}
function loadGame() {
    const saved_board = localStorage.getItem("game_board");
    if (saved_board === null) { return false; }
    const loaded_board = JSON.parse(saved_board);

    if (!Array.isArray(loaded_board) ||
        loaded_board.length !== SIZE ||
        loaded_board.some(row => !Array.isArray(row) || row.length !== SIZE)) {
        return false;
    }
    board = loaded_board;
    const saved_score = Number(localStorage.getItem("game_score"));
    score = Number.isFinite(saved_score) && saved_score >= 0 ? saved_score : 0;

    const saved_history = localStorage.getItem("game_history");
    if (saved_history !== null) { history = JSON.parse(saved_history); }
    return true;
}


// 1. Generate 4x4 field
let history = [];
// 1.1 Create background
// While hanging SIZE var you also should change grid in CSS in repeat(4, 1fr)
const SIZE = 4;
const grid_background = document.querySelector("#grid-background");
const tiles_layer = document.querySelector("#tiles-layer");

// Genereting field
for (let row = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++) {
        const cell = document.createElement("div");
        cell.classList.add("cell");
        grid_background.append(cell);
    }
}

// 1.2 Create tiles matrix
let board = [];
for (let i = 0; i < SIZE; i++) { board.push(Array(SIZE).fill(0)); }

// 1.3 Tiles functions
const GAP = 10;
// Move tile
function setTilePosition(tile, row, col) {
    const cell_size = (tiles_layer.clientWidth - GAP * (SIZE - 1)) / SIZE;
    const x = col * (cell_size + GAP);
    const y = row * (cell_size + GAP);
    tile.style.width = `${cell_size}px`;
    tile.style.transform = `translate(${x}px, ${y}px)`;
}

// Recreate tiles
function renderBoard() {
    tiles_layer.replaceChildren();
    for (let row = 0; row < SIZE; row++) {
        for (let col = 0; col < SIZE; col++) {
            if (board[row][col] === 0) { continue; }
            const tile = document.createElement("div");
            tile.classList.add("tile");
            tile.textContent = board[row][col];
            tile.dataset.row = row;
            tile.dataset.col = col;
            tile.dataset.value = board[row][col];
            setTilePosition(tile, row, col);
            tiles_layer.append(tile);
        }
    }
}

// Move tiles 
function updateTilePositions() {
    const tiles = tiles_layer.querySelectorAll(".tile");
    tiles.forEach(tile => { setTilePosition(tile, Number(tile.dataset.row), Number(tile.dataset.col)); });
}

let is_animating = false;
let is_game_over = false;



// 2. Generate a new tile in a random empty cell
function spawnTile() {
    const empty_cells = [];
    for (let row = 0; row < SIZE; row++) {
        for (let col = 0; col < SIZE; col++) {
            if (board[row][col] === 0) {
                empty_cells.push([row, col]);
            }
        }
    }
    if (empty_cells.length === 0) { return; }

    // Same as randint(0,1) * len(array)
    const [row, col] = empty_cells[Math.floor(Math.random() * empty_cells.length)];
    board[row][col] = Math.random() < 0.9 ? 2 : 4;
}



// 3. Line handler
function processLine(coords) {
    const tiles = coords.map( ([row, col]) => ({ value: board[row][col], from: [[row, col]] }) ).filter(tile => tile.value !== 0);
    const result = [];

    // [2,2,2] => [4,2]
    for (let i = 0; i < tiles.length; i++) {
        if (i + 1 < tiles.length && tiles[i].value === tiles[i + 1].value) {
            result.push({ value: tiles[i].value * 2, from: [...tiles[i].from, ...tiles[i + 1].from] });
            i++;
        } else { result.push(tiles[i]); }
    }

    // [4,2] => [4,2,0,0]
    while (result.length < SIZE) {
        result.push({ value: 0, from: [] });
    }
    return result;
}



// 4. Move and stats
const score_element = document.querySelector("#score");
const best_score_element = document.querySelector("#best-score");
let records = [];
let score = 0;

function moveBoard(direction) {
    const new_board = [];
    for (let i = 0; i < SIZE; i++) { new_board.push(Array(SIZE).fill(0)); }
    const movements = [];
    let score_gain = 0;

    // Create lines for line handler
    for (let line = 0; line < SIZE; line++) {
        const coords = [];
        for (let step = 0; step < SIZE; step++) {
            let row;
            let col;
            switch (direction) {
                case "ArrowLeft":
                    row = line;
                    col = step;
                    break;
                case "ArrowRight":
                    row = line;
                    col = SIZE - 1 - step;
                    break;
                case "ArrowUp":
                    row = step;
                    col = line;
                    break;
                case "ArrowDown":
                    row = SIZE - 1 - step;
                    col = line;
                    break;
            }
            coords.push([row, col]);
        }

        // Handle the lines
        const result = processLine(coords);
        result.forEach((tile, index) => {
            const [row, col] = coords[index];
            new_board[row][col] = tile.value;

            if (tile.from.length > 1) {
                score_gain += tile.value;
            }

            if (tile.value !== 0) {
                movements.push({
                    value: tile.value,
                    from: tile.from,
                    to: [row, col]
                });
            }
        });
    }

    const board_changed = new_board.some((row, r) =>
        row.some((value, c) => value !== board[r][c])
    );

    if (!board_changed) {
        if (isLose()) { finishGame(); }
        return;
    }
    history.push({board: board.map(row => [...row]), score: score});
    score += score_gain;
    score_element.textContent = score;

    is_animating = true;
    board = new_board;
    updateUndoButton();

    movements.forEach(movement => {
        movement.from.forEach(([from_row, from_col]) => {
            const tile = tiles_layer.querySelector(
                `[data-row="${from_row}"][data-col="${from_col}"]`
            );

            if (tile) {
                setTilePosition(tile, movement.to[0], movement.to[1]);
            }
        });
    });

    setTimeout(() => {
        spawnTile();
        renderBoard();
        saveGame();
        is_animating = false;
        if (is_game_over) { return; }
        updateUndoButton();
    }, 200);
}



// 5. Lose
const game_over_screen = document.querySelector("#game-over");
const restart_button = document.querySelector("#restart-button");

function isLose() {
    for (let row = 0; row < SIZE; row++) {
        for (let col = 0; col < SIZE; col++) {
            if (board[row][col] === 0)
            { return false; }
            if (row + 1 < SIZE && board[row][col] === board[row + 1][col] ||
                col + 1 < SIZE && board[row][col] === board[row][col + 1])
            { return false; }
        }
    }
    return true;
}
function updateBestScore() {
    const best_score = records.length > 0 ? Math.max(...records) : 0;
    best_score_element.textContent = best_score;
}
function finishGame() {
    if (is_game_over) { return; }
    is_game_over = true;
    localStorage.setItem("game_over", "true");
    records.push(score);
    saveRecords();
    updateBestScore();
    showGameOver();
}
function showGameOver() {
    game_over_screen.hidden = false;
}
function newGame() {
    board = [];
    history = [];
    is_game_over = false;
    updateUndoButton();
    for (let i = 0; i < SIZE; i++) {board.push(Array(SIZE).fill(0));}
    score = 0;
    score_element.textContent = score;
    is_animating = false;
    game_over_screen.hidden = true;
    localStorage.removeItem("game_over");
    for (let i = 0; i < Math.floor(Math.random() * 4) + 1; i++) {
        spawnTile();
    }
    renderBoard();
    saveGame();
}
restart_button.addEventListener("click", newGame);
const undo_button = document.querySelector("#undo-button");
function undoMove() {
    if (is_animating || history.length === 0) { return; }
    const previous_state = history.pop();
    if (is_game_over) {
        if (records.length > 0 && records[records.length - 1] === score) {
            records.pop();
            saveRecords();
            updateBestScore();
        }
        is_game_over = false;
        game_over_screen.hidden = true;
        localStorage.removeItem("game_over");
    }
    board = previous_state.board.map(row => [...row]);
    score = previous_state.score;
    score_element.textContent = score;
    renderBoard();
    saveGame();
    updateUndoButton();
}
function updateUndoButton() {
    undo_button.disabled = history.length === 0 || is_animating;
}
undo_button.addEventListener("click", undoMove);
function handleMove(direction) {
    if (is_animating || is_game_over) { return; }
    moveBoard(direction);
}



// 6. Start
loadRecords();
updateBestScore();

// 1-3 Random tiles
if(!loadGame()){
    newGame();
} else {
    score_element.textContent = score;
    renderBoard();
    if (localStorage.getItem("game_over") === "true") {
        is_game_over = true;
        showGameOver();
    } else if (isLose()) { finishGame(); }
}
updateUndoButton();

if (isLose()) { finishGame(); }
score_element.textContent = score;
renderBoard();
window.addEventListener("resize", () => { if (is_animating) { return; } updateTilePositions(); });

// Arrows
document.addEventListener("keydown", function(event) {
    // Only-arrows-trigger + prevent page scrolling
    const arrows = [
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight"
    ];
    if (!arrows.includes(event.key)) { return; }
    event.preventDefault();    
    handleMove(event.key);
});



// 7. Records 2.0
const leaderboard_button = document.querySelector("#leaderboard-button");
const leaderboard_dialog = document.querySelector("#leaderboard-dialog");
const leaderboard_body = document.querySelector("#leaderboard-body");
const close_leaderboard_button = document.querySelector("#close-leaderboard-button");
function renderLeaderboard() {
    leaderboard_body.replaceChildren();
    const top_records = [...records].sort((a, b) => b - a).slice(0, 10);
    if (top_records.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 2;
        cell.textContent = "Пусто";
        row.append(cell);
        leaderboard_body.append(row);
        return;
    }
    top_records.forEach((record, index) => {
        const row = document.createElement("tr");
        const place_cell = document.createElement("td");
        const score_cell = document.createElement("td");
        place_cell.textContent = index + 1;
        score_cell.textContent = record;
        row.append(place_cell, score_cell);
        leaderboard_body.append(row);
    });
}
leaderboard_button.addEventListener("click", () => {
    renderLeaderboard();
    leaderboard_dialog.showModal();
});
close_leaderboard_button.addEventListener("click", () => {
    leaderboard_dialog.close();
});



// 8. TELEPHONE
const mobile_controls = document.querySelector("#mobile-controls");
mobile_controls.querySelectorAll("button").forEach(button => {
    button.addEventListener("click", () => {
        handleMove(button.dataset.direction);
    });
});