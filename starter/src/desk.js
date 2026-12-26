// The front-desk day sheet, check-in and desk payments. Rules: docs/desk-rules.md.
import { ApiError } from './http.js';
import { istMs, istParts, isValidDate, weekdayOf } from './ist.js';
import { getVenue, openHoursOf } from './venues.js';

const notWritten = (what) => new ApiError(501, 'NOT_WRITTEN', `Not written yet: ${what}`);

/** Rule D2: what the desk may see about one booking (a row of the bookings table). */
export function bookingView(row) {
  throw notWritten('bookingView (rule D2)');
}

/** Rules D1 and D3: GET /api/desk/day?venue=VN&date=2026-12-19 */
export function daySheet(db, venueId, date) {
  throw notWritten('daySheet (rules D1 and D3)');
}

/** Rule D4: POST /api/desk/bookings/:id/checkin  { "status": "arrived" | "no_show" | null } */
export function setCheckin(db, id, body, now) {
  throw notWritten('setCheckin (rule D4)');
}

/** Rule D5: POST /api/desk/bookings/:id/payments  { "amountPaise": 50000, "method": "cash" | "upi" } */
export function addPayment(db, id, body, now) {
  throw notWritten('addPayment (rule D5)');
}
