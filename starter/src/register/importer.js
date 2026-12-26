// Imports the desk register into the bookings table. Rules: docs/register-import-rules.md.
import { clock } from '../clock.js';
import { parseCsv } from '../csv.js';
import { weekdayOf } from '../ist.js';
import { priceFor } from '../tariff.js';
import { getPitch, makeSlotId, openHoursOf } from '../venues.js';
import { isCancelled, normalisePhone, parseDate, parsePaid, parsePitch, parseRecurrence, parseTimeRange } from './parse.js';

export const GO_LIVE = '2026-12-15';
export const OUTCOMES = ['IMPORTED', 'DUPLICATE', 'CONFLICT_ONLINE', 'CONFLICT_REGISTER', 'PAST', 'CLOSED',
  'CANCELLED', 'BAD_DATE', 'BAD_TIME', 'UNKNOWN_PITCH', 'NEEDS_PHONE'];

/** Booking reference for a slot imported from a register row: RG-0412-20261219-18 (rule 4.5). */
export function refFor(rowNo, slotId) {
  const m = /^(.+)-(\d{4})-(\d{2})-(\d{2})-(\d{2})$/.exec(slotId);
  return `RG-${String(rowNo).padStart(4, '0')}-${m[2]}${m[3]}${m[4]}-${m[5]}`;
}

/** '2026-12-31' plus 1 day -> '2027-01-01'. */
export function addDays(date, n) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/**
 * Imports the register CSV text and returns the report: one entry per line of
 * output/import-report.csv, sorted by row number (rule 6):
 *   { rowNo: 901, slotId: 'VN-C1-2026-12-19-18', outcome: 'IMPORTED', bookingRef: 'RG-0901-20261219-18', note: '' }
 * A row-level outcome (CANCELLED, BAD_DATE, ...) has slotId '' and bookingRef ''.
 *
 * Plan (sections 4 and 5 of the rules):
 *   1. parseCsv(csvText) gives one object per row, keyed by the column names.
 *   2. Start a transaction (all-or-nothing). Load every live booking already in the
 *      database (website bookings, and register bookings from an earlier run).
 *   3. Go through the rows in the order of rule 4.1 (not the file order!).
 *   4. Row checks (rule 4.2), then each slot of the row in date and hour order (rule 4.3).
 *   5. Insert IMPORTED slots with the tariff price and the money already paid (rule 4.4).
 *   6. Commit, then return the report sorted by row number.
 */
export function importRegister(db, csvText) {
  throw new Error('Not written yet: importRegister (docs/register-import-rules.md sections 4 and 5)');
}
