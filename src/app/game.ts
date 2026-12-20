import { Place, places, pool, retiredIds } from './countries';
export { pool };

export const regions = [
  'World',
  'Europe',
  'Asia & Oceania',
  'Africa',
  'North America',
  'South America',
  'Brazilian states',
  'US states',
];
export const modes = {
  classic: {
    name: 'Classic',
    icon: 'target',
    info: 'Find every place on the map. Answers advance automatically.',
  },
  speed: { name: 'Speedrun', icon: 'clock', info: 'Find as many as you can in 60 seconds.' },
  survival: { name: 'Survival', icon: 'heart', info: 'Keep going until you miss three times.' },
  weak: {
    name: 'Weakness Training',
    icon: 'bolt',
    info: 'Practice places you’ve missed, lowest accuracy first.',
  },
  review: {
    name: 'Spaced Repetition',
    icon: 'repeat',
    info: 'Review places that are due, then learn new ones.',
  },
  capital: {
    name: 'Capital Challenge',
    icon: 'building',
    info: 'Find every country or state from its capital city.',
  },
  daily: {
    name: 'Daily Challenge',
    icon: 'calendar',
    info: 'The same ten world questions for everyone today.',
  },
};
export type Mode = keyof typeof modes;
export type RecordCard = { attempts: number; hits: number; level: number; due: number };
export type Cards = Record<number, RecordCard | undefined>;
export type Result = { day: number; region: number; mode: Mode; score: number; total: number };
export type Progress = { cards: Cards; history: Result[]; days: number[]; rounds: number };
export const emptyProgress = (): Progress => ({ cards: {}, history: [], days: [], rounds: 0 });

export function localDay(date = new Date()) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
}
export function streak(days: number[], today: number) {
  const played = new Set(days);
  let day = played.has(today) ? today : today - 1;
  let count = 0;
  while (played.has(day--)) count++;
  return count;
}
export function schedule(
  previous: RecordCard | undefined,
  correct: boolean,
  day: number,
): RecordCard {
  const intervals = [0, 1, 3, 7, 14, 30, 60];
  const prev = previous ?? { attempts: 0, hits: 0, level: 0, due: day };
  // Extra practice before a review is due shouldn't push the review farther out.
  const early = correct && prev.due > day;
  const level = early ? prev.level : correct ? Math.min(prev.level + 1, intervals.length - 1) : 0;
  return {
    attempts: prev.attempts + 1,
    hits: prev.hits + Number(correct),
    level,
    due: early ? prev.due : day + intervals[level],
  };
}

export function questions(
  region: number,
  mode: Mode,
  cards: Cards,
  day: number,
  trainingLength: number,
  random = Math.random,
) {
  let seed = day;
  const next =
    mode === 'daily'
      ? () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
      : random;
  const list = pool(mode === 'daily' ? 0 : region);
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  if (mode === 'daily') return list.slice(0, 10);
  if (mode === 'weak') {
    const accuracy = (c: Place) => {
      const card = cards[c.id];
      return card ? card.hits / card.attempts : 1;
    };
    return list
      .filter((c) => accuracy(c) < 1)
      .sort((a, b) => accuracy(a) - accuracy(b))
      .slice(0, trainingLength === -1 ? undefined : trainingLength);
  }
  if (mode === 'review') {
    const due = (c: Place) => cards[c.id]?.due;
    return list
      .filter((c) => (due(c) ?? day) <= day)
      .sort((a, b) => (due(a) ?? Infinity) - (due(b) ?? Infinity));
  }
  return list;
}

export type Answer = { target: Place; choice: Place | null; correct: boolean };
export type Round = {
  queue: Place[];
  mode: Mode;
  answers: Answer[];
  feedback: boolean;
  deadline: number;
  done: boolean;
};
export const hits = (round: Round) => round.answers.filter((a) => a.correct).length;
export function over(round: Round, now: number) {
  return (
    round.answers.length >= round.queue.length ||
    (round.mode === 'survival' && round.answers.length - hits(round) >= 3) ||
    (round.mode === 'speed' && now >= round.deadline)
  );
}
export function answer(round: Round, choice: Place | null, now: number): Round {
  if (round.done || round.feedback || over(round, now)) return round;
  const target = round.queue[round.answers.length];
  return {
    ...round,
    answers: [...round.answers, { choice, target, correct: target.id === choice?.id }],
    feedback: true,
  };
}
export function classicMarks(answers: Answer[]) {
  const marks = new Map<number, 'hit' | 'revealed'>();
  for (const a of answers) {
    marks.set(a.target.id, a.correct ? 'hit' : 'revealed');
  }
  return marks;
}
export function parseProgress(raw: string | null): Progress {
  if (raw === null) return emptyProgress();
  const p: Progress = JSON.parse(raw);
  const valid = (n: number) => Number.isSafeInteger(n) && n >= 0;
  if (
    !p ||
    !valid(p.rounds) ||
    !Array.isArray(p.days) ||
    !p.days.every(valid) ||
    !Array.isArray(p.history) ||
    !p.history.every(
      (r) =>
        r &&
        valid(r.day) &&
        valid(r.region) &&
        regions[r.region] &&
        typeof r.mode === 'string' &&
        Object.hasOwn(modes, r.mode) &&
        valid(r.score) &&
        valid(r.total) &&
        r.total > 0 &&
        r.score <= r.total,
    ) ||
    !p.cards ||
    typeof p.cards !== 'object' ||
    Array.isArray(p.cards) ||
    !Object.entries(p.cards).every(
      ([id, c]) =>
        (places.some((place) => String(place.id) === id) ||
          retiredIds.some((old) => String(old) === id)) &&
        c &&
        valid(c.hits) &&
        valid(c.attempts) &&
        c.attempts > 0 &&
        c.hits <= c.attempts &&
        valid(c.level) &&
        c.level <= 6 &&
        valid(c.due),
    )
  ) {
    throw new Error('Invalid progress');
  }
  return p;
}
