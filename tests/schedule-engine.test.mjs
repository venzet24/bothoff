import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseDateISO,
  addDays,
  getShiftForDate,
  getCycleIndexForDate,
  startDateForCycleIndex,
  getFreeIntervalsForDay,
  evaluateCoupleDay,
  encodeStateToHash,
  decodeStateFromHash,
  generateICS
} from '../schedule-engine.js';

test('Post-night recovery buffer blocks morning after night shift and yields 16:00–23:00 with 8h sleep', () => {
  // 2026-12-25 (Fri) = night shift; 2026-12-26 (Sat) = off for both, but Me worked Fri night!
  const me = { preset: 'custom', startDate: '2026-12-25', customCycle: ['night', 'off', 'off', 'off'], recoveryHours: 8 };
  const partner = { preset: 'office_5_2', startDate: '2026-12-25', recoveryHours: 8 };

  const sat = parseDateISO('2026-12-26');
  const satEval = evaluateCoupleDay(me, partner, sat);
  assert.equal(satEval.me.shift, 'off');
  assert.equal(satEval.me.isRecovering, true);
  assert.equal(satEval.me.wakeHour, 16);
  assert.equal(satEval.category, 'after_recovery');
  assert.equal(satEval.trappedByRecovery, true);
  assert.deepEqual(satEval.bestWindow, [16, 23]);
  assert.equal(satEval.sharedHours, 7);

  // Sunday 2026-12-27: no prior night shift -> full day together!
  const sun = parseDateISO('2026-12-27');
  const sunEval = evaluateCoupleDay(me, partner, sun);
  assert.equal(sunEval.me.isRecovering, false);
  assert.equal(sunEval.category, 'full');
  assert.deepEqual(sunEval.bestWindow, [9, 23]);
  assert.equal(sunEval.sharedHours, 14);
});

test('24h duty shift (1/3) triggers recovery buffer on the next day and respects 6h / 10h settings', () => {
  const me6 = { preset: 'duty_1_3', startDate: '2026-12-25', recoveryHours: 6 };
  const me10 = { preset: 'duty_1_3', startDate: '2026-12-25', recoveryHours: 10 };
  const partner = { preset: 'office_5_2', startDate: '2026-12-25', recoveryHours: 8 };

  const sat = parseDateISO('2026-12-26');
  const ev6 = evaluateCoupleDay(me6, partner, sat);
  const ev10 = evaluateCoupleDay(me10, partner, sat);

  assert.equal(ev6.wakeHour, 14);
  assert.deepEqual(ev6.bestWindow, [14, 23]);
  assert.equal(ev10.wakeHour, 18);
  assert.deepEqual(ev10.bestWindow, [18, 23]);
});

test('Pitman 2-2-3 14-day US nurse cycle handles past and future dates cleanly', () => {
  const nurse = { preset: 'pitman_night', startDate: '2026-12-21', recoveryHours: 8 };
  const expected = ['night','night','off','off','night','night','night','off','off','night','night','off','off','off'];
  for (let i = 0; i < 14; i++) {
    assert.equal(getShiftForDate(nurse, addDays(parseDateISO('2026-12-21'), i)), expected[i]);
    // Also check negative offset (-14 days)
    assert.equal(getShiftForDate(nurse, addDays(parseDateISO('2026-12-21'), i - 14)), expected[i]);
  }
});

test('Single-day override removes recovery trap when swapping night shift to off', () => {
  const me = {
    preset: 'custom',
    startDate: '2026-12-25',
    customCycle: ['night', 'off', 'off', 'off'],
    recoveryHours: 8,
    overrides: { '2026-12-25': 'off' }
  };
  const partner = { preset: 'office_5_2', startDate: '2026-12-25', recoveryHours: 8 };
  const satEval = evaluateCoupleDay(me, partner, parseDateISO('2026-12-26'));
  assert.equal(satEval.me.isRecovering, false);
  assert.equal(satEval.category, 'full');
  assert.deepEqual(satEval.bestWindow, [9, 23]);
});

test('Working a weekday night shift with 9-5 partner yields no daytime overlap (partner works 9-18, me leaves at 19)', () => {
  const me = { preset: 'custom', startDate: '2026-12-28', customCycle: ['night', 'off'], recoveryHours: 8 };
  const partner = { preset: 'office_5_2', startDate: '2026-12-28', recoveryHours: 8 };
  // Mon 2026-12-28: partner free 18-23, me free 9-19 -> overlap is only 18-19 (1h) -> category 'none'
  const monEval = evaluateCoupleDay(me, partner, parseDateISO('2026-12-28'));
  assert.equal(monEval.sharedHours, 1);
  assert.equal(monEval.category, 'none');
});

test('Working a Saturday night shift with 9-5 partner is NOT classified as a full day off', () => {
  // Sat 2026-12-26: Me works Night (20:00–08:00), Partner is Off (5/2)
  const me = { preset: 'custom', startDate: '2026-12-26', customCycle: ['night', 'off', 'off', 'off'], recoveryHours: 8 };
  const partner = { preset: 'office_5_2', startDate: '2026-12-26', recoveryHours: 8 };
  const satEval = evaluateCoupleDay(me, partner, parseDateISO('2026-12-26'));
  assert.notEqual(satEval.category, 'full');
  assert.equal(satEval.category, 'evening');
  assert.deepEqual(satEval.bestWindow, [9, 19]);
});

