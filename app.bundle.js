// Auto-generated classic bundle for file:// & HTTPS compatibility
(() => {
"use strict";

// === schedule-engine.js ===
/**
 * BothOff Web MVP — Core Schedule, Overnight Recovery, Couple Intersection,
 * URL-Hash Serialization, and RFC 5545 (.ics) Calendar Export Engine.
 *
 * Pure ES module with zero external dependencies so it runs identically
 * in browsers and Node.js unit tests.
 */

const SHIFT_TYPES = {
  off:    { code: 'off',    startHour: null, endHour: null, crossesMidnight: false, needsRecovery: false, hours: 0 },
  day:    { code: 'day',    startHour: 8,    endHour: 20,   crossesMidnight: false, needsRecovery: false, hours: 12 },
  night:  { code: 'night',  startHour: 20,   endHour: 8,    crossesMidnight: true,  needsRecovery: true,  hours: 12 },
  duty24: { code: 'duty24', startHour: 8,    endHour: 8,    crossesMidnight: true,  needsRecovery: true,  hours: 24 },
  office: { code: 'office', startHour: 9,    endHour: 18,   crossesMidnight: false, needsRecovery: false, hours: 9 }
};

const PRESETS = {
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
function parseDateISO(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function formatDateISO(date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDays(date, delta) {
  const next = new Date(date.getTime());
  next.setUTCDate(next.getUTCDate() + delta);
  return next;
}

function diffDays(dateA, dateB) {
  return Math.round((dateA.getTime() - dateB.getTime()) / 86400000);
}

/** Monday = 0, Tuesday = 1, ..., Sunday = 6 */
function weekdayMon(date) {
  const w = date.getUTCDay();
  return (w + 6) % 7;
}

const DEFAULT_WORK_DAYS = [0, 1, 2, 3, 4]; // Mon..Fri

function getCycleArray(person) {
  const preset = PRESETS[person.preset] || PRESETS.two_two_dn;
  if (preset.kind === 'weekly') return null;
  return (person.preset === 'custom' && Array.isArray(person.customCycle) && person.customCycle.length > 0)
    ? person.customCycle
    : preset.cycle;
}

/** Return 0-based index in the repeating cycle for `date` (or -1 for weekly presets). */
function getCycleIndexForDate(person, date) {
  const cycle = getCycleArray(person);
  if (!cycle) return -1;
  const anchor = parseDateISO(person.startDate || formatDateISO(date));
  const delta = diffDays(date, anchor);
  return ((delta % cycle.length) + cycle.length) % cycle.length;
}

/** Compute the exact Cycle Day 1 ISO date so that `date` lands on 0-based `targetIdx`. */
function startDateForCycleIndex(targetIdx, date) {
  return formatDateISO(addDays(date, -Math.max(0, targetIdx)));
}

/**
 * Resolve the shift code for a single person on a given UTC Date.
 * Person config: { preset, startDate, customCycle?, workDays?, overrides? }
 */
function getShiftForDate(person, date) {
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
const DEFAULT_HOURS = {
  dayStart: 8,
  dayEnd: 20,
  nightStart: 20,
  nightEnd: 8,
  dutyEnd: 8,
  officeStart: 9,
  officeEnd: 18
};

function resolveHours(person) {
  return { ...DEFAULT_HOURS, ...(person && person.hours ? person.hours : {}) };
}

function getFreeIntervalsForDay(person, date) {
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
function evaluateCoupleDay(me, partner, date) {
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
function computeCoupleRange(me, partner, fromDate, numDays = 60) {
  const days = [];
  for (let i = 0; i < numDays; i++) {
    days.push(evaluateCoupleDay(me, partner, addDays(fromDate, i)));
  }
  return days;
}

/** Format numeric hour (e.g. 16 -> "16:00", 16.5 -> "16:30"). */
function formatHour(h, lang = 'en') {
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

function encodeStateToHash(state) {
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

function decodeStateFromHash(hashStr) {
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
function generateICS({ me, partner, fromDate, numDays = 90, mode = 'shifts', lang = 'en', includeEvenings = false }) {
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


// === app.js ===
const ANALYTICS_WEBHOOK_URL = '';
const FUNNEL_KEY = 'bothoff_mvp_funnel_v1';
const WAITLIST_KEY = 'bothoff_mvp_waitlist_v1';
const STORAGE_KEY = 'bothoff_mvp_state_v1';

const I18N = {
  en: {
    pageTitle: 'BothOff — Real Shared Days Off for Shift-Work Couples',
    titleCalendar: 'Shift calendar',
    onbBrandTag: 'Schedules for two',
    titleCouple: 'Shared Days',
    titleSync: 'Export & App',
    titleSettings: 'Settings',
    navCal: 'Shifts',
    navCouple: 'Shared',
    navSync: 'Export',
    navSettings: 'Settings',
    weekdays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    months: ['January','February','March','April','May','June','July','August','September','October','November','December'],
    monthsShort: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
    shiftsPill: { off: '·', day: 'D', night: 'N', duty24: '24h', office: '9–5' },
    shiftsShort: { off: 'Off', day: 'Day', night: 'Night', duty24: '24h', office: '9–5' },
    shiftsFull: { off: 'Day off', day: 'Day shift · 8 AM–8 PM', night: 'Night shift · 8 PM–8 AM', duty24: '24h shift · 8 AM–8 AM', office: 'Office · 9 AM–6 PM' },
    legend: [
      { color: 'var(--day)', label: 'Day' },
      { color: 'var(--night)', label: 'Night' },
      { color: 'var(--free)', label: 'Shared' },
      { color: 'var(--recovery)', label: 'Post-night' }
    ],
    sharedCount: (n) => `${n} shared`,
    editBtn: 'Swap',
    inviteBtn: 'Invite',
    quickSetupSub: (h) => `Sleep buffer ${h}h · Tap to edit times`,
    quickSetupCta: 'Edit ›',
    partnerHeading: (me, p, pShort) => `${me} & ${p} · ${pShort}`,
    partnerSub: 'Works on iOS & Android · no account',
    shareMain: 'Share live link with partner',
    recoveryTitle: 'Post-night sleep buffer',
    recoveryDesc: (h, endH) => h === 0
      ? 'No sleep buffer — morning counts as free'
      : `Morning blocked until ${formatHour(endH + h, 'en')} after nights`,
    windowsTitle: 'Upcoming shared windows',
    eveningsToggle: '9–5 evenings',
    catFull: 'Shared day off',
    catRecovery: 'Free after night sleep',
    catEvening: 'Free evening together',
    catNone: 'No shared free window',
    freeAllDaySub: (w) => `Both free · ${w}`,
    freeRecSub: (wake, w) => `Sleep till ${wake} · ${w}`,
    noWindows: 'No matching windows in the next 45 days. Try toggling 9–5 evenings or editing shifts.',
    icsCardTitle: 'Apple & Google Calendar (.ics)',
    icsCardDesc: 'Free 90-day export. Tap on iPhone to add straight to Apple Calendar & Lock Screen widgets.',
    downloadShared: 'Export Shared Free Windows (.ics)',
    downloadShifts: 'Export My Work Shifts (.ics)',
    proTitle: 'BothOff iOS & Pro',
    proPriceSub: '$19.99/yr · $39.99 Lifetime',
    proPerks: [
      'Native iOS Lock Screen & Home widgets',
      'Live partner link auto-updates on swaps',
      'Auto-syncing Apple & Google (webcal)',
      'Multiple schedules & monthly hours'
    ],
    proCta: 'Pro · $19.99/yr (Early Access)',
    privacyFoot: 'Private — schedules stay in your browser & share link.',
    timeDayLabel: 'Day shift',
    timeNightLabel: 'Night shift',
    timeDutyLabel: '24h shift (starts / ends)',
    timeOfficeLabel: 'Work hours',
    replayOnb: 'Replay quick setup',
    onb1HeroFree: 'Sat · Both Free',
    onb1HeroNight: 'Night · 8 PM',
    onb1Title: 'See when you’re actually both free',
    onb1Sub: 'Overlay your shift rotation with your partner’s 9–5 — with post-night sleep included.',
    onb1Bullets: [
      'Blocks morning sleep after night & 24h shifts',
      'Share 1 link — works on iOS & Android, no login',
      'Free .ics export for Apple Calendar widgets'
    ],
    onb1Next: 'Set up in 20 seconds',
    onb2Title: 'What’s your shift schedule?',
    onb2Sub: 'Pick the pattern closest to\u00A0yours.',
    onb2Note: 'Shift hours can always be edited in\u00A0Settings.',
    onb2Next: 'Next: Today’s Shift',
    onb3Title: 'Which shift is today?',
    onb3Sub: (todayStr) => `Tap your shift for\u00A0${todayStr} —\u00A0the calendar aligns automatically.`,
    onb3WeekTitle: 'Which days do you work?',
    onb3WeekSub: 'Tap your usual working days of\u00A0the\u00A0week.',
    onb3PreviewLbl: 'Preview: your next 7 days',
    onb3Next: 'Next: Partner',
    onb4Title: 'And your partner’s schedule?',
    onb4Sub: 'Pick their pattern —\u00A0or send a\u00A0link so\u00A0they fill it\u00A0in.',
    onb4SendTitle: 'Don’t know — I’ll send a link',
    onb4SendSub: 'Partner adds their shifts in 10 sec',
    onb4SendCardTitle: 'Your link is ready to share',
    onb4SendCardSub: 'Partner opens it, picks their shift pattern, and sees your shared days.',
    onb4Done: 'Open my calendar',
    onb4DoneCopy: 'Open & copy link for partner',
    onbAhaTitle: (n) => `${n} real shared windows in 30 days`,
    onbAhaSub: (traps) => traps > 0
      ? `${traps} post-night sleep traps already filtered out`
      : 'Post-night sleep buffer applied automatically',
    groupSchedules: 'Schedules',
    groupAppearance: 'Appearance & Language',
    groupApp: 'App',
    prefTheme: 'Theme',
    themeDark: '🌙 Dark',
    themeLight: '☀️ Light',
    prefLang: 'Language',
    prefEvenings: 'Show 9–5 evenings',
    prefEveningsSub: 'Include shared evenings after work',
    settingsGoCal: 'Calendar',
    setupSheetTitle: 'Schedule Setup',
    setupMe: 'My Schedule',
    setupPartner: 'Partner',
    name: 'Your name',
    partnerNameLabel: "Partner's name",
    cycleDay1: 'Schedule start date',
    todayPick: 'Which shift is today?',
    weekDaysLabel: 'Working days of week',
    preview7Me: 'Preview: your next 7 days',
    preview7Partner: "Preview: partner's next 7 days",
    selfFillDesc: "Don't know your partner's shifts? Send your link —\u00A0they'll enter theirs on\u00A0their phone.",
    selfFillBtn: 'Send link (partner fills theirs)',
    setupNextPartner: 'Next: Partner ›',
    setupShareBtn: 'Share link',
    setupFinishBtn: 'Show shared windows',
    partnerRecLabel: 'Partner post-night sleep',
    arrivalBtn: 'Set up my schedule',
    arrivalPendingText: (from) => `<strong>${escapeHtml(from)}</strong> shared their schedule — add yours below to see when you're both free.`,
    shiftRotation: 'Shift rotation',
    partnerRotation: "Partner's schedule",
    done: 'Done',
    resetOverride: 'Reset to default rotation',
    proSheetDesc: 'Partner link sharing & calendar export stay free forever. Leave your email for early iOS access.',
    sheetYearly: 'Honest yearly · no weekly billing',
    sheetLife: 'Lifetime · pay once',
    waitlistSubmit: 'Notify me',
    waitlistDone: "You're on the list! We'll email you when BothOff iOS launches.",
    arrivalText: (from) => `<strong>${escapeHtml(from)}</strong> shared their schedule — real shared days off (post-night sleep included) are highlighted.`,
    toastLinkCopied: 'Share link copied — send it to your partner!',
    toastInviteCopied: 'Invite text copied!',
    toastIcs: 'Calendar file (.ics) downloaded!',
    toastSwapped: 'Shift updated for this day',
    defaultMe: 'Alex',
    defaultPartner: 'Sam',
    shareMsg: (me, nextStr, url) => `${me} shared a shift schedule.${nextStr ? ` Next shared free window: ${nextStr}.` : ''} See when we're actually both free (post-night sleep included): ${url}`,
    sharePendingMsg: (me, url) => `${me} shared their shift schedule. Open the link and add yours to see when we're actually both free (post-night sleep included): ${url}`,
    selfFillPartnerHint: (from) => `Enter your schedule below — then tap "Share link" to send the synced calendar back to ${from}.`,
    inviteMsg: (dateStr, winStr, isRec) => `${dateStr} — we're both free ${winStr}${isRec ? ' (after my night-shift sleep)' : ''}. Want to plan something?`,
    hUnit: 'h'
  },
  ru: {
    pageTitle: 'BothOff — Реальные общие выходные для пар со сменным графиком',
    titleCalendar: 'График смен',
    onbBrandTag: 'График для двоих',
    titleCouple: 'Общие окна',
    titleSync: 'Экспорт',
    titleSettings: 'Настройки',
    navCal: 'График',
    navCouple: 'Общие',
    navSync: 'Экспорт',
    navSettings: 'Настройки',
    weekdays: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'],
    months: ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'],
    monthsShort: ['янв','фев','мар','апр','мая','июн','июл','авг','сен','окт','ноя','дек'],
    shiftsPill: { off: '·', day: 'Д', night: 'Н', duty24: '24ч', office: '5/2' },
    shiftsShort: { off: 'Вых', day: 'День', night: 'Ночь', duty24: '24ч', office: '5/2' },
    shiftsFull: { off: 'Выходной', day: 'Дневная · 08:00–20:00', night: 'Ночная · 20:00–08:00', duty24: 'Сутки · 08:00–08:00', office: 'Работа · 09:00–18:00' },
    legend: [
      { color: 'var(--day)', label: 'День' },
      { color: 'var(--night)', label: 'Ночь' },
      { color: 'var(--free)', label: 'Общие' },
      { color: 'var(--recovery)', label: 'После отсыпа' }
    ],
    sharedCount: (n) => `${n} общ. окон`,
    editBtn: 'Изменить',
    inviteBtn: 'Позвать',
    quickSetupSub: (h) => `Отсып ${h} ч · Смены и часы работы`,
    quickSetupCta: 'Настроить ›',
    partnerHeading: (me, p, pShort) => `${me} и ${p} · ${pShort}`,
    partnerSub: 'Ссылка без регистрации · iOS и Android',
    shareMain: 'Отправить ссылку партнёру',
    recoveryTitle: 'Отсып после ночной смены',
    recoveryDesc: (h, endH) => h === 0
      ? 'Без отсыпа — утро считается свободным'
      : `Утро после ночной занято сном до ${formatHour(endH + h, 'ru')}`,
    windowsTitle: 'Ближайшие общие окна',
    eveningsToggle: 'Вечера 5/2',
    catFull: 'Общий выходной',
    catRecovery: 'Вечер после отсыпа',
    catEvening: 'Свободный вечер',
    catNone: 'Нет общего окна',
    freeAllDaySub: (w) => `Свободны · ${w}`,
    freeRecSub: (wake, w) => `Отсып до ${wake} · ${w}`,
    noWindows: 'За 45 дней совпадений нет. Включи «Вечера 5/2» или измени ротации.',
    icsCardTitle: 'Apple и Google Календарь (.ics)',
    icsCardDesc: 'Бесплатный экспорт на\u00A090\u00A0дней — на\u00A0iPhone смены сразу появятся в\u00A0Apple Calendar и\u00A0виджетах.',
    downloadShared: 'Выгрузить общие окна (.ics)',
    downloadShifts: 'Выгрузить мои смены (.ics)',
    proTitle: 'BothOff iOS и Pro',
    proPriceSub: '$19.99/год · $39.99 навсегда',
    proPerks: [
      'Нативные виджеты iOS на экран блокировки',
      'Живая ссылка при любой подмене смен',
      'Автоподписка Apple и Google (webcal)',
      'Несколько графиков и учёт часов'
    ],
    proCta: 'Pro · $19.99/год (ранний доступ)',
    privacyFoot: 'Без регистрации — графики хранятся только в\u00A0браузере и\u00A0ссылке.',
    timeDayLabel: 'Дневная',
    timeNightLabel: 'Ночная',
    timeDutyLabel: 'Сутки (с / до)',
    timeOfficeLabel: 'Часы работы',
    replayOnb: 'Пройти быструю настройку заново',
    onb1HeroFree: 'Сб · Общий день',
    onb1HeroNight: 'Ночная · 20:00',
    onb1Title: 'Видно, когда вы реально свободны вдвоём',
    onb1Sub: 'Совмещает твои смены с\u00A0графиком партнёра и\u00A0учитывает отсып после ночной.',
    onb1Bullets: [
      'Само вычитает утро сна после ночной и\u00A0суток',
      '1\u00A0ссылка партнёру — iOS и\u00A0Android, без логина',
      'Бесплатный экспорт в\u00A0Apple Календарь (.ics)'
    ],
    onb1Next: 'Настроить за 20 секунд',
    onb2Title: 'Какой у тебя график смен?',
    onb2Sub: 'Выбери подходящий вариант в\u00A0одно нажатие.',
    onb2Note: 'Часы смен всегда можно изменить в\u00A0Настройках.',
    onb2Next: 'Дальше: Смена сегодня',
    onb3Title: 'Какая смена сегодня?',
    onb3Sub: (todayStr) => `Отметь смену на\u00A0${todayStr}\u00A0— календарь выстроится сам.`,
    onb3WeekTitle: 'В какие дни ты работаешь?',
    onb3WeekSub: 'Отметь свои рабочие дни недели.',
    onb3PreviewLbl: 'Вот твои ближайшие 7 дней',
    onb3Next: 'Дальше: Партнёр',
    onb4Title: 'А как работает партнёр?',
    onb4Sub: 'Выбери график или отправь партнёру ссылку\u00A0— он заполнит сам.',
    onb4SendTitle: 'Не знаю — скину ссылку партнёру',
    onb4SendSub: 'Сам выставит смены за\u00A010\u00A0секунд',
    onb4SendCardTitle: 'Ссылка готова к отправке',
    onb4SendCardSub: 'Партнёр откроет ссылку, выберет свой график\u00A0— и\u00A0увидите общие дни.',
    onb4Done: 'Открыть мой график',
    onb4DoneCopy: 'Открыть и скопировать ссылку',
    onbAhaTitle: (n) => `Найдено ${n} реальных окон за 30 дней`,
    onbAhaSub: (traps) => traps > 0
      ? `Учли ${traps} ловушки с\u00A0отсыпом после ночной`
      : 'Отсып после ночной учтён автоматически',
    groupSchedules: 'Графики смен',
    groupAppearance: 'Оформление и язык',
    groupApp: 'Приложение',
    prefTheme: 'Тема приложения',
    themeDark: '🌙 Тёмная',
    themeLight: '☀️ Светлая',
    prefLang: 'Язык интерфейса',
    prefEvenings: 'Показывать вечера 5/2',
    prefEveningsSub: 'Отмечать свободные вечера после работы',
    settingsGoCal: 'В календарь',
    setupSheetTitle: 'Настройка графиков',
    setupMe: 'Мой график',
    setupPartner: 'Партнёр',
    name: 'Как тебя зовут',
    partnerNameLabel: 'Имя партнёра',
    cycleDay1: 'Начало графика',
    todayPick: 'Какая смена сегодня?',
    weekDaysLabel: 'Рабочие дни недели',
    preview7Me: 'Превью: твои ближайшие 7 дней',
    preview7Partner: 'Превью: 7 дней партнёра',
    selfFillDesc: 'Не\u00A0знаешь график партнёра? Отправь ссылку\u00A0— он сам выставит свои смены.',
    selfFillBtn: 'Отправить ссылку (заполнит сам)',
    setupNextPartner: 'Дальше: Партнёр ›',
    setupShareBtn: 'Поделиться',
    setupFinishBtn: 'Готово · Показать окна',
    partnerRecLabel: 'Отсып партнёра после ночной',
    arrivalBtn: 'Настроить мой график',
    arrivalPendingText: (from) => `<strong>${escapeHtml(from)}</strong> поделился графиком — настрой свой, чтобы увидеть общие выходные.`,
    shiftRotation: 'График смен',
    partnerRotation: 'График партнёра',
    done: 'Готово',
    resetOverride: 'Вернуть по шаблону',
    proSheetDesc: 'Ссылка партнёру и экспорт в календарь останутся бесплатными. Оставь e-mail — напишем при запуске iOS.',
    sheetYearly: 'Честный год · без недельной подписки',
    sheetLife: 'Навсегда · 1 платёж',
    waitlistSubmit: 'Записаться',
    waitlistDone: 'Записали! Напишем первым при запуске BothOff iOS.',
    arrivalText: (from) => `<strong>${escapeHtml(from)}</strong> поделился графиком — общие выходные (с учётом отсыпа) уже подсвечены.`,
    toastLinkCopied: 'Ссылка скопирована — отправь партнёру!',
    toastInviteCopied: 'Текст приглашения скопирован!',
    toastIcs: 'Файл календаря (.ics) скачан!',
    toastSwapped: 'Смена на этот день изменена',
    defaultMe: 'Макс',
    defaultPartner: 'Анна',
    shareMsg: (me, nextStr, url) => `${me} поделился графиком смен.${nextStr ? ` Ближайшее общее окно: ${nextStr}.` : ''} Смотри, когда мы реально свободны (с учётом отсыпа): ${url}`,
    sharePendingMsg: (me, url) => `${me} поделился своим графиком смен. Открой ссылку и выставь свой график — сразу увидим наши реальные общие выходные: ${url}`,
    selfFillPartnerHint: (from) => `Выстави свой график ниже — потом нажми «Поделиться», чтобы отправить готовую ссылку обратно (${from}).`,
    inviteMsg: (dateStr, winStr, isRec) => `${dateStr} — мы оба свободны ${winStr}${isRec ? ' (после моего отсыпа)' : ''}. Пойдём куда-нибудь?`,
    hUnit: 'ч'
  }
};

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

const $ = (id) => document.getElementById(id);

function todayUTC() {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

const todayDate = todayUTC();
const todayISO = formatDateISO(todayDate);

function detectLang() {
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'ru' || q === 'en') return q;
  return (navigator.language || 'en').toLowerCase().startsWith('ru') ? 'ru' : 'en';
}

function createDefaultState(lang) {
  const t = I18N[lang];
  return {
    lang,
    theme: 'dark',
    tab: 'calendar',
    showPartnerOverlay: true,
    includeEvenings: false,
    viewYear: todayDate.getUTCFullYear(),
    viewMonth: todayDate.getUTCMonth(),
    selectedISO: todayISO,
    openedFromPartner: false,
    partnerPending: false,
    setupTab: 'me',
    me: {
      name: t.defaultMe,
      preset: lang === 'ru' ? 'two_two_dn' : 'pitman_night',
      startDate: formatDateISO(addDays(todayDate, -1)),
      recoveryHours: 8,
      hours: { ...DEFAULT_HOURS },
      workDays: [...DEFAULT_WORK_DAYS],
      customCycle: ['day', 'night', 'off', 'off'],
      overrides: {}
    },
    partner: {
      name: t.defaultPartner,
      preset: 'office_5_2',
      startDate: todayISO,
      recoveryHours: 8,
      hours: { ...DEFAULT_HOURS },
      workDays: [...DEFAULT_WORK_DAYS],
      customCycle: ['office', 'office', 'office', 'office', 'office', 'off', 'off'],
      overrides: {}
    }
  };
}

let state = loadInitialState();

function loadInitialState() {
  const fromHash = decodeStateFromHash(location.hash);
  if (fromHash) {
    const base = createDefaultState(fromHash.lang);
    base.me = { ...base.me, ...fromHash.me };
    base.partner = { ...base.partner, ...fromHash.partner };
    base.openedFromPartner = true;
    base.partnerPending = Boolean(fromHash.partnerPending);
    return base;
  }
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved && saved.me && saved.partner) {
      const base = createDefaultState(saved.lang === 'ru' ? 'ru' : 'en');
      return {
        ...base,
        ...saved,
        tab: 'calendar',
        viewYear: todayDate.getUTCFullYear(),
        viewMonth: todayDate.getUTCMonth(),
        selectedISO: todayISO,
        openedFromPartner: false
      };
    }
  } catch {}
  return createDefaultState(detectLang());
}

function saveState(syncHash = false) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      lang: state.lang,
      theme: state.theme,
      showPartnerOverlay: state.showPartnerOverlay,
      includeEvenings: state.includeEvenings,
      me: state.me,
      partner: state.partner
    }));
  } catch {}
  if (syncHash) {
    const hash = '#s=' + encodeStateToHash(state);
    try {
      history.replaceState(null, '', hash);
    } catch {
      location.hash = hash;
    }
  }
}

// =========================================================================
// Funnel Analytics (?stats=1 for founder verification)
// =========================================================================
function trackEvent(name, props = {}) {
  try {
    const log = JSON.parse(localStorage.getItem(FUNNEL_KEY) || '{"counts":{},"events":[]}');
    log.counts[name] = (log.counts[name] || 0) + 1;
    log.events.push({ name, ts: new Date().toISOString(), ...props });
    if (log.events.length > 200) log.events = log.events.slice(-200);
    localStorage.setItem(FUNNEL_KEY, JSON.stringify(log));
    if (typeof window.plausible === 'function') window.plausible(name, { props });
    if (ANALYTICS_WEBHOOK_URL) {
      fetch(ANALYTICS_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event: name, ts: Date.now(), ...props }),
        keepalive: true
      }).catch(() => {});
    }
    renderStatsDebug();
  } catch {}
}

function renderStatsDebug() {
  if (new URLSearchParams(location.search).get('stats') !== '1') return;
  const box = $('statsBox');
  box.classList.add('show');
  const funnel = JSON.parse(localStorage.getItem(FUNNEL_KEY) || '{"counts":{},"events":[]}');
  const waitlist = JSON.parse(localStorage.getItem(WAITLIST_KEY) || '[]');
  box.textContent = JSON.stringify({ counts: funnel.counts, waitlist, recent: funnel.events.slice(-6) }, null, 2);
}

// =========================================================================
// Authentic Snell's Law Optical Liquid Glass Engine (ported 1:1 from iOS Prototype)
// =========================================================================
const LiquidGlassEngine = (() => {
  const convexSquircle = (x) => Math.pow(1 - Math.pow(1 - x, 4), 0.25);

  function calculateRefractionProfile(glassThickness, bezelWidth, ior, samples = 128) {
    const eta = 1 / ior;
    function refract(nx, ny) {
      const dot = ny;
      const k = 1 - eta * eta * (1 - dot * dot);
      if (k < 0) return null;
      const sq = Math.sqrt(k);
      return [-(eta * dot + sq) * nx, eta - (eta * dot + sq) * ny];
    }
    const profile = new Float64Array(samples);
    for (let i = 0; i < samples; i++) {
      const x = i / samples;
      const y = convexSquircle(x);
      const dx = x < 1 ? 0.0001 : -0.0001;
      const y2 = convexSquircle(x + dx);
      const deriv = (y2 - y) / dx;
      const mag = Math.sqrt(deriv * deriv + 1);
      const ref = refract(-deriv / mag, -1 / mag);
      profile[i] = ref ? ref[0] * ((y * bezelWidth + glassThickness) / ref[1]) : 0;
    }
    return profile;
  }

  function generateDisplacementMap(w, h, radius, bezelWidth, profile, maxDisp) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(w, h);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      d[i] = 128; d[i + 1] = 128; d[i + 2] = 128; d[i + 3] = 255;
    }
    const r = radius;
    const rSq = r * r;
    const r1Sq = (r + 1) ** 2;
    const rBSq = Math.max(r - bezelWidth, 0) ** 2;
    const wB = w - r * 2;
    const hB = h - r * 2;
    const S = profile.length;

    for (let y1 = 0; y1 < h; y1++) {
      for (let x1 = 0; x1 < w; x1++) {
        const x = x1 < r ? x1 - r : x1 >= w - r ? x1 - r - wB : 0;
        const y = y1 < r ? y1 - r : y1 >= h - r ? y1 - r - hB : 0;
        const dSq = x * x + y * y;
        if (dSq > r1Sq || dSq < rBSq) continue;
        const dist = Math.sqrt(dSq);
        const fromSide = r - dist;
        const op = dSq < rSq ? 1 : 1 - (dist - Math.sqrt(rSq)) / (Math.sqrt(r1Sq) - Math.sqrt(rSq));
        if (op <= 0 || dist === 0) continue;
        const cos = x / dist;
        const sin = y / dist;
        const bi = Math.min(((fromSide / bezelWidth) * S) | 0, S - 1);
        const disp = profile[bi] || 0;
        const dX = (-cos * disp) / maxDisp;
        const dY = (-sin * disp) / maxDisp;
        const idx = (y1 * w + x1) * 4;
        d[idx] = Math.max(0, Math.min(255, (128 + dX * 127 * op + 0.5) | 0));
        d[idx + 1] = Math.max(0, Math.min(255, (128 + dY * 127 * op + 0.5) | 0));
      }
    }
    ctx.putImageData(img, 0, 0);
    return c.toDataURL();
  }

  function generateSpecularMap(w, h, radius, bezelWidth, angle = Math.PI / 3) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(w, h);
    const d = img.data;
    d.fill(0);
    const r = radius;
    const rSq = r * r;
    const r1Sq = (r + 1) ** 2;
    const rBSq = Math.max(r - bezelWidth, 0) ** 2;
    const wB = w - r * 2;
    const hB = h - r * 2;
    const sv = [Math.cos(angle), Math.sin(angle)];

    for (let y1 = 0; y1 < h; y1++) {
      for (let x1 = 0; x1 < w; x1++) {
        const x = x1 < r ? x1 - r : x1 >= w - r ? x1 - r - wB : 0;
        const y = y1 < r ? y1 - r : y1 >= h - r ? y1 - r - hB : 0;
        const dSq = x * x + y * y;
        if (dSq > r1Sq || dSq < rBSq) continue;
        const dist = Math.sqrt(dSq);
        const fromSide = r - dist;
        const op = dSq < rSq ? 1 : 1 - (dist - Math.sqrt(rSq)) / (Math.sqrt(r1Sq) - Math.sqrt(rSq));
        if (op <= 0 || dist === 0) continue;
        const cos = x / dist;
        const sin = -y / dist;
        const dot = Math.abs(cos * sv[0] + sin * sv[1]);
        const edge = Math.sqrt(Math.max(0, 1 - (1 - fromSide) ** 2));
        const coeff = dot * edge;
        const col = (255 * coeff) | 0;
        const alpha = (col * coeff * op) | 0;
        const idx = (y1 * w + x1) * 4;
        d[idx] = col; d[idx + 1] = col; d[idx + 2] = col; d[idx + 3] = alpha;
      }
    }
    ctx.putImageData(img, 0, 0);
    return c.toDataURL();
  }

  function buildFilterMarkup({ id, w, h, radius, bezel, thickness, ior, blur, chroma, specOpacity, specSat, scaleRatio = 1.0 }) {
    const r = Math.floor(Math.min(radius, w / 2, h / 2));
    const clampedBezel = Math.max(2, Math.min(bezel, r - 1, Math.min(w, h) / 2 - 1));
    const profile = calculateRefractionProfile(thickness, clampedBezel, ior, 128);
    const maxDisp = Math.max(...Array.from(profile).map(Math.abs)) || 1;
    const dispUrl = generateDisplacementMap(w, h, r, clampedBezel, profile, maxDisp);
    const specUrl = generateSpecularMap(w, h, r, clampedBezel * 2.2);
    const scale = +(maxDisp * scaleRatio).toFixed(2);
    const scaleR = +(scale * (1 + chroma)).toFixed(2);
    const scaleB = +(scale * (1 - chroma)).toFixed(2);

    return `
      <filter id="${id}" x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB">
        <feGaussianBlur in="SourceGraphic" stdDeviation="${blur}" result="blurred_src" />
        <feImage href="${dispUrl}" x="0" y="0" width="${w}" height="${h}" result="disp_map" preserveAspectRatio="none" />
        <feDisplacementMap in="blurred_src" in2="disp_map" scale="${scaleR}" xChannelSelector="R" yChannelSelector="G" result="disp_r" />
        <feColorMatrix in="disp_r" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="ch_r" />
        <feDisplacementMap in="blurred_src" in2="disp_map" scale="${scale}" xChannelSelector="R" yChannelSelector="G" result="disp_g" />
        <feColorMatrix in="disp_g" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="ch_g" />
        <feDisplacementMap in="blurred_src" in2="disp_map" scale="${scaleB}" xChannelSelector="R" yChannelSelector="G" result="disp_b" />
        <feColorMatrix in="disp_b" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="ch_b" />
        <feBlend in="ch_r" in2="ch_g" mode="screen" result="rg_mix" />
        <feBlend in="rg_mix" in2="ch_b" mode="screen" result="displaced" />
        <feColorMatrix in="displaced" type="saturate" values="${specSat}" result="displaced_sat" />
        <feImage href="${specUrl}" x="0" y="0" width="${w}" height="${h}" result="spec_layer" preserveAspectRatio="none" />
        <feComposite in="displaced_sat" in2="spec_layer" operator="in" result="spec_masked" />
        <feComponentTransfer in="spec_layer" result="spec_faded">
          <feFuncA type="linear" slope="${specOpacity}" />
        </feComponentTransfer>
        <feBlend in="spec_masked" in2="displaced" mode="normal" result="with_sat" />
        <feBlend in="spec_faded" in2="with_sat" mode="normal" />
      </filter>
    `;
  }

  const supportsBackdropSvg = (() => {
    try {
      const ua = navigator.userAgent || '';
      const isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      if (isIOS) return false; // All iOS browsers use WebKit (no SVG url() in backdrop-filter)
      const isChromium = Boolean(window.chrome) || /Chrome|Edg|OPR/i.test(ua);
      const isSafariOnly = /Safari/i.test(ua) && !/Chrome|Edg|OPR|Android/i.test(ua);
      const isFirefox = /Firefox/i.test(ua);
      return isChromium && !isSafariOnly && !isFirefox;
    } catch { return false; }
  })();
  if (supportsBackdropSvg) document.documentElement.classList.add('lg-svg-ok');

  let cachedPillW = 92;
  let cachedPillH = 36;
  let cachedHeroW = 354;
  let cachedHeroH = 138;
  let cachedSheetW = 370;
  let cachedSheetH = 260;
  let cachedToastW = 280;
  let cachedToastH = 40;

  function rebuildAll(opts = {}) {
    if (!supportsBackdropSvg) return;
    const defs = $('lg-svg-defs');
    if (!defs) return;
    const bar = $('liquidTabBar');
    const pill = $('togglePartnerOverlay');
    const activeSheet = opts.sheetEl || (openSheetId ? $(openSheetId) : $('editSheet'));
    const onbHero = $('onbHeroGlass');
    const toast = $('toast');
    const isLight = state.theme === 'light';

    const barW = Math.max(240, Math.ceil(bar?.offsetWidth || 360));
    const barH = Math.max(52, Math.ceil(bar?.offsetHeight || 64));

    if (pill && pill.offsetWidth > 0) {
      cachedPillW = Math.max(64, Math.ceil(pill.offsetWidth));
      cachedPillH = Math.max(30, Math.ceil(pill.offsetHeight));
    }
    if (activeSheet && activeSheet.offsetWidth > 0) {
      cachedSheetW = Math.max(260, Math.ceil(activeSheet.offsetWidth));
      cachedSheetH = Math.max(180, Math.ceil(activeSheet.offsetHeight || 260));
    }
    if (onbHero && onbHero.offsetWidth > 0) {
      cachedHeroW = Math.max(260, Math.ceil(onbHero.offsetWidth));
      cachedHeroH = Math.max(120, Math.ceil(onbHero.offsetHeight || 138));
    }
    if (toast && toast.offsetWidth > 0) {
      cachedToastW = Math.max(160, Math.ceil(toast.offsetWidth));
      cachedToastH = Math.max(34, Math.ceil(toast.offsetHeight || 40));
    }

    defs.innerHTML = [
      buildFilterMarkup({ id: 'lg-tabbar', w: barW, h: barH, radius: Math.floor(barH / 2), bezel: 24, thickness: 36, ior: 2.1, blur: isLight ? 2.2 : 1.4, chroma: 0.08, specOpacity: isLight ? 0.78 : 0.58, specSat: 4.5 }),
      buildFilterMarkup({ id: 'lg-pill', w: cachedPillW, h: cachedPillH, radius: Math.floor(cachedPillH / 2), bezel: 11, thickness: 18, ior: 1.75, blur: 1.0, chroma: 0.05, specOpacity: isLight ? 0.7 : 0.5, specSat: 3.4 }),
      buildFilterMarkup({ id: 'lg-circle', w: 36, h: 36, radius: 18, bezel: 10, thickness: 18, ior: 1.8, blur: 0.9, chroma: 0.05, specOpacity: isLight ? 0.7 : 0.5, specSat: 3.4 }),
      buildFilterMarkup({ id: 'lg-sheet', w: cachedSheetW, h: cachedSheetH, radius: 34, bezel: 24, thickness: 28, ior: 1.7, blur: 2.2, chroma: 0.05, specOpacity: isLight ? 0.65 : 0.45, specSat: 3.0 }),
      buildFilterMarkup({ id: 'lg-onb-hero', w: cachedHeroW, h: cachedHeroH, radius: 26, bezel: 20, thickness: 26, ior: 1.85, blur: 1.6, chroma: 0.05, specOpacity: isLight ? 0.65 : 0.55, specSat: 3.4 }),
      buildFilterMarkup({ id: 'lg-toast', w: cachedToastW, h: cachedToastH, radius: Math.floor(cachedToastH / 2), bezel: 10, thickness: 16, ior: 1.65, blur: 1.6, chroma: 0.04, specOpacity: isLight ? 0.55 : 0.45, specSat: 3.0 })
    ].join('');
  }

  return { rebuildAll };
})();

