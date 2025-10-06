import { newElement } from "../../framework/elements.js";
import {addAttribute, append} from "../../framework/append.js";
import { getStore, mergeStore } from "../../framework/state.js";

// Define constants for tile types
const EMPTY = 0;
const WALL = 1;
const BLOCK = 2;
const EXPLOSION = 3;

export function renderGameMap() {
	const gameMap = getStore().gameMap;
	const gameMapContainer = newElement({
		tag: "div",
		id: "game-map-container",
	});
	const gameMapElement = newElement({
		tag: "div",
		id: "game-map",
	});
	append("root", gameMapContainer);
	append(gameMapContainer, gameMapElement);
	mergeStore({ vdomMap: gameMapElement });
	console.log("gameMapElement: ", gameMapElement);
	for (let row of gameMap) {
		for (let tile of row) {
			const tileElement = newElement({
				tag: "div",
				class: "tile",
			});
			append(gameMapElement, tileElement); // append early so that finding path of child elements would work
			if (tile.Type === "powerup") {
				const powerup = newElement({
					tag: "div",
					class: tile.Power,
					id: "powerup",
				});
				addAttribute(tileElement, "class", "block");
				append(tileElement, powerup);
			} else {
				switch (tile) {
					case EMPTY:
						addAttribute(tileElement, "class", "empty");
						break;
					case WALL:
						addAttribute(tileElement, "class", "wall");
						break;
					case BLOCK:
						addAttribute(tileElement, "class", "block");
						break;
					case EXPLOSION:
						addAttribute(tileElement, "class", "explosion");
						break;
				}
			}
		}
	}
}
