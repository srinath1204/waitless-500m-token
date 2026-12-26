# TokenTable by WaitLess — v4.3.0

Book a restaurant token from your office. Live queue details — including
the hotel owner's own live updates — open only when you reach near that
hotel. Premium "Midnight Aubergine & Champagne" design, screenshot
protection in the Android app, and strong login/token security.

## The rules (exactly as specified)

1. **Book from anywhere.** Hotels are listed for everyone, at any distance,
   and a customer can generate a token from the office.
2. **Far from the hotel, live details are hidden** — how many customers are
   in the hotel, how crowded it is, which token is currently going, and the
   waiting time are not shown (this applies to the hotel cards *and* the
   My Token card). The card shows *"Live crowd is locked"* instead.
3. **Near the hotel (within 500 metres), details open** — members waiting,
   crowd level, now-serving token, your position and estimated waiting
   minutes.
4. **Called token = 5-minute hold + table-code scan.** When your token is
   called, reach near the hotel within 5 minutes, sit at a free table and
   **scan / enter that table's code** (printed on the table, e.g.
   `SB-T03-4821`). That one scan seats you and automatically updates the
   token, table, crowd, tables-free and waiting time for everyone —
   details are generated through the table code only. Backup: tap
   **I'm here** and show your private **check-in code** at the counter;
   the owner verifies it and chooses your table. When you finish, tap
   **Finished — free my table** (confirm with the same table code if you
   like); the table frees, crowd/wait update, and the next waiting token
   is **auto-called** with its 5-minute hold (owner can switch auto-call
   off).
5. **Missed hold = reschedule.** If you do not reach in 5 minutes, the token
   leaves its slot and is rescheduled behind the next **two waiting
   parties** (example: 5th in the waiting line → 8th overall including the
   now-serving token; exactly two waiting parties move ahead of you). If
   fewer than two parties are waiting, it goes to the end. The rescheduled
   token **reactivates only when you are back near the hotel**.
6. **Second missed call cancels the token** fully.
7. **Two logins in one app:** Customer login and Hotel Owner login. The
   owner manages their hotel queue — call next, verify code & seat, no-show
   (triggers the reschedule rule), add walk-in tokens, and today's counts.
   Customer screens are Home / My Token / Profile.
8. **One active token per customer.** Cancel it before booking another hotel.
9. **Tables + automatic crowd (v4.3.0).** Each hotel has real tables
   (8–12 seeded, 2/4/6 seats), each with a unique code. Table states:
   **Free / Reserved** (kept for the called token) / **Occupied** (token,
   party size, seated duration). The owner console has a **Tables grid**:
   mark a table free/occupied/kept, add a table (code auto-generated),
   remove a free table, and a **printable table codes** list to put on
   tables. Tables-free is *counted from the grid*, never hand-edited.
   **Crowd is generated automatically only from real state** — nobody sets
   it by hand (the v4.2 manual crowd override is removed):
   `score = 0.7 × (occupied ÷ total tables) + 0.3 × min(waiting,10) ÷ 10`;
   Low < 0.25, Medium < 0.50, High < 0.75, Full ≥ 0.75. Waiting-time
   estimate = parties ahead beyond the free tables × kitchen speed +
   kitchen delay.
10. **Owner updates live details.** In the owner console's
   **"Update live details"** panel the owner sets: auto-call on/off,
   kitchen speed (average minutes per token, 2–15), kitchen delay
   (none / +5 / +10 / +15 min), a short note for customers (max 80
   characters), and token booking status (Open / Paused / Closed).
   Walk-in guests are added by the owner and seated to a chosen free
   table. **All live details — crowd, tables, token, wait, owner note —
   show to a customer only within that particular hotel's radius**, on the
   hotel card and, for the booked hotel, on My Token. Far away, none of
   them (and no table codes) appear in the app or the server API. The only
   exception is the basic Open/Paused/Closed booking status. Paused/Closed
   blocks new bookings; booked tokens stay safe. Being near one hotel
   never unlocks another hotel's details.

## Version notes

- **v4.3.0:** table-code scan auto-updates (seat/finish/auto-call), owner
  Tables grid + printable codes, automatic crowd formula, manual crowd
  override and hand-edited tables-free removed, and **premium attractive
  icon/button colours** — rich aubergine, champagne-gold, coral and
  emerald/teal gradients with depth, shine and shadow across customer and
  owner views, keeping text contrast high and the look delicate.
- **v4.2.0:** owner live-details panel (kitchen, note, booking status),
  shown only near the hotel.
- **v4.1.0:** Midnight Aubergine & Champagne redesign, screenshot/recording
  block in the APK, hashed hidden owner PINs, check-in codes.

## Security (v4.3.0)

- **Android app: screenshots, screen recording and the recents thumbnail
  are blocked** (`FLAG_SECURE`, applied before content shows and re-applied
  on resume/window focus, plus an Android 14+ screen-capture callback).
  The app still appears in recents for normal relaunch, but the thumbnail
  is blank.
- **Web / iPhone honest limit:** no web page can block the OS screenshot
  button. The fallback is a privacy-shield cover that hides content when
  the tab/app is backgrounded, blurred or printed, plus copy/context-menu
  restrictions outside form fields.
- **Owner PINs are never shown in the app** and are stored only as salted
  SHA-256 hashes. Repeated wrong PINs (5) lock owner login for 5 minutes,
  in the app and on the server.
- **Per-token 4-digit check-in code**, generated at booking and shown only
  on the customer's phone. The owner must verify it to seat a customer, so
  a token cannot be faked or taken by someone else. (Seeded walk-in guests
  are seated directly at the counter.)
- **Auto-lock** after 10 minutes without use (customer re-enters mobile
  number, owner re-enters PIN).
