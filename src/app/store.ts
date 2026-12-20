import { Injectable, computed, signal } from '@angular/core';
import {
  Answer,
  Progress,
  Mode,
  Result,
  emptyProgress,
  localDay,
  parseProgress,
  schedule,
  streak,
} from './game';

@Injectable({ providedIn: 'root' })
export class Store {
  readonly data = signal(emptyProgress());
  readonly today = signal(localDay());
  readonly streak = computed(() => streak(this.data().days, this.today()));
  readonly warning = signal('');
  readonly selectedMode = signal<Exclude<Mode, 'daily'>>('classic');
  readonly trainingLength = signal(10);
  readonly sound = signal(false);
  readonly reminder = signal(0);
  readonly lastBackup = signal<number | null>(null);
  readonly backupDue = computed(() => {
    const last = this.lastBackup();
    return (
      this.reminder() > 0 &&
      Object.keys(this.data().cards).length > 0 &&
      (!last || this.today() - localDay(new Date(last)) >= this.reminder())
    );
  });
  private readonly key = 'atlas.v1';
  private writable = true;
  constructor() {
    try {
      this.data.set(parseProgress(localStorage.getItem(this.key)));
      const interval = Number(localStorage.getItem('atlas.reminder'));
      if ([7, 30].includes(interval)) this.reminder.set(interval);
      const last = Number(localStorage.getItem('atlas.lastBackup'));
      if (last > 0 && last <= Date.now()) this.lastBackup.set(last);
      const size = Number(localStorage.getItem('atlas.length'));
      if ([5, 10, 20, -1].includes(size)) this.trainingLength.set(size);
      this.sound.set(localStorage.getItem('atlas.sound') === 'true');
    } catch {
      this.writable = false;
      this.warning.set(
        'Saved progress unavailable. Playing in memory until you reset or restore storage access.',
      );
    }
  }
  setReminder(days: number) {
    this.reminder.set(days);
    this.save();
  }
  confirmBackup() {
    this.lastBackup.set(Date.now());
    this.save();
  }
  restore(progress: Progress) {
    // Persist first so a storage failure cannot replace the in-memory game.
    localStorage.setItem(this.key, JSON.stringify(progress));
    this.data.set(progress);
    this.writable = true;
    this.warning.set('');
  }
  save() {
    if (!this.writable) return;
    try {
      localStorage.setItem(this.key, JSON.stringify(this.data()));
      localStorage.setItem('atlas.length', String(this.trainingLength()));
      localStorage.setItem('atlas.reminder', String(this.reminder()));
      localStorage.setItem('atlas.lastBackup', String(this.lastBackup() ?? 0));
      localStorage.setItem('atlas.sound', String(this.sound()));
      this.warning.set('');
    } catch {
      this.warning.set('Storage unavailable. Changes are only held in this tab.');
    }
  }
  record(a: Answer) {
    const day = localDay();
    this.today.set(day);
    this.data.update((p) => ({
      ...p,
      cards: { ...p.cards, [a.target.id]: schedule(p.cards[a.target.id], a.correct, day) },
    }));
    this.save();
  }
  complete(result: Result) {
    if (!result.total) return;
    this.data.update((p) => ({
      ...p,
      rounds: p.rounds + 1,
      days: [...new Set([...p.days, localDay()])],
      history: [result, ...p.history].slice(0, 50),
    }));
    this.save();
  }
  reset() {
    this.lastBackup.set(null);
    this.writable = true;
    this.data.set(emptyProgress());
    this.save();
  }
}
