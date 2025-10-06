import { createElement } from "./elements.js";
import { getStore, triggerHandlers, updateStore } from "./state.js";


// Every element created by goes into additionalElements, which will later be turned into
// proper pre-render objects by createChildElements function.
export const additionalElements = [];
const addElementToAdditionalElements = (tagName, options = {}) => {
	additionalElements.push({ tagName, options });
};

export const createChildELements = (elements) => {
	if (elements.length === 0) return [];

	return elements.map(({ tagName, options }) => {
		const children = options.children ? createChildELements(options.children) : [];
		return createElement(tagName, { ...options, children });
	});
};


export const append = (parent, child, runImmediately = true) => {
	if (typeof child === "string") {
		console.log("child needs to be an object");
		return;
	}
	if (typeof parent === "string") {
		if (parent === "root") {
			addElementToAdditionalElements(child.tagName, child.options);
			if (!runImmediately) return;
			triggerHandlers();
			return;
		}

		appendElement(parent, child);
		if (!runImmediately) return;
		triggerHandlers();
		return;
	}

	if (findElementPathByObj(parent) === null) {
		if (!parent.options.children) {
			parent.options.children = [];
		}
		parent.options.children.push(child);
		return;
	}

	appendElement(parent, child);
	if (!runImmediately) return;
	triggerHandlers();
	return;
};


const appendElement = (target, newElement) => {
	let path = "";
	if (typeof target === "string") {
		path = findElementPathById(target);
	} else {
		path = findElementPathByObj(target);
	}

	if (!path) {
		console.error(`Element: ${target} - not found.`);
		return;
	}

	let element = additionalElements;

	for (let i = 0; i < path.length; i++) {
		element = element[path[i]].options.children;
	}

	element.push(newElement);
};

// Finds element's path in additionalElements' array, using id. TargetId takes as argument
// string. Returns an array of numbers.
const findElementPathById = (targetId, elements = additionalElements, path = []) => {
	for (let i = 0; i < elements.length; i++) {
		const element = elements[i];
		const currentPath = [...path, i];

		if (element.options && element.options.attrs && element.options.attrs.id === targetId) {
			return currentPath;
		}

		if (element.options && element.options.children) {
			const result = findElementPathById(targetId, element.options.children, currentPath);
			if (result) {
				return result;
			}
		}
	}

	return null;
};

// Finds element's path in additionalElements' array, using obj. TargetId takes as argument
// object. Returns an array of numbers.
export const findElementPathByObj = (targetObj, elements = additionalElements, path = []) => {
	for (let i = 0; i < elements.length; i++) {
		const element = elements[i];
		const currentPath = [...path, i];
		if (element.tagName === targetObj.tagName && element.options === targetObj.options) {
			return currentPath;
		}

		if (element.options && element.options.children) {
			const result = findElementPathByObj(targetObj, element.options.children, currentPath);
			if (result) {
				return result;
			}
		}
	}

	return null;
};

// Takes as argument value object or string(id of element) and removes the element.
export const removeElement = (target, runImmediately = true) => {
	let targetType = typeof target;
	let path = [];
	if (targetType === "string") {
		path = findElementPathById(target);
	} else {
		path = findElementPathByObj(target);
	}

	// for removing inside of the ul element
	if (!path) {
		console.error(`Element: ${target} - not found.`);
		return;
	}

	if (path.length === 1) {
		additionalElements.splice(path[0], 1);
		if (!runImmediately) return;
		triggerHandlers();
		return;
	}

	let parent = additionalElements;

	for (let i = 0; i < path.length - 1; i++) {
		if (Array.isArray(parent)) {
			parent = parent[path[i]];
		} else {
			parent = parent.options.children[path[i]];
		}
	}

	parent.options.children.splice(path[path.length - 1], 1);
	if (!runImmediately) return;
	triggerHandlers();
};

