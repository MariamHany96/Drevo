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
  /** Leave out to follow the rule in `showsLoader`. Use false for background work and for buttons with their own spinner. */
  loader?: boolean;
}
/** Reading is background work by default. Changing something is an action a person started. */
export const showsLoader = (init?: { method?: string } & LoaderOption) => init?.loader ?? !['GET', 'HEAD'].includes((init?.method ?? 'GET').toUpperCase());
