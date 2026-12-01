// 1. Generate 4x4 field

// While hanging SIZE var you also should change grid in CSS in repeat(4, 1fr)
const SIZE = 4;
const grid_background = document.querySelector("#grid-background");
const tiles_layer = document.querySelector("#tiles-layer");

// Genereting field
for (let row = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++) {
        const cell = document.createElement("div");
        cell.classList.add("cell");
        cell.dataset.row = row;
        cell.dataset.col = col;
        grid_background.append(cell);
    }
}

// 1.1 Create starting tile
let tile = {value: 2, row: 1, col: 1};
const tile_element = document.createElement("div");
tile_element.classList.add("tile");
tile_element.textContent = tile.value;
tiles_layer.append(tile_element);

// 1.2. Update tile position
const GAP = 10;
function update_tile_position() {
    const cell_size = (tiles_layer.clientWidth - GAP * (SIZE - 1)) / SIZE;
    const x = tile.col * (cell_size + GAP);
    const y = tile.row * (cell_size + GAP);
    tile_element.style.width = `${cell_size}px`;
    tile_element.style.height = `${cell_size}px`;
    tile_element.style.transform = `translate(${x}px, ${y}px)`;
}

update_tile_position();
window.addEventListener("resize", update_tile_position);



// 2. Stats

const score_element = document.querySelector("#score");
const best_score_element = document.querySelector("#best-score");
let score = 0;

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
    
    // Calculate new position
    switch (event.key) {
        case "ArrowUp":
            tile.row = 0;
            break;
        case "ArrowDown":
            tile.row = SIZE - 1;
            break;
        case "ArrowLeft":
            tile.col = 0;
            break;
        case "ArrowRight":
            tile.col = SIZE - 1;
            break;
    }
    update_tile_position();
});