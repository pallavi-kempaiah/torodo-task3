# Start here: Task 3, Data Import and Front-Desk Day Sheet

This is all you need for your certificate. `README.md` describes the full project. It is optional, for those who want to do more.

## Steps

1. **Look at the old list.** Open starter/data/register-sample.csv. It has 42 bookings typed by hand. In how many ways are the dates and the places written?
2. **Read it with a program.** Use Node.js or Python. Read all rows and print them.
3. **Clean it.** Give each place one name (VN, RAU, PL and so on) and write each date like 2026-12-19. Put rows that you cannot read into a second list with a reason. Do not guess.
4. **Save it.** Save the clean rows in a SQLite table. When you run the program twice, there must be no double rows.
5. **Make the day sheet.** Build a small web page: choose a place and a date, and see the bookings of this day sorted by time.
6. **Explain it.** In 6 to 8 sentences: how do you start it, how many rows are clean, and how many could not be read?

## What you submit

- One public GitHub link with the code, the list of unread rows, a screenshot of the day sheet and a README

Write this title at the top of your work: **Task 3: Data Import and Front-Desk Day Sheet**

Paste one link that opens without signing in into Task 3 on your Torodo dashboard. More links go into the note for your reviewer.

## What your reviewer looks for

- Dates and places are written in one way.
- Running it twice gives no double rows.
- The day sheet shows the right bookings for one date.
