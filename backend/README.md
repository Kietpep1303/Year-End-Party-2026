# Lucky Draw Backend

NestJS backend for the lucky draw: one big display (the board of cards, fired one by one) and a control panel that runs it. The backend owns every draw: winners are picked here with a cryptographic random, kept from both screens until each card is fired, and saved, so a reload of either screen loses nothing.

- `src/participants` — the roster drawn from. Sent as text (one person per line); people left out are set inactive, never deleted. While the roster is empty, numbers are drawn instead.
- `src/prizes` — the six prize tiers (Special, First, ..., Consolation) and the name each shows.
- `src/settings` — how the draw runs and looks (cards per board, number range, no repeat, cards per second, name delay and style, darkness, sound, fireworks).
- `src/draws` — rounds, boards and cards, the fire key, rerolls, the stage (header in/out, board in/out, tier on screen), and the live state both screens follow (`GET /draws/live`, and the event stream `GET /draws/events`).
- `libs/services/liveEvents.module.ts` — "something the screens show changed": every module calls it after a write; the draws module then sends a fresh live state.
- `libs/common` — error-code system, shared enums/constants/utils.
- `libs/migrations` — TypeORM migrations.
- `libs/docs/project-overview.md` — the business rules, endpoints and data rules of every module (Vietnamese). Read it before changing behaviour.
- `libs/docs/syntax-style.md` — the code style guide.

There is no sign-in yet: anyone who reaches the API can run the draw. Keep it on a closed network (see project-overview.md).

## Setup

```bash
npm install
cp .env.example .env   # then edit DB_* values
npm run migration:run  # creates the database (if needed) and runs migrations
npm run start:dev
```

Swagger docs: `http://localhost:3000/api/docs`

Run ONE backend process: the fire-key timer and the live event stream live in memory.

## Running a draw

All under `api/v1/draws`. The control panel does this for you; the steps are here for reading the code.

1. `PUT /participants` with the roster (or leave it empty to draw numbers), `PATCH /settings`, `PATCH /prizes/:tier` with the prize names.
2. `POST /boards` makes a board: its winners are picked now (never someone who already won in this round, with "no repeat") and the board comes in on the display.
3. `PATCH /stage` with `prizeTier` chooses the tier on screen; every card fired from then on wins it.
4. `POST /hold` with `holding: true` while the fire key is down, again every 250 ms; the backend fires one card at once, then `firePerSecond` a second. `holding: false` (or no beat for 900 ms) stops it.
5. Someone did not come up: `POST /rerolls` with the positions of their cards (up to 8). The cards roll to new winners on the display; `POST /rerolls/stop` stops them, `POST /rerolls/finish` sends them back.
6. `POST /boards` again for the next board; card numbers carry on. `POST /rounds` clears the results: a new round, where everyone can win again.

## Tests

```bash
npm test          # unit tests, no database needed
npm run test:e2e  # the real app on a real Postgres
```

`test:e2e` drops and recreates a database named `<DB_DATABASE>_test` (set `TEST_DB_DATABASE` to change it; it must end in `_test`), migrates it, and never touches the application database.

## Adding a new module

Copy the shape of `src/prizes` (`entities/`, `repositories/`, `services/`, `controllers/`, `dto/`, `mappers/`, `<name>.module.ts`), register it in `src/app.module.ts`, and add its error codes to `libs/common/enums/errorCode.enum.ts` following the existing block convention (domain errors, then service errors). Follow `AGENTS.md` for transactions and locking. If the screens show what the module writes, call `LiveEventsService.notifyChanged()` after the transaction commits.
