import { startGameplayLoop, updateStartPos, toggleStandingState } from "../main.js";
import { removeElement } from "../../../framework/append.js";
import { renderGameMap } from "../generateInitialMap.js";
import { mergeStore, getStore, updateStore } from "../../../framework/state.js";
import { newElement } from "../../../framework/elements.js";
import { append } from "../../../framework/append.js";
import { player } from "./enterPlayerName.js";
import { showPlayerHealth, PlayerPos } from "./utils.js";
import DeepCopy from "../../../framework/utility.js"; // DeepCopy class

// Initial game states
mergeStore({
	gameStarted: false,
	closeGame: false,
	players: {} // Initial players state
});

// Main function to start the game
export function startGame(players) {
	// Reset game state
	updateStore({ closeGame: false });
	removeElement("waiting-container");

	// Render game elements
	renderGameMap();
	renderPlayers(players);

	// Show player health
	const heartDiv = createHeartDiv();
	append("root", heartDiv);
	showPlayerHealth();

	// Set game started state
	updateStore({ gameStarted: true });

	// Start game loop and standing state toggling
	setInterval(toggleStandingState, 500);
	startGameplayLoop();
}

// Utility function to render all players
export function renderPlayers(players) {
	const allPlayers = getStore().players; // Get current player state
	players.forEach((player, index) => {
		allPlayers[player] = createPlayerData(player, index); // Populate player data
	});

	console.log(allPlayers); // Debugging player data

	// Render each player in the DOM
	Object.keys(allPlayers).forEach((playername) => {
		renderPlayer(allPlayers, playername);
	});
}

// Helper to render individual players in the DOM
function renderPlayer(allPlayers, playername) {
	const playerData = allPlayers[playername];
	const newPlayer = newElement({
		tag: "div",
		class: "player",
		id: playername,
		style: {
			top: `${playerData.style.top}px`,
			left: `${playerData.style.left}px`,
			backgroundImage: `url('../frontend/static/icons/stay1.png')`, // Default player image
		},
	});

	append("game-map", newPlayer);

	// Set start position for the main player
	if (player === playername) {
		updateStartPos(playerData.style.top, playerData.style.left);
	}
}

// Helper to create the player data structure
function createPlayerData(player, index) {
	return {
		username: player,
		style: DeepCopy.clone(PlayerPos(index)), // Correctly call the static 'clone' method
		speed: 1,
		bombs: 1,
		bombSize: 1,
	};
}

// Helper to create the heart div for player health display
function createHeartDiv() {
	return newElement({
		tag: "div",
		id: "heartDiv",
	});
}