// =========================================================================
// Helpers & Formatting
// =========================================================================
let toastTimer = null;
function showToast(msg) {
  $('toastText').textContent = msg;
  LiquidGlassEngine.rebuildAll();
  $('toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('show'), 2500);
}

function formatReadableDate(iso, lang) {
  const dt = parseDateISO(iso);
  const t = I18N[lang];
  const wd = t.weekdays[weekdayMon(dt)];
  const d = dt.getUTCDate();
  const m = t.monthsShort[dt.getUTCMonth()];
  return lang === 'ru' ? `${wd}, ${d} ${m}` : `${wd}, ${m} ${d}`;
}

function formatWindowStr(win, lang) {
  if (!win) return '';
  return `${formatHour(win[0], lang)}–${formatHour(win[1], lang)}`;
}

// Human shift-worker slot labels (e.g. "1-я День", "Отсып Вых", "2-й Вых") — never "cycle day"!
function getShiftSlotLabel(cycle, idx, lang) {
  const code = cycle[idx];
  const prev = cycle[(idx - 1 + cycle.length) % cycle.length];
  if (code === 'off' && (prev === 'night' || prev === 'duty24')) {
    return lang === 'ru' ? 'Отсып' : 'Post-N';
  }
  let runPos = 1;
  for (let i = idx - 1; i >= 0 && cycle[i] === code; i--) runPos += 1;
  let runTotal = runPos;
  for (let i = idx + 1; i < cycle.length && cycle[i] === code; i++) runTotal += 1;

  if (lang === 'ru') {
    if (code === 'duty24') return runTotal === 1 ? 'Сутки' : `${runPos}-е`;
    if (code === 'day' || code === 'night') return `${runPos}-я`;
    return `${runPos}-й`;
  }
  const ord = runPos === 1 ? '1st' : (runPos === 2 ? '2nd' : (runPos === 3 ? '3rd' : `${runPos}th`));
  return ord;
}

function isMatchedCategory(cat) {
  return cat === 'full' || cat === 'after_recovery' || (state.includeEvenings && cat === 'evening');
}

// =========================================================================
// Tab Navigation + Interactive Liquid Glass Scrubbing
// =========================================================================
const TAB_ORDER = ['calendar', 'couple', 'sync', 'settings'];
const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
const prefersReducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function staggerWindowRows() {
  if (prefersReducedMotion()) return;
  document.querySelectorAll('#sharedWindowsList .window-row').forEach((row, i) => {
    row.animate(
      [
        { opacity: 0, transform: 'translateY(10px)' },
        { opacity: 1, transform: 'translateY(0)' }
      ],
      { duration: 220, delay: Math.min(i * 32, 220), easing: EASE_OUT, fill: 'backwards' }
    );
  });
}

function setActiveTab(tabName, animateDir = true) {
  const prevIdx = Math.max(0, TAB_ORDER.indexOf(state.tab));
  const nextIdx = TAB_ORDER.indexOf(tabName);
  if (nextIdx < 0) return;
  const changed = tabName !== state.tab;
  state.tab = tabName;

  document.querySelectorAll('.tab-view').forEach((v) => v.classList.remove('active'));
  $(`view-${tabName}`).classList.add('active');

  document.querySelectorAll('.tab-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === tabName);
  });

  $('tabLens').style.transform = `translateX(${nextIdx * 100}%)`;
  $('appBody').scrollTop = 0;
  if (tabName === 'calendar') requestAnimationFrame(() => LiquidGlassEngine.rebuildAll());

  if (changed && animateDir) {
    const viewEl = $(`view-${tabName}`);
    if (prefersReducedMotion()) {
      viewEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: 'ease' });
    } else {
      const offset = nextIdx > prevIdx ? 16 : -16;
      viewEl.animate(
        [
          { opacity: 0, transform: `translateX(${offset}px)` },
          { opacity: 1, transform: 'translateX(0)' }
        ],
        { duration: 220, easing: EASE_OUT }
      );
      if (tabName === 'couple') staggerWindowRows();
    }
  }
}

