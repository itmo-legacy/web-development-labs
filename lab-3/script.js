// 1. Generate 4x4 field

// While hanging SIZE var you also should change grid in CSS in repeat(4, 1fr)
const SIZE = 4;
const game_board = document.querySelector("#game-board");

// Genereting field
for (let row = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++) {
        const cell = document.createElement("div");
        cell.classList.add("cell");
        cell.dataset.row = row;
        cell.dataset.col = col;
        game_board.append(cell);
    }
}



// 2. Stats

const score_element = document.querySelector("#score");
const best_score_element = document.querySelector("#best-score");
let score = 0;

// Arrows
document.addEventListener("keydown", function(event) {
    const arrows = [
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight"
    ];
    if (!arrows.includes(event.key)) {
        return;
    }
    // No scrolling
    event.preventDefault();
    // Increase score
    score++;
    score_element.textContent = score;
});