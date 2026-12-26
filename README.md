# TokenTable by WaitLess — v4.0.0 · 500m Smart Queue

Book a restaurant token from your office. Live queue details unlock only when
you are near the hotel.

## The rules (exactly as specified)

1. **Book from anywhere.** Hotels are listed for everyone, at any distance,
   and a customer can generate a token from the office.
2. **Outside 500 metres, live details are hidden** — how many customers are
   in the hotel, how crowded it is, which token is currently going, and the
   waiting time are not shown. The card shows *"Live crowd unlocks within
   500 m"* instead.
3. **Within 500 metres, details unlock** — members waiting, crowd level,
   now-serving token, your position and estimated waiting minutes.
4. **Called token = 5-minute hold.** When your token is called, check in
   within 5 minutes to get seated.
5. **Missed hold = reschedule.** If you do not reach within 5 minutes, the
   token leaves its slot and is rescheduled behind the next **two waiting
   parties** (example: 5th in the waiting line → 8th overall including the
   now-serving token; exactly two waiting parties move ahead of you). If
   fewer than two parties are waiting, it goes to the end. The rescheduled
   token **reactivates only when you are back within the 500 m radius**.
6. **Second missed call cancels the token** fully.
7. **Two logins in one app:** Customer login and Hotel Owner login. The owner
   manages their hotel queue — call next, seat/check-in, no-show (triggers
   the reschedule rule), tables-free status and today's counts.
8. **One active token per customer.** Cancel it before booking another hotel.

## Location: real GPS + demo simulator

- **Real GPS** uses `navigator.geolocation` and haversine distance to each
  hotel's coordinates (4 seeded Chennai hotels: T. Nagar, Kodambakkam,
  Guindy, Besant Nagar).
- **Demo Location** (default, clearly labelled) simulates the distance —
  *Office 2 km / Near hotel 400 m / At hotel 50 m* presets plus a slider —
  so the 500 m unlock can be tested without travelling. Demo distance is
  simulated, never presented as a real position. `index.html?dist=400`
  opens the demo at a given distance.

## Demo logins

- **Customer:** any name + any 10-digit mobile number.
- **Hotel Owner (demo PINs, demo only — change before real use):**
  Saravana Bhavan `1111` · SS Hyderabadi `2222` · Junior Kuppanna `3333` ·
  Murugan Idli Shop `4444`.
- Owner console has a demo-only **"Simulate 5 min passed"** button so the
  missed-call reschedule can be seen without waiting 5 minutes, and a
  **Reset demo queues** control. Each hotel starts with a seeded waiting
  queue so the demo is alive immediately.

## Run it

| Way | How |
|---|---|
| Static / GitHub Pages | Open or host `index.html` as-is. Single file, inline CSS+JS, no CDN, works offline once loaded. |
| Node server | `node server.js` (or `npm start`), `PORT` env supported, zero dependencies. Serves the app plus a JSON queue API. |
| Android | Install the v4.0.0 APK (debug-signed sideload). It bundles `index.html` as an asset, opens instantly with no network, and requests location permission for real GPS. Source + `build.sh` are in `android/`. |

### Server API (same rules, shared code)

`server.js` extracts the queue-logic block from `index.html` and runs that
exact code, so the 500 m gate, 5-minute hold and reschedule rule cannot
drift between app and server.

- `GET /api/hotels?lat=&lon=` (or `?dist=` metres for demo) — hotel list;
  live details included only inside 500 m.
- `POST /api/book` `{hotelId, customerId, name, partySize}`
- `POST /api/my-token`, `/api/check-in`, `/api/reactivate`, `/api/cancel`
  `{customerId, lat, lon}` (or `distM` for demo)
- `POST /api/owner/queue|call-next|seat|no-show` `{hotelId, pin, entryId?}`

## Deploy notes

- **GitHub Pages:** publish this folder; `index.html` is the whole app.
- **Render/Railway/etc.:** `npm start` runs `server.js`; set `PORT` if the
  platform provides one. Free tiers may sleep — first open can be slow.
- **Android APK:** rebuild with `android/build.sh` (uses the local toolchain
  in `~/workspace/android-build`, same debug keystore as v3 so it installs
  over the previous version; package `com.srinath.waitless`,
  versionCode 4, versionName 4.0.0).

## Honest limits

- The **static/APK build is a single-device demo**: the queue lives in
  `localStorage` on that phone. Customer and owner views on the *same*
  device share it; different phones do **not** see each other's tokens.
  `server.js` is the path to real multi-phone sync (state is in-memory and
  resets on restart — add a database and real owner authentication before
  using it for an actual restaurant).
- Demo owner PINs are printed in the app and above. They are for demo only.
- GPS accuracy varies by device; the 500 m gate uses the reported position.
  In the Android WebView, geolocation needs the location permission granted;
  the demo simulator works regardless.
- No payments, no push notifications, no real restaurant data — hotels,
  ratings and queues are seeded demo data.
- The APK is debug-signed for sideloading, not a Play Store release, and was
  not tested on a physical device.
