// 1. Generate 4x4 field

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
function set_tile_position(tile, row, col) {
    const cell_size = (tiles_layer.clientWidth - GAP * (SIZE - 1)) / SIZE;
    const x = col * (cell_size + GAP);
    const y = row * (cell_size + GAP);
    tile.style.width = `${cell_size}px`;
    tile.style.transform = `translate(${x}px, ${y}px)`;
}

// Recreate tiles
function render_board() {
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
            set_tile_position(tile, row, col);
            tiles_layer.append(tile);
        }
    }
}

// Move tiles 
function update_tile_positions() {
    const tiles = tiles_layer.querySelectorAll(".tile");
    tiles.forEach(tile => { set_tile_position(tile, Number(tile.dataset.row), Number(tile.dataset.col)); });
}

let is_animating = false;



// 2. Generate a new tile in a random empty cell
function spawn_tile() {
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
function process_line(coords) {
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



// 4. Move
function move_board(direction) {
    const new_board = [];
    for (let i = 0; i < SIZE; i++) { new_board.push(Array(SIZE).fill(0)); }
    const movements = [];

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
        const result = process_line(coords);
        result.forEach((tile, index) => {
            const [row, col] = coords[index];
            new_board[row][col] = tile.value;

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

    if (!board_changed) { return; }

    is_animating = true;
    board = new_board;

    movements.forEach(movement => {
        movement.from.forEach(([from_row, from_col]) => {
            const tile = tiles_layer.querySelector(
                `[data-row="${from_row}"][data-col="${from_col}"]`
            );

            if (tile) {
                set_tile_position(tile, movement.to[0], movement.to[1]);
            }
        });
    });

    setTimeout(() => {
        spawn_tile();
        render_board();
        is_animating = false;
    }, 200);
}



// 5. Stats and start
const score_element = document.querySelector("#score");
const best_score_element = document.querySelector("#best-score");
let score = 0;

// 1-3 Random tiles
for(let i = 0; i < Math.floor(Math.random() * 4) + 1; i++){
    spawn_tile();
}
render_board();
window.addEventListener("resize", () => { if (is_animating) { return; } update_tile_positions; });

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
    if (is_animating) { return; }
    move_board(event.key);
});