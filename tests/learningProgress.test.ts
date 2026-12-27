import { beforeEach, describe, expect, it } from 'vitest';
import { loadProgress, saveProgress } from '../src/core/client/learningProgress.ts';

const kept = new Map<string, string>();
const store = { get: async (k: string) => kept.get(k) || null, set: async (k: string, v: string) => { kept.set(k, v); } };

describe('learning progress', () => {
  beforeEach(() => kept.clear());
  it('is apart for each account', async () => {
    await saveProgress(store, 'completed', 'std-1', ['a']);
    expect(await loadProgress(store, 'completed', 'std-1')).toEqual(['a']);
    expect(await loadProgress(store, 'completed', 'std-2')).toBeNull();
    expect(await loadProgress(store, 'completed')).toBeNull();
  });
  it('moves what a visitor did to the first account, once', async () => {
    await saveProgress(store, 'scores', undefined, { exam: 80 });
    expect(await loadProgress(store, 'scores', 'std-1')).toEqual({ exam: 80 });
    expect(await loadProgress(store, 'scores')).toBeNull();
    expect(await loadProgress(store, 'scores', 'std-2')).toBeNull();
  });
  it('does not replace what the account already has, and survives a broken entry', async () => {
    await saveProgress(store, 'watched', 'std-1', { v: 50 });
    await saveProgress(store, 'watched', undefined, { v: 10 });
    expect(await loadProgress(store, 'watched', 'std-1')).toEqual({ v: 50 });
    kept.set('drivemate_theory_progress:std-1', '{broken');
    expect(await loadProgress(store, 'watched', 'std-1')).toBeNull();
  });
});
