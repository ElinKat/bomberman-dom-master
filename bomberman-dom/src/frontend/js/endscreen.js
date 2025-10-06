import { newElement } from "../../../framework/elements.js";
import { addAttribute, append, changeStyle, removeAttribute, removeElement } from "../../../framework/append.js";
import { getStore, updateStore } from "../../../framework/state.js";
import { createChat, createWaitingRoom } from "./waitingRoom.js";
import { getWebSocketService } from "./ws.js";
import { player } from "./enterPlayerName.js";
import { resetPlayerSpeed } from "../main.js";

// Helper function to create the play again button
const createPlayAgainButton = () => {
	return newElement({
		tag: "button",
		class: "end-screen-button",
		id: "play-again-button",
		text: "PLAY AGAIN",
		events: {
			onClick: () => {
				updateStore({ closeGame: true });
				resetGameState();
				console.log("stopped gameplay loop");
				removeGameUI();
				createWaitingRoom();
				createChat(player);
				getWebSocketService().sendMessage("newGame", "");
			},
		},
	});
};

// Function to remove common game elements (e.g., hearts, map)
const removeGameUI = () => {
	removeElement("heartDiv");
	removeElement("game-map-container");
	removeElement("end-screen");
	removeElement("chat-container");
};

// Helper function to generate the end screen (win or death)
const generateEndScreen = (messageText, options = []) => {
	const endScreen = newElement({ tag: "div", id: "end-screen" });
	const background = newElement({ tag: "div", id: "background" });
	const optionsContainer = newElement({ tag: "div", id: "options-container" });

	const message = newElement({ tag: "p", id: "end-message", text: messageText });

	append("root", endScreen);
	append(endScreen, background);
	append(background, message);
	append(background, optionsContainer);

	// Append provided options (buttons)
	options.forEach(option => append(optionsContainer, option));
};

// Generates the win screen
export const generateWinScreen = (player) => {
	updateStore({ gameStarted: false });
	generateEndScreen(`Player ${player} is winner.`, [createPlayAgainButton()]);
};

// Generates the death screen with a play again and spectate button
export const generateDeathScreen = () => {
	const spectateButton = newElement({
		tag: "button",
		class: "end-screen-button",
		id: "spectate-button",
		text: "SPECTATE",
		events: {
			onClick: () => {
				addAttribute("end-screen", "class", "hidden");
				removeAttribute("exit-spectate", "class", "hidden");
			},
		},
	});

	const exitSpectateButton = newElement({
		tag: "button",
		id: "exit-spectate",
		text: "X",
		class: "hidden",
		events: {
			onClick: () => {
				removeAttribute("end-screen", "class", "hidden");
				addAttribute("exit-spectate", "class", "hidden");
			},
		},
	});

	updateStore({ gameStarted: false });
	getWebSocketService().sendMessage("playerDead", { username: player });

	generateEndScreen("YOU DIED!", [createPlayAgainButton(), spectateButton]);
	append("game-map-container", exitSpectateButton);
};

// Removes a player from the game state and DOM
export const removePlayer = (username) => {
	const allPlayers = getStore().players;
	const newPlayersState = Object.fromEntries(
		Object.entries(allPlayers).filter(([key]) => key !== username)
	);

	updateStore({ players: newPlayersState });
	removeElement(username);
};

// Checks if there is only one player left and declares the winner
export const checkWinnerStatus = () => {
	const players = Object.keys(getStore().players);
	console.log(players);
	if (players.length === 1) {
		generateWinScreen(players);
	}
};

// Resets the game state for a new round
const resetGameState = () => {
	updateStore({
		flames: 1,
		maxBombs: 1,
		bombCount: 0,
		playerLives: 3,
		players: {},
	});

	resetPlayerSpeed();

	// Reset player positions
	const allPlayers = getStore().players;
	Object.keys(allPlayers).forEach(playerName => {
		changeStyle(playerName, { top: "0px", left: "0px" });
	});
};
