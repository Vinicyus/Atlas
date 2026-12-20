import { parseProgress, Progress } from './game';

export function exportProgress(progress: Progress, date = new Date()) {
  const created = date.toISOString();
  const name = 'atlas-backup-' + created.replaceAll(':', '-') + '.json';
  return new File([JSON.stringify({ format: 'atlas', version: 1, created, progress })], name, {
    type: 'application/json',
  });
}

export function readBackup(text: string): { created: string; progress: Progress } {
  const backup = JSON.parse(text);
  if (
    backup?.format !== 'atlas' ||
    backup.version !== 1 ||
    typeof backup.created !== 'string' ||
    new Date(backup.created).toISOString() !== backup.created ||
    !backup.progress
  ) {
    throw new Error('Invalid backup');
  }
  const progress = parseProgress(JSON.stringify(backup.progress));
  if (
    progress.history.length !== Math.min(progress.rounds, 50) ||
    progress.days.length > progress.rounds ||
    new Set(progress.days).size !== progress.days.length ||
    Object.values(progress.cards).some((c) => Array.isArray(c) || !c)
  ) {
    throw new Error('Inconsistent backup');
  }
  return { created: backup.created, progress };
}

export function attempts(progress: Progress) {
  return Object.values(progress.cards).reduce((sum, c) => sum + (c?.attempts ?? 0), 0);
}
export function losesProgress(current: Progress, incoming: Progress) {
  return (
    incoming.rounds < current.rounds ||
    current.days.some((day) => !incoming.days.includes(day)) ||
    Object.entries(current.cards).some(([id, c]) => {
      const other = incoming.cards[Number(id)];
      return (
        c && (!other || other.attempts < c.attempts || other.hits < c.hits || other.due < c.due)
      );
    })
  );
}

// Some share sheets accept text files but reject the JSON extension.
export function shareFile(file: File) {
  if (!navigator.share || !navigator.canShare) return null;
  if (navigator.canShare({ files: [file] })) return file;
  const text = new File([file], file.name + '.txt', { type: 'text/plain' });
  return navigator.canShare({ files: [text] }) ? text : null;
}
