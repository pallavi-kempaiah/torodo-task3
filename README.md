# Task 3: Data Import and Front-Desk Day Sheet

> **For your certificate you only need the steps in START-HERE.md.** This file describes the full project. It is optional.

**Field:** Full Stack Development · **Level:** Applied · **Time:** about 19 hours
**Organisation:** Khelbaadi Turfs (fictional)

> Data notice: all data is synthetic and created for Torodo. Khelbaadi Turfs, its venues, customers, academies and phone numbers are made up.

---

## The situation

Khelbaadi Turfs (fictional) runs three turf venues in Indore. Since November, each venue's desk has written phone and walk-in bookings into a shared Google Sheet: the **desk register**. Three desks, three styles. Vijay Nagar writes `19/12/2026` and `6-7 pm`. Rau writes `19 Dec` and `7 to 9 PM`. Palasia writes `2026-12-19` and `18-19`. Academies write one row with a note like `every Tue & Thu till 28 Jan`. Some rows were cancelled, some were typed twice, and some clash with bookings that customers already made on the new website.

From **15 December 2026** every desk will use a new desk app instead of the sheet. Before that, you must:

1. **Import the register** into the desk database, following the owner's written rules, and produce a report that tells each desk which rows to fix and which customers to call.
2. **Build the front-desk day sheet**: one page per venue and day, showing every booking (website and register), who has arrived, and what money is still due. The desk prints it every morning, so it must never show a full phone number.

## What is in this kit

Copy everything inside `starter/` (including the hidden `.github` folder) into a new GitHub repository. The project uses **no npm packages**: only Node.js and its built-in SQLite.

| File or folder | What it is |
| --- | --- |
| `docs/register-import-rules.md` | The owner's import rules: how to read each kind of cell, the order of checks, money, re-runs. Your specification. |
| `docs/desk-rules.md` | Rules D1-D7 for the day sheet API, check-in, desk payments and the page. |
| `data/register-export.csv` | The full register export: 537 rows typed at the three venues' desks and by the owner, from 2 November until the sheet was closed on the morning of 15 December 2026. |
| `data/register-sample.csv` | 42 hand-made rows (901-942) that cover every rule. |
| `data/register-sample.expected.csv` | The correct report for the sample (59 lines). Use it to check yourself. |
| `data/online-bookings.json` | 244 bookings already made on the website for 15-28 December. |
| `data/venues.json`, `data/tariff.json` | Venues, opening hours and the winter 2026-27 price list. |
| `src/register/parse.js` | **To write:** six functions that read dates, times, courts, cancellations, repeats and payments. |
| `src/register/importer.js` | **To write:** `importRegister()`. Helpers `refFor()` and `addDays()` are ready. |
| `src/desk.js` | **To write:** the day sheet, check-in and desk payments. |
| `public/desk.html`, `public/desk.css` | The day-sheet page and its styles, including a print layout. Ready. |
| `public/desk.js` | **Partly written:** loading and the API helper work; drawing the sheet and the buttons are yours. |
| `src/` (other files) | Server, router, database, migrations runner, tariff, venues, CSV reader, phone rule, website-booking loader. All working. |
| `db/migrations/001_create_tables.sql` | `bookings` and `desk_payments` tables. Add a new numbered file if you need changes. |
| `tools/import-register.js` | Runs the import and writes `output/import-report.csv` and `output/import-summary.txt`. Do not change it. |
| `test/` | 25 provided tests (`parse`, `import-sample`, `import-rerun`, `desk`) and `my-import.test.js` for yours. |
| `.github/workflows/test.yml` | GitHub Actions: runs every test, imports the full register, and checks your committed output matches. |
| `IMPORT-NOTES.md` | Template for your notes to the desks and the owner. |

## What you need (all free)

- **Node.js 22 LTS, version 22.13 or newer** (`node --version`). You do not run `npm install`.
- Git and a free GitHub account, a code editor such as VS Code, and a web browser (for the page, screenshots and "Save as PDF").

| Command | What it does |
| --- | --- |
| `npm test` | Runs every test in `test/`. |
| `npm run import -- data/register-sample.csv --db=sample.db --fresh` | Imports the sample into its own database and writes `output/register-sample-report.csv`. |
| `npm run import -- data/register-export.csv --fresh` | Imports the full register into `khelbaadi-desk.db` and writes `output/import-report.csv` and `output/import-summary.txt`. |
| `npm run demo` | Starts the desk app at http://localhost:3000 with the clock at Saturday 19 Dec 2026, 6:20 pm IST. |

