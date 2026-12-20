import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { Store } from './store';
import { attempts, exportProgress, losesProgress, readBackup, shareFile } from './backup';

type SavePicker = (options: {
  suggestedName: string;
}) => Promise<{ createWritable(): Promise<FileSystemWritableFileStream> }>;

@Component({
  selector: 'atlas-backup',
  imports: [DatePipe, DecimalPipe],
  templateUrl: './backup-panel.html',
  styles: [
    `
      :host {
        display: block;
      }
      :host([hidden]) {
        display: none;
      }
      button,
      .secondary {
        width: 100%;
        margin: 8px 0;
      }
      small {
        display: block;
        margin: 8px 0;
      }
      select {
        border: 1px solid var(--border);
        border-radius: 8px;
        padding: 6px;
        background: white;
      }
      label {
        font-size: 0.9rem;
        font-weight: 700;
      }
      .alert {
        color: #a33021;
      }
      .notice {
        background: var(--soft);
        border-radius: 10px;
        padding: 12px;
        overflow-wrap: anywhere;
      }
    `,
  ],
})
export class BackupPanel {
  store = inject(Store);
  attempts = attempts;
  size = computed(() => exportProgress(this.store.data()).size / 1024);
  saving = signal(false);
  busy = signal(false);
  message = signal('');
  pending = signal<ReturnType<typeof readBackup> | null>(null);
  warning = computed(() => {
    const backup = this.pending();
    return backup && losesProgress(this.store.data(), backup.progress);
  });
  picker = (window as Window & { showSaveFilePicker?: SavePicker }).showSaveFilePicker?.bind(
    window,
  );
  canShare = !!shareFile(exportProgress(this.store.data()));
  awaitingConfirmation = signal(false);
  private generation = 0;
  clear() {
    this.generation++;
    this.pending.set(null);
    this.message.set('');
    this.saving.set(false);
    this.awaitingConfirmation.set(false);
  }
  async save(method: 'download' | 'folder' | 'share') {
    const file = exportProgress(this.store.data());
    const generation = this.generation;
    this.busy.set(true);
    this.message.set('');
    this.awaitingConfirmation.set(false);
    try {
      if (method === 'share') {
        const attachment = shareFile(file);
        if (!attachment) throw Error();
        await navigator.share({ files: [attachment] });
      } else if (method === 'folder' && this.picker) {
        const handle = await this.picker({ suggestedName: file.name });
        const stream = await handle.createWritable();
        await stream.write(file);
        await stream.close();
      } else {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(file);
        link.download = file.name;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      }
      if (generation !== this.generation) return;
      this.awaitingConfirmation.set(true);
      this.message.set(
        method === 'share'
          ? 'Check that your file arrived in Drive.'
          : 'Check your saved file. For a manual upload, open Drive and choose New → File upload.',
      );
    } catch (error) {
      if (generation === this.generation)
        this.message.set(
          error instanceof Error && error.name === 'AbortError'
            ? 'Save canceled.'
            : 'Could not save. Try Download JSON instead.',
        );
    } finally {
      this.busy.set(false);
    }
  }
  confirm() {
    this.store.confirmBackup();
    this.clear();
    this.message.set('Backup confirmed.');
  }
  async preview(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.clear();
    const generation = this.generation;
    try {
      if (file.size > 1024 * 1024) throw Error();
      const parsed = readBackup(await file.text());
      if (generation === this.generation) this.pending.set(parsed);
    } catch {
      if (generation === this.generation)
        this.message.set('Invalid or unsupported Atlas backup. Your progress is unchanged.');
    }
  }
  restore() {
    const backup = this.pending();
    if (!backup) return;
    try {
      this.store.restore(backup.progress);
      this.clear();
      this.message.set('Progress restored.');
    } catch {
      this.message.set('Could not save the restore. Your progress is unchanged.');
    }
  }
}
