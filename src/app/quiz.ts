import {
  Component,
  inject,
  signal,
  computed,
  OnDestroy,
  viewChild,
  ElementRef,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { places } from './countries';
import { localDay, questions, answer, over, hits, modes, Mode, regions, Round } from './game';
import { Store } from './store';
import { AtlasMap, MapData } from './map';
import { Icon } from './icon';
@Component({
  selector: 'atlas-quiz',
  imports: [RouterLink, AtlasMap, Icon],
  templateUrl: './quiz.html',
  styleUrl: './quiz.scss',
})
export class Quiz implements OnDestroy {
  store = inject(Store);
  private params = inject(ActivatedRoute).snapshot.paramMap;
  region = Number(this.params.get('region'));
  mode = this.params.get('mode') as Mode;
  name = regions[this.region];
  unit = this.region === 6 ? 'state or district' : this.region === 7 ? 'state' : 'country';
  config = modes[this.mode];
  map = signal<MapData | null>(null);
  error = signal(false);
  round = signal<Round | null>(null);
  now = signal(Date.now());
  seconds = computed(() =>
    Math.max(0, Math.ceil(((this.round()?.deadline ?? 0) - this.now()) / 1000)),
  );
  score = computed(() => {
    const r = this.round();
    return r ? hits(r) : 0;
  });
  feedback = computed(() => {
    const r = this.round();
    return r?.feedback ? r.answers.at(-1) : undefined;
  });
  finished = computed(() => {
    const r = this.round();
    return r && over(r, this.now());
  });
  nextButton = viewChild<ElementRef<HTMLButtonElement>>('nextButton');
  private timer?: number;
  private auto?: number;
  private day = localDay();
  private audio?: AudioContext;
  private controller = new AbortController();
  constructor() {
    if (
      !this.name ||
      !Number.isInteger(this.region) ||
      !Object.hasOwn(modes, this.mode) ||
      (this.mode === 'daily' && this.region !== 0)
    ) {
      void inject(Router).navigateByUrl('/');
      return;
    }
    if (this.mode !== 'daily') this.store.selectedMode.set(this.mode);
    void this.load();
  }
  async load() {
    this.error.set(false);
    try {
      const response = await fetch('map-' + this.region + '.json', {
        signal: this.controller.signal,
      });
      if (!response.ok) throw new Error();
      const data: MapData = await response.json();
      if (!data.paths?.length) throw new Error();
      if (this.controller.signal.aborted) return;
      this.map.set(data);
      this.start();
    } catch {
      this.error.set(true);
    }
  }
  start() {
    this.day = localDay();
    const queue = questions(
      this.region,
      this.mode,
      this.store.data().cards,
      this.day,
      this.store.trainingLength(),
    );
    this.now.set(Date.now());
    this.round.set({
      queue,
      mode: this.mode,
      answers: [],
      feedback: false,
      deadline: this.now() + 60000,
      done: false,
    });
    window.scrollTo(0, 0);
    if (this.mode === 'speed')
      this.timer = window.setInterval(() => {
        this.now.set(Date.now());
        if (this.seconds() === 0) this.finish();
      }, 200);
  }
  pick(id: number | null) {
    const r = this.round()!;
    const updated = answer(r, places.find((c) => c.id === id) ?? null, Date.now());
    if (updated === r) return;
    this.round.set(updated);
    const last = updated.answers.at(-1)!;
    this.store.record(last);
    if (this.mode === 'speed') this.auto = window.setTimeout(() => this.next(), 650);
    else if (this.mode === 'classic')
      this.auto = window.setTimeout(() => this.next(), last.correct ? 850 : 1750);
    else requestAnimationFrame(() => this.nextButton()?.nativeElement.focus());
    if (this.store.sound() && window.AudioContext) {
      const ctx = (this.audio ??= new AudioContext());
      if (ctx.state === 'suspended') void ctx.resume();
      const notes = last.correct ? [523.25, 659.25, 783.99] : [349.23, 261.63];
      const start = ctx.currentTime;
      notes.forEach((hz, i) => {
        const at = start + i * (last.correct ? 0.078 : 0.115);
        const tone = ctx.createOscillator(),
          gain = ctx.createGain();
        tone.type = last.correct ? 'sine' : 'triangle';
        tone.frequency.setValueAtTime(hz, at);
        if (!last.correct) tone.frequency.exponentialRampToValueAtTime(hz * 0.93, at + 0.17);
        gain.gain.setValueAtTime(0, at);
        gain.gain.linearRampToValueAtTime(last.correct ? 0.085 : 0.052, at + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.29);
        tone.connect(gain).connect(ctx.destination);
        tone.start(at);
        tone.stop(at + 0.3);
      });
    }
  }
  next() {
    const r = this.round()!;
    if (!r.feedback || r.done) return;
    if (over(r, Date.now())) {
      this.finish();
      return;
    }
    this.round.set({ ...r, feedback: false });
    if (document.activeElement?.matches(':focus-visible'))
      requestAnimationFrame(() =>
        document
          .querySelector<SVGGElement>('atlas-map g[tabindex="0"]')
          ?.focus({ preventScroll: true }),
      );
  }
  finish() {
    const r = this.round()!;
    if (r.done) return;
    clearInterval(this.timer);
    clearTimeout(this.auto);
    this.round.set({ ...r, done: true });
    this.store.complete({
      region: this.region,
      day: this.day,
      mode: this.mode,
      score: hits(r),
      total: r.answers.length,
    });
    window.scrollTo(0, 0);
  }
  ngOnDestroy() {
    this.controller.abort();
    clearInterval(this.timer);
    clearTimeout(this.auto);
    void this.audio?.close();
  }
}
