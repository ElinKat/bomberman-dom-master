import { getStore, updateStore, mergeStore } from "../../../framework/state.js";
import { updatePlayerSpeed } from "../main.js";
import { tileSize } from "./bomb.js";
import { generateDeathScreen } from "./endscreen.js";
import { getWebSocketService } from "./ws.js";
export const keysPressed = {};

document.addEventListener("keydown", function (event) {
	keysPressed[event.key] = true;
});
document.addEventListener("keyup", function (event) {
	keysPressed[event.key] = false;
});

let playerWidth = 45;
let playerHeight = 45;
//const tileSize = 50;
let gotHit = false;
let lastDamageTime = 0;
mergeStore({ bombPassable: false });
let cornersNotOverlappingWithBomb = 0;
// preventing clipping through walls
export function isWalkable(x, y) {
	cornersNotOverlappingWithBomb = 0;
	let tileX1 = Math.floor(x / tileSize);
	let tileY1 = Math.floor(y / tileSize);

	let tileX2 = Math.floor((x + playerWidth) / tileSize);
	let tileY2 = Math.floor(y / tileSize);

	let tileX3 = Math.floor(x / tileSize);
	let tileY3 = Math.floor((y + playerHeight) / tileSize);

	let tileX4 = Math.floor((x + playerWidth) / tileSize);
	let tileY4 = Math.floor((y + playerHeight) / tileSize);
	if (
		isTileWalkable(tileX1, tileY1) &&
		isTileWalkable(tileX2, tileY2) &&
		isTileWalkable(tileX3, tileY3) &&
		isTileWalkable(tileX4, tileY4)
	) {
		if (gotHit) {
			// remove health when hit by a bomb
			updateStore({ playerLives: getStore().playerLives - 1 });
			let heartDiv = document.getElementById("heartDiv");
			heartDiv.removeChild(heartDiv.lastChild);
			console.log("got hit by a bomb, lives left: ", getStore().playerLives);
			gotHit = false;
			// if 0 health, game over
			if (getStore().playerLives === 0 && getStore().gameStarted) {
				generateDeathScreen();
			}
		}

		if (cornersNotOverlappingWithBomb === 4) {
			// if a player is no longer under bomb
			updateStore({ bombPassable: false });
		}
		return true;
	}
	return false;
}

export function removePowerUp(data) {
	let vdomMap = getStore().vdomMap.options.children;
	vdomMap[10 * data.tileY + data.tileX].options.children[0].options.attrs.class = "";
	vdomMap[10 * data.tileY + data.tileX].options.children[0].options.attrs.id = "";
}

export function isTileWalkable(tileX, tileY) {
	if (tileX >= 0 && tileX < 10 && tileY >= 0 && tileY < 10) {
		const tile = getStore().gameMap[tileY][tileX];
		let vdomMap = getStore().vdomMap.options.children;

		if (vdomMap[10 * tileY + tileX].options.children.length !== 0) {
			if (vdomMap[10 * tileY + tileX].options.children[0].options.attrs.id === "powerup" && tile === 0) {
				switch (vdomMap[10 * tileY + tileX].options.children[0].options.attrs.class) {
					case "bomb":
						console.log("bomb");
						let bomb = getStore().maxBombs + 1;
						updateStore({ maxBombs: bomb });
						break;
					case "flames":
						console.log("flames");
						let flames = getStore().flames + 1;
						updateStore({ flames: flames });
						break;
					case "speed":
						console.log("speed");
						updatePlayerSpeed(0.5);
						break;
				}
				vdomMap[10 * tileY + tileX].options.children[0].options.attrs.class = "";
				vdomMap[10 * tileY + tileX].options.children[0].options.attrs.id = "";
				getWebSocketService().sendMessage("playerPowerUp", {
					tileX: tileX,
					tileY: tileY,
				});

				return true;
			}
		}
		if (tile === 3) {
			const now = Date.now();
			if (now - lastDamageTime >= 1000) {
				lastDamageTime = now;
				gotHit = true;
			}

			return true;
		} else {
			const tileIncludesBomb = getStore().vdomMap.options.children[10 * tileY + tileX].options.attrs.class.includes('userBomb');
			if (tileIncludesBomb && !getStore().bombPassable) {
				console.log("can't move");
				return false;
			}
			if (!tileIncludesBomb) {

				cornersNotOverlappingWithBomb++;
			}

			return tile === 0;
		}
	}
	console.log("can't move");
	return false; // when coords out of map bounds
}
