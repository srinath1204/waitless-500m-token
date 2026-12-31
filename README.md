# Rapid Dine — v5.12.0

Book a restaurant token from your office. Live queue details — including
the hotel owner's own live updates — open only when you reach near that
hotel. Colour design (v5.4.0, Srinath approved preview 3, 27 Dec 2026; v5.7.0 Live Queue Status reference look + dark furniture, approved preview 3):
colour in between black/white — cream-peach gradient wash, deep-green
selected pills instead of pure black, coral/gold/mint accent chips,
icons, labels and badges, colourful hotel icon tiles (Pure Veg
mint/green, Non-Veg peach/coral), black logo tile with colourful
steam/ticket — plus the **Midnight Blue-Grey dark/night theme**
(Srinath chose option 1, 27 Dec 2026: `#0B1220` background,
`#162033` cards, blue-grey borders, mint/green accents; the old
cream/brown dark tokens are removed)
(v5.2.0; **System is the default** — phone dark mode = app dark, phone
light = app light; Light/Dark manual choice in Settings), with
an animated cloche + token-ticket logo on a black tile (no letters),
screenshot protection in the Android app, and strong login/token
security.

## v5.12.0 (31 Dec 2026, short token-booking splash)

On app open a very short (~3 seconds, 283 KB) HD token-booking splash
video plays — phone token SB-9, seated at Table 7, Rapid Dine text —
then the app opens automatically, like Swiggy's short intro. Tap to
skip; reduced-motion skips it; any video error skips straight to the
app so login is never blocked. Light/dark safe background. The 12s
original was trimmed/sped into three best segments
(`assets/splash.mp4` + `assets/splash-poster.jpg`, bundled in the APK
assets and served by the live server). Version 5.12.0, versionCode 32,
APK `rapid-dine-v512.apk`, installs over v5.11.2.

## v5.11.2 (27 Dec 2026, APK auto-close fix)

Android shell hardening after the installed app auto-closed on open:
WebView renderer death (`onRenderProcessGone`) now rebuilds the
WebView and reloads instead of Android closing the app; WebView
creation, splash logo/progress, screenshot-capture callback and
cookie flush are guarded so a missing/updating WebView provider or
OEM quirk shows a message instead of crashing; permission requests
are deferred past the first frame and asked one set at a time
(location, then notifications) instead of two back-to-back calls in
`onCreate`. Includes the v5.11.1 Pay-button amount fix. Version
5.11.2, versionCode 31, APK `rapid-dine-v5112.apk`, installs over
v5.11.1. If it still closes: uninstall the old app first, update
Android System WebView/Chrome, then install fresh.

## v5.11.0 (27 Dec 2026, approved preview 3)

Overflow fit: token number (e.g. SB-9) is one line at clamp 44px,
every hotel name is one line with ellipsis everywhere (cards, My
Token, support selector, owner console, alerts; full name in title),
veg badge on its own line, party stepper full row with **Book token**
full-width below it inside card padding; flex-row buttons use
min-width:0 so nothing leaves its box on narrow phones.

Payment QR pass + owner order bill: scanning/entering the table
QR/code blocks the table and the customer gets a **Payment QR pass**
in My Tokens. The owner adds each ordered food (name, quantity, rate;
qty +/-, remove; optional GST %, blank = no GST) per seated token;
subtotal/GST/total calculate automatically and the customer's
itemized bill + QR sync live with the exact total and token/table
reference. After dining the customer scans / Pay with GPay or pays
cash; owner confirmation or a verified gateway webhook marks paid,
releases the token, frees the table, auto-calls the next token and
saves an itemized receipt. Order edits are blocked after payment.
Honest limit: a personal GPay QR alone cannot confirm bank credit —
owner confirms once, or a UPI gateway webhook makes it fully
automatic. Camera QR scanning is still table-code entry.

## v5.10.0 (27 Dec 2026, approved preview 2)

Header festival cake is a little bigger (~64px) in a reserved fixed
slot left of the account icon — fixed header height, no overlap with
the account icon, name or address. Furniture images replaced with
cleaned cutouts (light green + dark tan): no white/grey floor patches
under the furniture in either mode. Customer Care composer fits
inside its card: readable typing box with example placeholder
("Type your message… e.g. My token is late") and a compact Send
button inside the padding. Support routing: **Report to hotel**
selector auto-selects the customer's token hotel (else the customer
chooses); every send carries that hotel, the thread is tagged only
to that hotel, its owner gets an unread badge + notification in the
console Customer Care inbox and replies to the customer there.
Threads are per customer per hotel, so one hotel never sees another
hotel's reports.

## v5.9.0 (27 Dec 2026, approved support preview + dark option 1)

Header shows pin + name with the **saved address** below it
("Add your address" until set); phone/email is in Account Settings
only. Dark theme is now **Midnight Blue-Grey** everywhere (header, account,
Customer Care, owner console, bottom nav, toast, privacy shield and
Android splash/status/navigation): `#0B1220` background, `#162033`
cards, blue-grey borders, mint/green accents. Light theme unchanged.


Customer Care / Help & Support: entry card on Home and in Account
Settings opens a support chat (topics Token issue / Table / Payment /
Other, chat bubbles, typing indicator, send box; Back/swipe returns,
typing is never interrupted by live-sync). Messages are saved on the
server per customer (auth-scoped `POST /api/support/send`, thread in
`/api/sync`; demo fallback keeps the chat on-device). Instant
auto-replies answer common token/table/payment questions. When the
customer holds a token, the thread is tagged to that hotel and its
owner sees it in the console **Customer Care inbox** and can reply
(`POST /api/owner/support-reply`, owner-auth, own-hotel threads only).
Owners can optionally set a support phone/email in the console;
call/email rows show in Customer Care only when set — no fake contact
details. General chats without a token get auto-replies until a Rapid
Dine admin console exists; support state is in-memory on the free
server like the queue.