// Adds attribute to an element. Attribute values are as follows: target - obj/string(id of element),
// attribute = string, value = string.
export const addAttribute = (target, attribute, value) => {

	if (target === getStore().rootAttrs.id) {
		let attrs = getStore().rootAttrs;

		if (attribute === "class") {
			if (!attrs.class) {
				attrs.class = value;
			} else {
				let classList = attrs.class.split(" ");
				classList.push(value);
				attrs.class = classList.join(" ");
			}

			updateStore({ rootAttrs: attrs });
			triggerHandlers();
			return;
		}

		attrs[attribute] = value;
		updateStore({ rootAttrs: attrs });
		triggerHandlers();
		return;
	}

	let path = [];
	if (typeof target === "string") {
		path = findElementPathById(target);
	} else {
		path = findElementPathByObj(target);
	}

	if (!path) {
		console.log(target.options, target.tagName);
		console.error(`Element: ${target} - not found.`);
		return;
	}

	// console.log(`Element path found: ${path}`);

	let element = additionalElements;

	// Traverse the path to find the target element
	for (let i = 0; i < path.length; i++) {
		if (Array.isArray(element)) {
			element = element[path[i]];
		} else {
			element = element.options.children[path[i]];
		}
	}

	// console.log(`Target element:`, element);

	if (!element.options) {
		element.options = {};
	}
	if (!element.options.attrs) {
		element.options.attrs = {};
	}

	if (attribute === "class") {
		if (!element.options.attrs.class) element.options.attrs.class = "";
		let classList = element.options.attrs.class.split(" ");
		if (!classList.includes(value)) {
			classList.push(value);
			element.options.attrs.class = classList.join(" ");
		}
		triggerHandlers();
		return;
	}

	element.options.attrs[attribute] = value;
	triggerHandlers();
};

// Removes an attribute from an element. Attribute values are as follows:
// target - obj/string(id of element), attribute = string, value = string.
// If attribute is class, then please add the className as value.
export const removeAttribute = (target, attribute, value = "") => {
	// If the target is the root element, you got to change the rootAttrs state.
	if (target === getStore().rootAttrs.id) {
		let attrs = getStore().rootAttrs;

		if (attribute === "class") {
			if (!attrs.class) {
				console.error("root element has no classes");
				return;
			}

			let classList = attrs.class.split(" ");
			let indexOfRemovingClass = classList.indexOf(value);
			if (indexOfRemovingClass === -1) {
				console.error("no such class to remove: ", value);
				return;
			}

			if (classList.length === 1) {
				const newAttrs = Object.keys(attrs)
					.filter((key) => key !== "class")
					.reduce((newObj, key) => {
						newObj[key] = attrs[key];
						return newObj;
					}, {});

				updateStore({ rootAttrs: newAttrs });
				triggerHandlers();
				return;
			} else {
				classList.splice(indexOfRemovingClass, 1);
				attrs.class = classList.join(" ");
			}
			updateStore({ rootAttrs: attrs });

			triggerHandlers();
			return;
		}

		const newAttrs = Object.keys(attrs)
			.filter((key) => key !== attribute)
			.reduce((newObj, key) => {
				newObj[key] = attrs[key];
				return newObj;
			}, {});

		updateStore({ rootAttrs: newAttrs });
		triggerHandlers();
	}

	let path = [];
	if (typeof target === "string") {
		path = findElementPathById(target);
	} else {
		path = findElementPathByObj(target);
	}

	if (!path) {
		console.error(`Element: ${target} - not found.`);
		return;
	}

	let element = additionalElements;

	for (let i = 0; i < path.length; i++) {
		if (Array.isArray(element)) {
			element = element[path[i]];
		} else {
			element = element.options.children[path[i]];
		}
	}

	// if no attributes to remove, then return
	if (!element.options) {
		console.log("no options to remove attributes from");
		return;
	}
	if (!element.options.attrs) {
		console.log("no attributes to remove");
		return;
	}

	// in case of removing a class, we only want to remove the value given.
	if (attribute === "class") {
		if (!element.options.attrs.class) {
			console.log("no class to remove");
			return;
		}

		let classList = element.options.attrs.class.split(" ");
		let indexOfRemovingClass = classList.indexOf(value);
		if (indexOfRemovingClass === -1) {
			console.error("no such class to remove: ", value);
			return;
		}
		classList.splice(indexOfRemovingClass, 1);
		element.options.attrs.class = classList.join(" ");

		triggerHandlers();
		return;
	}

	// Remove attribute by filtering through the attribute keys and returning
	// with a reduce function the remaining attributes.
	const attrs = element.options.attrs;
	const newAttrs = Object.keys(attrs)
		.filter((key) => key !== attribute)
		.reduce((newObj, key) => {
			newObj[key] = attrs[key];
			return newObj;
		}, {});
	element.options.attrs = newAttrs;

	triggerHandlers();
};