// Interactive finger scrub across the 4 Liquid Glass tabs
(() => {
  const bar = $('liquidTabBar');
  const lens = $('tabLens');
  let active = false;
  let scrubbing = false;
  let startX = 0;

  bar.addEventListener('pointerdown', (e) => {
    active = true;
    scrubbing = false;
    startX = e.clientX;
  });

  bar.addEventListener('pointermove', (e) => {
    if (!active) return;
    if (!scrubbing && Math.abs(e.clientX - startX) < 8) return;
    scrubbing = true;
    lens.classList.add('scrubbing');
    const rect = bar.getBoundingClientRect();
    const usable = rect.width - 8;
    const slotW = usable / TAB_ORDER.length;
    const x = Math.max(0, Math.min(usable - slotW, e.clientX - rect.left - 4 - slotW / 2));
    lens.style.transform = `translateX(${(x / slotW) * 100}%)`;
    const idx = Math.max(0, Math.min(TAB_ORDER.length - 1, Math.round(x / slotW)));
    if (TAB_ORDER[idx] !== state.tab) {
      state.tab = TAB_ORDER[idx];
      document.querySelectorAll('.tab-view').forEach((v) => v.classList.remove('active'));
      $(`view-${state.tab}`).classList.add('active');
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === state.tab));
    }
  });

  const finish = () => {
    if (!active) return;
    active = false;
    if (!scrubbing) return;
    scrubbing = false;
    lens.classList.remove('scrubbing');
    setActiveTab(state.tab);
  };
  bar.addEventListener('pointerup', finish);
  bar.addEventListener('pointercancel', finish);
  window.addEventListener('pointerup', finish);
})();

