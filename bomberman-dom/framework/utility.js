export default class DeepCopy {

	static clone(value) {
		return this.deepCopy(value);
	}

	static deepCopy(value) {
		if (value === null || typeof value !== "object") {
			return value;
		}

		if (Array.isArray(value)) {
			const copy = [];
			for (let i = 0; i < value.length; i++) {
				copy[i] = this.deepCopy(value[i]);
			}
			return copy;
		}

		const copy = {};
		for (const key in value) {
			if (Object.prototype.hasOwnProperty.call(value, key)) {
				copy[key] = this.deepCopy(value[key]);
			}
		}
		return copy;
	}
}


//Replace DOM elements 
export const replaceNode = ($node, $target) => {
	if (!$node || !$target) {
		throw new Error("Both $node and $target must be valid DOM elements");
	}
	$target.replaceWith($node);
	return $node;
};


// Generalized event handler creator
export const createEvent = (eventType, f) => ({
	type: "event",
	[eventType]: f,
});

