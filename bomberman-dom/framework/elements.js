export const createElement = (tagName, options = {}) => {
	if (tagName === "textNode") {
		return options.text;
	}

	return {
		tagName,
		attrs: options.attrs || {},
		children: options.children || [],
		events: options.events || {},
	};
};


export const newElement = (options) => {
	const e = {
		tagName: options.tag || "",
		options: {
			attrs: {},
			children: [],
			events: {},
		},
	};

	Object.entries(options).forEach(([key, value]) => {
		if (key === "tag") {
			e.tagName = value;
		} else if (key === "text") {
			e.options.children.push({ tagName: "textNode", options: { text: value } });
		} else if (key === "children") {
			e.options.children = value;
		} else if (key === "events") {
			e.options.events = value;
		} else {
			e.options.attrs[key] = value;
		}
	});

	return e;
};


export const onClick = (f) => createElement("click", f);
export const onKeydown = (f) => createElement("keydown", f);
export const onDblClick = (f) => createElement("dblclick", f);
export const onBlur = (f) => createElement("blur", f);
export const onFocus = (f) => createElement("focus", f);

export default onClick;
