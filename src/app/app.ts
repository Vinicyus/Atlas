import { Component, HostListener, inject, signal, isDevMode, OnDestroy } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { BackupPanel } from './backup-panel';
import { Router } from '@angular/router';
import { Icon } from './icon';
import { Store } from './store';
import { localDay, regions } from './game';
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, BackupPanel],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnDestroy {
  store = inject(Store);
  router = inject(Router);
  confirming = signal(false);
  offlineStatus = signal('');
  private poll?: number;
  constructor() {
    if (isDevMode() || !('serviceWorker' in navigator) || !('caches' in window)) return;
    this.offlineStatus.set('Preparing offline maps…');
    this.poll = window.setInterval(() => void this.checkCache(), 1500);
    void this.checkCache();
  }
  private async checkCache() {
    // Activation may finish before Angular has populated the asset cache.
    if (!navigator.serviceWorker.controller) return;
    const required = [
      '/index.html',
      ...regions.flatMap((_, i) => ['/map-' + i + '.json', '/region-' + i + '.svg']),
      ...Array.from(
        document.querySelectorAll<HTMLScriptElement>('script[src]'),
        (script) => new URL(script.src).pathname,
      ),
      ...Array.from(
        document.querySelectorAll<HTMLLinkElement>('link[rel=stylesheet]'),
        (link) => new URL(link.href).pathname,
      ),
    ];
    try {
      for (const key of await caches.keys()) {
        const cache = await caches.open(key);
        const paths = new Set((await cache.keys()).map((request) => new URL(request.url).pathname));
        if (required.every((file) => paths.has(file))) {
          this.offlineStatus.set('Ready to play offline');
          clearInterval(this.poll);
          return;
        }
      }
    } catch {
      this.offlineStatus.set('Offline storage unavailable');
      clearInterval(this.poll);
    }
  }
  ngOnDestroy() {
    clearInterval(this.poll);
  }
  @HostListener('window:focus')
  refresh() {
    this.store.today.set(localDay());
  }
}
