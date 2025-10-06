import { initiateApp } from "../../framework/app.js";
import { newElement } from "../../framework/elements.js";
import { getStore, mergeStore } from "../../framework/state.js";
import { addAttribute, append, changeStyle, removeElement } from "../../framework/append.js";
import { renderGameMap } from "./generateInitialMap.js";
import { enterPlayerName, player } from "./js/enterPlayerName.js";
import { keysPressed } from "./js/wallCheck.js";
import { isWalkable } from "./js/wallCheck.js";
import { getWebSocketService } from "./js/ws.js";
import { placeBomb, tileSize } from "./js/bomb.js";

mergeStore({ nrOfPlayers: 0 });
mergeStore({ players: {} });

// Initiate the game in the root section
initiateApp("root");

// Add class or styles after initiating the app
addAttribute("root", "class", "GameDiv");

// Set the background image and styles dynamically
const rootElement = document.getElementById("root");
rootElement.style.backgroundImage = 'url("/src/frontend/static/icons/bg.png")';
rootElement.style.backgroundSize = 'cover';
rootElement.style.backgroundPosition = 'center';
rootElement.style.height = '100vh';
rootElement.style.width = '100vw';


enterPlayerName();

let playerPositionX;
let playerPositionY;
export function updateStartPos(top, left) {
	playerPositionX = left;
	playerPositionY = top;
}

// main.js
export let playerSpeed = 1.5;
export function updatePlayerSpeed(speed) {
	if (playerSpeed < 3.5) {
		playerSpeed += speed;
	} else if (speed < 0) {
		playerSpeed += speed;
	}
}

// Calculate render time for gameplay loop
let fps = 61;
let now;
let then = Date.now();
let interval = 1000 / fps;
let delta;
let standingState = "stay1";

function gamePlayLoop() {
	if (getStore().closeGame) return; // if play again is pressed
	requestAnimationFrame(gamePlayLoop);

	now = Date.now();
	delta = now - then;
	if (delta > interval) {
		then = now - (delta % interval);

		// Can only move if the game is started, this turns off upon dying
		if (getStore().gameStarted === true) {
			let playerX = 0;
			let playerY = 0;
			let direction = standingState;

			if (keysPressed["ArrowLeft"] || keysPressed["a"]) {
				playerX -= playerSpeed;
				direction = "left";
				// console.log("left");
			}
			if (keysPressed["ArrowRight"] || keysPressed["d"]) {
				playerX += playerSpeed;
				direction = "right";
				// console.log("right");
			}
			if (keysPressed["ArrowUp"] || keysPressed["w"]) {
				playerY -= playerSpeed;
				direction = "up";
				// console.log("up");
			}
			if (keysPressed["ArrowDown"] || keysPressed["s"]) {
				playerY += playerSpeed;
				direction = "down";
				// console.log("down");
			}
			if (keysPressed[" "]) {
				if (getStore().bombCount < getStore().maxBombs) {
					placeBomb(playerPositionX, playerPositionY);
					console.log("bomb");
				}
			}

			// normalize the movement if moving diagonally
			if (playerX !== 0 && playerY !== 0) {
				const angle = Math.atan2(playerY, playerX);
				playerX = Math.cos(angle) * playerSpeed;
				playerY = Math.sin(angle) * playerSpeed;
			}

			let newX = playerPositionX + playerX;
			let newY = playerPositionY + playerY;
			if (isWalkable(newX, playerPositionY)) {
				playerPositionX = newX;
			}
			if (isWalkable(playerPositionX, newY)) {
				playerPositionY = newY;
			}
			playerMovementSendMessage(playerPositionX, playerPositionY, direction);
		}

		let allPlayers = getStore().players;
		let playerNames = Object.keys(allPlayers);
		for (let i = 0; i < playerNames.length; i++) {
			// console.log(playerNames);
			changeStyle(playerNames[i], allPlayers[playerNames[i]].style);
		}
	}
}

// After each movement input
const playerMovementSendMessage = (x, y, direction) => {
	getWebSocketService().sendMessage("playerMovement", {
		username: player,
		left: x,
		top: y,
		direction: direction,
	});
};

export const startGameplayLoop = () => {
	gamePlayLoop();
};

export const resetPlayerPosition = () => {
	playerPositionX = 0;
	playerPositionY = 0;
};

export const resetPlayerSpeed = () => {
	playerSpeed = 1.5;
};

export function toggleStandingState() {
	standingState = standingState === "stay1" ? "stay2" : "stay1";
}
