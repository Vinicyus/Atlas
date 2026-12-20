import {
  answer,
  classicMarks,
  emptyProgress,
  hits,
  over,
  parseProgress,
  pool,
  questions,
  regions,
  Round,
  schedule,
  streak,
} from './game';
import { countries, places, retiredIds } from './countries';

describe('practice', () => {
  it('keeps states out of country quizzes and gives state and country namesakes separate IDs', () => {
    const brazil = questions(6, 'classic', {}, 1, -1);
    const usa = questions(7, 'classic', {}, 1, -1);
    expect(brazil).toHaveLength(27);
    expect(usa).toHaveLength(50);
    expect(brazil.find((p) => p.name === 'Distrito Federal')?.capital).toBe('Brasília');
    expect(usa.find((p) => p.name === 'Georgia')?.capital).toBe('Atlanta');
    expect(pool(0).find((p) => p.name === 'Georgia')?.capital).toBe('Tbilisi');
    expect(new Set(places.map((p) => p.id)).size).toBe(places.length);
    expect(pool(0)).toEqual(countries);
    expect(questions(7, 'daily', {}, 1, -1).every((p) => countries.includes(p))).toBe(true);
  });
  it('reads pre-update progress while excluding retired islands from practice', () => {
    const cards = Object.fromEntries(retiredIds.map((id) => [id, schedule(undefined, false, 1)]));
    cards[470] = schedule(undefined, false, 1);
    const saved = parseProgress(JSON.stringify({ ...emptyProgress(), cards }));
    expect(saved.cards).toEqual(cards);
    expect(questions(0, 'weak', saved.cards, 1, -1).map((p) => p.name)).toEqual(['Malta']);
  });
  it('marks only the requested place on a miss, including when the guess was an earlier hit', () => {
    const [a, b, c] = countries;
    const marks = classicMarks([
      { target: a, choice: b, correct: false },
      { target: c, choice: c, correct: true },
      { target: countries[3], choice: c, correct: false },
    ]);
    expect(marks.get(a.id)).toBe('revealed');
    expect(marks.has(b.id)).toBe(false);
    expect(marks.get(c.id)).toBe('hit');
    expect(marks.get(countries[3].id)).toBe('revealed');
  });
  it('partitions the world into regions with unique targets and capitals', () => {
    const regional = regions.slice(1, 6).flatMap((_, i) => pool(i + 1));
    expect(regional.length).toBe(countries.length);
    expect(new Set(regional.map((c) => c.id)).size).toBe(countries.length);
    expect(regional.every((c) => c.capital && c.name)).toBe(true);
  });
  it('uses the same ten distinct daily targets across settings and devices', () => {
    const today = questions(0, 'daily', {}, 37, 20, () => 0);
    expect(today).toEqual(questions(0, 'daily', {}, 37, 5, () => 0.9));
    expect(new Set(today).size).toBe(10);
    expect(today).not.toEqual(questions(0, 'daily', {}, 38, 5));
  });
  it('limits only Weakness Training and keeps the full map available in Classic', () => {
    const missed = Object.fromEntries(pool(5).map((p) => [p.id, schedule(undefined, false, 42)]));
    expect(questions(5, 'weak', missed, 42, 5)).toHaveLength(5);
    expect(questions(5, 'weak', missed, 42, -1)).toHaveLength(12);
    for (const mode of ['classic', 'capital', 'speed', 'survival', 'review'] as const) {
      expect(questions(5, mode, missed, 42, 5)).toHaveLength(12);
    }
    expect(questions(0, 'classic', {}, 42, 5)).toHaveLength(countries.length);
    expect(questions(7, 'classic', {}, 42, 5)).toHaveLength(50);
  });
  it('resets misses, spaces successes and ignores early repeats for scheduling', () => {
    const first = schedule(undefined, true, 40);
    expect(first.due).toBe(41);
    expect(schedule(first, true, 40).due).toBe(41);
    const second = schedule(first, true, 41);
    expect(second.due).toBe(44);
    expect(schedule(second, false, 42)).toEqual({ hits: 2, attempts: 3, due: 42, level: 0 });
  });
  it('prioritizes due cards over unseen cards and excludes future reviews', () => {
    const [a, b, c] = countries;
    const cards = { [a.id]: schedule(undefined, true, 1), [b.id]: schedule(undefined, false, 0) };
    const result = questions(0, 'review', cards, 1, 188);
    expect(result[0]).toBe(b);
    expect(result).toContain(c);
    expect(result).not.toContain(a);
  });
  it('orders weak targets by accuracy and ignores unseen or perfect targets', () => {
    const [a, b, c] = countries;
    const miss = schedule(undefined, false, 0);
    const cards = {
      [a.id]: schedule(miss, true, 0),
      [b.id]: miss,
      [c.id]: schedule(undefined, true, 0),
    };
    expect(questions(0, 'weak', cards, 0, 10)).toEqual([b, a]);
  });
  it('counts consecutive completed days through yesterday', () => {
    expect(streak([4, 6, 7, 7], 8)).toBe(2);
    expect(streak([4, 6, 7], 9)).toBe(0);
  });
  it('rejects malformed stored counters', () => {
    expect(() =>
      parseProgress(
        JSON.stringify({
          ...emptyProgress(),
          cards: { 8: { hits: 3, attempts: 1, level: 1, due: 0 } },
        }),
      ),
    ).toThrow();
  });
});
describe('rounds', () => {
  const round: Round = {
    mode: 'survival',
    queue: countries,
    answers: [],
    feedback: false,
    done: false,
    deadline: 500,
  };
  it('locks the answer while displaying feedback', () => {
    const hit = answer(round, countries[0], 10);
    expect(hits(hit)).toBe(1);
    expect(answer(hit, null, 11)).toBe(hit);
  });
  it('ends survival after three misses including skips', () => {
    let state = round;
    for (let i = 0; i < 3; i++) {
      expect(over(state, 0)).toBe(false);
      state = { ...answer(state, null, 0), feedback: false };
    }
    expect(over(state, 0)).toBe(true);
    expect(answer(state, countries[3], 0)).toBe(state);
  });
  it('uses the actual deadline even when a timer callback is delayed', () => {
    const speed: Round = { ...round, mode: 'speed' };
    expect(over(speed, 499)).toBe(false);
    expect(answer(speed, countries[0], 500)).toBe(speed);
  });
});
