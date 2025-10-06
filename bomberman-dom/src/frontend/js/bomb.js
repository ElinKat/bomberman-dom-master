import { append, removeElement } from "../../../framework/append.js";
import { getWebSocketService } from "./ws.js";
import { newElement } from "../../../framework/elements.js";
import { getStore, mergeStore, updateStore } from "../../../framework/state.js";
import { player } from "./enterPlayerName.js";

export let tileSize = 50; // Ensure this matches the CSS

// Consolidated initial state setup
mergeStore({
    flames: 1,       // Bomb explosion range
    maxBombs: 1,     // Initial bomb count
    bombCount: 0,    // Active bombs placed
    playerLives: 3,  // Initial player lives
    bombPassable: false
});

// Places a bomb at the player's position
export function placeBomb(playerX, playerY) {
    if (getStore().bombCount >= getStore().maxBombs) {
        console.log("Cannot place more bombs: ", getStore().bombCount, getStore().maxBombs);
        return;
    }

    const { x, y } = getBombLocation(playerX, playerY, tileSize);

    // Prevent bomb placement on an existing bomb
    const vdomMap = getStore().vdomMap.options.children;
    if (vdomMap[10 * (y / tileSize) + (x / tileSize)].options.attrs.class.includes('userBomb')) {
        return;
    }

    // Update state and notify the server
    updateStore({ bombCount: getStore().bombCount + 1 });
    getWebSocketService().sendMessage("playerBomb", {
        bombX: x,
        bombY: y,
        flames: getStore().flames,
        playerName: player,
    });
}

// Helper to determine the bomb location based on player's position
function getBombLocation(playerX, playerY, tileSize) {
    const bombX = tileSize * Math.floor((playerX + 23) / tileSize);
    const bombY = tileSize * Math.floor((playerY + 23) / tileSize);
    return { x: bombX, y: bombY };
}

// Places a bomb on the game map with an explosion timer
export function placeBombWithTimer(data) {
    const bomb = newElement({
        tag: "div",
        class: "userBomb",
        style: { top: `${data.bombY}px`, left: `${data.bombX}px` },
    });

    append("game-map", bomb);

    const vdomMap = getStore().vdomMap.options.children;
    vdomMap[10 * (data.bombY / tileSize) + (data.bombX / tileSize)].options.attrs.class += "userBomb";

    updateStore({ bombPassable: true });

    setTimeout(() => {
        explodeBomb(bomb, data);
    }, 3000); // 3 seconds
}

// Handles bomb explosion and cleanup
function explodeBomb(bombEl, data) {
    updateTiles(data.bombX, data.bombY, data.flames, "explosion", 3);

    setTimeout(() => {
        updateTiles(data.bombX, data.bombY, data.flames, "empty", 0);
    }, 500);

    removeElement(bombEl);

    if (player === data.playerName) {
        updateStore({ bombCount: getStore().bombCount - 1 });
    }
}

// Generalized tile update function for explosions and resetting
export function updateTiles(x, y, range, newValue, nrValue) {
    let mapTiles = getStore().gameMap;
    let vdomMap = getStore().vdomMap.options.children;

    const tileX = x / tileSize;
    const tileY = y / tileSize;

    // Update the central tile
    updateTile(tileX, tileY, newValue, nrValue, mapTiles, vdomMap);

    // Update surrounding tiles based on the range (flames)
    updateDirection(tileX, tileY, range, "right", newValue, nrValue, mapTiles, vdomMap);
    updateDirection(tileX, tileY, range, "left", newValue, nrValue, mapTiles, vdomMap);
    updateDirection(tileX, tileY, range, "up", newValue, nrValue, mapTiles, vdomMap);
    updateDirection(tileX, tileY, range, "down", newValue, nrValue, mapTiles, vdomMap);

    updateStore({ gameMap: mapTiles });
}

// Helper function to update individual tiles
function updateTile(x, y, newValue, nrValue, mapTiles, vdomMap) {
    if (x >= 0 && x < 10 && y >= 0 && y < 10) { // Boundary check
        mapTiles[y][x] = nrValue;
        vdomMap[10 * y + x].options.attrs.class = "tile " + newValue;
    }
}

// Generalized direction update for tile explosion (right, left, up, down)
function updateDirection(tileX, tileY, range, direction, newValue, nrValue, mapTiles, vdomMap) {
    for (let j = 1; j <= range; j++) {
        let nextX = tileX;
        let nextY = tileY;

        if (direction === "right") nextX += j;
        else if (direction === "left") nextX -= j;
        else if (direction === "up") nextY -= j;
        else if (direction === "down") nextY += j;

        if (nextX < 0 || nextX >= 10 || nextY < 0 || nextY >= 10) break; // Bounds check

        const tile = mapTiles[nextY][nextX];
        if (tile === 1) break; // Stop on wall
        if (tile === 2 && nrValue !== 0) {
            generatePowerUp(nextX, nextY); // Generate power-up for destructible blocks
            updateTile(nextX, nextY, newValue, nrValue, mapTiles, vdomMap);
            break;
        }

        updateTile(nextX, nextY, newValue, nrValue, mapTiles, vdomMap);
    }
}

// Triggers the generation of power-ups after block destruction
function generatePowerUp(x, y) {
    getWebSocketService().sendMessage("generatePowerUp", { x, y });
}

