import {
  Component,
  input,
  output,
  signal,
  computed,
  ElementRef,
  viewChild,
  effect,
} from '@angular/core';
import { Answer, classicMarks } from './game';
import { Icon } from './icon';
export type Shape = { id: number; d: string; x: number; y: number; area: number };
export type MapData = { box: number[]; paths: Shape[] };
@Component({
  selector: 'atlas-map',
  imports: [Icon],
  template: ` <svg
      #surface
      role="group"
      aria-label="Quiz map. Left and right cycle through targets, up and down jump ten. Enter selects."
      [attr.viewBox]="view()"
      (pointerdown)="start($event)"
      (pointermove)="move($event)"
      (pointerup)="stop($event)"
      (pointercancel)="stop($event)"
      (wheel)="wheel($event)"
    >
      <!-- Only extend coastal targets over water. Adjacent states take precedence. -->
      @for (p of coastalTargets(); track p.id) {
        <circle
          class="touch-area"
          fill="transparent"
          aria-hidden="true"
          [attr.cx]="p.x"
          [attr.cy]="p.y"
          [attr.r]="radius() * 2.1"
          (click)="select(p, $event)"
        />
      }
      @for (p of data().paths; track p.id) {
        <g
          role="button"
          [attr.aria-label]="'Map target ' + ($index + 1)"
          [attr.tabindex]="focusId() === p.id && !feedback() ? 0 : -1"
          [attr.data-mark]="marks()?.get(p.id)"
          [class.good]="!classicAnswers() && feedback()?.correct && feedback()?.target?.id === p.id"
          [class.revealed]="feedback()?.target?.id === p.id && !feedback()?.correct"
          (click)="select(p, $event)"
          (keydown)="key($event, p)"
        >
          <path [attr.d]="p.d" />
          @if (p.area < 65) {
            <circle [attr.cx]="p.x" [attr.cy]="p.y" [attr.r]="radius()" />
          } @else if (p.id === 1053) {
            <circle
              class="touch-area"
              fill="transparent"
              stroke="none"
              [attr.cx]="p.x"
              [attr.cy]="p.y"
              [attr.r]="radius() * 2.1"
            />
          }
        </g>
      }
      @if (marker(); as p) {
        <circle class="marker" [attr.cx]="p.x" [attr.cy]="p.y" [attr.r]="radius() * 2.2" />
      }
    </svg>
    <div class="controls">
      <button class="icon" aria-label="Zoom in" (click)="zoom(1.7)" [disabled]="scale() >= 32">
        <atlas-icon name="plus" />
      </button>
      <button class="icon" aria-label="Zoom out" (click)="zoom(1 / 1.7)" [disabled]="scale() <= 1">
        <atlas-icon name="minus" />
      </button>
      <button class="icon" aria-label="Fit map" (click)="reset()"><atlas-icon name="fit" /></button>
    </div>`,
  styles: [
    `
      :host {
        display: block;
        position: relative;
        overflow: hidden;
        background:
          radial-gradient(#50978f26 1px, transparent 1px) center/17px 17px,
          #e6f4f5;
      }
      svg {
        display: block;
        width: 100%;
        height: 100%;
        touch-action: none;
        -webkit-tap-highlight-color: transparent;
        user-select: none;
      }
      g {
        fill: #91b9ac;
        cursor: pointer;
        stroke: #fff;
        stroke-width: 1;
      }
      path,
      circle {
        vector-effect: non-scaling-stroke;
      }
      @media (min-width: 681px) {
        .touch-area {
          pointer-events: none;
        }
      }
      g:focus-visible {
        outline: none;
        fill: #005999;
        stroke: #002f64;
        stroke-width: 2;
      }
      @media (hover: hover) {
        g:hover {
          fill: #519887;
        }
      }
      g.good {
        fill: #008356;
      }
      g[data-mark='hit'] {
        fill: white;
        stroke: #087659;
        stroke-width: 1.6;
      }
      g[data-mark='revealed'],
      g.revealed {
        fill: #ffd6cd;
        stroke: #b53932;
      }
      g[data-mark]:focus-visible {
        stroke: #005999;
        stroke-width: 3;
      }
      .marker {
        fill: none;
        pointer-events: none;
        stroke: #015b40;
        stroke-width: 3;
      }
      .controls {
        position: absolute;
        display: grid;
        right: 8px;
        bottom: 8px;
        border-radius: 12px;
        background: white;
        box-shadow: 0 2px 7px #1234;
      }
      button + button {
        border-top: 1px solid #eee;
      }
    `,
  ],
})
export class AtlasMap {
  data = input.required<MapData>();
  coastalTargets = computed(() => this.data().paths.filter((p) => p.id >= 2000 && p.area < 400));
  feedback = input<Answer>();
  classicAnswers = input<Answer[] | null>(null);
  marks = computed(() => {
    const list = this.classicAnswers();
    return list && classicMarks(list);
  });
  marker = computed(() => {
    const answer = this.feedback();
    return answer && this.data().paths.find((p) => p.id === answer.target.id);
  });
  selected = output<number>();
  surface = viewChild.required<ElementRef<SVGSVGElement>>('surface');
  scale = signal(1);
  center = signal<number[] | null>(null);
  focused = signal<number | null>(null);
  focusId = computed(() => this.focused() ?? this.data().paths[0].id);
  radius = computed(() =>
    Math.max(0.15, (this.data().box[2] * 0.007) / Math.pow(this.scale(), 0.8)),
  );
  view = computed(() => {
    const [x, y, w, h] = this.data().box;
    const [cx, cy] = this.center() ?? [x + w / 2, y + h / 2];
    const width = w / this.scale(),
      height = h / this.scale();
    return [cx - width / 2, cy - height / 2, width, height].join(' ');
  });
  private touches = new Map<number, number[]>();
  private dragged = false;
  private origin = [0, 0];
  constructor() {
    effect(() => {
      const p = this.marker();
      if (this.classicAnswers()) {
        // Keep both the guess and the correction visible without jumping to a close-up.
        if (p && !this.feedback()?.correct) this.reset();
        return;
      }
      if (p) {
        this.center.set([p.x, p.y]);
        this.scale.set(Math.min(8, Math.max(1.5, 70 / Math.sqrt(p.area + 1))));
      } else this.reset();
    });
  }
  reset() {
    this.center.set(null);
    this.scale.set(1);
  }
  private pan(cx: number, cy: number) {
    const [x, y, w, h] = this.data().box;
    this.center.set([Math.max(x, Math.min(cx, x + w)), Math.max(y, Math.min(cy, y + h))]);
  }
  private point(x: number, y: number) {
    return new DOMPoint(x, y).matrixTransform(
      this.surface().nativeElement.getScreenCTM()!.inverse(),
    );
  }
  zoom(factor: number, x?: number, y?: number) {
    const old = this.scale(),
      scale = Math.max(1, Math.min(32, old * factor));
    if (scale === 1) {
      this.reset();
      return;
    }
    const [left, top, w, h] = this.data().box;
    const [cx, cy] = this.center() ?? [left + w / 2, top + h / 2];
    const anchor = x !== undefined && y !== undefined ? this.point(x, y) : { x: cx, y: cy };
    this.scale.set(scale);
    this.pan(
      anchor.x + ((cx - anchor.x) * old) / scale,
      anchor.y + ((cy - anchor.y) * old) / scale,
    );
  }
  wheel(e: WheelEvent) {
    e.preventDefault();
    this.zoom(e.deltaY > 0 ? 0.8 : 1.25, e.clientX, e.clientY);
  }
  start(e: PointerEvent) {
    if (!this.touches.size) {
      this.dragged = false;
      this.origin = [e.clientX, e.clientY];
    } else this.dragged = true;
    this.touches.set(e.pointerId, [e.clientX, e.clientY]);
    (e.target as Element).setPointerCapture(e.pointerId);
  }
  move(e: PointerEvent) {
    const last = this.touches.get(e.pointerId);
    if (!last) return;
    const x = e.clientX,
      y = e.clientY;
    if (Math.hypot(x - this.origin[0], y - this.origin[1]) > 5) this.dragged = true;
    const other = [...this.touches.entries()].find(([id]) => id !== e.pointerId)?.[1];
    if (other) {
      const distance = (a: number, b: number) =>
        Math.max(1, Math.hypot(a - other[0], b - other[1]));
      this.zoom(
        distance(x, y) / distance(last[0], last[1]),
        (x + other[0]) / 2,
        (y + other[1]) / 2,
      );
    } else if (this.dragged && this.scale() > 1) {
      const a = this.point(last[0], last[1]),
        b = this.point(x, y);
      const [cx, cy] = this.center()!;
      this.pan(cx + a.x - b.x, cy + a.y - b.y);
    }
    this.touches.set(e.pointerId, [x, y]);
  }
  stop(e: PointerEvent) {
    this.touches.delete(e.pointerId);
  }
  select(p: Shape, e: MouseEvent) {
    if (!this.feedback() && (!this.dragged || !e.detail)) this.selected.emit(p.id);
  }
  key(e: KeyboardEvent, p: Shape) {
    if (this.feedback()) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      this.selected.emit(p.id);
      return;
    }
    const direction = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].indexOf(e.key);
    if (direction < 0) return;
    e.preventDefault();
    const paths = this.data().paths;
    const delta = (direction < 2 ? 1 : -1) * (direction % 2 ? 10 : 1);
    const i = (paths.indexOf(p) + delta + paths.length) % paths.length;
    const next = paths[i];
    this.focused.set(next.id);
    if (this.scale() > 1) this.pan(next.x, next.y);
    this.surface().nativeElement.querySelectorAll('g')[i].focus();
  }
}
