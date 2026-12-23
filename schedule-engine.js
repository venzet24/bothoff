/**
 * BothOff Web MVP — Core Schedule, Overnight Recovery, Couple Intersection,
 * URL-Hash Serialization, and RFC 5545 (.ics) Calendar Export Engine.
 *
 * Pure ES module with zero external dependencies so it runs identically
 * in browsers and Node.js unit tests.
 */

export const SHIFT_TYPES = {
  off:    { code: 'off',    startHour: null, endHour: null, crossesMidnight: false, needsRecovery: false, hours: 0 },
  day:    { code: 'day',    startHour: 8,    endHour: 20,   crossesMidnight: false, needsRecovery: false, hours: 12 },
  night:  { code: 'night',  startHour: 20,   endHour: 8,    crossesMidnight: true,  needsRecovery: true,  hours: 12 },
  duty24: { code: 'duty24', startHour: 8,    endHour: 8,    crossesMidnight: true,  needsRecovery: true,  hours: 24 },
  office: { code: 'office', startHour: 9,    endHour: 18,   crossesMidnight: false, needsRecovery: false, hours: 9 }
};

export const PRESETS = {
  // Global & US/UK/AU shift presets
  pitman_night: {
    id: 'pitman_night',
    kind: 'cycle',
    cycle: ['night','night','off','off','night','night','night','off','off','night','night','off','off','off'],
    label: { en: 'Pitman 2-2-3 (12h Night)', ru: 'Pitman 2-2-3 (ночные 12 ч)' },
    short: { en: 'Pitman 12h N', ru: 'Pitman 12 ч Н' }
  },
  pitman_day: {
    id: 'pitman_day',
    kind: 'cycle',
    cycle: ['day','day','off','off','day','day','day','off','off','day','day','off','off','off'],
    label: { en: 'Pitman 2-2-3 (12h Day)', ru: 'Pitman 2-2-3 (дневные 12 ч)' },
    short: { en: 'Pitman 12h D', ru: 'Pitman 12 ч Д' }
  },
  four_on_four_off: {
    id: 'four_on_four_off',
    kind: 'cycle',
    cycle: ['day','day','night','night','off','off','off','off'],
    label: { en: '4-on / 4-off (2D 2N)', ru: '4 через 4 (2Д 2Н)' },
    short: { en: '4-on 4-off', ru: '4/4 (2Д 2Н)' }
  },
  two_two_dn: {
    id: 'two_two_dn',
    kind: 'cycle',
    cycle: ['day','day','off','off','night','night','off','off'],
    label: { en: '2/2 Rotating (Day & Night)', ru: '2/2 со сменой день/ночь' },
    short: { en: '2/2 D/N', ru: '2/2 Д/Н' }
  },
  two_two_day: {
    id: 'two_two_day',
    kind: 'cycle',
    cycle: ['day','day','off','off'],
    label: { en: '2/2 Day Shifts (12h)', ru: '2/2 дневные (12 ч)' },
    short: { en: '2/2 Day', ru: '2/2 День' }
  },
  three_three_dn: {
    id: 'three_three_dn',
    kind: 'cycle',
    cycle: ['day','day','day','off','off','off','night','night','night','off','off','off'],
    label: { en: '3/3 Rotating (Day & Night)', ru: '3/3 со сменой день/ночь' },
    short: { en: '3/3 D/N', ru: '3/3 Д/Н' }
  },
  duty_1_3: {
    id: 'duty_1_3',
    kind: 'cycle',
    cycle: ['duty24','off','off','off'],
    label: { en: '24h On / 72h Off (1/3)', ru: 'Сутки через трое (1/3)' },
    short: { en: '24h / 72h', ru: 'Сутки/трое' }
  },
  nurse_3x12_night: {
    id: 'nurse_3x12_night',
    kind: 'weekly',
    // Mon=0 .. Sun=6
    week: ['night','night','night','off','off','off','off'],
    label: { en: '3×12h Night (Mon–Wed)', ru: '3×12ч Ночные (Пн–Ср)' },
    short: { en: '3×12 Night', ru: '3×12 Ночь' }
  },
  office_5_2: {
    id: 'office_5_2',
    kind: 'weekly',
    week: ['office','office','office','office','office','off','off'],
    label: { en: '9–5 Mon–Fri (5/2)', ru: 'Офис 5/2 (Пн–Пт)' },
    short: { en: '9–5 (Mon–Fri)', ru: '5/2 (Пн–Пт)' }
  },
  custom: {
    id: 'custom',
    kind: 'cycle',
    cycle: ['day','night','off','off'],
    label: { en: 'Custom Schedule…', ru: 'Свой график…' },
    short: { en: 'Custom', ru: 'Свой график' }
  }
};

