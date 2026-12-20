import { emptyProgress, schedule, localDay } from './game';
import { readBackup, losesProgress, exportProgress } from './backup';
import { Store } from './store';
import { vi } from 'vitest';

describe('Backup', () => {
  const progress = { ...emptyProgress(), cards: { 8: schedule(undefined, true, localDay()) } };
  it('round trips review dates even before a round finishes', async () => {
    const blob = exportProgress(progress);
    expect(readBackup(await blob.text()).progress).toEqual(progress);
    expect(losesProgress(progress, emptyProgress())).toBe(true);
  });
  it('rejects damaged, unrelated and future files', () => {
    for (const value of [
      '{',
      '{}',
      ...[
        { version: 2, progress },
        { version: 1, progress: { ...progress, cards: { 8: { attempts: -1 } } } },
        { version: 1, progress: { ...progress, rounds: 2 } },
      ].map((data) =>
        JSON.stringify({ format: 'atlas', created: new Date().toISOString(), ...data }),
      ),
    ]) {
      expect(() => readBackup(value)).toThrow();
    }
  });
  it('does not replace current progress when storage refuses the write', () => {
    const store = new Store();
    store.data.set(progress);
    const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw Error('quota');
    });
    try {
      expect(() => store.restore(emptyProgress())).toThrow();
      expect(store.data()).toEqual(progress);
    } finally {
      write.mockRestore();
    }
  });
  it('reminds only after the selected interval following confirmation', () => {
    localStorage.clear();
    const store = new Store();
    store.data.set(progress);
    store.setReminder(7);
    store.confirmBackup();
    expect(store.backupDue()).toBe(false);
    store.today.update((day) => day + 7);
    expect(store.backupDue()).toBe(true);
  });
});