// =========================================================================
// Liquid Glass Bottom Sheets
// =========================================================================
let openSheetId = null;

function openSheet(id) {
  closeAllSheets();
  openSheetId = id;
  $('sheetScrim').classList.add('open');
  const sh = $(id);
  sh.classList.add('open');
  sh.setAttribute('aria-hidden', 'false');
  requestAnimationFrame(() => LiquidGlassEngine.rebuildAll({ sheetEl: sh }));
}

function openSettings(initialTab = 'me') {
  closeAllSheets();
  setSetupTab(initialTab);
  setActiveTab('settings');
}

function setSetupTab(tab) {
  state.setupTab = tab === 'partner' ? 'partner' : 'me';
  const idx = state.setupTab === 'partner' ? 1 : 0;
  $('setupTabThumb').style.transform = `translateX(${idx * 100}%)`;
  $('setupTabSeg').querySelectorAll('button').forEach((b) => {
    b.classList.toggle('active', b.dataset.setupTab === state.setupTab);
  });
  $('setupPaneMe').classList.toggle('active', state.setupTab === 'me');
  $('setupPanePartner').classList.toggle('active', state.setupTab === 'partner');
}

function closeAllSheets() {
  openSheetId = null;
  $('sheetScrim').classList.remove('open');
  document.querySelectorAll('.sheet').forEach((s) => {
    s.classList.remove('open');
    s.setAttribute('aria-hidden', 'true');
  });
}

// Interactive 1:1 Drag-to-Dismiss with iOS Rubberbanding on every Liquid Glass Sheet
function attachSheetDrag(sheetEl) {
  let dragging = false;
  let startY = 0;
  let startT = 0;
  let currentOffset = 0;
  const rubberband = (overshoot, dim = 140) => (overshoot * dim * 0.45) / (dim + 0.45 * Math.abs(overshoot));

  sheetEl.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, input, select, label')) return;
    if (sheetEl.classList.contains('sheet-tall') && !e.target.closest('.sheet-fixed-top')) return;
    if (sheetEl.scrollTop > 0) return;
    dragging = true;
    startY = e.clientY;
    startT = performance.now();
    currentOffset = 0;
    sheetEl.setPointerCapture(e.pointerId);
    sheetEl.classList.add('dragging');
  });

  sheetEl.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dy = e.clientY - startY;
    currentOffset = dy < 0 ? rubberband(dy) : dy;
    sheetEl.style.transform = `translateY(${currentOffset}px)`;
  });

  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    sheetEl.classList.remove('dragging');
    const velocity = currentOffset / Math.max(1, performance.now() - startT);
    sheetEl.style.transform = '';
    if (currentOffset > 85 || velocity > 0.35) closeAllSheets();
  };

  sheetEl.addEventListener('pointerup', endDrag);
  sheetEl.addEventListener('pointercancel', endDrag);
}

['editSheet', 'proSheet'].forEach((id) => attachSheetDrag($(id)));

// =========================================================================
// 4-Step Effortless First-Start Setup (Visual, Airy, 1 Tap Per Screen)
// =========================================================================
const ONB_DONE_KEY = 'bothoff_mvp_onb_done_v1';
let onbStep = 1;
let onbPartnerMode = 'preset'; // 'preset' | 'send_link'

