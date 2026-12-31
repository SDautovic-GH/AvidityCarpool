import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatPracticeDate,
  generateSeasonPractices,
  getCarpoolPlayerIdSet,
  getEffectivePlayers,
  getGoingPlayers,
  getInitials,
  getLegSummary,
  getPracticeCarpoolLegs,
  getPracticeNotes,
  getShortPlayerNames,
  getUnassignedPlayers,
  isMajorUSHoliday,
} from './schedule.js';

describe('formatPracticeDate', () => {
  it('formats ISO date strings into month, day, and weekday name', () => {
    assert.deepEqual(formatPracticeDate('2026-12-31'), {
      month: 'Dec',
      dateNum: '31',
      fullDay: 'Thursday',
    });
    assert.deepEqual(formatPracticeDate('2027-01-03'), {
      month: 'Jan',
      dateNum: '3',
      fullDay: 'Sunday',
    });
  });
});

describe('getGoingPlayers / getUnassignedPlayers / getLegSummary', () => {
  const players = [
    { id: 'p1', name: 'Ava Smith' },
    { id: 'p2', name: 'Mia Jones' },
    { id: 'p3', name: 'Zoe Lee' },
  ];

  it('excludes absent players from going and unassigned lists', () => {
    const practice = {
      absentPlayerIds: ['p3'],
      legs: { to: [{ status: 'confirmed', seatsTotal: 2, riderIds: ['p1'] }], from: [] },
    };
    assert.deepEqual(getGoingPlayers(practice, players).map((p) => p.id), ['p1', 'p2']);
    assert.deepEqual(getUnassignedPlayers(practice, 'to', players).map((p) => p.id), ['p2']);
  });

  it('reports Needs Sub when any car on the leg has needs_sub status', () => {
    const practice = {
      absentPlayerIds: [],
      legs: { to: [{ status: 'needs_sub', seatsTotal: 4, riderIds: ['p1'] }] },
    };
    assert.deepEqual(getLegSummary(practice, 'to', players), { text: 'Needs Sub', tone: 'warning' });
  });

  it('reports Need a driver when there are no cars or insufficient seats', () => {
    assert.deepEqual(getLegSummary({ legs: { to: [] } }, 'to', players), {
      text: 'Need a driver',
      tone: 'error',
    });
    assert.deepEqual(
      getLegSummary({ legs: { to: [{ status: 'confirmed', seatsTotal: 2, riderIds: ['p1', 'p2'] }] } }, 'to', players),
      { text: 'Need a driver', tone: 'error' }
    );
  });

  it('reports Need Ride when seats are enough but players remain unassigned', () => {
    const practice = {
      absentPlayerIds: [],
      legs: { to: [{ status: 'confirmed', seatsTotal: 3, riderIds: ['p1'] }] },
    };
    assert.deepEqual(getLegSummary(practice, 'to', players), {
      text: '2 Need Ride',
      tone: 'warning',
    });
  });

  it('reports Covered when seats cover all going players and everyone is assigned', () => {
    const practice = {
      absentPlayerIds: [],
      legs: { to: [{ status: 'confirmed', seatsTotal: 3, riderIds: ['p1', 'p2', 'p3'] }] },
    };
    assert.deepEqual(getLegSummary(practice, 'to', players), {
      text: 'Covered',
      tone: 'success',
    });
  });
});

describe('isMajorUSHoliday & generateSeasonPractices', () => {
  it('identifies fixed holidays, Thanksgiving, and Easter', () => {
    assert.equal(isMajorUSHoliday(new Date(2026, 11, 25)), true); // Christmas
    assert.equal(isMajorUSHoliday(new Date(2026, 11, 31)), true); // NYE
    assert.equal(isMajorUSHoliday(new Date(2026, 10, 26)), true); // Thanksgiving 2026
    assert.equal(isMajorUSHoliday(new Date(2026, 3, 5)), true); // Easter 2026
    assert.equal(isMajorUSHoliday(new Date(2026, 11, 29)), false); // Regular Tuesday
  });

  it('generates only Tue/Thu/Sun practices and skips major holidays', () => {
    const generated = generateSeasonPractices('2026-12-22', '2026-12-31');
    const ids = generated.map((p) => p.id);
    // Dec 22 (Tue), Dec 27 (Sun), Dec 29 (Tue) — skips Dec 24 (Thu Christmas Eve) & Dec 31 (Thu NYE)
    assert.deepEqual(ids, ['2026-12-22', '2026-12-27', '2026-12-29']);
    assert.equal(generated[1].location, 'Danvers Indoor Sports');
    assert.equal(generated[0].location, "St. John's Prep");
  });
});

describe('getShortPlayerNames & getInitials', () => {
  it('disambiguates duplicate first names with last initials', () => {
    const names = getShortPlayerNames([
      { id: '1', name: 'Ava Smith' },
      { id: '2', name: 'Ava Brown' },
      { id: '3', name: 'Mia Lee' },
    ]);
    assert.deepEqual(names, { 1: 'Ava S.', 2: 'Ava B.', 3: 'Mia' });
  });

  it('computes initials safely for single, multi-word, and empty names', () => {
    assert.equal(getInitials('Ava Smith'), 'AS');
    assert.equal(getInitials('Ava'), 'A');
    assert.equal(getInitials('  '), '?');
  });
});

describe('getCarpoolPlayerIdSet / getPracticeCarpoolLegs / getEffectivePlayers', () => {
  it('respects explicit inCarpool overrides and falls back to Melrose address', () => {
    const players = [
      { id: 'p1', name: 'A', inCarpool: true },
      { id: 'p2', name: 'B', inCarpool: false },
      { id: 'p3', name: 'C' },
      { id: 'p4', name: 'D', isGuest: true, inCarpool: true },
    ];
    const parents = [
      { playerId: 'p2', address: '12 Main St, Melrose, MA' },
      { playerId: 'p3', address: '45 Oak St, Melrose, MA' },
    ];
    assert.deepEqual([...getCarpoolPlayerIdSet(players, parents)].sort(), ['p1', 'p3']);
  });

  it('resolves carpoolMode legs safely', () => {
    assert.deepEqual(getPracticeCarpoolLegs({ carpoolMode: 'to_only' }), {
      mode: 'to_only',
      toEnabled: true,
      fromEnabled: false,
    });
    assert.deepEqual(getPracticeCarpoolLegs({ carpoolMode: 'unknown' }), {
      mode: 'both',
      toEnabled: true,
      fromEnabled: true,
    });
  });

  it('includes matching guest-pool and inline guest riders', () => {
    const carpool = [{ id: 'p1', name: 'Ava' }];
    const allPlayers = [
      ...carpool,
      { id: 'g1', name: 'Guest Thu', isGuest: true, guestDays: ['Thu'] },
      { id: 'g2', name: 'Guest Sun', isGuest: true, guestDays: ['Sun'] },
    ];
    const practice = {
      isoDate: '2026-12-31', // Thursday
      guestIds: [],
      guestRiders: [{ id: 'inline1', name: 'Sibling' }],
    };
    assert.deepEqual(
      getEffectivePlayers(practice, carpool, allPlayers).map((p) => p.id),
      ['p1', 'g1', 'inline1']
    );
  });

  it('normalizes legacy single-string notes into notesList', () => {
    assert.deepEqual(getPracticeNotes({ notes: ' Bring water ', notesAuthor: 'Sam' }), [
      { id: 'legacy', text: 'Bring water', authorName: 'Sam', authorId: '' },
    ]);
  });
});
