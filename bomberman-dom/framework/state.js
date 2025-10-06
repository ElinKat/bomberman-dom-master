let handlers = [];
let store = {};

const getStore = () => store;

const updateStore = (newState) => {
	store = { ...store, ...newState };
	notifyHandlers();
};

const onStoreChange = (handler, first = false) => {
	first ? handlers.unshift(handler) : handlers.push(handler);

	return () => {
		handlers = handlers.filter((h) => h !== handler);
	};
};

const mergeStore = (newState) => {
	Object.assign(store, newState);
	notifyHandlers();
};

const notifyHandlers = () => {
	handlers.forEach((handler) => handler(store));
};

const triggerHandlers = notifyHandlers;


export { getStore, updateStore, onStoreChange, mergeStore, triggerHandlers };
