/** Learning progress stays on the device, apart for each account, so the next person does not see it. */
interface Store { get: (key: string) => Promise<string | null>; set: (key: string, value: string) => Promise<void> }
const KEYS = { completed: 'drivemate_completed_theory', watched: 'drivemate_theory_progress', scores: 'drivemate_theory_exam_scores' } as const;
export type ProgressPart = keyof typeof KEYS;

const place = (part: ProgressPart, accountId?: string) => (accountId ? `${KEYS[part]}:${accountId}` : KEYS[part]);
export const saveProgress = (store: Store, part: ProgressPart, accountId: string | undefined, value: unknown) => store.set(place(part, accountId), JSON.stringify(value));

/** What this account did before. What a visitor did moves to the first account that signs in and has nothing yet. */
export async function loadProgress(store: Store, part: ProgressPart, accountId?: string): Promise<unknown> {
  let saved = await store.get(place(part, accountId));
  if (!saved && accountId) {
    saved = await store.get(place(part));
    if (saved) { await store.set(place(part, accountId), saved); await store.set(place(part), ''); }
  }
  try { return saved ? JSON.parse(saved) : null; } catch { return null; }
}
