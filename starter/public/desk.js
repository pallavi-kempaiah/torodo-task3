// Front-desk day sheet. Talks to the API in docs/desk-rules.md (section D6).
import { formatHour, formatRupees } from './format.js';

const $ = (id) => document.getElementById(id);
const els = {
  pick: $('pick'),
  venue: $('venue'),
  date: $('date'),
  print: $('print'),
  title: $('title'),
  status: $('status'),
  totals: $('totals'),
  thead: document.querySelector('#sheet thead'),
  tbody: document.querySelector('#sheet tbody'),
  payDialog: $('pay-dialog'),
  payForm: $('pay-form'),
  paySummary: $('pay-summary'),
  payAmount: $('pay-amount'),
  payError: $('pay-error'),
  payCancel: $('pay-cancel'),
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

function renderTotals(t) {
  els.totals.replaceChildren();
  if (!t) return;
  const items = [
    ['Bookings', String(t.bookings ?? 0)],
    ['Arrived', String(t.arrived ?? 0)],
    ['No-show', String(t.noShow ?? 0)],
    ['Value', formatRupees(t.amountPaise ?? 0)],
    ['Paid', formatRupees(t.paidPaise ?? 0)],
    ['Still due', formatRupees(t.duePaise ?? 0)],
  ];
  for (const [label, val] of items) {
    els.totals.append(el('div', {}, el('span', { class: 'small' }, label), el('strong', {}, val)));
  }
}

function bookingCell(b) {
  const source = b.source || 'desk';
  const badge = el('span', { class: `badge ${source}` }, source);
  const phone = b.phoneLast4 ? `Phone ending ${b.phoneLast4}` : 'No phone';
  const money = el(
    'div',
    { class: 'money' },
    `${formatRupees(b.amountPaise)} / ${formatRupees(b.paidPaise)} · `,
    el('span', { class: 'due' }, `${formatRupees(b.duePaise)} due`)
  );

  const actions = el('div', { class: 'cell-actions' });
  if (b.checkin !== 'arrived') {
    actions.append(el('button', { type: 'button', onclick: () => checkin(b, 'arrived') }, 'Arrived'));
  }
  if (b.checkin !== 'no_show') {
    actions.append(el('button', { type: 'button', onclick: () => checkin(b, 'no_show') }, 'No-show'));
  }
  if (b.checkin) {
    actions.append(el('button', { type: 'button', onclick: () => checkin(b, null) }, 'Undo'));
  }
  if (b.duePaise > 0) {
    actions.append(el('button', { type: 'button', onclick: () => openPayment(b) }, 'Take payment'));
  }

  const checkinLine = b.checkin
    ? el('div', { class: `checkin ${b.checkin}` }, b.checkin === 'arrived' ? 'Arrived' : 'No-show')
    : null;

  return el(
    'div',
    { class: 'booking' },
    el('div', { class: 'who' }, b.name, ' ', badge),
    el('div', { class: 'small' }, phone, ' · ', b.ref),
    money,
    checkinLine,
    actions
  );
}

function renderSheet(day) {
  els.title.textContent = `${day.venue.name} - ${day.weekday} ${day.date}`;
  renderTotals(day.totals);

  els.thead.replaceChildren();
  els.tbody.replaceChildren();

  if (day.closed) {
    els.status.textContent = 'Closed on this day.';
    return;
  }

  els.status.textContent = `${day.rows.length} hourly slots.`;

  const headRow = el('tr', {}, el('th', { class: 'time' }, 'Time'));
  for (const p of day.pitches || []) {
    headRow.append(el('th', {}, p.name || p.id));
  }
  els.thead.append(headRow);

  const sortedRows = [...(day.rows || [])].sort((a, b) => String(a.start).localeCompare(String(b.start)));
  for (const r of sortedRows) {
    const tr = el('tr', {}, el('th', { class: 'time' }, `${formatHour(r.start)} – ${formatHour(r.end)}`));
    for (const cell of r.cells || []) {
      if (!cell) {
        tr.append(el('td', { class: 'free' }, 'free'));
      } else {
        tr.append(el('td', {}, bookingCell(cell)));
      }
    }
    els.tbody.append(tr);
  }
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

async function checkin(b, status) {
  try {
    await api('POST', `/api/desk/bookings/${b.id}/checkin`, { status });
    await loadDay();
  } catch (err) {
    els.status.textContent = err.message;
  }
}

function openPayment(b) {
  paying = b;
  els.payError.textContent = '';
  els.paySummary.textContent = `${b.name} (${b.ref}) — due ${formatRupees(b.duePaise)}`;
  els.payAmount.max = String(Math.max(1, Math.ceil(b.duePaise / 100)));
  els.payAmount.value = String(Math.max(1, Math.round(b.duePaise / 100)));
  els.payDialog.showModal();
}

els.payForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!paying) return;
  els.payError.textContent = '';

  const rupees = Number(els.payAmount.value);
  if (!Number.isFinite(rupees) || rupees <= 0) {
    els.payError.textContent = 'Enter a valid amount in rupees.';
    return;
  }

  const amountPaise = Math.round(rupees * 100);
  const method = els.payForm.querySelector('input[name="method"]:checked')?.value || 'cash';

  try {
    await api('POST', `/api/desk/bookings/${paying.id}/payments`, { amountPaise, method });
    paying = null;
    els.payDialog.close();
    await loadDay();
  } catch (err) {
    els.payError.textContent = err.message;
  }
});

els.payCancel.addEventListener('click', () => {
  paying = null;
  els.payDialog.close();
});
els.pick.addEventListener('submit', (event) => {
  event.preventDefault();
  loadDay();
});
els.print.addEventListener('click', () => window.print());

const { venues } = await api('GET', '/api/venues');
for (const v of venues) els.venue.append(el('option', { value: v.id }, v.name));
const params = new URLSearchParams(location.search);
els.venue.value = params.get('venue') || 'VN';
els.date.value =
  params.get('date') || new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
loadDay();