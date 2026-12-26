// Reading the messy cells of the desk register. Rules: docs/register-import-rules.md, section 3.
// Every function returns null (or false) when the text cannot be read. None of them throw.
// The examples in test/parse.test.js show exactly what each function must return.
export { normalisePhone } from '../phone.js';
const MONTHS = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};
const DAY_CANONICAL = [
  { code: 'Sun', prefix: 'sun' },
  { code: 'Mon', prefix: 'mon' },
  { code: 'Tue', prefix: 'tue' },
  { code: 'Wed', prefix: 'wed' },
  { code: 'Thu', prefix: 'thu' },
  { code: 'Fri', prefix: 'fri' },
  { code: 'Sat', prefix: 'sat' },
];
function pad2(n) {
  return String(n).padStart(2, '0');
}

function isValidCalendarDate(year, month, day) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false;
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

function resolveMissingYear(month) {
  if (month === 12) return 2026;
  if (month === 1) return 2027;
  return null;
}

function normalizeYear(rawYear) {
  if (rawYear == null) return null;
  const str = String(rawYear).trim();
  if (!/^\d{2}$|^\d{4}$/.test(str)) return null;
  if (str.length === 2) return 2000 + Number(str);
  return Number(str);
}

function cleanToken(val) {
  return String(val ?? '')
    .toLowerCase()
    .replace(/[\s._-]+/g, '');
}
export function parseDate(text) {
  try {
    if (text == null) return null;
    const s = String(text).trim().replace(/\s+/g, ' ');
    if (!s) return null;

    let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (m) {
      const year = Number(m[1]);
      const month = Number(m[2]);
      const day = Number(m[3]);
      return isValidCalendarDate(year, month, day) ? `${year}-${pad2(month)}-${pad2(day)}` : null;
    }

    m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2}|\d{4})$/);
    if (m) {
      const day = Number(m[1]);
      const month = Number(m[2]);
      const year = normalizeYear(m[3]);
      if (year == null) return null;
      return isValidCalendarDate(year, month, day) ? `${year}-${pad2(month)}-${pad2(day)}` : null;
    }

    m = s.match(/^(\d{1,2})[\s-]+([A-Za-z]+)(?:[\s,-]+(\d{2}|\d{4}))?$/);
    if (m) {
      const day = Number(m[1]);
      const month = MONTHS[m[2].toLowerCase()];
      if (!month) return null;
      const year = m[3] ? normalizeYear(m[3]) : resolveMissingYear(month);
      if (year == null) return null;
      return isValidCalendarDate(year, month, day) ? `${year}-${pad2(month)}-${pad2(day)}` : null;
    }

    m = s.match(/^([A-Za-z]+)[\s-]+(\d{1,2})(?:[\s,/-]+(\d{2}|\d{4}))?$/);
    if (m) {
      const month = MONTHS[m[1].toLowerCase()];
      const day = Number(m[2]);
      if (!month) return null;
      const year = m[3] ? normalizeYear(m[3]) : resolveMissingYear(month);
      if (year == null) return null;
      return isValidCalendarDate(year, month, day) ? `${year}-${pad2(month)}-${pad2(day)}` : null;
    }

    return null;
  } catch {
    return null;
  }
}

function parseClockSide(sideRaw, isEnd) {
  let s = String(sideRaw ?? '').trim().toLowerCase();
  if (!s) return null;

  s = s.replace(/\bnoon\b/g, 'pm').replace(/\s+/g, '');
  const m = s.match(/^(\d{1,2})(?::(\d{2}))?(am|pm)?$/);
  if (!m) return null;

  const hour = Number(m[1]);
  const minutes = m[2] != null ? Number(m[2]) : 0;
  const meridiem = m[3] || null;

  if (minutes !== 0) return null;

  if (meridiem) {
    if (hour < 1 || hour > 12) return null;
    if (meridiem === 'am') return hour === 12 ? (isEnd ? 24 : 0) : hour;
    return hour === 12 ? 12 : hour + 12;
  }

  if (hour < 0 || hour > 24) return null;
  return { hour24: hour, meridiem: null };
}
/**
 * Rule 3.2. Returns the start hours of the one-hour slots, or null.
 * '6-7 pm' -> [18], '7 to 9 PM' -> [19, 20], '11pm-12am' -> [23], '18:00-20:00' -> [18, 19],
 * '7-8' -> [7] (no am/pm means the 24-hour clock), '6 pm' -> [18] (one hour).
 */