function renderOnboarding() {
  const t = I18N[state.lang];
  $('onbLangBtn').textContent = state.lang === 'en' ? 'RU' : 'EN';
  $('onbBrandTag').textContent = t.onbBrandTag;
  $('onbHeroFree').textContent = t.onb1HeroFree;
  $('onbHeroNight').textContent = t.onb1HeroNight;

  const stripDays = [
    { d: 14, c: 'day', lbl: t.shiftsPill.day },
    { d: 15, c: 'day', lbl: t.shiftsPill.day },
    { d: 16, c: 'night', lbl: t.shiftsPill.night },
    { d: 17, c: 'night', lbl: t.shiftsPill.night },
    { d: 18, c: 'rec', lbl: '💤' },
    { d: 19, c: 'free', lbl: '♥' },
    { d: 20, c: 'free', lbl: '♥' }
  ];
  $('onbHeroStrip').innerHTML = stripDays.map((s) =>
    `<div class="onb-h-cell ${s.c === 'free' ? 'free' : (s.c === 'rec' ? 'rec' : '')}"><span class="tabular">${s.d}</span><span>${s.lbl}</span></div>`
  ).join('');

  $('onb1Title').textContent = t.onb1Title;
  $('onb1Sub').textContent = t.onb1Sub;
  $('onb1Bullets').innerHTML = t.onb1Bullets.map((b) =>
    `<div class="onb-bullet"><span class="onb-bullet-ico">✓</span><span>${escapeHtml(b)}</span></div>`
  ).join('');
  $('onb1Next').textContent = t.onb1Next;

  // Step 2: Pick Your Shift Rotation
  $('onb2Title').textContent = t.onb2Title;
  $('onb2Sub').textContent = t.onb2Sub;
  $('onb2Note').textContent = t.onb2Note;
  $('onb2Next').textContent = t.onb2Next;

  const myChoices = state.lang === 'ru'
    ? ['two_two_dn', 'two_two_day', 'duty_1_3', 'three_three_dn', 'office_5_2']
    : ['pitman_night', 'four_on_four_off', 'nurse_3x12_night', 'two_two_dn', 'office_5_2'];

  const colorMap = { day: 'var(--day)', night: 'var(--night)', duty24: 'var(--duty24)', office: 'var(--office)', off: 'var(--surface-3)' };
  const barsFor = (id) => {
    const seq = (PRESETS[id].cycle || PRESETS[id].week || []).slice(0, 8);
    return `<div class="mini-cycle">${seq.map((c) => `<i style="background:${colorMap[c] || 'var(--surface-3)'}"></i>`).join('')}</div>`;
  };

  $('onb2Options').innerHTML = myChoices.map((id) => `
    <button type="button" class="onb-opt ${state.me.preset === id ? 'selected' : ''}" data-onb-me="${id}">
      <div class="onb-opt-text">
        <strong>${escapeHtml(PRESETS[id].label[state.lang])}</strong>
        <span>${escapeHtml(PRESETS[id].short[state.lang])}</span>
      </div>
      ${barsFor(id)}
    </button>
  `).join('');

  $('onb2Options').querySelectorAll('[data-onb-me]').forEach((b) => {
    b.onclick = () => {
      state.me.preset = b.dataset.onbMe;
      if (state.me.preset === 'nurse_3x12_night') state.me.workDays = [0, 1, 2];
      else if (state.me.preset === 'office_5_2') state.me.workDays = [0, 1, 2, 3, 4];
      onScheduleChanged();
      renderOnboarding();
    };
  });

  // Step 3: Which shift is TODAY? + Recovery + Live 7-day preview
  const mePresetObj = PRESETS[state.me.preset] || PRESETS.two_two_dn;
  const isWeeklyMe = mePresetObj.kind === 'weekly';
  const todayStr = formatReadableDate(todayISO, state.lang);

  $('onb3Title').textContent = isWeeklyMe ? t.onb3WeekTitle : t.onb3Title;
  $('onb3Sub').textContent = isWeeklyMe ? t.onb3WeekSub : t.onb3Sub(todayStr);
  $('onb3PreviewLbl').textContent = t.onb3PreviewLbl;
  $('onb3Next').textContent = t.onb3Next;

  if (isWeeklyMe) {
    $('onb3CycleGrid').style.display = 'none';
    $('onb3WeekWrap').style.display = '';
    const defaultDays = state.me.preset === 'nurse_3x12_night' ? [0, 1, 2] : [0, 1, 2, 3, 4];
    const activeDays = Array.isArray(state.me.workDays) ? state.me.workDays : defaultDays;
    $('onb3WeekChips').innerHTML = t.weekdays.map((wd, idx) =>
      `<button type="button" class="wday-btn ${activeDays.includes(idx) ? 'on' : ''}" data-onb-wd="${idx}">${wd}</button>`
    ).join('');
    $('onb3WeekChips').querySelectorAll('[data-onb-wd]').forEach((b) => {
      b.onclick = () => {
        const wd = Number(b.dataset.onbWd);
        const next = new Set(activeDays);
        if (next.has(wd)) next.delete(wd); else next.add(wd);
        state.me.workDays = Array.from(next).sort((a, b2) => a - b2);
        onScheduleChanged();
        renderOnboarding();
      };
    });
  } else {
    $('onb3CycleGrid').style.display = '';
    $('onb3WeekWrap').style.display = 'none';
    const cycle = getCycleArray(state.me) || [];
    const curIdx = getCycleIndexForDate(state.me, todayDate);
    $('onb3CycleGrid').innerHTML = cycle.map((code, idx) => `
      <button type="button" class="onb-cday-card ${idx === curIdx ? 'active' : ''}" data-onb-cidx="${idx}">
        <span class="onb-cday-day tabular">${escapeHtml(getShiftSlotLabel(cycle, idx, state.lang))}</span>
        <span class="shift-pill shift-${code}">${t.shiftsShort[code]}</span>
      </button>
    `).join('');
    $('onb3CycleGrid').querySelectorAll('[data-onb-cidx]').forEach((b) => {
      b.onclick = () => {
        state.me.startDate = startDateForCycleIndex(Number(b.dataset.onbCidx), todayDate);
        onScheduleChanged();
        renderOnboarding();
      };
    });
  }

  // Recovery picker on Step 3 (only if user has nights/24h)
  const meCodes = new Set(state.me.preset === 'custom' ? state.me.customCycle : (mePresetObj.cycle || mePresetObj.week || []));
  const meHasNights = meCodes.has('night') || meCodes.has('duty24');
  $('onb3RecBox').style.display = meHasNights ? '' : 'none';
  if (meHasNights) {
    const recOpts = [0, 6, 8, 10];
    const val = Number(state.me.recoveryHours ?? 8);
    const rIdx = Math.max(0, recOpts.indexOf(val));
    $('onb3RecTitle').textContent = t.recoveryTitle;
    $('onb3RecVal').textContent = `${val} ${t.hUnit}`;
    $('onb3RecThumb').style.transform = `translateX(${rIdx * 100}%)`;
    $('onb3RecSeg').querySelectorAll('button').forEach((b) => {
      const rv = Number(b.dataset.rec);
      b.textContent = `${rv} ${t.hUnit}`;
      b.classList.toggle('active', rv === val);
    });
  }

  // Live 7-day preview on Step 3
  const p7 = [];
  for (let i = 0; i < 7; i++) {
    const dt = addDays(todayDate, i);
    const code = getShiftForDate(state.me, dt);
    p7.push(`
      <div class="p7-cell ${i === 0 ? 'is-today' : ''}">
        <span class="p7-wd">${t.weekdays[weekdayMon(dt)]}</span>
        <span class="p7-d tabular">${dt.getUTCDate()}</span>
        <span class="shift-pill shift-${code}">${t.shiftsPill[code]}</span>
      </div>
    `);
  }
  $('onb3Preview7').innerHTML = p7.join('');

  // Step 4: Partner Schedule OR Send Self-Fill Link + Live Aha!
  $('onb4Title').textContent = t.onb4Title;
  $('onb4Sub').textContent = t.onb4Sub;

  const partnerChoices = state.lang === 'ru'
    ? ['office_5_2', 'two_two_dn', 'duty_1_3']
    : ['office_5_2', 'pitman_day', 'four_on_four_off'];

  $('onb4Options').innerHTML = partnerChoices.map((id) => `
    <button type="button" class="onb-opt ${onbPartnerMode === 'preset' && state.partner.preset === id ? 'selected' : ''}" data-onb-p="${id}">
      <div class="onb-opt-text">
        <strong>${escapeHtml(PRESETS[id].label[state.lang])}</strong>
        <span>${escapeHtml(PRESETS[id].short[state.lang])}</span>
      </div>
      ${barsFor(id)}
    </button>
  `).join('') + `
    <button type="button" class="onb-opt accent-opt ${onbPartnerMode === 'send_link' ? 'selected' : ''}" data-onb-p="send_link">
      <div class="onb-opt-text">
        <strong>${escapeHtml(t.onb4SendTitle)}</strong>
        <span>${escapeHtml(t.onb4SendSub)}</span>
      </div>
      <span style="font-size:18px; flex-shrink:0;">🔗</span>
    </button>
  `;

  $('onb4Options').querySelectorAll('[data-onb-p]').forEach((b) => {
    b.onclick = () => {
      if (b.dataset.onbP === 'send_link') {
        onbPartnerMode = 'send_link';
        state.partnerPending = true;
      } else {
        onbPartnerMode = 'preset';
        state.partnerPending = false;
        state.partner.preset = b.dataset.onbP;
      }
      onScheduleChanged();
      renderOnboarding();
    };
  });

  if (onbPartnerMode === 'send_link') {
    $('onbAhaCard').innerHTML = `
      <div class="aha-num">🔗</div>
      <div class="aha-copy">
        <strong>${escapeHtml(t.onb4SendCardTitle)}</strong>
        <span>${escapeHtml(t.onb4SendCardSub)}</span>
      </div>
    `;
    $('onb4Done').textContent = t.onb4DoneCopy;
  } else {
    const range30 = computeCoupleRange(state.me, state.partner, todayDate, 30);
    const realCount = range30.filter((d) => d.category === 'full' || d.category === 'after_recovery').length;
    const trapsCount = range30.filter((d) => d.trappedByRecovery).length;
    $('onbAhaCard').innerHTML = `
      <div class="aha-num tabular">${realCount}</div>
      <div class="aha-copy">
        <strong>${escapeHtml(t.onbAhaTitle(realCount))}</strong>
        <span>${escapeHtml(t.onbAhaSub(trapsCount))}</span>
      </div>
    `;
    $('onb4Done').textContent = t.onb4Done;
  }
}

function setOnbStep(step, dir = 1) {
  onbStep = Math.max(1, Math.min(4, step));
  $('onbBackBtn').style.visibility = onbStep > 1 ? 'visible' : 'hidden';
  document.querySelectorAll('#onbProgress .onb-bar').forEach((bar, i) => {
    bar.classList.toggle('done', i < onbStep);
  });
  document.querySelectorAll('.onb-step').forEach((el, i) => {
    el.classList.toggle('active', i + 1 === onbStep);
  });
  const activeEl = $(`onb-step-${onbStep}`);
  if (activeEl && !prefersReducedMotion()) {
    activeEl.animate(
      [{ opacity: 0, transform: `translateX(${dir * 18}px)` }, { opacity: 1, transform: 'translateX(0)' }],
      { duration: 220, easing: EASE_OUT }
    );
  }
  renderOnboarding();
}

function openOnboarding() {
  onbPartnerMode = state.partnerPending ? 'send_link' : 'preset';
  const ov = $('onbOverlay');
  ov.classList.add('open');
  ov.setAttribute('aria-hidden', 'false');
  setOnbStep(1, 0);
  requestAnimationFrame(() => LiquidGlassEngine.rebuildAll());
}

function closeOnboarding() {
  const ov = $('onbOverlay');
  ov.classList.remove('open');
  ov.setAttribute('aria-hidden', 'true');
  try { localStorage.setItem(ONB_DONE_KEY, '1'); } catch {}
}

