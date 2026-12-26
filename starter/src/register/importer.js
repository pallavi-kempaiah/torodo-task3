// Imports the desk register into the bookings table. Rules: docs/register-import-rules.md.
import { clock } from '../clock.js';
import { parseCsv } from '../csv.js';
import { weekdayOf } from '../ist.js';
import { priceFor } from '../tariff.js';
import { getPitch,makeSlotId, openHoursOf } from '../venues.js';
import {
  isCancelled,
  normalisePhone,
  parseDate,
  parsePaid,
  parsePitch,
  parseRecurrence,
  parseTimeRange,
} from './parse.js';

export const GO_LIVE = '2026-12-15';
export const OUTCOMES = [
  'IMPORTED',
  'DUPLICATE',
  'CONFLICT_ONLINE',
  'CONFLICT_REGISTER',
  'PAST',
  'CLOSED',
  'CANCELLED',
  'BAD_DATE',
  'BAD_TIME',
  'UNKNOWN_PITCH',
  'NEEDS_PHONE',
];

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

function expandDates(startDate, notes) {
  const rec = parseRecurrence(notes);
  if (rec === 'BAD') return { error: 'BAD_DATE', dates: [], isRepeating: true };
  if (!rec) return { error: null, dates: [startDate], isRepeating: false };

  const allowed = new Set(rec.days.map((d) => d.toLowerCase()));
  const dates = [];
  let cur = startDate;
  while (cur <= rec.until) {
    const wd = String(weekdayOf(cur) || '').toLowerCase();
    if (allowed.has(wd) || [...allowed].some((prefix) => wd.startsWith(prefix))) {
      dates.push(cur);
    }
    cur = addDays(cur, 1);
  }

  if (dates.length === 0) {
    return { error: 'BAD_DATE', dates: [], isRepeating: true };
  }
  return { error: null, dates, isRepeating: true };
}

function loadExistingBookings(db) {
  const rows = db
    .prepare(
      `SELECT slot_id, ref, phone, source, register_row, status
       FROM bookings
       WHERE status = 'booked'`
    )
    .all();

  const bySlot = new Map();
  for (const r of rows) {
    bySlot.set(r.slot_id, r);
  }
  return bySlot;
}

function compareRowsForImport(a, b) {
  const aTime = String(a.entered_at || '');
  const bTime = String(b.entered_at || '');
  if (aTime !== bTime) return aTime < bTime ? -1 : 1;
  return Number(a.row_no) - Number(b.row_no);
}

function nowMs() {
  if (typeof clock?.nowMs === 'function') return clock.nowMs();
  if (typeof clock?.now === 'function') {
    const v = clock.now();
    return typeof v === 'number' ? v : Date.parse(v) || Date.now();
  }
  return Date.now();
}

function runInTransaction(db, fn) {
  if (typeof db.transaction === 'function') {
    return db.transaction(fn)();
  }
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore rollback errors if already aborted
    }
    throw err;
  }
}