export function parseTimeRange(text) {
  try {
    if (text == null) return null;
    let s = String(text).trim().toLowerCase();
    if (!s) return null;

    s = s.replace(/\bnoon\b/g, 'pm');
    // Normalize separators: to, -, –, —
    const parts = s.split(/\s*(?:\bto\b|[-–—])\s*/i);
    if (parts.length > 2) return null;

    let startHour;
    let endHour;

    if (parts.length === 1) {
      const single = parseClockSide(parts[0], false);
      if (single == null) return null;
      if (typeof single === 'number') {
        startHour = single;
      } else {
        startHour = single.hour24;
      }
      endHour = startHour + 1;
    } else {
      const leftRaw = parts[0].trim();
      const rightRaw = parts[1].trim();
      if (!leftRaw || !rightRaw) return null;

      const leftMerMatch = leftRaw.match(/(am|pm)$/i);
      const rightMerMatch = rightRaw.match(/(am|pm)$/i);
      const leftMer = leftMerMatch ? leftMerMatch[1].toLowerCase() : null;
      const rightMer = rightMerMatch ? rightMerMatch[1].toLowerCase() : null;

      if (!leftMer && !rightMer) {
        const l = parseClockSide(leftRaw, false);
        const r = parseClockSide(rightRaw, true);
        if (l == null || r == null || typeof l !== 'object' || typeof r !== 'object') return null;
        startHour = l.hour24;
        endHour = r.hour24;
      } else if (leftMer && rightMer) {
        const l = parseClockSide(leftRaw, false);
        const r = parseClockSide(rightRaw, true);
        if (typeof l !== 'number' || typeof r !== 'number') return null;
        startHour = l;
        endHour = r;
      } else if (!leftMer && rightMer) {
        const r = parseClockSide(rightRaw, true);
        if (typeof r !== 'number') return null;
        const leftNumMatch = leftRaw.match(/^(\d{1,2})(?::(\d{2}))?$/);
        if (!leftNumMatch) return null;
        const lHour = Number(leftNumMatch[1]);
        const lMin = leftNumMatch[2] ? Number(leftNumMatch[2]) : 0;
        if (lMin !== 0 || lHour < 1 || lHour > 12) return null;

        const sameMer = rightMer === 'am' ? (lHour === 12 ? 0 : lHour) : (lHour === 12 ? 12 : lHour + 12);
        const otherMer = rightMer === 'am' ? (lHour === 12 ? 12 : lHour + 12) : (lHour === 12 ? 0 : lHour);

        if (sameMer < r) {
          startHour = sameMer;
        } else {
          startHour = otherMer;
        }
        endHour = r;
      } else {
        // leftMer && !rightMer
        const l = parseClockSide(leftRaw, false);
        if (typeof l !== 'number') return null;
        const rightNumMatch = rightRaw.match(/^(\d{1,2})(?::(\d{2}))?$/);
        if (!rightNumMatch) return null;
        const rHour = Number(rightNumMatch[1]);
        const rMin = rightNumMatch[2] ? Number(rightNumMatch[2]) : 0;
        if (rMin !== 0 || rHour < 1 || rHour > 12) return null;

        if (leftMer === 'am') {
          endHour = rHour === 12 ? 24 : rHour;
        } else {
          endHour = rHour === 12 ? 12 : rHour + 12;
        }
        startHour = l;
      }
    }

    if (
      !Number.isInteger(startHour) ||
      !Number.isInteger(endHour) ||
      startHour < 0 ||
      endHour > 24 ||
      startHour >= endHour ||
      endHour - startHour > 3
    ) {
      return null;
    }

    const hours = [];
    for (let h = startHour; h < endHour; h++) {
      hours.push(h);
    }
    return hours;
  } catch {
    return null;
  }
}

/** Rule 3.3. ('Vijay Nagar', 'box-1') -> 'VN-C1'. Null for an unknown venue or court. */
export function parsePitch(venueText, courtText) {
  try {
    const venue = cleanToken(venueText);
    const court = cleanToken(courtText);

    if (venue === 'vn' || venue === 'vijaynagar') {
      if (['box1', 'b1', 'c1', 'cricket1', 'cricketbox1'].includes(court)) return 'VN-C1';
      if (['box2', 'b2', 'c2', 'cricket2', 'cricketbox2'].includes(court)) return 'VN-C2';
      return null;
    }

    if (venue === 'rau') {
      if (['cricket', 'box', 'c1', 'cricketbox', 'boxcricket'].includes(court)) return 'RAU-C1';
      if (['football', 'fb', 'futsal', '5s', '5aside', 'f1'].includes(court)) return 'RAU-F1';
      return null;
    }

    if (venue === 'pl' || venue === 'palasia') {
      if (['', 'rooftop', 'terrace', 'football', 'f1', 'fb'].includes(court)) return 'PL-F1';
      return null;
    }

    return null;
  } catch {
    return null;
  }
}

