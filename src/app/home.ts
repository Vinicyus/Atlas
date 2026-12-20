import { Component, computed, inject, signal, HostListener } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { Store } from './store';
import { regions, pool, modes, Mode } from './game';
import { Icon } from './icon';

@Component({
  selector: 'atlas-home',
  imports: [RouterLink, Icon, DatePipe],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  store = inject(Store);
  modes = modes;
  options = (Object.keys(modes) as Mode[]).filter((k) => k !== 'daily');
  mode = this.store.selectedMode;
  open = signal(false);
  cards = [0, 1, 3, 2, 4, 5, 6, 7].map((id) => ({
    id,
    name: regions[id],
    description:
      id === 6
        ? '26 states + Federal District'
        : pool(id).length + (id === 7 ? ' states' : ' countries'),
  }));
  daily = computed(() =>
    this.store.data().history.find((r) => r.mode === 'daily' && r.day === this.store.today()),
  );
  @HostListener('document:keydown.escape')
  @HostListener('document:click')
  close() {
    this.open.set(false);
  }
}