// =========================================================================
// Render Functions
// =========================================================================
function renderStaticCopy() {
  const t = I18N[state.lang];
  document.documentElement.lang = state.lang;
  document.documentElement.dataset.theme = state.theme;
  document.title = t.pageTitle;
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) themeMeta.setAttribute('content', state.theme === 'dark' ? '#070B0E' : '#F3F1EC');

  $('titleCalendar').textContent = t.titleCalendar;
  $('titleCouple').textContent = t.titleCouple;
  $('titleSync').textContent = t.titleSync;
  $('titleSettings').textContent = t.titleSettings;
  $('navCal').textContent = t.navCal;
  $('navCouple').textContent = t.navCouple;
  $('navSync').textContent = t.navSync;
  $('navSettings').textContent = t.navSettings;

  $('lblPartnerChip').textContent = state.partner.name || t.defaultPartner;
  $('togglePartnerOverlay').classList.toggle('active', state.showPartnerOverlay);

  $('lblShareMain').textContent = t.shareMain;
  $('lblRecoveryTitle').textContent = t.recoveryTitle;
  $('lblWindowsTitle').textContent = t.windowsTitle;
  $('lblEveningsToggle').textContent = t.eveningsToggle;
  $('chkEvenings').checked = state.includeEvenings;
  $('chkEveningsSettings').checked = state.includeEvenings;

  $('lblIcsCardTitle').textContent = t.icsCardTitle;
  $('lblIcsCardDesc').textContent = t.icsCardDesc;
  $('lblDownloadShared').textContent = t.downloadShared;
  $('lblDownloadShifts').textContent = t.downloadShifts;

  $('lblProTitle').textContent = t.proTitle;
  $('lblProPriceSub').textContent = t.proPriceSub;
  $('lblProCta').textContent = t.proCta;
  $('proPerksList').innerHTML = t.proPerks.map((p) => `<li><span class="perk-check">✓</span><span>${escapeHtml(p)}</span></li>`).join('');
  $('lblPrivacyFoot').textContent = t.privacyFoot;
  $('btnReplayOnb').textContent = t.replayOnb;

  // Settings Tab labels & Appearance / Language segmented controls
  $('lblGroupSchedules').textContent = t.groupSchedules;
  $('lblGroupAppearance').textContent = t.groupAppearance;
  $('lblGroupApp').textContent = t.groupApp;
  $('lblPrefTheme').textContent = t.prefTheme;
  $('btnThemeDark').textContent = t.themeDark;
  $('btnThemeLight').textContent = t.themeLight;
  $('lblPrefLang').textContent = t.prefLang;
  $('lblPrefEvenings').textContent = t.prefEvenings;
  $('lblPrefEveningsSub').textContent = t.prefEveningsSub;
  $('btnSettingsGoCal').textContent = t.settingsGoCal;
  $('btnSettingsNextPartner').textContent = t.setupNextPartner;
  $('btnSettingsShare').textContent = t.setupShareBtn;
  $('btnSettingsShowShared').textContent = t.setupFinishBtn;

  $('themeThumb').style.transform = `translateX(${state.theme === 'light' ? 100 : 0}%)`;
  $('themeSeg').querySelectorAll('button').forEach((b) => {
    b.classList.toggle('active', b.dataset.themeVal === state.theme);
  });
  $('langThumb').style.transform = `translateX(${state.lang === 'en' ? 100 : 0}%)`;
  $('langSeg').querySelectorAll('button').forEach((b) => {
    b.classList.toggle('active', b.dataset.langVal === state.lang);
  });

  $('tabSetupMe').textContent = t.setupMe;
  $('tabSetupPartner').textContent = t.setupPartner;
  $('lblMeName').textContent = t.name;
  $('lblPartnerName').textContent = t.partnerNameLabel;
  $('lblMeStart').textContent = t.cycleDay1;
  $('lblPartnerStart').textContent = t.cycleDay1;
  $('lblMeTodayPick').textContent = t.todayPick;
  $('lblPartnerTodayPick').textContent = t.todayPick;
  $('lblMeWeekDays').textContent = t.weekDaysLabel;
  $('lblPartnerWeekDays').textContent = t.weekDaysLabel;
  $('lblMePreview7').textContent = t.preview7Me;
  $('lblPartnerPreview7').textContent = t.preview7Partner;
  const fromNameForHint = state.me.name || t.defaultMe;
  if (state.openedFromPartner) {
    $('lblSelfFillDesc').textContent = t.selfFillPartnerHint(fromNameForHint);
    $('btnSendSelfFillLink').style.display = 'none';
  } else {
    $('lblSelfFillDesc').textContent = t.selfFillDesc;
    $('btnSendSelfFillLink').style.display = '';
  }
  $('lblSendSelfFillBtn').textContent = t.selfFillBtn;
  $('lblSetupMeRec').textContent = t.recoveryTitle;
  $('lblSetupPartnerRec').textContent = t.partnerRecLabel;
  $('lblMePreset').textContent = t.shiftRotation;
  $('lblPartnerPreset').textContent = t.partnerRotation;
  $('btnResetOverride').textContent = t.resetOverride;
  $('btnArrivalConfigure').textContent = t.arrivalBtn;

  $('proSheetTitle').textContent = t.proTitle;
  $('proSheetDesc').textContent = t.proSheetDesc;
  $('lblSheetYearly').textContent = t.sheetYearly;
  $('lblSheetLife').textContent = t.sheetLife;
  $('btnWaitlistSubmit').textContent = t.waitlistSubmit;

  if (state.openedFromPartner) {
    const fromName = state.me.name || t.defaultMe;
    $('partnerArrivalText').innerHTML = state.partnerPending
      ? t.arrivalPendingText(fromName)
      : t.arrivalText(fromName);
    $('partnerArrival').classList.add('show');
  }
}

function renderCalendar() {
  const t = I18N[state.lang];
  $('monthLabel').textContent = `${t.months[state.viewMonth]} ${state.viewYear}`;
  $('weekdaysRow').innerHTML = t.weekdays.map((w) => `<div class="weekday">${w}</div>`).join('');

  const first = new Date(Date.UTC(state.viewYear, state.viewMonth, 1));
  const blanks = weekdayMon(first);
  const daysInMonth = new Date(Date.UTC(state.viewYear, state.viewMonth + 1, 0)).getUTCDate();

  let html = '';
  let sharedInMonth = 0;

  for (let i = 0; i < blanks; i++) {
    html += `<div class="day-cell empty" aria-hidden="true"></div>`;
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(Date.UTC(state.viewYear, state.viewMonth, d));
    const iso = formatDateISO(dt);
    const ev = evaluateCoupleDay(state.me, state.partner, dt);
    const matched = isMatchedCategory(ev.category);
    if (matched) sharedInMonth += 1;

    const cls = ['day-cell'];
    if (iso === todayISO) cls.push('today');
    if (iso === state.selectedISO) cls.push('selected');
    if (state.showPartnerOverlay && matched) {
      if (ev.category === 'full') cls.push('shared-free');
      else if (ev.category === 'after_recovery') cls.push('shared-recovery');
      else cls.push('shared-evening');
    }

    const dot = (state.showPartnerOverlay && matched)
      ? `<span class="partner-dot ${ev.category === 'after_recovery' ? 'recovery' : (ev.category === 'evening' ? 'evening' : '')}"></span>`
      : '';

    const sCode = ev.me.shift;
    html += `
      <button type="button" class="${cls.join(' ')}" data-iso="${iso}">
        ${dot}
        <span class="day-num tabular">${d}</span>
        <span class="shift-pill shift-${sCode}">${t.shiftsPill[sCode]}</span>
      </button>
    `;
  }

  $('daysGrid').innerHTML = html;
  $('daysGrid').querySelectorAll('[data-iso]').forEach((cell) => {
    cell.onclick = () => {
      state.selectedISO = cell.dataset.iso;
      renderCalendar();
      renderDayDetail();
    };
  });

  $('sharedCountBadge').textContent = t.sharedCount(sharedInMonth);
  $('navCoupleBadge').textContent = String(sharedInMonth);
  $('navCoupleBadge').style.display = sharedInMonth > 0 ? '' : 'none';

  $('legendRow').innerHTML = t.legend.map((item) =>
    `<span class="legend-item"><span class="legend-dot" style="background:${item.color}"></span>${item.label}</span>`
  ).join('');

  // Quick setup summary strip
  const meShort = (PRESETS[state.me.preset] || PRESETS.two_two_dn).short[state.lang];
  const pShort = (PRESETS[state.partner.preset] || PRESETS.office_5_2).short[state.lang];
  $('quickSetupTitle').textContent = `${meShort}  +  ${pShort}`;
  $('quickSetupSub').textContent = t.quickSetupSub(state.me.recoveryHours);
  $('quickSetupCta').textContent = t.quickSetupCta;
}

function formatShiftHoursLabel(person, shiftCode, lang) {
  const t = I18N[lang];
  const hrs = resolveHours(person);
  if (shiftCode === 'off') return t.shiftsFull.off;
  if (shiftCode === 'day') return `${t.shiftsShort.day} · ${formatHour(hrs.dayStart, lang)}–${formatHour(hrs.dayEnd, lang)}`;
  if (shiftCode === 'night') return `${t.shiftsShort.night} · ${formatHour(hrs.nightStart, lang)}–${formatHour(hrs.nightEnd, lang)}`;
  if (shiftCode === 'duty24') return `${t.shiftsShort.duty24} · ${formatHour(hrs.dutyEnd, lang)}–${formatHour(hrs.dutyEnd, lang)}`;
  if (shiftCode === 'office') return `${t.shiftsShort.office} · ${formatHour(hrs.officeStart, lang)}–${formatHour(hrs.officeEnd, lang)}`;
  return t.shiftsFull[shiftCode] || shiftCode;
}

function renderDayDetail() {
  const t = I18N[state.lang];
  const dt = parseDateISO(state.selectedISO);
  const ev = evaluateCoupleDay(state.me, state.partner, dt);
  const dateLabel = formatReadableDate(state.selectedISO, state.lang);
  const pName = state.partner.name || t.defaultPartner;

  let badgeClass = 'busy';
  let badgeText = `${pName}: ${formatShiftHoursLabel(state.partner, ev.partner.shift, state.lang)}`;
  const canInvite = ev.bestWindow && isMatchedCategory(ev.category);

  if (ev.category === 'full') {
    badgeClass = 'free';
    badgeText = `${t.catFull} · ${formatWindowStr(ev.bestWindow, state.lang)}`;
  } else if (ev.category === 'after_recovery') {
    badgeClass = 'recovery';
    badgeText = t.freeRecSub(formatHour(ev.wakeHour, state.lang), formatWindowStr(ev.bestWindow, state.lang));
  } else if (ev.category === 'evening' && state.includeEvenings) {
    badgeClass = 'evening';
    badgeText = `${t.catEvening} · ${formatWindowStr(ev.bestWindow, state.lang)}`;
  }

  $('dayDetailCard').innerHTML = `
    <div class="detail-top">
      <div>
        <div class="detail-date">${escapeHtml(dateLabel)} · ${escapeHtml(t.shiftsShort[ev.me.shift])}</div>
        <div class="detail-sub tabular">${escapeHtml(formatShiftHoursLabel(state.me, ev.me.shift, state.lang))}</div>
      </div>
      <button class="edit-btn" id="btnOpenDayEdit" type="button">${escapeHtml(t.editBtn)}</button>
    </div>
    <div class="detail-meta">
      <span class="status-badge ${badgeClass}">${escapeHtml(badgeText)}</span>
      ${canInvite ? `<button class="edit-btn" id="btnDayInvite" type="button">${escapeHtml(t.inviteBtn)}</button>` : ''}
    </div>
  `;

  $('btnOpenDayEdit').onclick = openEditDaySheet;
  const inv = $('btnDayInvite');
  if (inv) inv.onclick = () => copyInviteForDate(state.selectedISO);
}

