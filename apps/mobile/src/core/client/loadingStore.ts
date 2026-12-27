/**
 * Counts the requests a person is waiting for, so one loader shows until all of them have finished.
 * Nothing draws it yet: the GlobalLoader component will read it.
 */
let active = 0;
const listeners = new Set<() => void>();
const change = (by: number) => { active += by; listeners.forEach((l) => l()); };

export const isLoading = () => active > 0;
export function subscribeLoading(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
/** Counts while `run` works. It always counts back down: after success, an error, a timeout or a cancelled request. */
export async function withLoading<T>(run: () => Promise<T>, show = true): Promise<T> {
  if (!show) return run();
  change(1);
  try { return await run(); } finally { change(-1); }
}

export interface LoaderOption {
  /** True for an action a person started that has no spinner of its own. Each feature switches it on when it moves to the shared components. */
  loader?: boolean;
}
/** Off unless asked for: the screens that have not moved yet show their own loaders, and two at once would be wrong. */
export const showsLoader = (init?: LoaderOption) => init?.loader ?? false;