- **Masked mobile numbers** everywhere; strict input validation; CSP meta
  tag in `index.html`; secure headers (CSP, `X-Content-Type-Options`,
  `Referrer-Policy`, frame protection) in `server.js`; the server API never
  returns PIN hashes, check-in codes to the owner, or live queue /
  owner-update details (crowd, tables, kitchen delay, owner note) or table codes
  to a far-away customer. Owner notes are length-capped, sanitised and
  HTML-escaped when shown. Demo reset on the server is disabled unless
  `ALLOW_DEMO_RESET=1`.
- APK hardening: `debuggable=false`, `allowBackup=false`, only INTERNET,
  ACCESS_NETWORK_STATE and fine/coarse location permissions, no secrets in
  code.

## Location: real GPS + demo simulator

- **Real GPS** uses `navigator.geolocation` and haversine distance to each
  hotel's coordinates (4 seeded Chennai hotels: T. Nagar, Kodambakkam,
  Guindy, Besant Nagar).
- **Demo Location** (default, clearly labelled) simulates the distance —
  *Office 2 km / Near hotel 400 m / At hotel 50 m* presets plus a slider —
  so the near-hotel unlock can be tested without travelling. Demo distance
  is simulated, never presented as a real position. `index.html?dist=400`
  opens the demo at a given distance.

## Demo logins

- **Customer:** any name + any 10-digit mobile number.
- **Hotel Owner:** demo PINs exist for the 4 seeded hotels and are
  unchanged from the previous version, but they are **not printed here or
  shown in the app** any more. They must be changed before any real use.
- Owner console has a demo-only **"Simulate 5 min passed"** button so the
  missed-call reschedule can be seen without waiting 5 minutes, and a
  **Reset demo queues** control. Each hotel starts with a seeded waiting
  queue so the demo is alive immediately.

## Run it

| Way | How |
|---|---|
| Static / GitHub Pages | Open or host `index.html` as-is. Single file, inline CSS+JS, no CDN, works offline once loaded. |
| Node server | `node server.js` (or `npm start`), `PORT` env supported, zero dependencies. Serves the app plus a JSON queue API. |
| Android | Install the v4.3.0 APK (debug-signed sideload). It bundles `index.html` as an asset, opens instantly with no network, blocks screenshots/recording, and requests location permission for real GPS. Source + `build.sh` are in `android/`. |

### Server API (same rules, shared code)

`server.js` extracts the queue-logic block from `index.html` and runs that
exact code, so the near-hotel gate, 5-minute hold, reschedule rule, PIN
hash check and check-in codes cannot drift between app and server.

- `GET /api/hotels?lat=&lon=` (or `?dist=` metres for demo) — hotel list;
  live details included only near the hotel.
- `POST /api/book` `{hotelId, customerId, name, mobile, partySize}`
- `POST /api/my-token`, `/api/check-in`, `/api/reactivate`, `/api/cancel`
  `{customerId, lat, lon}` (or `distM` for demo)
- `POST /api/scan-table` `{customerId, tableCode, lat, lon}` (or `distM`)
  — called + near customer seats by table code; wrong/occupied/other-hotel
  codes are rejected. `POST /api/finish-table` `{customerId, tableCode?}`
  frees the table and auto-calls the next token.
- `POST /api/owner/queue|call-next|seat|no-show`
  `{hotelId, pin, entryId?, code?, tableId?}` — seat requires the
  customer's check-in `code` and a free `tableId` (or auto-picks one).
  Owner queue response includes the tables grid with codes (owner only).
- `POST /api/owner/table` `{hotelId, pin, action: set|add|remove,
  tableId?, status?, seats?}` — owner table controls.
- `POST /api/owner/update` `{hotelId, pin, kitchenMinsPerToken?,
  kitchenDelayMins?, note?, bookingStatus?, autoCall?}` —
  owner-PIN authenticated; wrong PIN is rejected. Customers receive these
  fields only near that hotel (see `GET /api/hotels` / `POST /api/my-token`
  distance gating); far responses contain no owner-update fields at all,
  only the basic `bookingStatus`.
- `POST /api/owner/walk-in` `{hotelId, pin, partySize}` — owner adds a
  walk-in party to the queue (allowed while online booking is paused,
  blocked while closed).

## Deploy notes

- **GitHub Pages:** publish this folder; `index.html` is the whole app.
- **Render/Railway/etc.:** `npm start` runs `server.js`; set `PORT` if the
  platform provides one. Free tiers may sleep — first open can be slow.
- **Android APK:** rebuild with `android/build.sh` (uses the local toolchain
  in `~/workspace/android-build`, same debug keystore as before so it
  installs over the previous version; package `com.srinath.waitless`,
  versionCode 7, versionName 4.2.0).

## Honest limits

- The **static/APK build is a single-device demo**: the queue lives in
  `localStorage` on that phone. Customer and owner views on the *same*
  device share it; different phones do **not** see each other's tokens.
  `server.js` is the path to real multi-phone sync (state is in-memory and
  resets on restart — add a database and real owner authentication before
  using it for an actual restaurant).
- Demo owner PINs must be changed before real use (see above).
- GPS accuracy varies by device; the near-hotel gate uses the reported
  position. In the Android WebView, geolocation needs the location
  permission granted; the demo simulator works regardless.
- No payments, no push notifications, no real restaurant data — hotels,
  ratings, tables and queues are seeded demo data.
- **Camera QR scanning is the next step.** This build uses table-code
  entry (the scan equivalent): type the code printed on the table. In demo
  mode, free table codes are shown as tappable chips on My Token, clearly
  labelled demo; the server API never lists table codes to customers.
- The APK is debug-signed for sideloading, not a Play Store release, and was
  not tested on a physical device.