## v5.8.0 (27 Dec 2026, approved preview 2)

Elegant compact fit fixes from Srinath's phone photos: header account
icon 40px in theme colour (mint/deep-green light and dark, no red
circle), saved address below the name ("Add your address" until
set; phone stays in Account Settings), festival food small (~42px) inside the header with no
overlap; party furniture medium and centred (96px stage) with the
seating-name label removed; Live Queue cards elegant and compact —
17px semibold values, 17px padding, 10.5px chips, equal-height cards,
tiny subtle crowd bars and thin table segments inside their boxes,
22px wait ticket clear of the perforation, overflow hidden so
everything fits inside its box in light and dark modes.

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
   Customer screens are Home / My Tokens / Account. **Customer login
   (v5.2.0) is name + Mobile | Email toggle only** (Mobile default, +91
   prefix, numeric keypad from the first tap, digits only, keyboard
   never switches mid-typing). **No PIN at login** — a PIN, if wanted,
   is set later in **Account Settings** and then protects auto-lock
   unlock only; a fresh login never asks for it. **Persistent login
   (v5.3.0):** once logged in, the app opens straight to customer home
   every time — login/PIN is asked again **only after explicit
   Logout** (a Settings PIN still auto-locks after 10 minutes idle
   while the app stays open, never on open/reopen). PINs are stored only
   as salted SHA-256 hashes, wrong unlock PINs lock for 5 minutes, and
   the contact is always shown masked (`t•••@gmail.com` /
   `••••• 43210`).
8. **One active token per hotel.** Book tokens at many hotels together
   without cancelling; a second token at the *same* hotel is blocked.
   My Tokens lists every token with its own status, hold countdown,
   check-in code, table-code scan and cancel, each gated by the distance
   to its own hotel. **Party size** is set with big − / + buttons or by
   typing the number of members (1–12) on the hotel card (walk-in party
   size works the same way in the owner console).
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

11. **Customer | Hotel Owner switch + easy back (v4.5.0).** A clear
    **Customer | Hotel Owner** segment switches sides anytime. Customer
    and owner sessions are kept separately, so switching back and forth
    does not ask for login again (owner PIN once per owner session,
    customer PIN only if set) until that side explicitly logs out or
    auto-locks. **Logout always lands on the Customer login/page, never
    the owner side**, and clears only that side's session. Back is easy:
    a visible **Back** button on My Tokens / Profile / sub-screens,
    **edge swipe-back** (swipe right from the left edge), the **Android
    back button/gesture** in the APK (exits only at the root home
    screen), and **browser back** on the web — all step through the
    in-app navigation stack.
