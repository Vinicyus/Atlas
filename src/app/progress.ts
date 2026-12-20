import { Component, computed, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { places } from './countries';
import { Store } from './store';
import { modes, regions, pool } from './game';
@Component({
  selector: 'atlas-progress',
  imports: [DatePipe, RouterLink],
  template: ` <h1>Your progress</h1>
    <p>Practice history on this device</p>
    <div class="stats">
      @for (item of stats(); track item.label) {
        <div class="panel">
          <h2>{{ item.value }}</h2>
          {{ item.label }}
        </div>
      }
    </div>
    <div class="columns">
      <section class="panel">
        <h2>Region coverage</h2>
        <p>Places answered correctly at least once</p>
        @for (r of coverage(); track r.name) {
          <div class="row">
            <strong>{{ r.name }}</strong>{{ r.known }} / {{ r.total }}
          </div>
          <progress [max]="r.total" [value]="r.known"></progress>
        }
      </section>
      <section class="panel">
        <h2>Recent rounds</h2>
        @for (item of store.data().history.slice(0, 10); track $index) {
          <div class="row">
            <div>
              <strong>{{ modes[item.mode].name }}</strong>
              <p>
                {{ regions[item.region] }} · {{ item.day * 86400000 | date: 'MMM d, y' : 'UTC' }}
              </p>
            </div>
            <b>{{ item.score }} / {{ item.total }}</b>
          </div>
        } @empty {
          <p>Finish a quiz to see your results here.</p>
          <a routerLink="/" class="primary">Explore regions</a>
        }
      </section>
    </div>`,
  styles: [
    `
      p {
        margin-top: 6px;
      }
      .stats,
      .columns {
        display: grid;
        gap: 14px;
        margin-top: 20px;
        grid-template-columns: repeat(2, 1fr);
      }
      .panel {
        padding: 20px;
      }
      .stats h2,
      b {
        color: var(--green);
      }
      .stats {
        font-size: 0.9rem;
      }
      .row,
      .primary {
        margin-top: 22px;
      }
      .row p,
      section > p {
        font-size: 0.86rem;
      }
      progress {
        width: 100%;
        height: 12px;
        accent-color: var(--green);
      }
      b {
        white-space: nowrap;
      }
      @media (min-width: 681px) {
        .stats {
          grid-template-columns: repeat(4, 1fr);
        }
      }
      @media (max-width: 680px) {
        .columns {
          grid-template-columns: 1fr;
        }
        .stats .panel {
          padding: 14px;
        }
      }
    `,
  ],
})
export class ProgressPage {
  store = inject(Store);
  regions = regions;
  modes = modes;
  stats = computed(() => {
    const p = this.store.data();
    let attempts = 0,
      hits = 0,
      due = 0;
    let active = 0;
    for (const place of places) {
      const c = p.cards[place.id];
      if (c) {
        active++;
        attempts += c.attempts;
        hits += c.hits;
        if (c.due <= this.store.today()) due++;
      }
    }
    return [
      { label: 'Rounds played', value: p.rounds },
      { label: 'Places practiced', value: active },
      { label: 'Accuracy', value: attempts ? Math.round((hits / attempts) * 100) + '%' : '—' },
      { label: 'Due for review', value: due },
    ];
  });
  coverage = computed(() =>
    regions.map((name, id) => {
      const list = pool(id);
      return {
        name,
        total: list.length,
        known: list.filter((c) => this.store.data().cards[c.id]?.hits).length,
      };
    }),
  );
}
