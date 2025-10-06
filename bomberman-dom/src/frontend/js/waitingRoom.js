import { newElement } from "../../../framework/elements.js";
import { append, getElementsByClassName, removeElement } from "../../../framework/append.js";
import { getWebSocketService } from "./ws.js";
import { mergeStore, getStore, triggerHandlers } from "../../../framework/state.js";

// Initial states
mergeStore({ countdown: 5, secondTimerStart: false });

// Function to create waiting room elements
export const createWaitingRoom = () => {
	const waitingRoomContainer = createContainer("div", "waiting-container");
	const playerCounterContainer = createContainer("div", "player-counter-container");

	const playerCounter = newElement({
		tag: "p",
		id: "player-counter",
		text: () => `Players in lobby: ${getStore().nrOfPlayers}`,
	});

	append("root", waitingRoomContainer);
	append(waitingRoomContainer, playerCounterContainer);
	append(playerCounterContainer, playerCounter);
};

// Chat Creation Function
export const createChat = (username) => {
	const chatContainer = createContainer("div", "chat-container");
	const chatMessages = createContainer("div", "chat-messages");
	const inputContainer = createContainer("div", "input-container");

	let useBlur = true;
	const userInput = newElement({
		tag: "input",
		type: "text",
		id: "user-input",
		placeholder: "Type here...",
		events: {
			onBlur: (e) => handleBlur(e, userInput, useBlur),
			keydown: (e) => handleKeyDown(e, username, useBlur),
			onFocus: () => { useBlur = true; },
		},
	});

	const sendButton = newElement({
		tag: "button",
		class: "game-button",
		text: "SEND",
		events: {
			onClick: () => handleSendClick(userInput, username),
		},
	});

	append(inputContainer, userInput);
	append(inputContainer, sendButton);
	append(chatContainer, chatMessages);
	append(chatContainer, inputContainer);
	append("root", chatContainer);
};

// Update Chat Messages
export const updateChat = (message) => {
	const newMessage = newElement({
		tag: "p",
		class: "message",
		text: `${message.username}: ${message.message}`,
	});

	append("chat-messages", newMessage);
	triggerHandlers();
};


export const addPlayerProfilesToWaitingRoom = (players) => {
	removePlayerProfilesFromWaitingRoom();

	players.forEach((player, index) => {

		const newPlayerProfileContainer = newElement({
			tag: "div",
			class: "player-profile-container",
			id: player,
			style: profileStyles[index],
		});

		const playerProfile = newElement({
			tag: "div",
			class: "player-profile",
		});

		const playerName = newElement({
			tag: "div",
			class: "player-name",
			text: player,
		});

		append(playerProfile, playerName);
		append(newPlayerProfileContainer, playerProfile);
		append("waiting-container", newPlayerProfileContainer);
	});
};



const removePlayerProfilesFromWaitingRoom = () => {
	const playerProfiles = getElementsByClassName("player-profile-container");
	if (!playerProfiles.length) return;

	playerProfiles.forEach(profile => removeElement(profile));
};

// Countdown Timers
export const firstTimer = newElement({
	tag: "div",
	id: "first-timer",
	class: "timer",
	text: () => `Lobby locks in ${getStore().countdown}`,
});

export const secondTimer = newElement({
	tag: "div",
	id: "second-timer",
	class: "timer",
	text: () => `Game starts in ${getStore().countdown}`,
});

// Utility Functions

// Generic container creation function
const createContainer = (tag, id) => {
	return newElement({ tag, id });
};

// Handle blur event
const handleBlur = (e, userInput, useBlur) => {
	if (!useBlur) return;
	userInput.options.attrs.value = e.target.value;
	e.target.value = "";
	triggerHandlers(); // immediately updates the UI
};

// Handle keydown event for sending messages
const handleKeyDown = (e, username, useBlur) => {
	if (e.key !== "Enter" || e.target.value.trim() === "") return;
	useBlur = false;
	sendMessage(e.target.value, username);
	e.target.value = "";
};

// Handle send button click
const handleSendClick = (userInput, username) => {
	if (userInput.options.attrs.value.trim() === "") return;
	sendMessage(userInput.options.attrs.value, username);
	userInput.options.attrs.value = "";
};

// WebSocket message sending logic
const sendMessage = (message, username) => {
	getWebSocketService().sendMessage("chatMessage", {
		username: username,
		message: message,
		time: new Date(),
	});
};

// Player Profile Layout Styles
const profileStyles = [
	{ top: "20vh", left: "15vw" },
	{ top: "20vh", left: "25vw" },
	{ top: "45vh", left: "15vw" },
	{ top: "45vh", left: "25vw" },
];
