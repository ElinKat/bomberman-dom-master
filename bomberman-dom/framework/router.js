export class Router {

    constructor(routes) {
        this.routes = routes;
        this._bindEvents();
        this.handleRouteChange();
    }

    _bindEvents() {
        window.addEventListener('hashchange', this.handleRouteChange.bind(this));
    }

    handleRouteChange() {
        const path = window.location.hash.slice(1);
        const routeHandler = this.routes[path];

        if (routeHandler) {
            routeHandler();
        } else {
            console.error('No route found for path:', path);
        }
    }

    navigateTo(path) {
        window.location.hash = path;
    }
}