function renderCoupleTab() {
  const t = I18N[state.lang];
  const meName = state.me.name || t.defaultMe;
  const pName = state.partner.name || t.defaultPartner;
  const pShort = (PRESETS[state.partner.preset] || PRESETS.office_5_2).short[state.lang];

  $('avatarMe').textContent = meName.trim().charAt(0).toUpperCase();
  $('avatarPartner').textContent = pName.trim().charAt(0).toUpperCase();
  $('partnerHeading').textContent = t.partnerHeading(meName, pName, pShort);
  $('partnerSubline').textContent = t.partnerSub;

  // Recovery segmented thumb (4 options: 0, 6, 8, 10)
  const recOpts = [0, 6, 8, 10];
  const recIdx = Math.max(0, recOpts.indexOf(Number(state.me.recoveryHours)));
  const meHrs = resolveHours(state.me);
  const nightEndH = state.me.preset === 'duty_1_3' ? meHrs.dutyEnd : meHrs.nightEnd;
  $('recoveryThumb').style.transform = `translateX(${recIdx * 100}%)`;
  $('recoveryValLabel').textContent = `${state.me.recoveryHours} ${t.hUnit}`;
  $('lblRecoveryDesc').textContent = t.recoveryDesc(Number(state.me.recoveryHours), nightEndH);
  $('recoverySeg').querySelectorAll('button').forEach((b) => {
    const val = Number(b.dataset.rec);
    b.textContent = `${val} ${t.hUnit}`;
    b.classList.toggle('active', val === Number(state.me.recoveryHours));
  });

  // Upcoming 45 days list
  const range = computeCoupleRange(state.me, state.partner, todayDate, 45);
  const matched = range.filter((d) => isMatchedCategory(d.category));
  const list = $('sharedWindowsList');

  if (!matched.length) {
    list.innerHTML = `<p class="recovery-desc" style="padding:8px 2px;">${escapeHtml(t.noWindows)}</p>`;
    return;
  }

  list.innerHTML = matched.slice(0, 10).map((ev) => {
    const dt = parseDateISO(ev.dateISO);
    const dayNum = dt.getUTCDate();
    const wd = t.weekdays[weekdayMon(dt)];
    const winStr = formatWindowStr(ev.bestWindow, state.lang);
    const title = ev.category === 'full' ? t.catFull : (ev.category === 'after_recovery' ? t.catRecovery : t.catEvening);
    const sub = ev.category === 'after_recovery'
      ? t.freeRecSub(formatHour(ev.wakeHour, state.lang), winStr)
      : t.freeAllDaySub(winStr);

    return `
      <div class="window-row">
        <div class="window-left">
          <div class="date-chip ${ev.category} tabular">
            <strong>${dayNum}</strong>
            <span>${wd}</span>
          </div>
          <div class="window-copy">
            <h4>${escapeHtml(title)}</h4>
            <p class="tabular">${escapeHtml(sub)}</p>
          </div>
        </div>
        <button class="edit-btn" type="button" data-invite-iso="${ev.dateISO}">${escapeHtml(t.inviteBtn)}</button>
      </div>
    `;
  }).join('');

  list.querySelectorAll('[data-invite-iso]').forEach((b) => {
    b.onclick = () => copyInviteForDate(b.dataset.inviteIso);
  });
}

function renderSetupSheetInputs() {
  const lang = state.lang;
  const t = I18N[lang];
  const order = ['two_two_dn', 'two_two_day', 'duty_1_3', 'three_three_dn', 'four_on_four_off', 'pitman_night', 'pitman_day', 'nurse_3x12_night', 'office_5_2', 'custom'];
  const opts = (sel) => order.map((id) => `<option value="${id}" ${id === sel ? 'selected' : ''}>${escapeHtml(PRESETS[id].label[lang])}</option>`).join('');

  $('mePreset').innerHTML = opts(state.me.preset);
  $('partnerPreset').innerHTML = opts(state.partner.preset);
  $('meName').value = state.me.name;
  $('partnerName').value = state.partner.name;
  $('meStart').value = state.me.startDate;
  $('partnerStart').value = state.partner.startDate;

  const todayTag = formatReadableDate(todayISO, lang);
  $('meTodayDateTag').textContent = todayTag;
  $('partnerTodayDateTag').textContent = todayTag;

  // 30-minute step hour dropdown options (00:00, 00:30, ..., 23:30)
  const hourOpts = (selected) => {
    let out = '';
    for (let h = 0; h < 24; h += 0.5) {
      out += `<option value="${h}" ${Math.abs(h - selected) < 0.01 ? 'selected' : ''}>${formatHour(h, lang)}</option>`;
    }
    return out;
  };

  ['me', 'partner'].forEach((who) => {
    const person = state[who];
    const presetObj = PRESETS[person.preset] || PRESETS.two_two_dn;
    const isWeekly = presetObj.kind === 'weekly';

    // 1. Custom Cycle Builder
    const wrap = $(`${who}CustomBuilder`);
    if (person.preset !== 'custom') {
      wrap.classList.remove('show');
    } else {
      wrap.classList.add('show');
      $(`${who}CycleChips`).innerHTML = person.customCycle.map((c, idx) =>
        `<button type="button" class="cycle-chip ${c}" data-rm="${idx}">${idx + 1}. ${t.shiftsShort[c]} ×</button>`
      ).join('');
      $(`${who}CycleChips`).querySelectorAll('[data-rm]').forEach((b) => {
        b.onclick = () => {
          if (person.customCycle.length <= 2) return;
          person.customCycle.splice(Number(b.dataset.rm), 1);
          if (who === 'partner') state.partnerPending = false;
          onScheduleChanged();
        };
      });
      $(`${who}CycleAdd`).innerHTML = ['day', 'night', 'duty24', 'office', 'off'].map((c) =>
        `<button type="button" class="cycle-add-btn" data-add="${c}">+ ${t.shiftsShort[c]}</button>`
      ).join('');
      $(`${who}CycleAdd`).querySelectorAll('[data-add]').forEach((b) => {
        b.onclick = () => {
          if (person.customCycle.length >= 28) return;
          person.customCycle.push(b.dataset.add);
          if (who === 'partner') state.partnerPending = false;
          onScheduleChanged();
        };
      });
    }

    // 2. Visual "Which cycle day is TODAY?" strip vs Weekly 7-day chips
    const cycleWrap = $(`${who}CycleTodayWrap`);
    const weekWrap = $(`${who}WeekDaysWrap`);
    if (isWeekly) {
      cycleWrap.style.display = 'none';
      weekWrap.style.display = '';
      const defaultDays = person.preset === 'nurse_3x12_night' ? [0, 1, 2] : [0, 1, 2, 3, 4];
      const activeDays = Array.isArray(person.workDays) ? person.workDays : defaultDays;
      $(`${who}WeekChips`).innerHTML = t.weekdays.map((wd, idx) =>
        `<button type="button" class="wday-btn ${activeDays.includes(idx) ? 'on' : ''}" data-wd="${idx}">${wd}</button>`
      ).join('');
      $(`${who}WeekChips`).querySelectorAll('[data-wd]').forEach((b) => {
        b.onclick = () => {
          const wd = Number(b.dataset.wd);
          const next = new Set(activeDays);
          if (next.has(wd)) next.delete(wd); else next.add(wd);
          person.workDays = Array.from(next).sort((a, b2) => a - b2);
          if (who === 'partner') state.partnerPending = false;
          onScheduleChanged();
        };
      });
    } else {
      cycleWrap.style.display = '';
      weekWrap.style.display = 'none';
      const cycle = getCycleArray(person) || [];
      const curIdx = getCycleIndexForDate(person, todayDate);
      $(`${who}CycleTodayStrip`).innerHTML = cycle.map((code, idx) => `
        <button type="button" class="cday-btn ${idx === curIdx ? 'active' : ''}" data-cidx="${idx}">
          <span class="cday-num tabular">${escapeHtml(getShiftSlotLabel(cycle, idx, lang))}</span>
          <span class="shift-pill shift-${code}">${t.shiftsShort[code]}</span>
        </button>
      `).join('');
      $(`${who}CycleTodayStrip`).querySelectorAll('[data-cidx]').forEach((b) => {
        b.onclick = () => {
          person.startDate = startDateForCycleIndex(Number(b.dataset.cidx), todayDate);
          if (who === 'partner') state.partnerPending = false;
          onScheduleChanged();
        };
      });
    }

    // 3. Shift Hours Editor (30-min granularity!)
    const hrs = resolveHours(person);
    const activeCodes = new Set(person.preset === 'custom' ? person.customCycle : (presetObj.cycle || presetObj.week || []));
    const rows = [];
    if (activeCodes.has('day')) {
      rows.push(`
        <div class="time-row">
          <span class="time-row-label">${escapeHtml(t.timeDayLabel)}</span>
          <select data-who="${who}" data-hk="dayStart">${hourOpts(hrs.dayStart)}</select>
          <span class="time-sep">—</span>
          <select data-who="${who}" data-hk="dayEnd">${hourOpts(hrs.dayEnd)}</select>
        </div>
      `);
    }
    if (activeCodes.has('night')) {
      rows.push(`
        <div class="time-row">
          <span class="time-row-label">${escapeHtml(t.timeNightLabel)}</span>
          <select data-who="${who}" data-hk="nightStart">${hourOpts(hrs.nightStart)}</select>
          <span class="time-sep">—</span>
          <select data-who="${who}" data-hk="nightEnd">${hourOpts(hrs.nightEnd)}</select>
        </div>
      `);
    }
    if (activeCodes.has('duty24')) {
      rows.push(`
        <div class="time-row">
          <span class="time-row-label">${escapeHtml(t.timeDutyLabel)}</span>
          <select data-who="${who}" data-hk="dutyEnd">${hourOpts(hrs.dutyEnd)}</select>
          <span class="time-sep">→</span>
          <span class="time-row-label tabular" style="text-align:center;">+24${t.hUnit}</span>
        </div>
      `);
    }
    if (activeCodes.has('office')) {
      rows.push(`
        <div class="time-row">
          <span class="time-row-label">${escapeHtml(t.timeOfficeLabel)}</span>
          <select data-who="${who}" data-hk="officeStart">${hourOpts(hrs.officeStart)}</select>
          <span class="time-sep">—</span>
          <select data-who="${who}" data-hk="officeEnd">${hourOpts(hrs.officeEnd)}</select>
        </div>
      `);
    }

    const grid = $(`${who}TimeGrid`);
    grid.innerHTML = rows.join('');
    grid.style.display = rows.length ? '' : 'none';
    grid.querySelectorAll('select[data-hk]').forEach((sel) => {
      sel.onchange = (e) => {
        const w = sel.dataset.who;
        const hk = sel.dataset.hk;
        state[w].hours = { ...resolveHours(state[w]), [hk]: Number(e.target.value) };
        if (w === 'partner') state.partnerPending = false;
        onScheduleChanged();
      };
    });

    // 4. Recovery slider inside Settings
    const hasNights = activeCodes.has('night') || activeCodes.has('duty24');
    const recBox = $(who === 'me' ? 'meSetupRecBox' : 'partnerSetupRecBox');
    recBox.style.display = hasNights ? '' : 'none';
    if (hasNights) {
      const recOpts = [0, 6, 8, 10];
      const val = Number(person.recoveryHours ?? 8);
      const rIdx = Math.max(0, recOpts.indexOf(val));
      const thumb = $(who === 'me' ? 'setupMeRecThumb' : 'setupPartnerRecThumb');
      const seg = $(who === 'me' ? 'setupMeRecSeg' : 'setupPartnerRecSeg');
      const valEl = $(who === 'me' ? 'setupMeRecVal' : 'setupPartnerRecVal');
      thumb.style.transform = `translateX(${rIdx * 100}%)`;
      valEl.textContent = `${val} ${t.hUnit}`;
      seg.querySelectorAll('button').forEach((b) => {
        const rv = Number(b.dataset.rec);
        b.textContent = `${rv} ${t.hUnit}`;
        b.classList.toggle('active', rv === val);
      });
      if (who === 'me') {
        const endH = person.preset === 'duty_1_3' ? hrs.dutyEnd : hrs.nightEnd;
        $('setupMeRecDesc').textContent = t.recoveryDesc(val, endH);
      }
    }

    // 5. Live 7-Day Preview Strip
    const p7 = [];
    for (let i = 0; i < 7; i++) {
      const dt = addDays(todayDate, i);
      const code = getShiftForDate(person, dt);
      p7.push(`
        <div class="p7-cell ${i === 0 ? 'is-today' : ''}">
          <span class="p7-wd">${t.weekdays[weekdayMon(dt)]}</span>
          <span class="p7-d tabular">${dt.getUTCDate()}</span>
          <span class="shift-pill shift-${code}">${t.shiftsPill[code]}</span>
        </div>
      `);
    }
    $(`${who}Preview7`).innerHTML = p7.join('');
  });
}

function openEditDaySheet() {
  const t = I18N[state.lang];
  const dt = parseDateISO(state.selectedISO);
  const ev = evaluateCoupleDay(state.me, state.partner, dt);
  $('editSheetTitle').textContent = formatReadableDate(state.selectedISO, state.lang);

  const choices = ['day', 'night', 'duty24', 'off'];
  $('shiftPicker').innerHTML = choices.map((code) => `
    <button type="button" class="pick-opt ${ev.me.shift === code ? 'selected' : ''}" data-pick="${code}">
      <strong>${escapeHtml(t.shiftsShort[code])}</strong>
      <span>${escapeHtml(formatShiftHoursLabel(state.me, code, state.lang))}</span>
    </button>
  `).join('');

  $('shiftPicker').querySelectorAll('[data-pick]').forEach((btn) => {
    btn.onclick = () => {
      state.me.overrides[state.selectedISO] = btn.dataset.pick;
      trackEvent('shift_override', { shift: btn.dataset.pick });
      closeAllSheets();
      onScheduleChanged();
      showToast(t.toastSwapped);
    };
  });

  openSheet('editSheet');
}

