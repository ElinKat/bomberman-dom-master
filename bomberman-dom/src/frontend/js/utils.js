import { getStore } from "../../../framework/state.js";
import { newElement } from "../../../framework/elements.js";
import { append } from "../../../framework/append.js";

let playerPositions = [
	{ top: 0, left: 0 },
	{ top: 0, left: 450 },
	{ top: 450, left: 0 },
	{ top: 453, left: 455 }
]

export function PlayerPos(num) {
	let Pos = playerPositions[num];
	return Pos;
}

export function showPlayerHealth() {
	for (let i = 0; i < getStore().playerLives; i++) {
		addHealthDiv();
	}
}

const addHealthDiv = () => {
	const heart = newElement({
		tag: "div",
		class: "heart"
	})
	append("heartDiv", heart);
}