## Steps

1. **Set up.** Create a public GitHub repository, copy in `starter/`, and run `npm test`. Every provided test fails at the start.
2. **Read both rules files.** Then open `register-sample.csv` next to `register-sample.expected.csv` and explain to yourself why rows 908, 924, 925 and 928 end the way they do.
3. **Write the six readers** in `src/register/parse.js` until `test/parse.test.js` passes. Read the rules for each, not just the tests.
4. **Write `importRegister()`.** Follow sections 4 and 5 of the import rules exactly: the processing order, the row checks, the slot checks, money and re-runs. Make `import-sample.test.js` and `import-rerun.test.js` pass.
5. **Import the full register** with `--fresh`. Read your report. Spot-check ten lines by hand against the rules.
6. **Write the desk API** in `src/desk.js` until `test/desk.test.js` passes.
7. **Finish the page** in `public/desk.js` (rule D7). Run the full import, then `npm run demo`, and open http://localhost:3000/desk.html?venue=VN&date=2026-12-19. Mark one 6 pm booking as arrived and take one payment.
8. **Capture the page.** Save a screenshot as `docs/day-sheet-VN-2026-12-19.png`, then use the Print button and "Save as PDF" to save `docs/day-sheet-VN-2026-12-19.pdf`.
9. **Write your own tests.** Add at least **6** tests to `test/my-import.test.js` for rules the provided tests do not cover, each named after its rule.
10. **Write `IMPORT-NOTES.md`**, then commit everything, including `output/import-report.csv` and `output/import-summary.txt`.

## Deliverables

A public GitHub repository with:

- your finished code, with all provided tests passing and a green **tests** run on the latest commit;
- `output/import-report.csv` and `output/import-summary.txt` from the full register;
- `test/my-import.test.js` with at least 6 of your own tests;
- `docs/day-sheet-VN-2026-12-19.png` and `docs/day-sheet-VN-2026-12-19.pdf`;
- a completed `IMPORT-NOTES.md`.

## How to submit

Submit **one link**: your public GitHub repository, for example `https://github.com/your-name/khelbaadi-desk`. Open it in a private browser window first to check that it is public. Do not upload files anywhere; Torodo only accepts links.

## Acceptance criteria (what the reviewer checks)

1. The repository is public and the latest commit has a green **tests** workflow run (all tests pass, the full import runs, and the committed output matches it).
2. The provided tests, `tools/import-register.js`, everything in `data/` and `001_create_tables.sql` are unchanged from the kit.
3. `output/import-summary.txt` matches the reviewer's answer key exactly, and three report lines the reviewer picks have the right outcome.
4. No API response and no page shows a full phone number: the PNG and the PDF show only the last 4 digits, and the PDF is a readable printed day sheet with venue, weekday and date.
5. `test/my-import.test.js` has at least 6 real tests of rules the provided tests do not cover.
6. `IMPORT-NOTES.md` lists the rows each desk must fix and the customers to call, and explains three decisions.

## Check yourself before you submit

- Does the sample import print exactly these counts? `IMPORTED 30`, `DUPLICATE 3`, `CONFLICT_ONLINE 2`, `CONFLICT_REGISTER 2`, `PAST 4`, `CLOSED 4`, `CANCELLED 2`, `BAD_DATE 4`, `BAD_TIME 3`, `UNKNOWN_PITCH 3`, `NEEDS_PHONE 2`, `imported value ₹38,400`, `paid before import ₹13,200`.
- Run the full import twice without `--fresh`. Is the summary the same both times, and does the number of bookings in the database stay the same?
- Row 908 has a smaller row number than row 909, but 909 keeps the slot. Why?
- Why is `11-12 pm` one hour, but `11-12 am` cannot be read?
- Open your day sheet JSON in the browser (`/api/desk/day?venue=VN&date=2026-12-19`). Can you find any 10-digit number in it?
- Is your repository public, with a green tick on the latest commit?

## Rules for this task

- Do not change the provided tests, `tools/import-register.js`, the files in `data/` or `001_create_tables.sql`.
- Do not add npm packages. The CI workflow does not install any.
- Do not hard-code row numbers or answers. The reviewer reads your code, and the desks will import again after fixing their rows.
- Never put full phone numbers in `IMPORT-NOTES.md`, screenshots or the PDF.

> Data notice: all data is synthetic and created for Torodo. Khelbaadi Turfs (fictional), its desks, customers, academies and leagues are invented. The phone numbers were generated at random; do not call or message them.
