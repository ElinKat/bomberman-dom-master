import { getStore, triggerHandlers, updateStore } from "../../../framework/state.js";
import { append, getElementsByClassName, removeElement } from "../../../framework/append.js";
import { placeBombWithTimer } from "./bomb.js";
import { startGame } from "./startGame.js";
import { addPlayerProfilesToWaitingRoom, firstTimer, secondTimer, updateChat } from "./waitingRoom.js";
import { removePowerUp } from "./wallCheck.js";
import { removePlayer } from "./endscreen.js";
import { player } from "./enterPlayerName.js";
import { checkWinnerStatus } from "./endscreen.js";
import { newElement } from "../../../framework/elements.js";

const wsURL = "ws://localhost:7777/ws";

class WebSocketService {
	constructor() {
		this.socket = null;
		this.messageQueue = [];
		this.connect();
	}

	connect(retryCount = 0) {
		this.socket = new WebSocket(wsURL);

		this.socket.onopen = () => {
			console.log("WebSocket connection established.");
			retryCount = 0; // Reset retry count on successful connection
			this.retrySendingMessages(); // Send any queued messages once connection is established
		};

		this.socket.onmessage = this.handleMessage.bind(this);

		this.socket.onerror = (error) => {
			console.error("WebSocket error:", error);
		};

		this.socket.onclose = (event) => {
			console.log("WebSocket closed:", event);
			// Attempt to reconnect up to 5 times with a 1 second delay between tries
			if (retryCount < 5) {
				setTimeout(() => this.connect(retryCount + 1), 1000);
			}
		};
	}

	handleMessage(event) {
		const wsMessage = JSON.parse(event.data);
		webSocketActions[wsMessage.dataType]?.(wsMessage.data); // Optional chaining
	}

	sendMessage(dataType, data) {
		const message = JSON.stringify({ dataType, data });

		if (this.socket.readyState === WebSocket.OPEN) {
			this.socket.send(message);
		} else {
			console.warn("WebSocket not ready, queuing message.");
			this.queueMessage(message); // Queue message for later sending
		}
	}

	queueMessage(message) {
		this.messageQueue.push(message);
	}

	retrySendingMessages() {
		if (this.socket.readyState === WebSocket.OPEN && this.messageQueue.length > 0) {
			while (this.messageQueue.length > 0) {
				const message = this.messageQueue.shift();
				this.socket.send(message);
			}
		}
	}
}

let wsService = null;

export const handleWebSocket = () => {
	if (wsService && wsService.socket.readyState === WebSocket.OPEN) {
		return wsService;
	}

	wsService = new WebSocketService();
	console.log("WebSocket service initialized:", wsService);

	return wsService;
};

export const getWebSocketService = () => handleWebSocket();


const webSocketActions = {

	initialMap: updateGameMap,

	enterGame: (data) => {
		updatePlayerCount(data.length);
		addPlayerProfilesToWaitingRoom(data);
		requestInitialMap();
	},

	chatMessage: handleChatMessage,

	playerMovement: handlePlayerMovement,

	countdown: timer,

	stopCountdown: stopCounting,

	startGame: startGame,

	playerBomb: placeBombWithTimer,

	playerPowerUp: removePowerUp,

	playerDead: handlePlayerDeath,

	leaveLobby: handleLeaveLobby,

	newGame: handleNewGame,

	generatePowerUp: handleGeneratePowerUp,
};


function updateGameMap(data) {
	updateStore({ gameMap: data });
}

function updatePlayerCount(count) {
	updateStore({ nrOfPlayers: count });
}

function requestInitialMap() {
	getWebSocketService().sendMessage("initialMap", "0");
}

function handleChatMessage(data) {
	const { username, message, time } = data;
	if (!username || !message || !time) return;

	updateChat({
		username,
		message,
		time: new Date(time).toLocaleString(),
	});
}

function handlePlayerMovement(data) {
	const playerElement = getStore().players[data.username];
	if (playerElement) {
		updatePlayerPosition(playerElement, data);
	}
}

function updatePlayerPosition(playerElement, { top, left, direction }) {
	playerElement.style.top = top;
	playerElement.style.left = left;
	playerElement.style.backgroundImage = `url('../frontend/static/icons/${direction}.png')`;
}

function stopCounting(data) {
	const timers = getElementsByClassName("timer");
	if (timers.length) removeElement(timers[0]);

	updateStore({
		secondTimerStart: false,
		nrOfPlayers: data.length,
	});
	addPlayerProfilesToWaitingRoom(data);
}

function handlePlayerDeath(data) {
	let { username } = data;
	console.log(`Player ${username} is dead.`);
	removePlayer(username);
	checkWinnerStatus();
}

function handleLeaveLobby(data) {
	console.log(`${data} has left the game`);
	updateChat({
		username: "system",
		message: `${data} has left the game`,
	});
}

function handleNewGame(data) {
	updatePlayerCount(data.length);
	addPlayerProfilesToWaitingRoom(data);
	requestInitialMap();
}

function handleGeneratePowerUp(data) {
	const tile = getTileByCoordinates(data.x, data.y);
	const powerup = newElement({ tag: "div", class: data.type, id: "powerup" });
	append(tile, powerup);
}

function getTileByCoordinates(x, y) {
	const { vdomMap } = getStore();
	const index = y * 10 + x;
	return vdomMap.options.children[index];
}



function timer(data) {
	updateStore({ countdown: data });

	switch (data) {
		case 20:
			startFirstTimer();
			break;
		case 0:
			updateStore({ secondTimerStart: true });
			break;
		case 10:
			if (getStore().secondTimerStart) startSecondTimer();
			break;
		default:
			break;
	}

	triggerHandlers();
}

function startFirstTimer() {
	append("waiting-container", firstTimer);
	updateStore({ secondTimerStart: false });
}

function startSecondTimer() {
	removeElement(firstTimer);
	append("waiting-container", secondTimer);
}