// Appends an event to the target object. Target can be obj/string(id of element),
// func is the event to add. Read about events in events.js.
export const addEvent = (target, func) => {
	let path = [];
	if (typeof target === "string") {
		path = findElementPathById(target);
	} else {
		path = findElementPathByObj(target);
	}

	if (!path) {
		console.error(`Element: ${target} - not found.`);
		return;
	}

	let element = additionalElements;

	for (let i = 0; i < path.length; i++) {
		if (Array.isArray(element)) {
			element = element[path[i]];
		} else {
			element = element.options.children[path[i]];
		}
	}

	if (!element.options) {
		element.options = {};
	}
	if (!element.options.events) {
		element.options.events = {};
	}

	element.options.events = func;
	triggerHandlers();
};

export const changeStyle = (target, style) => {
	let path = [];
	if (typeof target === "string") {
		path = findElementPathById(target);
	} else {
		path = findElementPathByObj(target);
	}

	if (!path) {
		console.log(target.options, target.tagName);
		console.error(`Element: ${target} - not found.`);
		return;
	}

	let element = additionalElements;

	// Traverse the path to find the target element
	for (let i = 0; i < path.length; i++) {
		if (Array.isArray(element)) {
			element = element[path[i]];
		} else {
			element = element.options.children[path[i]];
		}
	}

	//console.log(element);

	if (!element.options.attrs.style) {
		element.options.attrs.style = {};
	}

	// if changing top and left values, convert int to string
	let newStyle = null;
	if (Object.keys(style).includes("top")) {
		newStyle = {};
		newStyle["top"] = style.top + "px";
		newStyle["left"] = style.left + "px";
		newStyle["backgroundImage"] = style.backgroundImage;
	}

	if (newStyle !== null) {
		element.options.attrs.style = { ...element.options.attrs.style, ...newStyle };
		// console.log(element.options.attrs.style);
	} else {
		element.options.attrs.style = { ...element.options.attrs.style, ...style };
	}

	triggerHandlers();
};

// Returns the element with the given id. Takes string as argument value.
export const getElementById = (id) => {
	const path = findElementPathById(id);

	if (!path) {
		console.error(`Element with id: ${id} - not found.`);
		return null;
	}

	let element = additionalElements;

	for (let i = 0; i < path.length; i++) {
		if (Array.isArray(element)) {
			element = element[path[i]];
		} else {
			element = element.options.children[path[i]];
		}
	}

	return element;
};

// Returns an array of elements. Takes string as argument value.
export const getElementsByClassName = (className) => {
	const paths = findElementsPathsByClass(className);
	const classElements = [];
	for (let i = 0; i < paths.length ? paths.length : 0; i++) {
		const path = paths[i];
		let element = additionalElements;

		for (let i = 0; i < path.length; i++) {
			if (Array.isArray(element)) {
				element = element[path[i]];
			} else {
				element = element.options.children[path[i]];
			}
		}

		classElements.push(element);
	}

	return classElements;
};

// Finds elements based on className. Takes as argument string(class of the desired elements).
// Returns an array of arrays. Inner arrays are populated by numbers.
const findElementsPathsByClass = (className, elements = additionalElements, path = [], paths = []) => {
	for (let i = 0; i < elements.length; i++) {
		const element = elements[i];
		const currentPath = [...path, i];

		// console.log(element.options.attrs);
		if (
			element.options &&
			element.options.attrs &&
			element.options.attrs.class &&
			element.options.attrs.class.includes(className)
		) {
			paths.push(currentPath);
		}

		if (element.options && element.options.children) {
			findElementsPathsByClass(className, element.options.children, currentPath, paths);
		}
	}

	return paths;
};

// This is not the best solution, but this will get the job done for changing the text of an element
const changeTextValue = (obj, text) => {
	const path = findElementPathByObj(obj);
	let element = additionalElements;

	for (let i = 0; i < path.length; i++) {
		element = element[path[i]].options.children;
	}

	element.options.children = [{ tagName: "textNode", options: { text: text } }];
};
