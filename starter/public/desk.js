// Front-desk day sheet. Talks to the API in docs/desk-rules.md (section D6).
import { formatHour, formatRupees } from './format.js';

const $ = (id) => document.getElementById(id);
const els = {
  pick: $('pick'), venue: $('venue'), date: $('date'), print: $('print'), title: $('title'), status: $('status'),
  totals: $('totals'), thead: document.querySelector('#sheet thead'), tbody: document.querySelector('#sheet tbody'),
  payDialog: $('pay-dialog'), payForm: $('pay-form'), paySummary: $('pay-summary'), payAmount: $('pay-amount'),
  payError: $('pay-error'), payCancel: $('pay-cancel'),
};
let paying = null;

async function api(method, path, body) {
  const res = await fetch(path, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error(data?.error?.message || `Request failed (${res.status})`);
  return data;
}

const el = (tag, attrs = {}, ...children) => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v);
  }
  for (const c of children) if (c !== null && c !== undefined) node.append(c);
  return node;
};

// TODO (rule D7): show the six totals (bookings, arrived, no-show, value, paid, still due) in els.totals.
function renderTotals(t) {
}

// TODO (rule D7): one table cell for a booking: name, "Phone ending 1234", a source badge,
// amount / paid / due, the check-in state, and buttons: Arrived, No-show, Undo (when checked in)
// and Take payment (when something is due). The buttons call checkin(b, ...) and openPayment(b).
function bookingCell(b) {
  return el('div', { class: 'booking' }, b.name);
}

// TODO (rule D7): draw the page title, the totals, the header row (Time + one column per pitch)
// and one table row per hour. An empty cell says "free". A closed day shows a message instead.
function renderSheet(day) {
  els.title.textContent = `${day.venue.name} - ${day.weekday} ${day.date}`;
  els.status.textContent = 'TODO: draw the day sheet (public/desk.js).';
}

async function loadDay() {
  const params = new URLSearchParams({ venue: els.venue.value, date: els.date.value });
  history.replaceState(null, '', `?${params}`);
  els.status.textContent = 'Loading...';
  try {
    renderSheet(await api('GET', `/api/desk/day?${params}`));
  } catch (err) {
    els.status.textContent = err.message;
  }
}

// TODO (rule D4): POST the check-in, then reload the day. Show the server's error message if it refuses.
async function checkin(b, status) {
}

// TODO (rule D5): fill and open the payment dialog for this booking.
function openPayment(b) {
  paying = b;
}

// TODO (rule D5): send the payment (rupees typed by the desk -> paise), close the dialog and reload,
// or show the server's error message inside the dialog.
els.payForm.addEventListener('submit', async (event) => {
  event.preventDefault();
});
els.payCancel.addEventListener('click', () => els.payDialog.close());
els.pick.addEventListener('submit', (event) => { event.preventDefault(); loadDay(); });
els.print.addEventListener('click', () => window.print());

const { venues } = await api('GET', '/api/venues');
for (const v of venues) els.venue.append(el('option', { value: v.id }, v.name));
const params = new URLSearchParams(location.search);
els.venue.value = params.get('venue') || 'VN';
els.date.value = params.get('date') || new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
loadDay();