12. **Owner PIN: where it comes from (v4.5.0).** The owner login screen
    explains it in simple words. **Register your hotel**: hotel name,
    area, owner mobile or Email ID, and the owner **sets their own PIN**
    (+ confirm) — or taps **Generate PIN for me** and the system shows a
    generated 4-digit PIN **once** ("Save this PIN, it will not be shown
    again"). Only the hash is stored. The hotel is added to the customer
    list with 8 tables + codes and the owner console opens. Inside the
    console, **Change owner PIN** (current + new + confirm). **Forgot
    PIN (demo):** enter the registered owner mobile/Email ID and a new
    PIN is generated and shown once — in the real version a code is sent
    to that mobile/email first. Demo hotels' PINs keep working until
    changed.
13. **Bill settlement releases the table (v4.5.0).** Seated customer →
    owner sets the **bill amount (₹)** and the hotel **UPI ID** in the
    console → customer sees the bill card and pays GPay (UPI) or **Pay
    Cash at counter**. Status moves **Bill due → Payment pending
    verification → Paid · Token released · Table free** with a receipt
    (token number, table, amount, method, UTR if entered). An unpaid
    bill blocks "Finished — free my table". Owner override **Mark free
    (override, no bill)** still exists, clearly labelled.
14. **GPay payment integrated with the token number (v4.8.0).** When the
    bill is set, the customer's bill screen shows a **scannable payment
    QR generated in the app** (inline QR encoder, no external service)
    plus a **Pay with GPay** button. Both carry the same UPI payload:
    `upi://pay?pa=<hotel UPI ID>&pn=<hotel name>&am=<bill>&cu=INR`
    `&tn=Token <tokenNo> Table <n>&tr=<tokenRef>` — so the token number
    and table number travel with the payment and the hotel app knows
    exactly which table paid. The screen shows Amount, Token number,
    Table number and Hotel UPI ID. The token already carries the
    customer's name + phone from booking/seat scan; the owner
    payment-pending card shows Token, Table, Name, Phone `••••1234`
    (last 4 only), Amount, method and UTR if the customer entered one
    after tapping **I have paid** (UTR optional, format-validated).
    **Automatic release:** a verified payment-gateway webhook
    (`POST /api/payment-webhook`, see Payment integration below) marks
    the token paid, **releases the token, frees the table and
    auto-calls the next token with its table alert — no owner tap**.
    Until a gateway is connected, the owner matches the token reference
    in their GPay/bank credit and taps **Confirm UPI received** (one
    tap, same automatic release), or uses **Simulate GPay success
    (demo)** in the console to test the exact webhook path on one
    device. Cash is unchanged: owner confirms cash received → same
    automatic release/free/call-next.
15. **Indian festival food header (v5.2.0).** Food booking token app,
    so when an Indian festival is within one week (7 days before
    through the festival day) — and only then — the header background
    shows **that festival's special rich food**, very minimal, in the
    right-edge background cluster only, behind/away from text, with
    gentle steam + golden glow + slight float (inline SVG + CSS,
    `prefers-reduced-motion` respected, no banner/photo/cartoon, no
    lantern/fireworks/diya elements): New Year celebration cake,
    Pongal sakkarai pongal pot + sugarcane + banana leaf, Diwali
    laddu/jalebi/mysore pak, Christmas plum cake, Ramzan dates +
    biryani handi, Bakrid biryani handi, Onam banana-leaf sadya +
    payasam, Holi gujiya + thandai, Navratri sundal, Ugadi pachadi +
    mango, Tamil New Year mango pachadi, Ganesh Chaturthi modak,
    Raksha Bandhan kaju katli/laddu, Independence/Republic tricolour
    idli/vada/sweet plate. On login/app open it shows, then **fades
    off after 1 minute (60 seconds)**; Profile replay also 1 minute.
    Nearest upcoming festival within 7 days wins. **No festival name
    or days text is shown in the header.**
16. **Fully automatic token/table flow + table-number alert (v4.7.0).**
    Example: Token 4 finishes and the bill is settled (GPay/Cash, owner
    confirms) → the table frees → **Token 5 is called automatically**
    (owner Call Next is only a manual backup) and a **specific table is
    reserved for Token 5** (owner grid shows *Reserved for Token 5*) →
    the customer gets an **alert with the table number**: prominent
    in-app banner, sound and vibration where allowed, a Web Notification
    if permission was granted (asked politely at booking), and in the
    Android app a **local notification** via the native bridge
    (`POST_NOTIFICATIONS` + `VIBRATE` permissions, only for these alerts).
    Message: *"Your table is ready — go to Table 7 and scan the table
    QR/code within 5 minutes."* The assigned table number also shows on
    My Token. Scanning a **different** table redirects: *"Your table is
    Table 7. Please go to Table 7 and scan its QR/code."* Scanning the
    assigned table **blocks/occupies the seat** and crowd/tables/wait
    auto-update. If the called customer does not reach within **5
    minutes**, the token is **automatically cancelled from that slot**
    (no owner tap), Tokens 6 and 7 move up, and Token 5 is
    **rescheduled behind the next two waiting parties** (5th → 7th in
    that example); the reschedule **activates only when the customer
    comes back within the hotel radius**, with a reactivation alert —
    outside the radius it stays reschedule-pending and does not rejoin
    the queue. A second miss cancels fully. Expiry also auto-calls the
    next token. **Limit:** alerts are in-app/local while the app is
    running; push notifications to a fully closed app need the live
    multi-phone server.

## Live multi-phone sync (v4.9.0)

**Live server:** https://tokentable-waitless.onrender.com/ — customer and
owner phones now share **one queue, tables and alerts**.

- The client polls `POST /api/sync` every ~4 seconds (and on returning
  to the app) with a bearer session token: customer login returns a
  token (`Authorization: Bearer …`), owner login/register returns an
  owner token (`X-Owner-Token: …`). Every action — book, cancel,
  check-in, table-code scan, pay-intent, finish, owner
  call/seat/no-show/update/tables/bill/UPI/confirm/simulate, register,
  change/forgot PIN, customer PIN set/remove — goes through `/api/*`.
- **Mode badge** in the header: **LIVE SYNC** (green) when connected,
  **Connecting…** while the free Render server wakes (first open can
  take up to ~a minute), **Demo · single phone** when the server is
  unreachable. Demo mode is the old on-device queue, clearly labelled,
  and the app keeps retrying live automatically. Live snapshots never
  overwrite the on-device demo queue, so demo tokens are not lost
  silently. Profile → Live sync can retry or switch to demo.
- Served from Render, the API is same-origin. From **GitHub Pages** and
  the **APK bundled asset** (`file://`, Origin `null`) the client calls
  the Render API cross-origin; server CORS allows only
  `https://srinath1204.github.io`, the Render origin, `null` (APK asset)
  and localhost (dev), with `Authorization`/`X-Owner-Token` headers —
  no cookies, no wildcard. The page CSP `connect-src` matches.
- The **server computes the near-hotel gate**: far customers receive
  only locked details (no crowd/now-serving/owner note/bill), near
  customers receive live details, and a called customer's own alert
  with its assigned table number reaches them at any distance.
  Rescheduled tokens reactivate automatically on poll when the
  customer is back inside the radius; 5-minute expiry runs server-side.
- **APK:** loads the live URL first; if that fails (offline/asleep) it
  falls back to the bundled `index.html`, which retries the live API
  in-page. `FLAG_SECURE` screenshot/recording block and the Android
  local-notification bridge (token-called alert with table number,
  fired when polling sees the call) are preserved.
- **Honest limits:** server state is **in-memory** — it resets when the
  free Render service sleeps/restarts (sessions expire; the app asks
  you to log in again, tokens from before the restart are gone). The
  free tier **sleeps when idle**, so first connect can take ~50 s.
  Sync is **polling (~4 s), not push**: alerts arrive while the app is
  open; closed-app push still needs FCM. Add a database before a real
  restaurant.

## Version notes

- **v5.7.0:** **Live Queue Status reference look** (Srinath reference
  image + approved preview 3, 27 Dec 2026). Near-hotel live details:
  "Live Queue Status" + "Live Updates · Auto-sync" pill, Estimated
  Wait ticket card (dashed perforation, notches, green ring, big
  ~wait, groups ahead, Now Serving token stub), crowd chip coloured
  by level (Low green / Medium amber / High-Full red) + big waiting
  count + signal bars, Tables Free green chip + big free count +
  segment bar (free of total), Kitchen Status amber chip (delay /
  no delay), Waiting Seats card, and Owner Update with the owner's
  real note as a quote plus booking-status and tables-free chips
  (no invented hall text). Radius gating unchanged — far customers
  still see only the locked card. Light mode adapts the same layout
  to cream/ivory; dark keeps the reference look. **One clean bold
  sans font on every page. Party size defaults to 1 person** (not
  2; walk-in default also 1). **Dark-mode furniture is tan/cognac
  leather + cream + light oak** (`assets/furniture-dark/*.webp`,
  hue-shifted variants, no green chairs in dark); light mode keeps
  the original green furniture. Image swaps by theme, including
  System following the phone. APK `rapid-dine-v57.apk`,
  versionCode 25, installs over v5.6.0.

- **v5.6.0:** **Party furniture seating replaces the vehicle** (Srinath
  approved furniture preview, 27 Dec 2026). People count shows the
  furniture they will sit at, alpha-cutout image alone merged with
  the box (no photo rectangle/background): **1 Bar stool, 2 Café
  table, 3–4 Square table, 5–6 Dining table, 7–10 Family table,
  11–12 Extra-long table** (`assets/furniture/*.webp`, ~221 KB;
  Render allowlist route, GitHub Pages repo assets, bundled in the
  APK at `android/assets/assets/furniture/`; vehicle images
  removed). Gentle pop on swap, seating name label, reduced-motion
  static. **Crowd / serving / tables / kitchen status: wording BIG
  and bold, circular red/green dot small (9 px)** — applied to the
  live stat cards and the owner-update rows. APK
  `rapid-dine-v56.apk`, versionCode 24, installs over v5.5.0.

- **v5.5.0:** **Party vehicle animation only + swipe-back shield fix +
  one font everywhere** (Srinath approved preview 5, 27 Dec 2026).
  Party-people selector shows a large flat animated-illustration
  vehicle that swaps with bounce + moving road dashes on +/−/typing:
  **1 person Cycle, 2 Bike, 3 Auto, 4 Car, 5+ Bus**
  (`assets/vehicles-flat/*.webp`, ~140 KB total; served by Render
  allowlist route, GitHub Pages repo assets, and bundled in the APK
  at `android/assets/assets/vehicles-flat/` for offline fallback).
  Crowd / tables free / kitchen / token / waiting time stay
  **wording-only** clean premium stat cards in the previous v5.4.0
  theme — no crowd/table animation, not overdone. **Swipe-back fix:**
  My Tokens swipe lands on Home; the Protected privacy shield now
  triggers only on real backgrounding (`visibilitychange` hidden /
  `pagehide` / print) — the old window blur/focus triggers that
  flashed the shield during the iOS edge-swipe are removed, and
  swipe/history back clears any shield. Android `FLAG_SECURE`
  unchanged. **Font:** the v5.3 preview-3 font maintained on all
  pages via one `--font` family for body, headings, buttons, inputs,
  nav, owner console and account. Reduced-motion: vehicle static.
  APK `rapid-dine-v55.apk`, versionCode 23, installs over v5.4.0.

- **v5.4.0:** **Colour in between black/white + bright single festival
  food** (Srinath approved preview 3, 27 Dec 2026; his v5.3.0 phone
  photo looked black-and-white only). Cream-peach gradient wash at the
  top (dark: warm-brown wash), deep-green selected pills (`#0E6B4A`
  light / green `#189E6A` dark with dark text for contrast) instead of
  pure black, coral/gold/mint accents on chips, icons, field labels,
  badges, search icon, nav dot and hero bar, colourful hotel icon
  tiles by type (Pure Veg mint/green, Non-Veg peach/coral), logo tile
  stays black with mint/gold/coral steam. Festival header: **one
  single major festival food only** — the previous premium cake design
  kept/enhanced for New Year (orange dome gradient, icing drips, two
  cherries on the cake with stems/leaves, cream slice with red stripe,
  gold-rim plate), bright saturated with glow halo, clearly visible in
  **both** light and dark; every festival's major food gets the same
  treatment. Nothing floating/scattered, no gold dust. 7-day window,
  1-minute fade, replay, no label, pointer-events none, reduced-motion
  respected. All v5.3.0 features unchanged. Contrast test updated for
  the new accent pairs, all >=4.5 both modes. APK
  `rapid-dine-v54.apk`, versionCode 22, installs over v5.3.0.

- **v5.3.0:** **Persistent login, reference-style header, search +
  filters** (Srinath approved preview 3, 27 Dec 2026). Customer
  session persists on-device: app opens straight to home, login asked
  again only after Logout; Settings PIN auto-locks only after 10 min
  idle while open, never on open/reopen. **Boxless upper header**
  (no surrounding box): Rapid Dine brand a little bigger (38px tile /
  17px), green pin + customer-entered name + saved address line
  (device-saved, editable in Account Settings, "Add your address"
  until set, never hardcoded), account icon top-right → **Account
  Settings** (account details, saved address, Set PIN, Theme
  Light|Dark|System, festival replay, Logout; bottom nav
  Home|My Tokens|Account). Festival food minimal background left of
  the account icon, 7-day/1-minute/no-label unchanged. **Search box**
  between header and hotels (name/area/food, clear ×, match count,
  no-results state, typing never interrupted by sync). **Filter
  chips** (scrollable, single-select, combine with search): All,
  Pure Veg, Non-Veg, Booking Open, Table Available, Short Wait,
  Near Me (distance sort), Top Rated (rating sort), Biryani, South
  Indian, North Indian, Chinese. Hotel **veg/non-veg field + cuisine
  tags are owner-settable** (register + owner console), seeded demo
  Saravana Bhavan/Murugan Idli Pure Veg South Indian, SS Hyderabadi
  Non-Veg Biryani+North Indian, Junior Kuppanna Non-Veg South
  Indian; Veg/Non-Veg badge on cards. Table Available/Short Wait use
  only already-unlocked (near) details — far hotels are hidden with a
  note, no live numbers leak. **Box highlight/separation only** for
  restaurant things (search, chips, hotel cards) + bottom nav: dark
  surface `#33271E` / border `#A67C52`, light ivory / `#D8C6A8`;
  header has no box. Back button + edge swipe-back + Android back
  everywhere (back clears search/filter at root home first), closes
  only at root home. Contrast test: 80 pairs >=4.5 both modes.
  APK `rapid-dine-v53.apk`, versionCode 21, installs over v5.2.1.

- **v5.2.1:** **Dark-mode invisible-text fix.** Srinath's iPhone photo
  (27 Dec 2026, System/dark) showed the brand title, Protected/LIVE
  SYNC chips, hero heading and selected/unselected pills black-on-dark.
  Root cause: v5.2.0 shipped self-referential CSS variables
  (`--text:var(--text)`) and dark `--text:var(--bg)`. All theme tokens
  are now literal per-mode values (dark text cream `#F5EEE3`, selected
  pill cream + dark text in dark mode, black + white in light), muted/
  placeholder/footer greys darkened to pass contrast, primary/warm
  button gradients and status chips darkened for white text, and an
  automated contrast test asserts every text/background pair in both
  modes (>=4.5, large bold >=3) plus no hardcoded dark text colours
  outside the logo tile / white QR card. APK `rapid-dine-v521.apk`,
  versionCode 20, installs over v5.2.0.

- **v5.2.0:** **Login toggle + no PIN at login, dark/system theme,
  festival food header** (Srinath approved preview 27 Dec 2026).
  Customer login: name + **Mobile | Email** toggle (Mobile default,
  +91 prefix, `type=tel` numeric keypad from first tap, digits only
  max 10, no mid-typing keyboard switch); **PIN fields removed from
  login** — PIN set/change/remove only in Settings/Profile after
  login, protecting auto-lock unlock; fresh login never asks PIN
  (server verifies PIN only on `unlock:true`). **Theme Light | Dark
  (night) | System, System default**, saved on-device, follows phone
  appearance live, applied before first paint (no light flash), dark
  palette bg `#14100D` / card `#211A15` / cream text, app-wide CSS
  variables (header, cards, inputs, pills, bottom nav, owner console,
  token card, toast, privacy shield). **Festival header = festival's
  special rich food**, very minimal background right-edge cluster,
  gentle steam/glow/float; old lantern/fireworks/diya/sparkle elements
  removed; 7-day window, 1-minute fade, Profile replay, no label.
  APK `rapid-dine-v52.apk`, versionCode 19, installs over v5.1.2.
- **v5.1.2:** **Festival header visible on cream theme.** The festival
  wash/elements were too pale on the cream background (reported
  missing): stronger festival-tinted cream gradient wash, saturated
  gold/coral/green elements and particles, bigger edge elements,
  hanging string lights for every festival. Rules unchanged: shows
  only within 7 days before a festival through the day, header edges
  only, no festival name/days label, never over text; now fades off
  **1 minute** after login/open (was 2), Profile replay restarts 1
  minute. Cream theme + v5.1.1 keyboard fix kept; installs over v5.1.1.
- **v5.1.1:** **Keyboard fix (reported on iPhone).** Typing a phone
  number at login flipped the keyboard back to alphabetic after a few
  digits: the 4-second live-sync poll re-rendered the screen,
  destroying the focused input node, and iOS resets the keyboard when
  a fresh node is focused. Background re-renders (sync poll, GPS,
  expiry) are now deferred while the user is typing in any field and
  applied on blur; toasts/called-token alerts still fire immediately.
  Email-or-phone fields (customer login, hotel register, forgot PIN)
  start on the email keyboard and switch once to a phone pad
  (`inputmode="tel"`) if the first character is a digit/+; name field
  uses word capitalisation; code/UTR/UPI fields disable autocorrect.
  Cream theme and all behaviour otherwise unchanged; installs over
  v5.1.0.
- **v5.1.0:** **Cream theme from Srinath's reference screenshot.**
  Srinath shared a reference image and asked to follow its theme and
  colour, text font, text boxes, margin/padding and wording distance,
  keeping everything else the same; he approved the cream preview
  before this build. Whole app restyled: warm cream background
  (#F5EEE3), ivory cards (#FFFCF6) with beige borders and 26-28px
  radius, 20px side margins, 22-26px card padding, 20-28px section
  gaps, black pill Customer/Hotel Owner segment and tabs, green
  primary buttons (#189E6A) with pale-mint secondary, charcoal bold
  headings (#1E2226), grey secondary text (#8A8F94), coral accents,
  clean system sans with airy line-height. Header is cream with the
  cloche + token-ticket logo (cream cloche, coral knob, green ticket
  tick, same animation) on a black tile; token card is ivory with a
  coral TOKEN label, huge charcoal number and dashed perforation;
  festival animation keeps its rules with a soft tint wash on the
  cream header. Android icon is black with cream cloche/green check;
  splash is cream with a black logo tile. All queue/login/payment/
  live-sync behaviour unchanged; package, storage keys, JS bridge and
  live URLs kept, installs over v5.0.1. Honest limits unchanged.
- **v5.0.1:** **Rapid Dine name + pictorial logo kept, old theme
  restored.** v5.0.0 renamed the app to Rapid Dine with a vivid-red
  theme; on seeing it, the red theme was rejected, so v5.0.1 reverts
  the whole app and logo colours to the original Midnight Aubergine &
  Champagne theme (aubergine header, lavender pages, plum buttons,
  champagne gold accents, original festival header tints). The logo
  stays a cloche + steam + plate + token ticket with tick, no letters,
  recoloured plum/champagne/cream on a gold header tile, animated in
  the header and privacy shield (steam rises, cloche lifts with glow,
  ticket pops, shine sweep; reduced-motion respected), static on the
  Android home-screen icon and splash. All queue/login/payment/
  live-sync behaviour unchanged; package name, storage keys, JS bridge
  name and live URLs kept so the APK installs over v5.0.0/v4.9.0 with
  data intact. Honest limits unchanged: in-memory server state resets
  on free-tier sleep/restart, ~4 s polling (not push), demo owner PINs
  and the demo payment-webhook secret must be changed before real use,
  APK is debug-signed sideload and not device-tested.

- **v4.9.0:** **LIVE multi-phone sync client wiring** — `/api/sync`
  role-scoped polling snapshot (gated hotel details, own
  tokens/bill/receipt, owner console snapshot), bearer session tokens
  for customer + owner (`/api/auth/owner` added; owner
  cancel/reactivate/simulate-gpay endpoints added), CORS for GitHub
  Pages + APK asset origins, Live/Connecting/Demo mode badge with
  graceful demo fallback + auto-retry, APK loads live URL first with
  bundled fallback, PIN-account auth bypass fixed (PIN-set accounts
  must present PIN or token), booking/walk-in auto-calls when a table
  is free and nobody is called. See Live multi-phone sync above.

- **v4.8.0:** **GPay/UPI payment integrated with the token number** —
  in-app payment QR (inline encoder) + Pay with GPay button carrying
  `tn=Token <tokenNo> Table <n>` and `tr=<tokenRef>`; bill screen shows
  amount/token/table/UPI ID; optional UTR on "I have paid" (Payment
  pending verification); owner payment-pending card with masked phone
  (last 4); verified gateway webhook `POST /api/payment-webhook`
  (shared-secret header, constant-time check, idempotent) automatically
  releases the token, frees the table and auto-calls next; owner
  **Simulate GPay success (demo)** runs the same settle path; receipt
  shows UTR. Honest limit: a personal GPay QR alone cannot notify the
  app — fully automatic credit detection needs a UPI payment
  gateway/PSP webhook connected to this endpoint (see below).

- **v4.7.0:** **automatic token/table flow** (bill settle → table free →
  next token auto-called + specific table reserved + alert with table
  number via in-app banner/sound/vibrate, Web Notification and Android
  local notification; wrong-table scan redirects to the assigned table;
  5-minute expiry auto-cancels/reschedules behind two and auto-calls
  next; reschedule reactivates only inside the radius with an alert) and
  **festival label removed** (theme/animation only, no festival name or
  days text in the header).
- **v4.6.0:** **prominent premium UI** (bigger/bolder brand, greeting,
  headings, hotel names and token number; richer layered gradients, glow,
  glass cards and shadows; larger icon tiles and buttons) and **lively
  real-time festival header animation** (falling/rising particles, hanging
  lights, flickering diyas, bursting sparks, twinkling stars, swaying
  lanterns/cane, festival-tinted header gradient) — shown **only within
  one week** of an Indian festival, otherwise no festival elements at
  all; still fades after 2 minutes. Visual upgrade only, no logic change.

- **v4.5.0:** **PIN optional** (Skip PIN path, Profile set/change/remove,
  auto-lock only if set); **scroll-jump fix** (party +/− and typing no
  longer jump to top — scroll position and typing focus are preserved);
  **livelier multi-colour gradient icons** with glow/shine; **Indian
  festival header** (7-day window, 2-minute fade, Profile replay);
  **easy back** (Back button, edge swipe-back, Android back, browser
  back, navigation stack); **Customer | Hotel Owner switch** with
  separate sessions and logout always landing on Customer; **owner PIN
  flow** (register hotel, set or generate PIN shown once, change PIN,
  demo forgot-PIN reset); **bill settlement** (owner bill + UPI ID,
  GPay UPI link / cash pending, owner confirm releases token + frees
  table + auto-calls next, receipt).

- **v4.4.0:** party-size fix (the + / − buttons had a broken click handler
  and stayed at 2 — now big buttons **and** a type-in members field, 1–12,
  on hotel cards and the owner walk-in stepper), **one token per hotel**
  (book many hotels together, My Tokens lists them all), and **Email ID
  or phone number + set-PIN login** with confirm PIN, hashed storage,
  wrong-PIN lockout, masked contact and migration for existing users.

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

## Security (v5.2.0)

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
- **Customer PIN lives in Settings only** (v5.2.0): login is name +
  mobile/Email, never a PIN. If a PIN is set in Settings it protects
  auto-lock unlock (salted SHA-256 hash only, confirm-PIN when
  setting, 5 wrong unlock PINs lock for 5 minutes in app and server;
  server verifies PIN only for unlock, never returns hashes/salts).
  Honest note: because fresh login needs only name + contact, the PIN
  is a device auto-lock guard, not a login credential. Owner PINs (registered or generated) are likewise
  hash-only and shown once only at generation/reset.
- **Bill/payment privacy:** bill amount and payment status are visible
  only to that seated customer and the hotel owner — never to far-away
  or other customers, and the hotel UPI ID is not in the public hotel
  list. No card details anywhere; GPay opens the customer's own UPI app.
- **Auto-lock** after 10 minutes without use (owner re-enters PIN;
  customer only if a PIN is set).
- **Masked Email ID / phone number** everywhere; strict input validation; CSP meta
  tag in `index.html`; secure headers (CSP, `X-Content-Type-Options`,
  `Referrer-Policy`, frame protection) in `server.js`; the server API never
  returns PIN hashes, check-in codes to the owner, or live queue /
  owner-update details (crowd, tables, kitchen delay, owner note) or table codes
  to a far-away customer. Owner notes are length-capped, sanitised and
  HTML-escaped when shown. Demo reset on the server is disabled unless
  `ALLOW_DEMO_RESET=1`.
- APK hardening: `debuggable=false`, `allowBackup=false`, only INTERNET,
  ACCESS_NETWORK_STATE, fine/coarse location, POST_NOTIFICATIONS and VIBRATE (token-called alerts only) permissions, no secrets in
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

- **Customer:** name + Mobile (10-digit, +91) or Email ID toggle. No
  PIN at login; set one later in Settings if you want auto-lock.
- **Hotel Owner:** demo PINs exist for the 4 seeded hotels and are
  unchanged from the previous version, but they are **not printed here or
  shown in the app** any more. They must be changed before any real use.
  Or tap **Register your hotel** and set/generate your own PIN.
- Owner console has a demo-only **"Simulate 5 min passed"** button so the
  missed-call reschedule can be seen without waiting 5 minutes, and a
  **Reset demo queues** control. Each hotel starts with a seeded waiting
  queue so the demo is alive immediately.

## Run it

| Way | How |
|---|---|
| Live (Render) | https://tokentable-waitless.onrender.com/ — live multi-phone sync for customer + owner phones. Free tier sleeps; first open can take ~a minute. |
| Static / GitHub Pages | Open or host `index.html` as-is. It connects to the live Render API cross-origin (CORS) and falls back to single-phone Demo if unreachable. |
| Node server | `node server.js` (or `npm start`), `PORT` env supported, zero dependencies. Serves the app plus the JSON queue/sync API. |
| Android | Install the v5.7.0 APK (`rapid-dine-v57.apk`) (debug-signed sideload). Loads the live URL first, falls back to the bundled `index.html` asset offline, blocks screenshots/recording, requests location + notification permission. Source + `build.sh` are in `android/`. |

### Server API (same rules, shared code)

`server.js` extracts the queue-logic block from `index.html` and runs that
exact code, so the near-hotel gate, 5-minute hold, reschedule rule, PIN
hash check and check-in codes cannot drift between app and server.

- `GET /api/health` — `{ok, version}`.
- `POST /api/sync` `{lat, lon}` or `{distM, demo?}` with customer
  `Authorization: Bearer` and/or `X-Owner-Token` headers — the polling
  snapshot: gated hotel details, own tokens/details/bill/receipt,
  owner console snapshot; auto-reactivates rescheduled tokens inside
  the radius. Other customers' entries/codes are never included.
- `POST /api/auth/owner` `{hotelId, pin}` — returns owner bearer token.
- `GET /api/hotels?lat=&lon=` (or `?dist=` metres for demo) — hotel list;
  live details included only near the hotel.
- `POST /api/auth/customer` `{name, contact, pin?, confirmPin?}` — Email
  ID or phone; PIN optional (set/confirm only if sent, verify if the
  account has one); returns the masked customer, never a PIN hash.
  Wrong PIN → 401, lockout → 429.
  `POST /api/auth/customer/pin` `{contact, currentPin?, pin, confirmPin}`
  or `{contact, currentPin, remove:true}` — set/change/remove PIN.
- `POST /api/owner/register` `{name, area, contact, pin, confirmPin}` or
  `{..., generatePin:true}` — creates the hotel (8 tables) and returns
  `hotelId` (+ `generatedPin` once when generated; hash-only storage).
  `POST /api/owner/change-pin` `{hotelId, currentPin, newPin, confirmPin}`.
  `POST /api/owner/forgot-pin` `{hotelId, contact}` — demo reset for
  registered hotels only, returns a new `generatedPin` once (real
  version sends a code to the mobile/email first).
- `POST /api/book` `{hotelId, customerId|contact, name, partySize, pin?}`
  — one token per hotel; many hotels together are fine.
- `POST /api/my-tokens` `{customerId, lat, lon}` (or `distM`) — every
  token the customer holds, each gated by its own hotel's distance.
  `POST /api/my-token` still returns the first token (backwards
  compatible).
- `POST /api/check-in`, `/api/reactivate`, `/api/cancel`
  `{customerId, hotelId, lat, lon}` — `hotelId` picks which token acts.
- `POST /api/scan-table` `{customerId, hotelId, tableCode, lat, lon}` (or `distM`)
  — called + near customer seats by table code; wrong/occupied/other-hotel
  codes are rejected. `POST /api/finish-table` `{customerId, hotelId, tableCode?}`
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
- Bill settlement: `POST /api/owner/upi` `{hotelId, pin, upiId}` (format
  validated, e.g. `yourhotel@okhdfcbank`), `POST /api/owner/bill`
  `{hotelId, pin, entryId, amount}`, `POST /api/pay-intent`
  `{customerId|contact, hotelId, method: upi|cash, utr?}` (returns the
  token-linked `upi://pay` link for UPI), `POST /api/owner/confirm-payment`
  `{hotelId, pin, entryId, method}` — releases the token, frees the
  table, auto-calls next, returns a receipt. `POST /api/my-tokens`
  includes the customer's own `bill` (amount/status/token number/table/
  tokenRef/UTR/UPI link); far/other customers never receive bill or UPI
  ID fields. Owner queue also returns `seated` entries with bill,
  tokenRef, UTR and masked payment contact. Unpaid
  `/api/finish-table` is rejected while a bill is due/pending.

## Payment integration (v4.8.0)

- **Customer pays:** scan the in-app QR or tap **Pay with GPay**. The UPI
  payload is `upi://pay?pa=<hotel UPI ID>&pn=<hotel name>&am=<bill>`
  `&cu=INR&tn=Token <tokenNo> Table <n>&tr=<tokenRef>`, so the credit
  reaching the hotel carries the token/table identity. Rapid Dine never
  touches the money and stores no card details.
- **Automatic release (real):** connect a UPI payment gateway/PSP
  (Razorpay, PhonePe Business, etc.) so its success webhook calls
  `POST /api/payment-webhook` with header `X-Payment-Secret: <secret>`
  and JSON `{tokenRef, amount, status: "SUCCESS", utr}`. The server
  checks the secret in constant time (env `PAYMENT_WEBHOOK_SECRET`;
  demo default `tokentable-demo-webhook-secret` — **change it before
  connecting a real gateway**), matches tokenRef + exact bill amount,
  then automatically marks paid, releases the token, frees the table
  and auto-calls the next token with its table alert. Duplicate
  webhooks are idempotent (`duplicate: true`, no double free/call).
  Wrong secret → 401, unknown token → 404, wrong amount / no bill due →
  409, non-SUCCESS status → 400; none of these release the token.
- **Honest limit:** a personal GPay QR by itself **cannot notify the
  app** when money is credited — no bank credit is detected without a
  gateway/PSP webhook. Until one is connected, the owner sees the token
  reference in the GPay/bank credit and taps **Confirm UPI received**
  once (same automatic release), and **Simulate GPay success (demo)**
  in the owner console exercises the exact webhook settle path for
  one-device testing. It is labelled demo and must not be treated as
  proof of payment in real use.

## Deploy notes

- **GitHub Pages:** publish this folder; `index.html` is the whole app
  and syncs live against the Render API (CORS allowlisted).
- **Render:** `npm start` runs `server.js` at
  https://tokentable-waitless.onrender.com/ (auto-deploys on commit).
  Free tier sleeps when idle — first open can take ~50 s, and in-memory
  state resets on sleep/restart.
- **Android APK:** rebuild with `android/build.sh` (uses the local toolchain
  in `~/workspace/android-build`, same debug keystore as before so it
  installs over the previous version; package `com.srinath.waitless`,
  versionCode 19, versionName 5.2.0).

## Honest limits

- **Live sync is in-memory on a free tier**: state resets when Render
  sleeps/restarts, first connect after sleep can take ~50 s, and sync is
  ~4 s polling (no closed-app push without FCM). When the server is
  unreachable the app falls back to the labelled single-phone Demo
  queue. Add a database before using it for an actual restaurant.
- Demo owner PINs must be changed before real use (see above).
- GPS accuracy varies by device; the near-hotel gate uses the reported
  position. In the Android WebView, geolocation needs the location
  permission granted; the demo simulator works regardless.
- No payment gateway is connected yet and no push notifications — the
  payment QR / GPay button pays the hotel's UPI ID directly with the
  token number attached; Rapid Dine never touches money and stores no
  card details. Fully automatic credit detection needs a gateway/PSP
  webhook connected to `POST /api/payment-webhook` (see Payment
  integration); a personal GPay QR alone cannot notify the app. Hotels, ratings,
  tables and queues are seeded demo data. Registered hotels get default
  Chennai-centre coordinates/cuisine/rating until real hotel setup
  (location, menu, hours) is built.
- Festival dates: fixed dates (Pongal 14 Jan, Tamil New Year 14 Apr,
  Christmas 25 Dec, New Year 1 Jan) are exact; lunar/moon-sighting
  festivals (Holi, Eid al-Fitr/Adha, Ganesh Chaturthi, Onam, Navratri,
  Dussehra, Diwali, Raksha Bandhan, Janmashtami, Maha Shivaratri) use
  best-known 2026–2028 dates and may shift by a day by region/sighting.
  Diwali used: 2026-11-08, 2027-10-29, 2028-10-17. Full table is in
  `TT.FESTIVALS` in `index.html`. Testing override: `?festival=diwali`
  (hidden, not in normal UI).
- Customer forgot-PIN recovery is not built yet (owner forgot-PIN is a
  labelled demo reset; real version sends a code to mobile/email).
- **Camera QR scanning is the next step.** This build uses table-code
  entry (the scan equivalent): type the code printed on the table. In demo
  mode, free table codes are shown as tappable chips on My Token, clearly
  labelled demo; the server API never lists table codes to customers.
- The APK is debug-signed for sideloading, not a Play Store release, and was
  not tested on a physical device.
