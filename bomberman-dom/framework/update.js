import render from "./render.js";

const remove = (keys, values) =>
	keys.map((key, i) => [key, values[i]]).filter(([, value]) => value !== undefined);


const updateAttributes = (previousAttributes, currentAttributes) => {
	const attributePatches = [];

	Object.entries(currentAttributes).forEach(([attributeName, attributeValue]) => {
		attributePatches.push((element) => {
			const existingAttribute = element.getAttribute(attributeName);
			if (existingAttribute !== attributeValue) {
				if (attributeName === "style") {
					Object.entries(attributeValue).forEach(([styleProperty, styleValue]) => {
						if (element.style[styleProperty] !== styleValue) {
							element.style[styleProperty] = styleValue;
						}
					});
				} else {
					element.setAttribute(attributeName, attributeValue);
				}
			}
			return element;
		});
	});


	Object.keys(previousAttributes).forEach((attributeName) => {
		if (!(attributeName in currentAttributes)) {
			attributePatches.push((element) => {
				element.removeAttribute(attributeName);
				return element;
			});
		}
	});

	return (element) => {
		attributePatches.forEach((patch) => patch(element));
		return element;
	};
};



const updateChildren = (oldVirtualChildren, newVirtualChildren) => {
	const childUpdates = [];

	oldVirtualChildren.forEach((oldVirtualChild, index) => {
		childUpdates.push(virtualDOM(oldVirtualChild, newVirtualChildren[index]));
	});

	const additionalChildUpdates = [];
	for (const newChild of newVirtualChildren.slice(oldVirtualChildren.length)) {
		additionalChildUpdates.push((parentNode) => {
			parentNode.appendChild(render(newChild));
			return parentNode;
		});
	}

	return (parentNode) => {
		for (const [updatePatch, childNode] of remove(childUpdates, parentNode.childNodes)) {
			updatePatch(childNode);
		}
		for (const patch of additionalChildUpdates) {
			patch(parentNode);
		}
		return parentNode;
	};
};



const virtualDOM = (oldVTree, newVTree) => {

	if (!newVTree) {
		return ($node) => {
			$node.remove();
			return undefined;
		};
	}

	if (typeof newVTree === "function") {
		return ($node) => {
			const $newNode = render(newVTree());
			$node.replaceWith($newNode);
			return $newNode;
		};
	}


	if (typeof oldVTree === "string" || typeof newVTree === "string") {
		return oldVTree !== newVTree
			? ($node) => {
				const $newNode = render(newVTree);
				$node.replaceWith($newNode);
				return $newNode;
			}
			: ($node) => $node;
	}


	if (oldVTree.tagName !== newVTree.tagName) {
		return ($node) => {
			const $newNode = render(newVTree);
			$node.replaceWith($newNode);
			return $newNode;
		};
	}

	const patchAttributes = updateAttributes(oldVTree.attrs, newVTree.attrs);
	const patchChildren = updateChildren(oldVTree.children, newVTree.children);


	return ($node) => {
		patchAttributes($node);
		patchChildren($node);
		return $node;
	};
};

export default virtualDOM;