/** Parse YYYY-MM-DD into a UTC Date at 00:00:00 (immune to DST jumps). */
export function parseDateISO(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatDateISO(date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(date, delta) {
  const next = new Date(date.getTime());
  next.setUTCDate(next.getUTCDate() + delta);
  return next;
}

export function diffDays(dateA, dateB) {
  return Math.round((dateA.getTime() - dateB.getTime()) / 86400000);
}

/** Monday = 0, Tuesday = 1, ..., Sunday = 6 */
export function weekdayMon(date) {
  const w = date.getUTCDay();
  return (w + 6) % 7;
}

export const DEFAULT_WORK_DAYS = [0, 1, 2, 3, 4]; // Mon..Fri

export function getCycleArray(person) {
  const preset = PRESETS[person.preset] || PRESETS.two_two_dn;
  if (preset.kind === 'weekly') return null;
  return (person.preset === 'custom' && Array.isArray(person.customCycle) && person.customCycle.length > 0)
    ? person.customCycle
    : preset.cycle;
}

/** Return 0-based index in the repeating cycle for `date` (or -1 for weekly presets). */
export function getCycleIndexForDate(person, date) {
  const cycle = getCycleArray(person);
  if (!cycle) return -1;
  const anchor = parseDateISO(person.startDate || formatDateISO(date));
  const delta = diffDays(date, anchor);
  return ((delta % cycle.length) + cycle.length) % cycle.length;
}

/** Compute the exact Cycle Day 1 ISO date so that `date` lands on 0-based `targetIdx`. */
export function startDateForCycleIndex(targetIdx, date) {
  return formatDateISO(addDays(date, -Math.max(0, targetIdx)));
}

/**
 * Resolve the shift code for a single person on a given UTC Date.
 * Person config: { preset, startDate, customCycle?, workDays?, overrides? }
 */
export function getShiftForDate(person, date) {
  const iso = formatDateISO(date);
  if (person.overrides && person.overrides[iso]) {
    return person.overrides[iso];
  }
  const preset = PRESETS[person.preset] || PRESETS.two_two_dn;
  if (preset.kind === 'weekly') {
    const wd = weekdayMon(date);
    if (person.preset === 'office_5_2' && Array.isArray(person.workDays)) {
      return person.workDays.includes(wd) ? 'office' : 'off';
    }
    if (person.preset === 'nurse_3x12_night' && Array.isArray(person.workDays)) {
      return person.workDays.includes(wd) ? 'night' : 'off';
    }
    return preset.week[wd];
  }
  const cycle = getCycleArray(person);
  const idx = getCycleIndexForDate(person, date);
  return cycle[idx];
}

/**
 * Subtract a busy interval [bStart, bEnd] from an array of free intervals.
 */
function subtractInterval(intervals, bStart, bEnd) {
  if (bEnd <= bStart) return intervals;
  const out = [];
  for (const [a, b] of intervals) {
    if (bEnd <= a || bStart >= b) {
      out.push([a, b]);
    } else {
      if (bStart > a) out.push([a, bStart]);
      if (bEnd < b) out.push([bEnd, b]);
    }
  }
  return out;
}

/**
 * Compute realistic awake free intervals within [8, 23] (08:00..23:00) on `date`
 * for `person`, accurately accounting for:
 *  1. Previous day's overnight/24h shift ending at 08:00 today + post-night recovery sleep!
 *  2. Today's own shift (Day 08-20, Night 20-24, 24h 08-24, Office 09-18).
 *
 * Returns { shift, prevShift, isRecovering, wakeHour, freeIntervals: [[start, end], ...] }
 */
export const DEFAULT_HOURS = {
  dayStart: 8,
  dayEnd: 20,
  nightStart: 20,
  nightEnd: 8,
  dutyEnd: 8,
  officeStart: 9,
  officeEnd: 18
};

export function resolveHours(person) {
  return { ...DEFAULT_HOURS, ...(person && person.hours ? person.hours : {}) };
}

export function getFreeIntervalsForDay(person, date) {
  const shift = getShiftForDate(person, date);
  const prevShift = getShiftForDate(person, addDays(date, -1));
  const recoveryHours = Number.isFinite(Number(person.recoveryHours)) ? Number(person.recoveryHours) : 8;
  const hrs = resolveHours(person);

  // Realistic social awake window: 09:00 to 23:00
  let intervals = [[9, 23]];
  let isRecovering = false;
  let wakeHour = 9;

  // 1. Check previous day's overnight/24h shift -> ends at nightEnd/dutyEnd today + recoveryHours sleep
  const prevMeta = SHIFT_TYPES[prevShift] || SHIFT_TYPES.off;
  if (prevMeta.needsRecovery) {
    isRecovering = true;
    const shiftEndToday = prevShift === 'duty24' ? hrs.dutyEnd : hrs.nightEnd;
    const sleepEnd = Math.min(23, shiftEndToday + Math.max(0, recoveryHours));
    wakeHour = Math.max(9, sleepEnd);
    intervals = subtractInterval(intervals, 0, sleepEnd);
  }

  // 2. Subtract today's shift + 1h pre-shift prep buffer for night shifts
  if (shift === 'day') {
    intervals = subtractInterval(intervals, hrs.dayStart, Math.min(24, hrs.dayEnd + 0.5));
  } else if (shift === 'duty24') {
    intervals = [];
  } else if (shift === 'night') {
    intervals = subtractInterval(intervals, Math.max(0, hrs.nightStart - 1), 24);
  } else if (shift === 'office') {
    intervals = subtractInterval(intervals, hrs.officeStart, hrs.officeEnd);
  }

  return { shift, prevShift, isRecovering, wakeHour, freeIntervals: intervals };
}

/** Intersect two arrays of [start, end] intervals. */
function intersectIntervals(listA, listB) {
  const res = [];
  for (const [a1, a2] of listA) {
    for (const [b1, b2] of listB) {
      const s = Math.max(a1, b1);
      const e = Math.min(a2, b2);
      if (e > s) res.push([s, e]);
    }
  }
  return res;
}

/**
 * Evaluate couple overlap for a single day.
 * Returns:
 * {
 *   dateISO, me, partner,
 *   bestWindow: [startHour, endHour] | null,
 *   sharedHours: number,
 *   category: 'full' | 'after_recovery' | 'evening' | 'none',
 *   trappedByRecovery: boolean  // true when a naive calendar thinks you're free all day, but you're sleeping off a night shift!
 * }
 */
export function evaluateCoupleDay(me, partner, date) {
  const m = getFreeIntervalsForDay(me, date);
  const p = getFreeIntervalsForDay(partner, date);
  const overlaps = intersectIntervals(m.freeIntervals, p.freeIntervals);

  let bestWindow = null;
  let maxLen = 0;
  for (const win of overlaps) {
    const len = win[1] - win[0];
    if (len > maxLen) {
      maxLen = len;
      bestWindow = win;
    }
  }

  const eitherRecovering = m.isRecovering || p.isRecovering;
  const bothDayOff = m.shift === 'off' && p.shift === 'off';
  const trappedByRecovery = bothDayOff && eitherRecovering;

  let category = 'none';
  if (bestWindow && bothDayOff && maxLen >= 8 && !eitherRecovering) {
    category = 'full';
  } else if (bestWindow && maxLen >= 3.5 && eitherRecovering) {
    category = 'after_recovery';
  } else if (bestWindow && maxLen >= 3.5) {
    // e.g. partner works 9-5 (free 18-23 = 5h) while you're off, or daytime before a night shift
    category = 'evening';
  }

  return {
    dateISO: formatDateISO(date),
    me: m,
    partner: p,
    bestWindow,
    sharedHours: Number(maxLen.toFixed(1)),
    category,
    trappedByRecovery,
    wakeHour: Math.max(m.wakeHour, p.wakeHour)
  };
}

/** Compute an entire range of days (default 60 days from startDate). */
export function computeCoupleRange(me, partner, fromDate, numDays = 60) {
  const days = [];
  for (let i = 0; i < numDays; i++) {
    days.push(evaluateCoupleDay(me, partner, addDays(fromDate, i)));
  }
  return days;
}

/** Format numeric hour (e.g. 16 -> "16:00", 16.5 -> "16:30"). */
export function formatHour(h, lang = 'en') {
  const hh = Math.floor(h);
  const mm = Math.round((h - hh) * 60);
  if (lang === 'en') {
    const suffix = hh >= 12 && hh < 24 ? 'PM' : 'AM';
    const h12 = hh % 12 === 0 ? 12 : hh % 12;
    return mm === 0 ? `${h12} ${suffix}` : `${h12}:${String(mm).padStart(2, '0')} ${suffix}`;
  }
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

/**
 * Compact URL-safe Base64 state serializer (no backend needed!).
 * Keeps links short enough for iMessage, WhatsApp, and Telegram.
 */
function compactHours(hours) {
  if (!hours) return undefined;
  const diff = {};
  for (const k of Object.keys(DEFAULT_HOURS)) {
    if (Number.isFinite(Number(hours[k])) && Number(hours[k]) !== DEFAULT_HOURS[k]) {
      diff[k] = Number(hours[k]);
    }
  }
  return Object.keys(diff).length ? diff : undefined;
}

export function encodeStateToHash(state) {
  const compact = {
    v: 1,
    l: state.lang === 'ru' ? 'ru' : 'en',
    pp: state.partnerPending ? 1 : undefined,
    m: {
      n: (state.me.name || '').slice(0, 24),
      p: state.me.preset,
      s: state.me.startDate,
      r: Number(state.me.recoveryHours ?? 8),
      h: compactHours(state.me.hours),
      w: Array.isArray(state.me.workDays) ? state.me.workDays : undefined,
      c: state.me.preset === 'custom' ? state.me.customCycle : undefined,
      o: state.me.overrides && Object.keys(state.me.overrides).length ? state.me.overrides : undefined
    },
    p: {
      n: (state.partner.name || '').slice(0, 24),
      p: state.partner.preset,
      s: state.partner.startDate,
      r: Number(state.partner.recoveryHours ?? 8),
      h: compactHours(state.partner.hours),
      w: Array.isArray(state.partner.workDays) ? state.partner.workDays : undefined,
      c: state.partner.preset === 'custom' ? state.partner.customCycle : undefined,
      o: state.partner.overrides && Object.keys(state.partner.overrides).length ? state.partner.overrides : undefined
    }
  };
  const json = JSON.stringify(compact);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  const b64 = (typeof btoa === 'function')
    ? btoa(bin)
    : Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeStateFromHash(hashStr) {
  if (!hashStr) return null;
  try {
    const clean = hashStr.replace(/^#/, '').replace(/^s=/, '');
    if (!clean) return null;
    const pad = clean.length % 4 === 0 ? '' : '='.repeat(4 - (clean.length % 4));
    const b64 = clean.replace(/-/g, '+').replace(/_/g, '/') + pad;
    let bytes;
    if (typeof atob === 'function') {
      const bin = atob(b64);
      bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    } else {
      bytes = new Uint8Array(Buffer.from(b64, 'base64'));
    }
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    if (!parsed || !parsed.m || !parsed.p) return null;
    return {
      lang: parsed.l === 'ru' ? 'ru' : 'en',
      partnerPending: Boolean(parsed.pp),
      me: {
        name: parsed.m.n || '',
        preset: PRESETS[parsed.m.p] ? parsed.m.p : 'two_two_dn',
        startDate: parsed.m.s,
        recoveryHours: Number.isFinite(parsed.m.r) ? parsed.m.r : 8,
        hours: { ...DEFAULT_HOURS, ...(parsed.m.h || {}) },
        workDays: Array.isArray(parsed.m.w) ? parsed.m.w : undefined,
        customCycle: Array.isArray(parsed.m.c) ? parsed.m.c : ['day','night','off','off'],
        overrides: parsed.m.o && typeof parsed.m.o === 'object' ? parsed.m.o : {}
      },
      partner: {
        name: parsed.p.n || '',
        preset: PRESETS[parsed.p.p] ? parsed.p.p : 'office_5_2',
        startDate: parsed.p.s,
        recoveryHours: Number.isFinite(parsed.p.r) ? parsed.p.r : 8,
        hours: { ...DEFAULT_HOURS, ...(parsed.p.h || {}) },
        workDays: Array.isArray(parsed.p.w) ? parsed.p.w : undefined,
        customCycle: Array.isArray(parsed.p.c) ? parsed.p.c : ['office','office','office','office','office','off','off'],
        overrides: parsed.p.o && typeof parsed.p.o === 'object' ? parsed.p.o : {}
      }
    };
  } catch {
    return null;
  }
}

/** Format floating local time YYYYMMDDTHHMMSS for RFC 5545 floating calendar events */
function icsDateTime(date, hour) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  const hh = String(Math.floor(hour)).padStart(2, '0');
  const mm = String(Math.round((hour - Math.floor(hour)) * 60)).padStart(2, '0');
  return `${y}${m}${d}T${hh}${mm}00`;
}

function escapeICS(str) {
  return String(str).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

/**
 * Generate a valid RFC 5545 .ics calendar file (CRLFs, floating local time so
 * shifts stay on the exact local wall-clock hour regardless of timezone/DST).
 * mode: 'shifts' | 'shared'
 */
export function generateICS({ me, partner, fromDate, numDays = 90, mode = 'shifts', lang = 'en', includeEvenings = false }) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//BothOff//Couple Shift Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeICS(mode === 'shifts'
      ? (lang === 'ru' ? 'Рабочие смены (BothOff)' : 'Work Shifts (BothOff)')
      : (lang === 'ru' ? 'Общие выходные вдвоём (BothOff)' : 'Shared Free Time (BothOff)'))}`
  ];

  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  for (let i = 0; i < numDays; i++) {
    const dt = addDays(fromDate, i);
    const iso = formatDateISO(dt);

    if (mode === 'shifts') {
      const shift = getShiftForDate(me, dt);
      if (shift === 'off') continue;
      const meta = SHIFT_TYPES[shift];
      const hrs = resolveHours(me);
      let sH = meta.startHour;
      let eH = meta.endHour;
      if (shift === 'day') { sH = hrs.dayStart; eH = hrs.dayEnd; }
      else if (shift === 'night') { sH = hrs.nightStart; eH = hrs.nightEnd; }
      else if (shift === 'duty24') { sH = hrs.dutyEnd; eH = hrs.dutyEnd; }
      else if (shift === 'office') { sH = hrs.officeStart; eH = hrs.officeEnd; }
      const endDate = meta.crossesMidnight ? addDays(dt, 1) : dt;
      const summaryMap = {
        en: { day: 'Day Shift', night: 'Night Shift', duty24: '24h Duty Shift', office: 'Work' },
        ru: { day: 'Дневная смена', night: 'Ночная смена', duty24: 'Суточная смена', office: 'Работа' }
      };
      const summary = summaryMap[lang][shift] || shift;
      lines.push(
        'BEGIN:VEVENT',
        `UID:bothoff-shift-${iso}@bothoff.app`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${icsDateTime(dt, sH)}`,
        `DTEND:${icsDateTime(endDate, eH)}`,
        `SUMMARY:${escapeICS(summary)}`,
        'END:VEVENT'
      );
    } else {
      const ev = evaluateCoupleDay(me, partner, dt);
      const valid = ev.category === 'full' || ev.category === 'after_recovery' || (includeEvenings && ev.category === 'evening');
      if (!valid || !ev.bestWindow) continue;
      const [sH, eH] = ev.bestWindow;
      const pName = partner.name || (lang === 'ru' ? 'партнёр' : 'Partner');
      let summary, desc;
      if (ev.category === 'full') {
        summary = lang === 'ru' ? `Общий выходной (${pName})` : `Both Free All Day (${pName})`;
        desc = lang === 'ru' ? 'Свободны весь день вдвоём — создано в BothOff' : 'Full shared day off — generated by BothOff';
      } else if (ev.category === 'after_recovery') {
        summary = lang === 'ru' ? `Вдвоём после отсыпа (${pName})` : `Free After Sleep Recovery (${pName})`;
        desc = lang === 'ru'
          ? `Отсып после ночной учтён до ${formatHour(ev.wakeHour, 'ru')}`
          : `Post-night sleep buffer applied until ${formatHour(ev.wakeHour, 'en')}`;
      } else {
        summary = lang === 'ru' ? `Свободный вечер вдвоём (${pName})` : `Free Evening Together (${pName})`;
        desc = lang === 'ru' ? 'Общее свободное окно вечером — BothOff' : 'Shared evening window — BothOff';
      }
      lines.push(
        'BEGIN:VEVENT',
        `UID:bothoff-shared-${iso}@bothoff.app`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${icsDateTime(dt, sH)}`,
        `DTEND:${icsDateTime(dt, eH)}`,
        `SUMMARY:${escapeICS(summary)}`,
        `DESCRIPTION:${escapeICS(desc)}`,
        'END:VEVENT'
      );
    }
  }

  lines.push('END:VCALENDAR', '');
  return lines.join('\r\n');
}