/** Rule 3.5. True for 'cancelled', 'CXL', 'shifted to 24 Dec'. False for 'shifted from 19th'. */
export function isCancelled(notes) {
  try {
    if (!notes) return false;
    const s = String(notes).toLowerCase();
    if (/\bcancel\w*\b/.test(s)) return true;
    if (/\bcxl\b/.test(s)) return true;
    if (/\bshifted\s+to\b/.test(s)) return true;
    return false;
  } catch {
    return false;
  }
}

function matchWeekday(token) {
  const t = token.toLowerCase();
  if (t.length < 3) return null;
  for (const d of DAY_CANONICAL) {
    if (d.prefix.startsWith(t) || d.code.toLowerCase().startsWith(t)) {
      return d.code;
    }
  }
  const aliases = {
    tues: 'Tue',
    tuesday: 'Tue',
    thur: 'Thu',
    thurs: 'Thu',
    thursday: 'Thu',
    weds: 'Wed',
    wednesday: 'Wed',
    monday: 'Mon',
    friday: 'Fri',
    saturday: 'Sat',
    sunday: 'Sun',
  };
  return aliases[t] || null;
}

/**
 * Rule 3.6. 'every Tue & Thu till 28 Jan' -> { days: ['Tue', 'Thu'], until: '2027-01-28' }.
 * null when the note has no every/weekly phrase; the text 'BAD' when it has one that cannot be read.
 */
export function parseRecurrence(notes) {
  try {
    if (!notes) return null;
    const s = String(notes).trim();
    if (!/\b(every|weekly)\b/i.test(s)) return null;

    const match = s.match(/\b(?:every|weekly)\b\s+(.+?)\s+\btill\b\s+(.+)$/i);
    if (!match) return 'BAD';

    const daysPart = match[1].trim();
    const untilRaw = match[2].trim().replace(/[.,;]+$/, '');
    if (!daysPart || !untilRaw) return 'BAD';

    const until = parseDate(untilRaw);
    if (!until) return 'BAD';

    const tokens = daysPart
      .replace(/\band\b/gi, ',')
      .split(/[\s,&/]+/)
      .map((t) => t.trim())
      .filter(Boolean);

    if (tokens.length === 0) return 'BAD';

    const days = [];
    for (const tok of tokens) {
      const day = matchWeekday(tok);
      if (!day) return 'BAD';
      if (!days.includes(day)) days.push(day);
    }

    return { days, until };
  } catch {
    return 'BAD';
  }
}

/**
 * Rule 3.7. Returns { kind: 'full' | 'advance' | 'none', paise }.
 * 'Y', 'paid', 'PAID (UPI)' -> full; 'adv 500', '₹300 adv' -> advance (50000 / 30000 paise); anything else -> none.
 */
export function parsePaid(text) {
  try {
    if (text == null) return { kind: 'none', paise: 0 };
    const s = String(text).trim().toLowerCase();
    if (!s || ['n', 'no', 'pending', 'not paid', 'unpaid', '-'].includes(s)) {
      return { kind: 'none', paise: 0 };
    }

    // Advance check (rule 3.7)
    if (/\b(adv|advance)\b/.test(s)) {
      const numMatch = s.match(/(?:rs\.?|inr|₹)?\s*(\d[\d,]*(?:\.\d+)?)/i);
      if (numMatch) {
        const rupees = Number(numMatch[1].replace(/,/g, ''));
        if (Number.isFinite(rupees) && rupees >= 0) {
          return { kind: 'advance', paise: Math.round(rupees * 100) };
        }
      }
      return { kind: 'none', paise: 0 };
    }

    if (/^(y|yes|paid|full|done)\b/.test(s)) {
      return { kind: 'full', paise: 0 };
    }

    return { kind: 'none', paise: 0 };
  } catch {
    return { kind: 'none', paise: 0 };
  }
}