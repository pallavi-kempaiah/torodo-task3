// The front-desk day sheet, check-in and desk payments. Rules: docs/desk-rules.md.
import { ApiError } from './http.js';
import { istMs, istParts, isValidDate, weekdayOf } from './ist.js';
import { getVenue, openHoursOf } from './venues.js';

function pad2(n) {
  return String(n).padStart(2, '0');
}

function nextDate(date) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/** Rule D2: what the desk may see about one booking (a row of the bookings table). */
export function bookingView(row) {
  const digits = String(row.phone || '').replace(/\D/g, '');
  return {
    id: row.id,
    ref: row.ref,
    slotId: row.slot_id,
    pitchId: row.pitch_id,
    name: row.customer_name,
    phoneLast4: digits.slice(-4),
    source: row.source,
    amountPaise: row.amount_paise,
    paidPaise: row.paid_paise,
    duePaise: row.amount_paise - row.paid_paise,
    checkin: row.checkin ?? null,
  };
}

/** Rules D1 and D3: GET /api/desk/day?venue=VN&date=2026-12-19 */
export function daySheet(db, venueId, date) {
  if (!venueId || !isValidDate(date)) {
    throw new ApiError(400, 'INVALID_INPUT', 'venue and YYYY-MM-DD date are required');
  }

  const venue = getVenue(venueId);
  if (!venue) {
    throw new ApiError(404, 'NO_SUCH_VENUE', `Unknown venue: ${venueId}`);
  }

  const weekday = weekdayOf(date);
const hours = openHoursOf(venue, date) || [];
  const pitches = venue.pitches || [];
  const pitchIds = new Set(pitches.map((p) => p.id));

  const bookings = db
    .prepare(
      `SELECT id, ref, slot_id, pitch_id, date, hour, customer_name, phone,
              amount_paise, paid_paise, source, checkin
       FROM bookings
       WHERE date = ? AND status = 'booked'`
    )
    .all(date)
    .filter((b) => pitchIds.has(b.pitch_id));

  const bySlot = new Map();
  let arrived = 0;
  let noShow = 0;
  let amountPaise = 0;
  let paidPaise = 0;

  for (const b of bookings) {
    bySlot.set(`${b.pitch_id}:${b.hour}`, b);
    if (b.checkin === 'arrived') arrived += 1;
    if (b.checkin === 'no_show') noShow += 1;
    amountPaise += b.amount_paise;
    paidPaise += b.paid_paise;
  }

  const closed = hours.length === 0;
  const rows = closed
    ? []
    : hours.map((hour) => ({
        start: `${pad2(hour)}:00`,
        end: `${pad2(hour + 1)}:00`,
        cells: pitches.map((pitch) => {
          const b = bySlot.get(`${pitch.id}:${hour}`);
          return b ? bookingView(b) : null;
        }),
      }));

  return {
    venue: { id: venue.id, name: venue.name },
    date,
    weekday,
    closed,
    pitches,
    rows,
    totals: {
      bookings: bookings.length,
      arrived,
      noShow,
      amountPaise,
      paidPaise,
      duePaise: amountPaise - paidPaise,
    },
  };
}

/** Rule D4: POST /api/desk/bookings/:id/checkin  { "status": "arrived" | "no_show" | null } */
export function setCheckin(db, id, body, now) {
  const bookingId = Number(id);
  const status = body?.status;

  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    throw new ApiError(400, 'INVALID_INPUT', 'Invalid booking id');
  }
  if (status !== 'arrived' && status !== 'no_show' && status !== null) {
    throw new ApiError(400, 'INVALID_INPUT', 'status must be arrived, no_show, or null');
  }

  const booking = db
    .prepare(`SELECT id, ref, date, hour, status, checkin FROM bookings WHERE id = ?`)
    .get(bookingId);

  if (!booking) {
    throw new ApiError(404, 'NO_SUCH_BOOKING', `Booking ${bookingId} not found`);
  }
  if (booking.status === 'cancelled') {
    throw new ApiError(409, 'CANCELLED', 'Booking is cancelled');
  }

  const nowTime = typeof now === 'number' ? now : Date.now();
  const midnightAfter = istMs(nextDate(booking.date), 0, 0);
  if (nowTime >= midnightAfter) {
    throw new ApiError(422, 'DAY_CLOSED', 'The booking day is already closed');
  }

  const slotStart = istMs(booking.date, booking.hour, 0);
  if (status === 'arrived' && nowTime < slotStart - 30 * 60 * 1000) {
    throw new ApiError(422, 'TOO_EARLY', 'Can mark arrived from 30 minutes before start');
  }
  if (status === 'no_show' && nowTime < slotStart + 15 * 60 * 1000) {
    throw new ApiError(422, 'TOO_EARLY', 'Can mark no_show from 15 minutes after start');
  }

  const checkinAt = status === null ? null : nowTime;
  db.prepare(`UPDATE bookings SET checkin = ?, checkin_at = ? WHERE id = ?`).run(
    status,
    checkinAt,
    bookingId
  );

  return {
    id: booking.id,
    ref: booking.ref,
    checkin: status,
    checkinAt,
  };
}

/** Rule D5: POST /api/desk/bookings/:id/payments  { "amountPaise": 50000, "method": "cash" | "upi" } */
export function addPayment(db, id, body, now) {
  const bookingId = Number(id);
  const amountPaise = body?.amountPaise;
  const method = body?.method;

  if (
    !Number.isInteger(bookingId) ||
    bookingId <= 0 ||
    !Number.isInteger(amountPaise) ||
    amountPaise <= 0 ||
    (method !== 'cash' && method !== 'upi')
  ) {
    throw new ApiError(
      400,
      'INVALID_INPUT',
      'Valid booking id, integer amountPaise > 0, and method (cash|upi) required'
    );
  }

  const booking = db
    .prepare(`SELECT id, ref, status, amount_paise, paid_paise FROM bookings WHERE id = ?`)
    .get(bookingId);

  if (!booking) {
    throw new ApiError(404, 'NO_SUCH_BOOKING', `Booking ${bookingId} not found`);
  }
  if (booking.status === 'cancelled') {
    throw new ApiError(409, 'CANCELLED', 'Booking is cancelled');
  }

  const duePaise = booking.amount_paise - booking.paid_paise;
  if (amountPaise > duePaise) {
    throw new ApiError(422, 'OVERPAY', 'Payment exceeds amount due');
  }

  const createdAt = typeof now === 'number' ? now : Date.now();
  const res = db
    .prepare(
      `INSERT INTO desk_payments (booking_id, amount_paise, method, created_at)
       VALUES (?, ?, ?, ?)`
    )
    .run(bookingId, amountPaise, method, createdAt);

  const newPaid = booking.paid_paise + amountPaise;
  db.prepare(`UPDATE bookings SET paid_paise = ? WHERE id = ?`).run(newPaid, bookingId);

  return {
    id: Number(res.lastInsertRowid),
    bookingId,
    ref: booking.ref,
    amountPaise,
    method,
    paidPaise: newPaid,
    duePaise: booking.amount_paise - newPaid,
  };
}