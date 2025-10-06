import Render from "./render.js";
import { replaceNode } from "../../../framework/utility.js";
import virtualDOM from "./update.js";
import { createElement } from "./elements.js";
import { mergeStore, getStore, onStoreChange } from "./state.js";
import { createChildELements, additionalElements } from "./append.js";

class AppRenderer {

	constructor(id) {
		this.rootElement = document.getElementById("root");
		this.tag = this.rootElement.tagName.toLowerCase();
		this.id = id;
		this.vDom = null;
		this.$rootEl = null;

		this.initializeState();
	}


	initializeState() {
		mergeStore({
			rootAttrs: { id: this.id },
		});
	}

	createApp() {
		return createElement(this.tag, {
			attrs: getStore().rootAttrs,
			children: createChildELements(additionalElements),
		});
	}


	initiateApp() {
		this.vDom = this.createApp();
		const $app = Render(this.vDom);

		this.$rootEl = replaceNode($app, this.rootElement);

		onStoreChange(() => this.renderApp());
	}

	renderApp() {
		const vNewApp = this.createApp();
		const patch = virtualDOM(this.vDom, vNewApp);
		this.$rootEl = patch(this.$rootEl);
		this.vDom = vNewApp;
	}
}

export const initiateApp = (id) => {
	const appRenderer = new AppRenderer(id);
	appRenderer.initiateApp();
};