export function importRegister(db, csvText) {
  const rows = parseCsv(csvText) || [];
  if (rows.length === 0) return [];

  const sortedRows = [...rows].sort(compareRowsForImport);
  const report = [];

  runInTransaction(db, () => {
    const occupied = loadExistingBookings(db);

    const insertBooking = db.prepare(
      `INSERT OR IGNORE INTO bookings (
         ref, slot_id, pitch_id, date, hour,
         customer_name, phone, source, register_row,
         amount_paise, paid_paise, status, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, 'register', ?, ?, ?, 'booked', ?)`
    );

    const createdAt = nowMs();

    for (const row of sortedRows) {
      const rowNo = Number(row.row_no);
      const notes = row.notes ?? '';

      // Rule 4.2: row-level checks in order (stop at first)
      if (isCancelled(notes)) {
        report.push({ rowNo, slotId: '', outcome: 'CANCELLED', bookingRef: '', note: 'cancelled in notes' });
        continue;
      }

      const startDate = parseDate(row.date);
      if (!startDate) {
        report.push({ rowNo, slotId: '', outcome: 'BAD_DATE', bookingRef: '', note: 'unreadable date' });
        continue;
      }

      const recurrence = expandDates(startDate, notes);
      if (recurrence.error) {
        report.push({ rowNo, slotId: '', outcome: 'BAD_DATE', bookingRef: '', note: 'invalid recurrence' });
        continue;
      }

      const hours = parseTimeRange(row.time);
      if (!hours || hours.length === 0) {
        report.push({ rowNo, slotId: '', outcome: 'BAD_TIME', bookingRef: '', note: 'unreadable time range' });
        continue;
      }

      const pitchId = parsePitch(row.venue, row.court);
      if (!pitchId) {
        report.push({ rowNo, slotId: '', outcome: 'UNKNOWN_PITCH', bookingRef: '', note: 'unknown venue/court' });
        continue;
      }
       const pitch = getPitch(pitchId);
       const venueId = pitch?.venue ?? pitchId.split('-')[0];
      const phone = normalisePhone(row.phone);
      if (!phone) {
        report.push({ rowNo, slotId: '', outcome: 'NEEDS_PHONE', bookingRef: '', note: 'missing or invalid phone' });
        continue;
      }

      const customerName = String(row.customer ?? '').trim() || '(no name)';
      const paidInfo = recurrence.isRepeating ? { kind: 'none', paise: 0 } : parsePaid(row.paid);

      // Rule 4.3: evaluate slots by date, then hour
      const rowEntries = [];
      const toInsert = [];

      for (const date of recurrence.dates) {
        const openHours = new Set(openHoursOf(venueId, date) || []);
        for (const hour of hours) {
          const slotId = makeSlotId(pitchId, date, hour);
          const ref = refFor(rowNo, slotId);

          if (date < GO_LIVE) {
            rowEntries.push({ rowNo, slotId, outcome: 'PAST', bookingRef: '', note: 'before go-live' });
            continue;
          }

          if (!openHours.has(hour)) {
            rowEntries.push({ rowNo, slotId, outcome: 'CLOSED', bookingRef: '', note: 'venue closed' });
            continue;
          }

          const existing = occupied.get(slotId);
          if (existing) {
            if (existing.source === 'register' && Number(existing.register_row) === rowNo) {
              rowEntries.push({
                rowNo,
                slotId,
                outcome: 'IMPORTED',
                bookingRef: existing.ref,
                note: 'already imported by this row',
              });
            } else if (existing.phone === phone) {
              rowEntries.push({
                rowNo,
                slotId,
                outcome: 'DUPLICATE',
                bookingRef: existing.ref,
                note: 'same phone already booked',
              });
            } else if (existing.source !== 'register') {
              rowEntries.push({
                rowNo,
                slotId,
                outcome: 'CONFLICT_ONLINE',
                bookingRef: existing.ref,
                note: 'website booking wins',
              });
            } else {
              rowEntries.push({
                rowNo,
                slotId,
                outcome: 'CONFLICT_REGISTER',
                bookingRef: existing.ref,
                note: 'earlier register row holds slot',
              });
            }
            continue;
          }

          const amountPaise = priceFor(pitchId, date, hour);
          const entry = { rowNo, slotId, outcome: 'IMPORTED', bookingRef: ref, note: '' };
          rowEntries.push(entry);
          toInsert.push({
            entry,
            params: {
              ref,
              slot_id: slotId,
              pitch_id: pitchId,
              date,
              hour,
              customer_name: customerName,
              phone,
              register_row: rowNo,
              amount_paise: amountPaise,
              paid_paise: 0,
              created_at: createdAt,
            },
          });
        }
      }

      // Rule 4.4: allocate paid_paise across newly imported slots of non-repeating rows
      let remainingAdvance = paidInfo.kind === 'advance' ? paidInfo.paise : 0;
      for (const item of toInsert) {
        if (recurrence.isRepeating || paidInfo.kind === 'none') {
          item.params.paid_paise = 0;
        } else if (paidInfo.kind === 'full') {
          item.params.paid_paise = item.params.amount_paise;
        } else if (paidInfo.kind === 'advance') {
          const alloc = Math.min(item.params.amount_paise, Math.max(0, remainingAdvance));
          item.params.paid_paise = alloc;
          remainingAdvance -= alloc;
        }

        const p = item.params;
        insertBooking.run(
          p.ref,
          p.slot_id,
          p.pitch_id,
          p.date,
          p.hour,
          p.customer_name,
          p.phone,
          p.register_row,
          p.amount_paise,
          p.paid_paise,
          p.created_at
        );
        occupied.set(p.slot_id, {
          slot_id: p.slot_id,
          ref: p.ref,
          phone: p.phone,
          source: 'register',
          register_row: rowNo,
          status: 'booked',
        });
      }

      report.push(...rowEntries);
    }
  });

  // Rule 6: sort report by row number (preserving slot evaluation order within a row)
  report.sort((a, b) => a.rowNo - b.rowNo);
  return report;
}