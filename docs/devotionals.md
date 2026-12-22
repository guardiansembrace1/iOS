# Daily devotionals

The app has two of the ministry's devotionals: **Emotional Intelligence** (84 days) and **Guarding Your Spirit in a Hostile World** (146 days). There are also two year-long studies: **Financial Stewardship** (194 days) and **Leadership** (177 days). All of them come from the ministry's public Drive folder and are turned into files in `public/devotionals/`.

## How it works for the reader

1. They pick a devotional on the Plans screen. Day 1 is the day they start, and it moves on one day each calendar day.
2. Each day has a lesson: opening prayer, today's reading, teaching, the verses, Fruit of the Spirit, questions and a closing prayer.
3. The first five verses of the day arrive as phone reminders at 9am, noon, 3pm, 6pm and 9pm, if they switch reminders on. In Emotional Intelligence these are The Law, The Prophets, The Gospel, The Church Age and End Times.
4. Under each verse they can ask up to 3 questions, or open the chapter. The limit is enforced by the server (see [ask.md](ask.md)).

Reminders are scheduled on the phone a week ahead, and again each time the app opens. Nothing is sent from a server.

## Year-long studies

The studies work the same way, one study a day, but they have no verse reminders. Each day lists the chapters to read first and then the ministry's study. The studies are put in Bible order (by book, then chapter). The few that cover a topic instead of a chapter range come at the end. Files shorter than 400 characters are skipped because a few in the folder are empty.

## Bible text

The lessons quote the NKJV, which is not public domain. The converter keeps the references and the ministry's own words (prayers, teaching, summaries and bridges) and leaves the NKJV verse text out. The app shows each verse in the KJV from its own Bible. Short quotes inside the teaching stay, as the ministry agreed.

## Adding or updating lessons

1. Download the lessons as text into a folder outside the repo, with `text/ei/`, `text/guard/`, `text/finance/` and `text/leadership/` inside it. Each file starts with a `SOURCE:` line giving its full Drive name, which is where the day and title come from.
2. Run:

   ```
   node scripts/devotionals/build.mjs <that folder>
   ```

   It rebuilds `public/devotionals/` and lists any Bible reference the app can't open.
3. If the number of days changed, update `days` in `lib/devotionals.ts`. `npm test` checks they match.

To add a new devotional, add an entry to `PLANS` in `scripts/devotionals/build.mjs` (how to read the day and title from the file name) and in `lib/devotionals.ts`. A new study goes in `STUDIES` instead, with `kind: "study"` in `lib/devotionals.ts`.