// =========================================================================
// Actions: Share URL, Copy Invite, Free .ics Export
// =========================================================================
async function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try { await navigator.clipboard.writeText(text); return; } catch {}
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  ta.remove();
}

async function sharePartnerLink() {
  const t = I18N[state.lang];
  saveState(true);
  const baseHref = location.href.split('#')[0];
  const url = `${baseHref}#s=${encodeStateToHash(state)}`;
  const next = computeCoupleRange(state.me, state.partner, todayDate, 45).find((d) => isMatchedCategory(d.category));
  const nextStr = next ? `${formatReadableDate(next.dateISO, state.lang)} (${formatWindowStr(next.bestWindow, state.lang)})` : '';
  const meName = state.me.name || t.defaultMe;
  const text = state.partnerPending
    ? t.sharePendingMsg(meName, url)
    : t.shareMsg(meName, nextStr, url);

  trackEvent('share_link_clicked', { preset: state.me.preset, lang: state.lang });

  if (navigator.share && location.protocol === 'https:') {
    try {
      await navigator.share({ title: 'BothOff', text, url });
      trackEvent('share_link_completed', { method: 'web_share' });
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }
  await copyText(url);
  trackEvent('share_link_completed', { method: 'clipboard' });
  showToast(t.toastLinkCopied);
}

async function copyInviteForDate(iso) {
  const t = I18N[state.lang];
  const ev = evaluateCoupleDay(state.me, state.partner, parseDateISO(iso));
  const msg = t.inviteMsg(formatReadableDate(iso, state.lang), formatWindowStr(ev.bestWindow, state.lang), ev.category === 'after_recovery');
  trackEvent('invite_copied', { category: ev.category });
  if (navigator.share && location.protocol === 'https:') {
    try { await navigator.share({ text: msg }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
  }
  await copyText(msg);
  showToast(t.toastInviteCopied);
}

function downloadICS(mode) {
  const ics = generateICS({
    me: state.me,
    partner: state.partner,
    fromDate: todayDate,
    numDays: 90,
    mode,
    lang: state.lang,
    includeEvenings: state.includeEvenings
  });
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = mode === 'shared' ? 'bothoff-shared-windows.ics' : 'bothoff-my-shifts.ics';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  trackEvent('ics_exported', { mode, lang: state.lang });
  showToast(I18N[state.lang].toastIcs);
}

let scheduleTracked = false;
function onScheduleChanged() {
  saveState(true);
  if (!scheduleTracked) {
    scheduleTracked = true;
    trackEvent('schedule_configured', { mePreset: state.me.preset, partnerPreset: state.partner.preset, recovery: state.me.recoveryHours });
  }
  renderAll();
}

function renderAll() {
  renderStaticCopy();
  renderCalendar();
  renderDayDetail();
  renderCoupleTab();
  renderSetupSheetInputs();
  renderStatsDebug();
}

// =========================================================================
// Wire All Controls
// =========================================================================
document.querySelectorAll('.tab-btn').forEach((b) => {
  b.onclick = () => setActiveTab(b.dataset.tab);
});

$('togglePartnerOverlay').onclick = () => {
  state.showPartnerOverlay = !state.showPartnerOverlay;
  saveState(false);
  renderStaticCopy();
  renderCalendar();
};

$('btnOpenSetupTop').onclick = () => openSettings('me');
$('btnQuickSetup').onclick = () => openSettings('me');
$('btnCoupleSetup').onclick = () => openSettings('partner');
$('btnArrivalConfigure').onclick = () => openSettings('partner');

$('setupTabSeg').querySelectorAll('button').forEach((b) => {
  b.onclick = () => setSetupTab(b.dataset.setupTab);
});

$('btnSettingsGoCal').onclick = () => setActiveTab('calendar');
$('btnSettingsNextPartner').onclick = () => {
  setSetupTab('partner');
  $('appBody').scrollTo({ top: 0, behavior: 'smooth' });
};
$('btnSettingsShare').onclick = sharePartnerLink;
$('btnSettingsShowShared').onclick = () => setActiveTab('couple');

$('btnSendSelfFillLink').onclick = () => {
  state.partnerPending = true;
  sharePartnerLink();
};

$('setupMeRecSeg').querySelectorAll('button').forEach((b) => {
  b.onclick = () => {
    state.me.recoveryHours = Number(b.dataset.rec);
    onScheduleChanged();
  };
});

$('setupPartnerRecSeg').querySelectorAll('button').forEach((b) => {
  b.onclick = () => {
    state.partner.recoveryHours = Number(b.dataset.rec);
    state.partnerPending = false;
    onScheduleChanged();
  };
});

$('onb3RecSeg').querySelectorAll('button').forEach((b) => {
  b.onclick = () => {
    state.me.recoveryHours = Number(b.dataset.rec);
    onScheduleChanged();
    renderOnboarding();
  };
});

function setLanguage(next) {
  if (next !== 'ru' && next !== 'en') return;
  const prev = state.lang;
  if (prev === next) return;
  if (state.me.name === I18N[prev].defaultMe) state.me.name = I18N[next].defaultMe;
  if (state.partner.name === I18N[prev].defaultPartner) state.partner.name = I18N[next].defaultPartner;
  state.lang = next;
  saveState(false);
  renderAll();
  if ($('onbOverlay').classList.contains('open')) renderOnboarding();
  LiquidGlassEngine.rebuildAll();
}

function setTheme(next) {
  if (next !== 'dark' && next !== 'light') return;
  if (state.theme === next) return;
  state.theme = next;
  saveState(false);
  renderAll();
  LiquidGlassEngine.rebuildAll();
}

$('themeSeg').querySelectorAll('button').forEach((b) => {
  b.onclick = () => setTheme(b.dataset.themeVal);
});

$('langSeg').querySelectorAll('button').forEach((b) => {
  b.onclick = () => setLanguage(b.dataset.langVal);
});

$('onbLangBtn').onclick = () => setLanguage(state.lang === 'en' ? 'ru' : 'en');

$('btnCoupleShareTop').onclick = sharePartnerLink;
$('btnShareLinkMain').onclick = sharePartnerLink;

$('btnDownloadSharedICS').onclick = () => downloadICS('shared');
$('btnDownloadShiftsICS').onclick = () => downloadICS('shifts');

$('btnOpenProSheet').onclick = () => {
  trackEvent('pro_cta_clicked', { lang: state.lang });
  openSheet('proSheet');
};

$('partnerArrivalClose').onclick = () => {
  state.openedFromPartner = false;
  $('partnerArrival').classList.remove('show');
};

$('prevMonthBtn').onclick = () => {
  if (state.viewMonth === 0) { state.viewMonth = 11; state.viewYear -= 1; }
  else state.viewMonth -= 1;
  renderCalendar();
  if (!prefersReducedMotion()) {
    $('daysGrid').animate([{ opacity: 0.4, transform: 'translateX(-12px)' }, { opacity: 1, transform: 'translateX(0)' }], { duration: 190, easing: EASE_OUT });
  }
};

$('nextMonthBtn').onclick = () => {
  if (state.viewMonth === 11) { state.viewMonth = 0; state.viewYear += 1; }
  else state.viewMonth += 1;
  renderCalendar();
  if (!prefersReducedMotion()) {
    $('daysGrid').animate([{ opacity: 0.4, transform: 'translateX(12px)' }, { opacity: 1, transform: 'translateX(0)' }], { duration: 190, easing: EASE_OUT });
  }
};

$('btnReplayOnb').onclick = openOnboarding;
$('onb1Next').onclick = () => setOnbStep(2, 1);
$('onb2Next').onclick = () => setOnbStep(3, 1);
$('onb3Next').onclick = () => setOnbStep(4, 1);
$('onbBackBtn').onclick = () => setOnbStep(onbStep - 1, -1);
$('onbSkipBtn').onclick = closeOnboarding;
$('onb4Done').onclick = () => {
  trackEvent('onboarding_completed', { mePreset: state.me.preset, partnerMode: onbPartnerMode, partnerPreset: state.partner.preset });
  closeOnboarding();
  if (onbPartnerMode === 'send_link') {
    state.partnerPending = true;
    sharePartnerLink();
  }
};

$('recoverySeg').querySelectorAll('button').forEach((b) => {
  b.onclick = () => {
    state.me.recoveryHours = Number(b.dataset.rec);
    onScheduleChanged();
  };
});

function setIncludeEvenings(val) {
  state.includeEvenings = Boolean(val);
  $('chkEvenings').checked = state.includeEvenings;
  $('chkEveningsSettings').checked = state.includeEvenings;
  saveState(false);
  renderCalendar();
  renderDayDetail();
  renderCoupleTab();
}

$('chkEvenings').onchange = (e) => setIncludeEvenings(e.target.checked);
$('chkEveningsSettings').onchange = (e) => setIncludeEvenings(e.target.checked);

$('btnResetOverride').onclick = () => {
  delete state.me.overrides[state.selectedISO];
  closeAllSheets();
  onScheduleChanged();
};

$('sheetScrim').onclick = closeAllSheets;
document.querySelectorAll('[data-close-sheet]').forEach((b) => { b.onclick = closeAllSheets; });

$('meName').oninput = (e) => { state.me.name = e.target.value; onScheduleChanged(); };
$('partnerName').oninput = (e) => { state.partner.name = e.target.value; state.partnerPending = false; onScheduleChanged(); LiquidGlassEngine.rebuildAll(); };
$('meStart').onchange = (e) => { if (e.target.value) { state.me.startDate = e.target.value; onScheduleChanged(); } };
$('partnerStart').onchange = (e) => { if (e.target.value) { state.partner.startDate = e.target.value; state.partnerPending = false; onScheduleChanged(); } };
$('mePreset').onchange = (e) => {
  state.me.preset = e.target.value;
  if (e.target.value === 'nurse_3x12_night') state.me.workDays = [0, 1, 2];
  else if (e.target.value === 'office_5_2') state.me.workDays = [0, 1, 2, 3, 4];
  onScheduleChanged();
};
$('partnerPreset').onchange = (e) => {
  state.partner.preset = e.target.value;
  state.partnerPending = false;
  if (e.target.value === 'nurse_3x12_night') state.partner.workDays = [0, 1, 2];
  else if (e.target.value === 'office_5_2') state.partner.workDays = [0, 1, 2, 3, 4];
  onScheduleChanged();
};

$('waitlistForm').onsubmit = (e) => {
  e.preventDefault();
  const email = $('waitlistEmail').value.trim();
  if (!email) return;
  const list = JSON.parse(localStorage.getItem(WAITLIST_KEY) || '[]');
  if (!list.includes(email)) list.push(email);
  localStorage.setItem(WAITLIST_KEY, JSON.stringify(list));
  trackEvent('waitlist_submitted', { lang: state.lang });
  $('waitlistDoneMsg').textContent = I18N[state.lang].waitlistDone;
  $('waitlistDoneMsg').style.display = 'block';
  $('waitlistEmail').value = '';
};

if (state.openedFromPartner) {
  trackEvent('partner_link_opened', { lang: state.lang, mePreset: state.me.preset });
} else {
  trackEvent('page_view', { lang: state.lang });
}

renderAll();
requestAnimationFrame(() => LiquidGlassEngine.rebuildAll());
window.addEventListener('resize', () => LiquidGlassEngine.rebuildAll());

// Auto-launch 30s visual onboarding on first visit (never blocks Partner opening a #s=... link!)
const seenOnb = (() => { try { return localStorage.getItem(ONB_DONE_KEY) === '1'; } catch { return false; } })();
if (!state.openedFromPartner && !seenOnb) {
  openOnboarding();
}

})();
