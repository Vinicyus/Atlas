import { Component, input } from '@angular/core';
@Component({
  selector: 'atlas-icon',
  template: `<svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.9"
    stroke-linejoin="round"
    stroke-linecap="round"
  >
    <path [attr.d]="paths[name()]" />
  </svg>`,
  styles: [':host,svg{display:block;width:1.25em;height:1.25em;flex:none}'],
})
export class Icon {
  name = input.required<string>();
  paths: Record<string, string> = {
    compass: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M17 7l-3 7-7 3 3-7Z',
    chart: 'M4 20v-8h3v8zM10.5 20V4h3v16zM17 20V8h3v12z',
    cog: 'M10 2h4l.6 2.7 2.1.9 2.4-1.2 2.7 3.8-2 1.9v3.8l2 1.9-2.7 3.8-2.4-1.2-2.1.9L14 22h-4l-.6-2.7-2.1-.9-2.4 1.2-2.7-3.8 2-1.9v-3.8l-2-1.9 2.7-3.8 2.4 1.2 2.1-.9ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0',
    fire: 'M12 2c1 6-6 6-4 12-2-1-3-3-3-4-5 10 8 16 14 9 4-5-1-12-7-17Z',
    calendar: 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18M8 15h2m4 0h2',
    arrow: 'M4 12h16m-7-7 7 7-7 7',
    down: 'M6 9l6 6 6-6',
    back: 'M20 12H4m7 7-7-7 7-7',
    target:
      'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M18 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0M13 12a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
    clock: 'M21 14a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 9v5l3 2M10 2h4M18 7l2-2',
    heart: 'M12 21L3 12C-2 4 7 0 12 7c5-7 14-3 9 5Z',
    bolt: 'M14 2 4 14h7l-1 8 10-12h-7Z',
    repeat: 'M4 11V8q0-3 3-3h13l-3-3m3 3-3 3M20 13v3q0 3-3 3H4l3 3m-3-3 3-3',
    building: 'M2 9l10-7 10 7ZM5 12v6m5-6v6m4-6v6m5-6v6M2 21h20',
    close: 'M6 6l12 12M18 6 6 18',
    check: 'M4 12l5 5L20 6',
    plus: 'M4 12h16M12 4v16',
    minus: 'M4 12h16',
    fit: 'M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5',
    play: 'M6 4l13 8-13 8Z',
    pin: 'M12 22C9 18 4 14 4 10a8 8 0 1 1 16 0c0 4-5 8-8 12ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  };
}