test('URL-hash encode/decode round-trip preserves Russian names, custom cycle, overrides, and recovery', () => {
  const original = {
    lang: 'ru',
    me: {
      name: 'Макс',
      preset: 'custom',
      startDate: '2026-12-23',
      recoveryHours: 10,
      customCycle: ['day', 'night', 'off', 'off'],
      overrides: { '2026-12-25': 'off' }
    },
    partner: {
      name: 'Анна ❤️',
      preset: 'office_5_2',
      startDate: '2026-12-23',
      recoveryHours: 8,
      overrides: {}
    }
  };
  const encoded = encodeStateToHash(original);
  assert.ok(encoded.length < 320, `Hash should stay compact, got ${encoded.length}`);
  const decoded = decodeStateFromHash('#s=' + encoded);
  assert.equal(decoded.lang, 'ru');
  assert.equal(decoded.me.name, 'Макс');
  assert.equal(decoded.me.recoveryHours, 10);
  assert.deepEqual(decoded.me.customCycle, ['day', 'night', 'off', 'off']);
  assert.deepEqual(decoded.me.overrides, { '2026-12-25': 'off' });
  assert.equal(decoded.partner.name, 'Анна ❤️');
});

test('Custom shift hours (e.g. US nurse 19:00–07:00 + 8h recovery) wakes at 15:00 and serializes in URL + ICS', () => {
  const me = {
    name: 'Alex',
    preset: 'custom',
    startDate: '2026-12-25',
    customCycle: ['night', 'off', 'off', 'off'],
    recoveryHours: 8,
    hours: { nightStart: 19, nightEnd: 7 }
  };
  const partner = {
    name: 'Sam',
    preset: 'office_5_2',
    startDate: '2026-12-25',
    recoveryHours: 8,
    hours: { officeStart: 8, officeEnd: 17 }
  };
  const satEval = evaluateCoupleDay(me, partner, parseDateISO('2026-12-26'));
  assert.equal(satEval.wakeHour, 15);
  assert.deepEqual(satEval.bestWindow, [15, 23]);

  const hash = encodeStateToHash({ lang: 'en', me, partner });
  const dec = decodeStateFromHash('#s=' + hash);
  assert.equal(dec.me.hours.nightStart, 19);
  assert.equal(dec.me.hours.nightEnd, 7);
  assert.equal(dec.partner.hours.officeEnd, 17);

  const ics = generateICS({ me, partner, fromDate: parseDateISO('2026-12-25'), numDays: 2, mode: 'shifts', lang: 'en' });
  assert.ok(ics.includes('DTSTART:20261225T190000'));
  assert.ok(ics.includes('DTEND:20261226T070000'));
});

test('Cycle-day-today picker, 30-min shift times (19:30–07:30), and custom weekly workDays work accurately', () => {
  const today = parseDateISO('2026-12-23');
  const start = startDateForCycleIndex(4, today); // Day 5 of 2/2 D/N = first Night shift!
  const me = {
    name: 'Макс',
    preset: 'two_two_dn',
    startDate: start,
    recoveryHours: 8,
    hours: { nightStart: 19.5, nightEnd: 7.5 }
  };
  assert.equal(getCycleIndexForDate(me, today), 4);
  assert.equal(getShiftForDate(me, today), 'night');

  // Partner works Tue–Sat (custom weekly workDays [1,2,3,4,5]) -> off Sun & Mon
  const partner = {
    name: 'Анна',
    preset: 'office_5_2',
    startDate: '2026-12-23',
    workDays: [1, 2, 3, 4, 5],
    hours: { officeStart: 8.5, officeEnd: 17.5 }
  };
  assert.equal(getShiftForDate(partner, parseDateISO('2026-12-26')), 'office'); // Sat = work
  assert.equal(getShiftForDate(partner, parseDateISO('2026-12-28')), 'off');    // Mon = off

  // 2026-12-24 (Thu) = Night shift (idx 5), 2026-12-25 (Fri) = Off after 07:30 night -> wakes at 15:30!
  const friFree = getFreeIntervalsForDay(me, parseDateISO('2026-12-25'));
  assert.equal(friFree.wakeHour, 15.5);

  const hash = encodeStateToHash({ lang: 'ru', partnerPending: true, me, partner });
  const dec = decodeStateFromHash('#s=' + hash);
  assert.equal(dec.partnerPending, true);
  assert.equal(dec.me.hours.nightEnd, 7.5);
  assert.deepEqual(dec.partner.workDays, [1, 2, 3, 4, 5]);
});

test('RFC 5545 .ics export handles overnight DTEND (+1 day) and recovery shared windows cleanly', () => {
  const me = { preset: 'custom', startDate: '2026-12-25', customCycle: ['night', 'off', 'off', 'off'], recoveryHours: 8 };
  const partner = { preset: 'office_5_2', startDate: '2026-12-25', recoveryHours: 8 };

  const shiftsICS = generateICS({ me, partner, fromDate: parseDateISO('2026-12-25'), numDays: 4, mode: 'shifts', lang: 'en' });
  assert.ok(shiftsICS.includes('\r\n'));
  assert.ok(shiftsICS.includes('DTSTART:20261225T200000'));
  assert.ok(shiftsICS.includes('DTEND:20261226T080000'));

  const sharedICS = generateICS({ me, partner, fromDate: parseDateISO('2026-12-25'), numDays: 4, mode: 'shared', lang: 'en' });
  assert.ok(sharedICS.includes('DTSTART:20261226T160000'));
  assert.ok(sharedICS.includes('DTEND:20261226T230000'));
  assert.ok(sharedICS.includes('Free After Sleep Recovery'));
  assert.ok(sharedICS.includes('DTSTART:20261227T090000'));
  assert.ok(sharedICS.includes('Both Free All Day'));
});
