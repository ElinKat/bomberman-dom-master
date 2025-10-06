import { createWaitingRoom, createChat } from "./waitingRoom.js";
import { mergeStore, triggerHandlers } from "../../../framework/state.js";
import { newElement } from "../../../framework/elements.js";
import { append, removeElement } from "../../../framework/append.js";
import { handleWebSocket } from "./ws.js";

export let player;
mergeStore({ nrOfPlayers: 0 });

let useBlur = true;

// Entry point for player name input
export const enterPlayerName = () => {
	const inputContainer = newElement({ tag: "div", id: "enter-name-container" });

	const playerNameInput = createPlayerNameInput();
	const enterGameButton = createEnterGameButton(playerNameInput);

	append("root", inputContainer);
	append(inputContainer, playerNameInput);
	append(inputContainer, enterGameButton);
};

// Create the player name input element with event listeners
const createPlayerNameInput = () => {
	return newElement({
		tag: "input",
		type: "text",
		id: "name-input",
		value: "Player" + Math.floor(Math.random() * 100),
		events: {
			onBlur: handleBlurEvent,
			keydown: handleKeydownEvent,
		},
	});
};

// Handle the blur event to update the input value
const handleBlurEvent = (event) => {
	if (!useBlur) return;
	event.target.value = event.target.value;
	triggerHandlers();
};

// Handle the keydown event to allow entering the game on "Enter"
const handleKeydownEvent = (event) => {
	useBlur = false;
	if (event.key === "Enter") {
		triggerHandlers();
		enterGame(event.target.value);
	}
};

// Create the "Enter Game" button element
const createEnterGameButton = () => {
	return newElement({
		tag: "button",
		class: "game-button",
		text: "Enter",
		events: {
			onClick: () => {
				// Access the input directly via document.getElementById
				const playerNameInput = document.getElementById("name-input");

				// Ensure we get the current value of the input
				const playerName = playerNameInput ? playerNameInput.value : "Unknown";

				console.log("Player Name:", playerName);  // Log player name to confirm

				enterGame(playerName);  // Use the correct player name here
			},
		},
	});
};

// Function to handle entering the game and WebSocket setup
const enterGame = (playerName) => {
	const socket = handleWebSocket();
	player = playerName; // Assign player name here

	socket.socket.onopen = () => {
		removeGameInputUI();
		enterWaitingRoom();
		socket.sendMessage("enterGame", { username: player });
		console.log("Player entered the game:", player); // Log after player is assigned
	};
};

// Remove input UI elements after entering the game
const removeGameInputUI = () => {
	removeElement("name-input");
	removeElement("enter-name-container");
};

// Function to create the waiting room and chat
function enterWaitingRoom() {
	createWaitingRoom();
	createChat(player);
}
