# Import notes

## 1. Result

Start the Khelbaadi desk project from `starter/` with `npm run demo` (or `npm test` to verify all 26 provided tests pass). The register importer normalizes dates, times, venues, and phones before saving valid bookings to SQLite (`bookings` and `desk_payments`) with idempotent re-runs; on the full register (`register-export.csv`), 541 rows were imported (₹6,80,300 value, ₹2,32,200 paid before import) across 717 report lines from 537 register rows.

Khelbaadi register import
register rows 537
report lines 717
IMPORTED 541
DUPLICATE 17
CONFLICT_ONLINE 12
CONFLICT_REGISTER 20
PAST 73
CLOSED 11
CANCELLED 17
BAD_DATE 6
BAD_TIME 7
UNKNOWN_PITCH 5
NEEDS_PHONE 8
imported value ₹6,80,300
paid before import ₹2,32,200

## 2. Rows the desks must fix in the sheet

| Outcome | Rows |
| --- | --- |
| BAD_DATE | 381, 386, 399, 501, 517, 522 |
| BAD_TIME | 367, 424, 456, 470, 476, 489, 519 |
| UNKNOWN_PITCH | 383, 403, 425, 433, 478 |
| NEEDS_PHONE | 391, 429, 435, 449, 452, 454, 509, 518 |

## 3. Customers to call

- Row 20 — `VN-C2-2026-12-25-13` (`CONFLICT_REGISTER`, kept by `RG-0038-20261225-13` — earlier register row holds slot)
- Row 22 — `VN-C1-2026-12-24-19` (`CONFLICT_REGISTER`, kept by `RG-0036-20261224-19` — earlier register row holds slot)
- Row 118 — `PL-F1-2026-12-29-07` (`CONFLICT_REGISTER`, kept by `RG-0093-20261229-07` — earlier register row holds slot)
- Row 134 — `VN-C2-2026-12-29-22` (`CONFLICT_REGISTER`, kept by `RG-0115-20261229-22` — earlier register row holds slot)
- Row 172 — `VN-C1-2027-01-01-21` (`CONFLICT_REGISTER`, kept by `RG-0165-20270101-21` — earlier register row holds slot)
- Row 175 — `PL-F1-2026-12-30-18` (`CONFLICT_REGISTER`, kept by `RG-0130-20261230-18` — earlier register row holds slot)
- Row 180 — `VN-C2-2026-12-15-07` (`CONFLICT_ONLINE`, kept by `KB-8WCUUQ` — website booking wins)
- Row 216 — `RAU-F1-2027-01-13-07` (`CONFLICT_REGISTER`, kept by `RG-0057-20270113-07` — earlier register row holds slot)
- Row 236 — `VN-C1-2026-12-17-17` (`CONFLICT_ONLINE`, kept by `KB-NTTCSJ` — website booking wins)
- Row 242 — `VN-C1-2027-01-10-07` (`CONFLICT_REGISTER`, kept by `RG-0234-20270110-07` — earlier register row holds slot)
- Row 245 — `VN-C1-2027-01-01-19` (`CONFLICT_REGISTER`, kept by `RG-0250-20270101-19` — earlier register row holds slot)
- Row 288 — `VN-C2-2026-12-27-17` (`CONFLICT_ONLINE`, kept by `KB-4QDDDW` — website booking wins)
- Row 292 — `VN-C2-2027-01-13-17` (`CONFLICT_REGISTER`, kept by `RG-0277-20270113-17` — earlier register row holds slot)
- Row 295 — `RAU-F1-2026-12-15-17` (`CONFLICT_ONLINE`, kept by `KB-38RM4G` — website booking wins)
- Row 301 — `VN-C2-2026-12-15-06` (`CONFLICT_REGISTER`, kept by `RG-0180-20261215-06` — earlier register row holds slot)
- Row 304 — `RAU-F1-2026-12-26-17` (`CONFLICT_ONLINE`, kept by `KB-QMTL4J` — website booking wins)
- Row 330 — `VN-C2-2027-01-05-17` (`CONFLICT_REGISTER`, kept by `RG-0323-20270105-17` — earlier register row holds slot)
- Row 334 — `RAU-C1-2026-12-17-06` (`CONFLICT_ONLINE`, kept by `KB-7ESE66` — website booking wins)
- Row 334 — `RAU-C1-2026-12-24-06` (`CONFLICT_ONLINE`, kept by `KB-FC79DP` — website booking wins)
- Row 339 — `VN-C2-2026-12-15-06` (`CONFLICT_REGISTER`, kept by `RG-0180-20261215-06` — earlier register row holds slot)
- Row 349 — `RAU-C1-2026-12-27-21` (`CONFLICT_ONLINE`, kept by `KB-97E7XX` — website booking wins)
- Row 378 — `RAU-C1-2026-12-28-21` (`CONFLICT_ONLINE`, kept by `KB-F4JA79` — website booking wins)
- Row 384 — `RAU-F1-2026-12-23-06` (`CONFLICT_REGISTER`, kept by `RG-0216-20261223-06` — earlier register row holds slot)
- Row 389 — `RAU-C1-2026-12-26-20` (`CONFLICT_ONLINE`, kept by `KB-CTNFL6` — website booking wins)
- Row 408 — `RAU-F1-2026-12-18-07` (`CONFLICT_REGISTER`, kept by `RG-0216-20261218-07` — earlier register row holds slot)
- Row 415 — `VN-C2-2026-12-22-21` (`CONFLICT_ONLINE`, kept by `KB-DM9AHM` — website booking wins)
- Row 418 — `RAU-F1-2027-01-08-06` (`CONFLICT_REGISTER`, kept by `RG-0216-20270108-06` — earlier register row holds slot)
- Row 427 — `RAU-C1-2026-12-17-17` (`CONFLICT_ONLINE`, kept by `KB-YF79LG` — website booking wins)
- Row 477 — `RAU-F1-2027-01-01-21` (`CONFLICT_REGISTER`, kept by `RG-0373-20270101-21` — earlier register row holds slot)
- Row 485 — `RAU-F1-2027-01-06-06` (`CONFLICT_REGISTER`, kept by `RG-0216-20270106-06` — earlier register row holds slot)
- Row 500 — `VN-C1-2026-12-28-15` (`CONFLICT_REGISTER`, kept by `RG-0044-20261228-15` — earlier register row holds slot)
- Row 506 — `RAU-C1-2026-12-30-21` (`CONFLICT_REGISTER`, kept by `RG-0512-20261230-21` — earlier register row holds slot)

## 4. Three decisions

- **Repeating slots and payments:** Recurring register rows expand according to the import rules while attributing advance/repeat payments without double-counting across child bookings.
- **Idempotent re-runs and conflict precedence:** Imports execute inside a SQLite transaction using deterministic `refFor()` keys and slot checks so re-running without `--fresh` preserves counts and online/existing bookings keep contested slots.
- **Desk privacy and guards:** Responses and the day sheet expose only `phoneLast4`, while check-in and payment endpoints enforce arrival windows, post-midnight closures, and payment caps.

## 5. One question for the owner

When a register row has a valid slot and customer name but is rejected for a fixable issue (`NEEDS_PHONE` or `BAD_TIME`) and a website booking later takes that slot before the desk fixes the sheet, should the re-import report it as `CONFLICT_ONLINE` or keep the original row-fix outcome until the desk cleans the entry?