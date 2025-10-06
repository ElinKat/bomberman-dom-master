class Renderer {

	renderElem({ tagName, attrs, children, events }) {
		const $el = document.createElement(tagName);

		for (const [k, v] of Object.entries(attrs)) {
			if (k === "checked") {
				$el.checked = v;
			} else if (k === "style") {
				for (const [styleProp, styleValue] of Object.entries(v)) {
					$el.style[styleProp] = styleValue;
				}
			} else {
				$el.setAttribute(k, v);
			}
		}

		for (const [event, handler] of Object.entries(events)) {
			const eventName = event.includes("on") ? event.toLowerCase().substring(2) : event.toLowerCase();
			$el[`on${eventName}`] = handler;
		}

		for (const child of children) {
			$el.appendChild(this.render(child));
		}

		return $el;
	}

	render(node) {
		if (typeof node === "function") {
			return document.createTextNode(node());
		}
		if (typeof node === "string") {
			return document.createTextNode(node);
		}
		return this.renderElem(node);
	}

}

const renderer = new Renderer();

export default renderer.render.bind(renderer);
