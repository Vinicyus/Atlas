import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { Home } from './home';
import { Store } from './store';
import { countries } from './countries';

describe('Atlas', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
  });
  it('offers all regions and keeps the daily route independent of mode', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/', Home);
    const page = harness.routeNativeElement!;
    expect(page.querySelectorAll('.card')).toHaveLength(8);
    page.querySelector<HTMLButtonElement>('.chooser button')!.click();
    harness.detectChanges();
    const speed = [...page.querySelectorAll<HTMLButtonElement>('#modes button')].find((b) =>
      b.textContent.includes('Speedrun'),
    )!;
    speed.click();
    harness.detectChanges();
    expect(page.querySelector('.card')?.getAttribute('href')).toBe('/play/0/speed');
    expect(page.querySelector('.hero a')?.getAttribute('href')).toBe('/play/0/daily');
    await harness.navigateByUrl('/progress');
    await harness.navigateByUrl('/', Home);
    expect(harness.routeNativeElement!.querySelector('.card')?.getAttribute('href')).toBe(
      '/play/0/speed',
    );
  });
  it('restores practice after a reload and resets only Atlas progress', () => {
    localStorage.setItem('unrelated', 'keep');
    const target = countries[0];
    const store = new Store();
    store.record({ target, choice: null, correct: false });
    expect(new Store().data().cards[target.id]?.attempts).toBe(1);
    store.reset();
    expect(new Store().data().cards).toEqual({});
    expect(localStorage.getItem('unrelated')).toBe('keep');
  });
  it('preserves unreadable data until an explicit reset', () => {
    localStorage.setItem('atlas.v1', 'broken');
    const store = new Store();
    expect(store.warning()).toBeTruthy();
    store.save();
    expect(localStorage.getItem('atlas.v1')).toBe('broken');
    store.reset();
    expect(new Store().warning()).toBe('');
  });
});
