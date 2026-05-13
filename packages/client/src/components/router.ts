export type Route =
  | { page: 'timeline' }
  | { page: 'detail'; projectId: string; sessionId: string }
  | { page: 'stats' }

type Listener = (route: Route) => void

class Router {
  private current: Route = { page: 'timeline' }
  private listeners: Listener[] = []

  go(route: Route): void {
    this.current = route
    this.listeners.forEach(fn => fn(route))
  }

  get(): Route {
    return this.current
  }

  onChange(fn: Listener): void {
    this.listeners.push(fn)
  }
}

export const router = new Router()
