// Rapid Dine v5.12.0 — zero-dependency Node server.
// Serves index.html and a small JSON queue API that mirrors the exact same
// rules as the app: it extracts the QUEUE LOGIC block from index.html and
// runs that code, so the near-hotel gate, 5-minute hold, reschedule rule,
// owner-PIN hash check and check-in codes can never drift between the
// static app and this server.
//
// Run:  node server.js          (PORT env, default 3000)
// LIVE multi-phone sync (v4.9.0): the client polls POST /api/sync every
// ~4s with a bearer session token (customer) and/or X-Owner-Token, and
// every action goes through /api/*, so customer and owner phones share
// one queue. CORS allows the GitHub Pages origin and the APK asset
// (file:// => Origin "null"). State is in-memory: it resets when the
// free Render service sleeps/restarts; add a database before a real
// restaurant. Closed-app push still needs FCM; polling drives alerts
// while the app is open.
"use strict";
const http = require("http");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const INDEX = path.join(__dirname, "index.html");
const html = fs.readFileSync(INDEX, "utf8");
const start = html.indexOf("// === QUEUE LOGIC START ===");
const end = html.indexOf("// === QUEUE LOGIC END ===");
if (start < 0 || end < 0) throw new Error("Queue logic block not found in index.html");
const TT = new Function(html.slice(start, end) + "\nreturn TT;")();

const VERSION = "5.12.0";
let state = TT.seedState(Date.now());
const pinLocks = {}; // hotelId -> { fails, lockedUntil }
const customerLocks = {}; // customerId -> { fails, lockedUntil }
const sessions = {}; // opaque bearer token -> { role, id, exp }
const SESSION_MS = 12 * 60 * 60 * 1000;
function issueToken(role, id, now) {
  const token = crypto.randomBytes(24).toString("hex");
  sessions[token] = { role, id, exp: (now || Date.now()) + SESSION_MS };
  return token;
}
function tokenAuth(req, header) {
  const raw = String(req.headers[header] || "");
  const token = raw.replace(/^Bearer\s+/i, "").trim();
  const sess = token && sessions[token];
  if (!sess) return null;
  if (sess.exp < Date.now()) { delete sessions[token]; return null; }
  return sess;
}

const SECURITY_HEADERS = {
  "Content-Security-Policy": "default-src 'self'; script-src 'unsafe-inline'; " +
    "style-src 'unsafe-inline'; img-src 'self' data:; media-src 'self'; " +
    "connect-src 'self' https://tokentable-waitless.onrender.com " +
    "http://localhost:* http://127.0.0.1:*; " +
    "base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), payment=()",
  "Cache-Control": "no-store"
};

// CORS: only the known app origins may call the API cross-origin —
// GitHub Pages, the APK bundled asset (file:// sends Origin "null"),
// and localhost for development. Same-origin requests need no header.
// Auth is a bearer token header (never cookies), so no credentialed
// CORS is involved.
const CORS_ORIGINS = ["https://srinath1204.github.io",
  "https://tokentable-waitless.onrender.com", "null"];
function corsOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return null;
  if (CORS_ORIGINS.includes(origin)) return origin;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return origin;
  return null;
}
function send(req, res, code, body, type) {
  const headers = Object.assign({}, SECURITY_HEADERS, {
    "Content-Type": type || "application/json; charset=utf-8",
    "Vary": "Origin"
  });
  const origin = corsOrigin(req);
  if (origin) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Headers"] =
      "Content-Type, Authorization, X-Owner-Token, X-Payment-Secret";
    headers["Access-Control-Allow-Methods"] = "GET,POST,OPTIONS";
    headers["Access-Control-Max-Age"] = "86400";
  }
  res.writeHead(code, headers);
  res.end(body);
}
function json(req, res, code, obj) {
  // Owner PIN hashes/salts never leave the server.
  send(req, res, code, JSON.stringify(obj, (k, v) =>
    (["ownerPinHash", "ownerPinSalt", "ownerPin", "pinHash", "pinSalt"].includes(k)
      ? undefined : v)));
}
function readBody(req) {
  return new Promise((resolve) => {
    let data = "";
    req.on("data", (c) => { data += c; if (data.length > 65536) req.destroy(); });
    req.on("end", () => { try { resolve(JSON.parse(data || "{}")); } catch { resolve({}); } });
  });
}
function publicHotel(hotel, distM) {
  // Live details (incl. owner-updated crowd/note/delay/tables) pass through
  // the same near-hotel gate as the app. Only the basic open/paused/closed
  // booking status is public at any distance.
  TT.normalizeHotelMeta(hotel);
  return { id: hotel.id, name: hotel.name, area: hotel.area, cuisine: hotel.cuisine,
    vegType: hotel.vegType, cuisineTags: hotel.cuisineTags,
    rating: hotel.rating, priceForTwo: hotel.priceForTwo, hours: hotel.hours,
    lat: hotel.lat, lon: hotel.lon, prefix: hotel.prefix,
    avgServeMins: TT.effectiveServeMins(hotel),
    supportPhone: hotel.supportPhone || null,
    supportEmail: hotel.supportEmail || null,
    bookingStatus: TT.bookingStatusOf(hotel),
    details: TT.visibleDetails(hotel, distM, Date.now()) };
}
function ownerTable(t) {
  // Owner-only: includes the printed table code for the grid/print list.
  return { id: t.id, no: t.no, seats: t.seats, code: t.code, status: t.status,
    entryId: t.entryId || null,
    tokenNo: t.tokenNo, partySize: t.partySize, seatedAt: t.seatedAt };
}
function customerEntry(e) {
  // Customer's own entry: check-in code is theirs; table codes never sent.
  const out = Object.assign({}, e);
  delete out.reservedTableId;
  return out;
}
function ownerQueueEntry(e, hotel) {
  // The owner never sees check-in codes or full customer ids/mobiles.
  // customerId is reduced to a walk-in marker only (UI isWalkIn check).
  return { id: e.id, tokenNo: e.tokenNo, name: e.name, partySize: e.partySize,
    customerId: TT.isWalkIn(e) ? "guest-owner" : "customer",
    mobileMasked: e.mobileMasked || "•••••",
    paymentContactMasked: TT.paymentMaskedContact(e),
    status: e.status, misses: e.misses, createdAt: e.createdAt || null,
    calledAt: e.calledAt || null,
    holdUntil: e.holdUntil, arrivedAt: e.arrivedAt, walkIn: TT.isWalkIn(e),
    tableId: e.tableId || null, tableNo: e.tableNo || null,
    reservedTableId: e.reservedTableId || null,
    seatedAt: e.seatedAt || null, finishedAt: e.finishedAt || null,
    bill: e.bill ? Object.assign(TT.billDetailsFor(hotel, e),
      { tokenRef: hotel ? TT.tokenRefFor(hotel, e) : (e.bill.tokenRef || null) }) : null };
}
// Full owner-console snapshot for ONE hotel (owner token/PIN required):
// queue + seated + recent, tables with codes, raw owner-update, stats.
function ownerHotelSnapshot(hotel, now) {
  const recent = hotel.queue.filter((e) =>
    e.status === "seated" || e.status === "cancelled")
    .slice(-12);
  const seen = {};
  const queue = TT.activeQueue(hotel).concat(recent).filter((e) =>
    seen[e.id] ? false : (seen[e.id] = true));
  TT.normalizeHotelMeta(hotel);
  return { id: hotel.id, name: hotel.name, area: hotel.area,
    cuisine: hotel.cuisine, vegType: hotel.vegType,
    cuisineTags: hotel.cuisineTags, rating: hotel.rating,
    priceForTwo: hotel.priceForTwo, hours: hotel.hours,
    lat: hotel.lat, lon: hotel.lon, prefix: hotel.prefix,
    avgServeMins: TT.effectiveServeMins(hotel), upiId: hotel.upiId || null,
    supportPhone: hotel.supportPhone || null,
    supportEmail: hotel.supportEmail || null,
    ownerUpdate: TT.normalizeOwnerUpdate(hotel),
    bookingStatus: TT.bookingStatusOf(hotel),
    queue: queue.map((e) => ownerQueueEntry(e, hotel)),
    tables: TT.normalizeTables(hotel).map(ownerTable),
    crowd: TT.effectiveCrowd(hotel).label,
    seatedToday: hotel.seatedToday, noShowToday: hotel.noShowToday,
    rescheduledToday: hotel.rescheduledToday,
    tablesFree: TT.tablesFreeCount(hotel), tablesTotal: TT.tablesTotal(hotel) };
}
function ownerAuth(hotelId, pin, now, req) {
  const hotel = TT.hotelById(state, hotelId);
  if (!hotel) return { status: 404, error: "Hotel not found." };
  if (req) {
    const sess = tokenAuth(req, "x-owner-token") ||
      tokenAuth(req, "authorization");
    if (sess && sess.role === "owner" && sess.id === hotelId)
      return { ok: true, hotel, viaToken: true };
    if (pin === undefined)
      return { status: 401, code: "auth-expired",
        error: "Owner session expired. Please log in again." };
  }
  const rec = pinLocks[hotelId] || TT.pinRecord();
  const remain = TT.pinLockRemainingMs(rec, now);
  if (remain > 0)
    return { status: 429, error: "Owner login is locked. Try again in " +
      Math.ceil(remain / 60000) + " minute(s)." };
  const ok = TT.validPin(pin) && TT.verifyOwnerPin(hotel, pin);
  const r = TT.registerPinResult(rec, ok, now);
  pinLocks[hotelId] = r.rec;
  if (!ok) return { status: 401, error: r.locked
    ? "Too many wrong PINs. Owner login is locked for 5 minutes."
    : "Wrong owner PIN." };
  return { ok: true, hotel };
}
function str(v, max) { return typeof v === "string" ? v.slice(0, max || 80) : ""; }
// Payment-gateway webhook shared secret. Set PAYMENT_WEBHOOK_SECRET in
// production; the demo default below is documented in README and must be
// changed before connecting a real gateway.
const PAYMENT_WEBHOOK_SECRET = process.env.PAYMENT_WEBHOOK_SECRET ||
  "tokentable-demo-webhook-secret";
function webhookSecretOk(req) {
  const given = String(req.headers["x-payment-secret"] || "");
  const a = crypto.createHash("sha256").update(given).digest();
  const b = crypto.createHash("sha256").update(PAYMENT_WEBHOOK_SECRET).digest();
  return crypto.timingSafeEqual(a, b);
}
function resolveCustomer(body) {
  const parsed = body.contact ? TT.parseContact(str(body.contact, 60)) : null;
  if (parsed) return { id: parsed.id, name: str(body.name, 40) || "Customer",
    mobile: parsed.type === "phone" ? parsed.value : "",
    contactMasked: parsed.masked, contactType: parsed.type };
  return { id: str(body.customerId, 60), name: str(body.name, 40) || "Customer",
    mobile: str(body.mobile, 15), contactMasked: body.contactMasked ? str(body.contactMasked, 40) : undefined };
}
function customerPinGate(customerId, pin, now) {
  const acct = TT.customerAccount(state, customerId);
  if (!acct || !acct.pinHash) return { ok: true };
  if (pin === undefined || pin === "")
    return { status: 401, error: "Please enter your PIN." };
  const rec = customerLocks[customerId] || TT.pinRecord();
  const remain = TT.pinLockRemainingMs(rec, now);
  if (remain > 0) return { status: 429,
    error: "Login is locked. Try again in " + Math.ceil(remain / 60000) + " minute(s)." };
  const ok = TT.validPin(pin) && TT.verifyCustomerPin(state, customerId, pin);
  const r = TT.registerPinResult(rec, ok, now);
  customerLocks[customerId] = r.rec;
  if (!ok) return { status: 401, error: r.locked
    ? "Too many wrong PINs. Login is locked for 5 minutes." : "Wrong PIN." };
  return { ok: true };
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const now = Date.now();
  TT.expireCalled(state, now);
  if (req.method === "OPTIONS") return send(req, res, 204, "");
  if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/index.html"))
    return send(req, res, 200, html, "text/html; charset=utf-8");
  // Party furniture seating images (v5.12.0): light green + dark tan/cognac
  // variants, strict allowlist, no traversal.
  const seatMatch = url.pathname.match(
    /^\/assets\/(furniture|furniture-dark)\/(stool|cafe2|square4|rect6|family8|banquet10)\.webp$/);
  if (req.method === "GET" && seatMatch) {
    try {
      const buf = fs.readFileSync(path.join(__dirname, "assets",
        seatMatch[1], seatMatch[2] + ".webp"));
      return send(req, res, 200, buf, "image/webp");
    } catch (e) { return json(req, res, 404, { ok: false, error: "Not found." }); }
  }
  // Short splash video + poster (v5.12.0), strict allowlist.
  if (req.method === "GET" && url.pathname === "/assets/splash.mp4") {
    try { return send(req, res, 200,
      fs.readFileSync(path.join(__dirname, "assets", "splash.mp4")), "video/mp4"); }
    catch (e) { return json(req, res, 404, { ok: false, error: "Not found." }); }
  }
  if (req.method === "GET" && url.pathname === "/assets/splash-poster.jpg") {
    try { return send(req, res, 200,
      fs.readFileSync(path.join(__dirname, "assets", "splash-poster.jpg")), "image/jpeg"); }
    catch (e) { return json(req, res, 404, { ok: false, error: "Not found." }); }
  }
  if (req.method === "GET" && url.pathname === "/api/health")
    return json(req, res, 200, { ok: true, app: "Rapid Dine", version: VERSION });
  if (req.method === "GET" && url.pathname === "/api/hotels") {
    const lat = parseFloat(url.searchParams.get("lat")), lon = parseFloat(url.searchParams.get("lon"));
    const dist = parseFloat(url.searchParams.get("dist"));
    return json(req, res, 200, { hotels: state.hotels.map((h) => publicHotel(h,
      Number.isFinite(lat) && Number.isFinite(lon) ? TT.haversineM(lat, lon, h.lat, h.lon)
      : Number.isFinite(dist) ? dist : null)) });
  }
  if (req.method === "POST") {
    const body = await readBody(req);
    if (url.pathname === "/api/payment-webhook") {
      // Gateway/PSP credit notification: verified SUCCESS for a tokenRef
      // automatically releases the token, frees the table and auto-calls
      // the next token. Duplicate webhooks are idempotent.
      if (!webhookSecretOk(req))
        return json(req, res, 401, { ok: false, code: "bad-secret",
          error: "Invalid payment webhook secret." });
      const r = TT.paymentWebhook(state, {
        tokenRef: str(body.tokenRef, 40), amount: body.amount,
        status: str(body.status, 20), utr: str(body.utr, 30) }, now);
      if (!r.ok) {
        const code = r.code === "unknown-token" ? 404
          : r.code === "amount-mismatch" || r.code === "no-bill-due" ? 409 : 400;
        return json(req, res, code, { ok: false, code: r.code, error: r.error });
      }
      return json(req, res, 200, { ok: true, duplicate: !!r.duplicate,
        released: !!r.released, tableFree: true,
        tokenNo: r.entry.tokenNo, tableNo: r.tableNo,
        amount: r.bill.amount, method: r.bill.method,
        utr: r.bill.utr || null, tokenRef: r.bill.tokenRef,
        receipt: r.receipt, autoCalled: r.autoCalled || null,
        autoCalledAlert: r.autoCalledAlert || null });
    }
    let customer = resolveCustomer(body);
    const custSess = tokenAuth(req, "authorization");
    if (custSess && custSess.role === "customer") {
      const acct0 = TT.customerAccount(state, custSess.id);
      if (acct0) customer = { id: acct0.id, name: acct0.name, mobile: "",
        contactMasked: acct0.contactMasked, contactType: acct0.contactType,
        viaToken: true };
    }
    const customerId = customer.id;
    const distMap = {};
    state.hotels.forEach((h) => {
      distMap[h.id] = Number.isFinite(body.lat) && Number.isFinite(body.lon)
        ? TT.haversineM(body.lat, body.lon, h.lat, h.lon)
        : Number.isFinite(body.distM) ? body.distM : null;
    });
    let r;
    if (url.pathname === "/api/sync") {
      // One poll returns everything the client renders, role-scoped:
      // gated hotel details (server computes the radius gate), the
      // customer's own tokens/bill/receipt, and the owner's console
      // snapshot. Other customers' entries/codes never leave here.
      const out = { ok: true, version: VERSION, mode: "live",
        serverTime: now,
        hotels: state.hotels.map((h) => publicHotel(h, distMap[h.id])),
        customer: null, owner: null };
      if (customerId && TT.customerAccount(state, customerId)) {
        // Rescheduled tokens reactivate automatically on poll when the
        // customer is back inside the radius (server-side, v4.9.0).
        const re = TT.reactivateIfWithin(state, customerId, distMap);
        if (re.ok) out.reactivated = (re.reactivated || []).map((x) =>
          ({ hotelId: x.hotel.id, tokenNo: x.entry.tokenNo,
             position: x.position }));
        const gate = customer.viaToken ? { ok: true }
          : customerPinGate(customerId, body.pin, now);
        if (!gate.ok) return json(req, res, gate.status,
          { ok: false, error: gate.error });
        const acct = TT.customerAccount(state, customerId);
        out.customer = { account: TT.publicCustomer(acct),
          tokens: TT.tokensFor(state, customerId).map((f) => {
            const details = TT.myTokenDetails(f.hotel, f.entry,
              distMap[f.hotel.id], now);
            // Demo-location testing only: the called customer near the
            // hotel may tap their assigned table code (labelled demo in
            // the UI; in real use the code is printed on the table).
            if (body.demo === true && f.entry.status === "called" &&
                !details.locked && f.entry.reservedTableId) {
              const t = TT.tableById(f.hotel, f.entry.reservedTableId);
              if (t) details.demoTableCode = t.code;
            }
            const entry = customerEntry(f.entry);
            entry.reservedTableNo = details.reservedTableNo || null;
            return { hotelId: f.hotel.id, hotelName: f.hotel.name,
              entry, details, bill: TT.billDetailsFor(f.hotel, f.entry) };
          }),
          receipt: TT.latestReceiptFor(state, customerId),
          support: TT.supportThread(state,
            { id: customerId, name: acct.name,
              contactMasked: acct.contactMasked }, now),
          supportThreads: TT.supportThreadsForCustomer(state, customerId) };
      }
      const ownerSess = tokenAuth(req, "x-owner-token");
      const ownerHotelId = ownerSess && ownerSess.role === "owner"
        ? ownerSess.id : (body.ownerHotelId ? str(body.ownerHotelId, 10) : null);
      if (ownerHotelId) {
        const auth = ownerAuth(ownerHotelId, body.ownerPin, now, req);
        if (!auth.ok) {
          if (auth.code === "auth-expired") out.ownerAuthExpired = true;
          else return json(req, res, auth.status,
            { ok: false, error: auth.error });
        } else out.owner = { hotel: ownerHotelSnapshot(auth.hotel, now),
          supportThreads: TT.supportThreadsForOwner(state, auth.hotel.id) };
      }
      return json(req, res, 200, out);
    }
    if (url.pathname === "/api/auth/owner") {
      const auth = ownerAuth(str(body.hotelId, 10), body.pin, now);
      if (!auth.ok) return json(req, res, auth.status,
        { ok: false, error: auth.error });
      return json(req, res, 200, { ok: true,
        token: issueToken("owner", auth.hotel.id, now),
        hotel: { id: auth.hotel.id, name: auth.hotel.name,
          area: auth.hotel.area } });
    }
    if (url.pathname === "/api/auth/customer") {
      const parsed = TT.parseContact(str(body.contact, 60));
      if (!parsed) return json(req, res, 400, { ok: false,
        error: "Please enter a valid Email ID or 10-digit phone number." });
      const acct = TT.customerAccount(state, parsed.id);
      // v5.12.0: fresh login is name + mobile/Email only, PIN never asked.
      // Only auto-lock UNLOCK (unlock:true) verifies a Settings-set PIN.
      if (body.unlock === true && acct && acct.pinHash) {
        const gate = customerPinGate(parsed.id, body.pin, now);
        if (!gate.ok) return json(req, res, gate.status, { ok: false, error: gate.error });
        return json(req, res, 200, { ok: true, isNew: false,
          token: issueToken("customer", parsed.id, now),
          customer: TT.publicCustomer(acct) });
      }
      r = TT.customerAuth(state, { name: str(body.name, 40),
        contact: body.contact }, now);
      if (r.ok) r = Object.assign({}, r,
        { token: issueToken("customer", parsed.id, now) });
      return json(req, res, r.ok ? 200 : 400, r);
    }
    if (url.pathname === "/api/auth/customer/pin") {
      // Set/change/remove the optional customer PIN (Profile).
      const parsed2 = TT.parseContact(str(body.contact, 60));
      const cid = parsed2 ? parsed2.id : str(body.customerId, 60);
      const acct2 = TT.customerAccount(state, cid);
      if (!acct2) return json(req, res, 404, { ok: false, error: "Account not found." });
      const viaTok = custSess && custSess.role === "customer" && custSess.id === cid;
      if (acct2.pinHash && !viaTok) {
        const gate2 = customerPinGate(cid, body.currentPin, now);
        if (!gate2.ok) return json(req, res, gate2.status, { ok: false, error: gate2.error });
      }
      const rr = body.remove === true
        ? TT.removeCustomerPin(state, cid)
        : TT.setCustomerPin(state, cid, body.pin, body.confirmPin, null, now);
      return json(req, res, rr.ok ? 200 : 400, rr);
    }
    if (url.pathname === "/api/support/send") {
      // Customer Care chat: customer session token required, thread is
      // scoped to that customer only. Auto-reply is instant; the token
      // hotel's owner can also reply from the console inbox.
      if (!customer.viaToken || !TT.customerAccount(state, customerId))
        return json(req, res, 401, { ok: false, code: "auth-expired",
          error: "Please log in again to chat with support." });
      const sr = TT.supportSend(state,
        { id: customerId, name: customer.name,
          contactMasked: customer.contactMasked },
        str(body.topic, 20), str(body.text, 500), now,
        body.hotelId ? str(body.hotelId, 10) : null);
      return json(req, res, sr.ok ? 200 : 400,
        sr.ok ? { ok: true, thread: sr.thread, reply: sr.reply } : sr);
    }
    if (url.pathname === "/api/owner/register") {
      const r0 = TT.registerHotel(state, { name: str(body.name, 60), area: str(body.area, 60),
        contact: str(body.contact, 60), cuisine: str(body.cuisine, 40),
        vegType: str(body.vegType, 20),
        cuisineTags: Array.isArray(body.cuisineTags)
          ? body.cuisineTags.slice(0, 4).map((t) => str(t, 30)) : [],
        pin: body.pin, confirmPin: body.confirmPin, generatePin: body.generatePin === true }, now);
      if (!r0.ok) return json(req, res, 400, r0);
      // generatedPin is returned ONCE to the registering owner only.
      return json(req, res, 200, { ok: true, hotelId: r0.hotel.id, hotelName: r0.hotel.name,
        token: issueToken("owner", r0.hotel.id, now),
        generatedPin: r0.generatedPin || undefined });
    }
    if (url.pathname === "/api/owner/forgot-pin") {
      const r0 = TT.resetOwnerPinDemo(state, str(body.hotelId, 10), str(body.contact, 60));
      if (!r0.ok) return json(req, res, 400, r0);
      return json(req, res, 200, { ok: true, hotelId: r0.hotel.id, generatedPin: r0.generatedPin, demo: true });
    }
    if (url.pathname === "/api/owner/change-pin") {
      const auth0 = ownerAuth(str(body.hotelId, 10), body.currentPin, now, req);
      if (!auth0.ok) return json(req, res, auth0.status, { ok: false, error: auth0.error });
      const r0 = TT.changeOwnerPin(state, str(body.hotelId, 10),
        body.currentPin, body.newPin, body.confirmPin);
      return json(req, res, r0.ok ? 200 : 400,
        r0.ok ? { ok: true, hotelId: r0.hotel.id } : r0);
    }
    switch (url.pathname) {
      case "/api/book": {
        if (!TT.validName(customer.name))
          return json(req, res, 400, { ok: false, error: "Please enter a valid name." });
        const gate = customer.viaToken ? { ok: true }
          : customerPinGate(customerId, body.pin, now);
        if (!gate.ok) return json(req, res, gate.status, { ok: false, error: gate.error });
        r = TT.bookToken(state, str(body.hotelId, 10), customer, body.partySize, now);
        break;
      }
      case "/api/cancel":
        r = TT.cancelToken(state, customerId, now, body.hotelId ? str(body.hotelId, 10) : undefined);
        break;
      case "/api/check-in":
        r = TT.checkIn(state, customerId, distMap, now, body.hotelId ? str(body.hotelId, 10) : undefined);
        break;
      case "/api/scan-table":
        r = TT.scanTableCode(state, customerId, str(body.tableCode, 30), distMap, now,
          body.hotelId ? str(body.hotelId, 10) : undefined);
        break;
      case "/api/finish-table":
        r = TT.finishTable(state, customerId,
          body.tableCode ? str(body.tableCode, 30) : null, now,
          body.hotelId ? str(body.hotelId, 10) : undefined);
        break;
      case "/api/reactivate":
        r = TT.reactivateIfWithin(state, customerId, distMap,
          body.hotelId ? str(body.hotelId, 10) : undefined);
        if (r && r.reactivated) r = Object.assign({}, r, {
          reactivated: r.reactivated.map((x) => ({ hotelId: x.hotel.id,
            entry: customerEntry(x.entry), position: x.position })) });
        break;
      case "/api/pay-intent": {
        r = TT.customerPayIntent(state, customerId, str(body.hotelId, 10),
          str(body.method, 10), now, str(body.utr, 30));
        break;
      }
      case "/api/my-tokens": {
        const list = TT.tokensFor(state, customerId);
        r = { ok: true, tokens: list.map((f) => ({ hotelId: f.hotel.id,
          hotelName: f.hotel.name, entry: customerEntry(f.entry),
          details: TT.myTokenDetails(f.hotel, f.entry, distMap[f.hotel.id], now),
          bill: TT.billDetailsFor(f.hotel, f.entry) })) };
        break;
      }
      case "/api/my-token": {
        const found = TT.currentTokenFor(state, customerId);
        if (!found) { r = { ok: false, error: "No active token." }; break; }
        const details = TT.myTokenDetails(found.hotel, found.entry, distMap[found.hotel.id], now);
        r = { ok: true, hotelId: found.hotel.id, entry: customerEntry(found.entry), details };
        break;
      }
      case "/api/owner/call-next":
      case "/api/owner/seat":
      case "/api/owner/no-show":
      case "/api/owner/update":
      case "/api/owner/walk-in":
      case "/api/owner/table":
      case "/api/owner/bill":
      case "/api/owner/order":
      case "/api/owner/upi":
      case "/api/owner/confirm-payment":
      case "/api/owner/cancel":
      case "/api/owner/reactivate":
      case "/api/owner/support-reply":
      case "/api/owner/simulate-gpay":
      case "/api/owner/queue": {
        const auth = ownerAuth(str(body.hotelId, 10), body.pin, now, req);
        if (!auth.ok) return json(req, res, auth.status, { ok: false, error: auth.error });
        const hotel = auth.hotel;
        if (url.pathname.endsWith("call-next")) r = TT.callNext(state, hotel.id, now);
        else if (url.pathname.endsWith("seat"))
          r = TT.seatToken(state, hotel.id, str(body.entryId, 20), str(body.code, 6),
            body.tableId ? str(body.tableId, 30) : null, now);
        else if (url.pathname.endsWith("no-show"))
          r = TT.missToken(state, hotel.id, str(body.entryId, 20), now);
        else if (url.pathname.endsWith("update")) {
          // Owner-only: kitchen speed/delay, note, booking status, auto-call.
          // Crowd/tables are automatic from table scans, never hand-set.
          const patch = {};
          if (body.bookingStatus !== undefined) patch.bookingStatus = str(body.bookingStatus, 20);
          if (body.autoCall !== undefined) patch.autoCall = body.autoCall === true;
          ["kitchenMinsPerToken", "kitchenDelayMins"].forEach((k) => {
            if (body[k] !== undefined) patch[k] = Number(body[k]);
          });
          if (body.note !== undefined) patch.note = str(body.note, 200);
          if (body.supportPhone !== undefined) patch.supportPhone = str(body.supportPhone, 20);
          if (body.supportEmail !== undefined) patch.supportEmail = str(body.supportEmail, 60);
          // Public listing facts: Pure Veg / Non-Veg + cuisine tags.
          if (body.vegType !== undefined) patch.vegType = str(body.vegType, 20);
          if (body.cuisineTags !== undefined)
            patch.cuisineTags = Array.isArray(body.cuisineTags)
              ? body.cuisineTags.slice(0, 4).map((t) => str(t, 30)) : [];
          r = TT.updateOwnerDetails(state, hotel.id, patch, now);
          if (r.ok && patch.autoCall === true) {
            const ac = TT.maybeAutoCall(state, hotel, now);
            if (ac) r = Object.assign({}, r, { autoCalled: ac.tokenNo,
              autoCalledAlert: TT.calledAlert(hotel, ac) });
          }
        }
        else if (url.pathname.endsWith("walk-in")) {
          r = TT.addWalkIn(state, hotel.id, body.partySize, now);
          if (r.ok) { const ac = TT.maybeAutoCall(state, hotel, now);
            if (ac) r = Object.assign({}, r, { autoCalled: ac.tokenNo,
              autoCalledAlert: TT.calledAlert(hotel, ac) }); }
        }
        else if (url.pathname.endsWith("table")) {
          const action = str(body.action, 20);
          if (action === "set")
            r = TT.ownerSetTable(state, hotel.id, str(body.tableId, 30), str(body.status, 20), now);
          else if (action === "add")
            r = TT.ownerAddTable(state, hotel.id, Number(body.seats) || 4, now);
          else if (action === "remove")
            r = TT.ownerRemoveTable(state, hotel.id, str(body.tableId, 30));
          else r = { ok: false, error: "Unknown table action." };
          if (r && r.table) r = Object.assign({}, r, { table: ownerTable(r.table) });
        }
        else if (url.pathname.endsWith("order")) {
          const action = str(body.action, 20), entryId = str(body.entryId, 20);
          if (action === "add") r = TT.addOrderItem(state, hotel.id, entryId,
            str(body.name, 60), body.qty, body.rate, now);
          else if (action === "qty") r = TT.updateOrderItemQty(state, hotel.id, entryId,
            str(body.itemId, 30), body.delta, now);
          else if (action === "remove") r = TT.removeOrderItem(state, hotel.id, entryId,
            str(body.itemId, 30), now);
          else if (action === "gst") r = TT.setBillGst(state, hotel.id, entryId,
            body.gstPct === "" || body.gstPct === null ? "" : Number(body.gstPct), now);
          else r = { ok: false, error: "Unknown order action." };
          if (r && r.bill) r = Object.assign({}, r, { bill: TT.billDetailsFor(hotel, r.entry) });
        }
        else if (url.pathname.endsWith("bill"))
          r = TT.setBill(state, hotel.id, str(body.entryId, 20), body.amount, now);
        else if (url.pathname.endsWith("upi"))
          r = TT.setHotelUpiId(state, hotel.id, str(body.upiId, 60));
        else if (url.pathname.endsWith("confirm-payment"))
          r = TT.confirmPayment(state, hotel.id, str(body.entryId, 20),
            str(body.method, 10), now);
        else if (url.pathname.endsWith("cancel"))
          r = TT.cancelEntryByOwner(state, hotel.id, str(body.entryId, 20), now);
        else if (url.pathname.endsWith("support-reply"))
          r = TT.supportOwnerReply(state, hotel.id,
            str(body.customerId, 80), str(body.text, 500), now);
        else if (url.pathname.endsWith("simulate-gpay"))
          r = TT.simulateGpaySuccess(state, hotel.id, str(body.entryId, 20), now);
        else if (url.pathname.endsWith("reactivate")) {
          const e0 = hotel.queue.find((x) => x.id === str(body.entryId, 20));
          if (e0 && e0.status === "rescheduled") {
            e0.status = "waiting";
            r = { ok: true, entry: e0,
              position: TT.positionOf(hotel, e0.id) };
          } else r = { ok: false, error: "Token not found." };
        }
        else r = { ok: true, queue: TT.activeQueue(hotel).map((e) => ownerQueueEntry(e, hotel)),
                   seated: hotel.queue.filter((e) => e.status === "seated")
                     .map((e) => ownerQueueEntry(e, hotel)),
                   tables: TT.normalizeTables(hotel).map(ownerTable),
                   crowd: TT.effectiveCrowd(hotel).label,
                   seatedToday: hotel.seatedToday, noShowToday: hotel.noShowToday,
                   rescheduledToday: hotel.rescheduledToday,
                   tablesFree: TT.tablesFreeCount(hotel), tablesTotal: TT.tablesTotal(hotel),
                   bookingStatus: TT.bookingStatusOf(hotel),
                   upiId: hotel.upiId || null,
                   ownerUpdateRaw: TT.normalizeOwnerUpdate(hotel),
                   ownerUpdate: TT.ownerUpdateDetails(hotel, 0, now) };
        if (r && r.entry) r = Object.assign({}, r, { entry: ownerQueueEntry(r.entry, hotel) });
        if (r && r.hotel) { r = Object.assign({}, r); delete r.hotel; }
        break;
      }
      case "/api/reset":
        if (process.env.ALLOW_DEMO_RESET !== "1")
          return json(req, res, 403, { ok: false, error: "Reset is disabled on this server." });
        const customers = state.customers || {}; state = TT.seedState(now); state.customers = customers;
        Object.keys(sessions).forEach((k) => delete sessions[k]);
        r = { ok: true, reset: true }; break;
      default: return json(req, res, 404, { ok: false, error: "Not found." });
    }
    if (r && r.existing) r = Object.assign({}, r, { existing: {
      hotelId: r.existing.hotel.id, tokenNo: r.existing.entry.tokenNo } });
    if (r && r.entry && !url.pathname.startsWith("/api/owner/"))
      r = Object.assign({}, r, { entry: customerEntry(r.entry) });
    if (r && r.hotel && url.pathname !== "/api/book" && url.pathname !== "/api/check-in" &&
        url.pathname !== "/api/scan-table" && url.pathname !== "/api/finish-table") {
      r = Object.assign({}, r); delete r.hotel;
    } else if (r && r.hotel) {
      r = Object.assign({}, r, { hotel: publicHotel(r.hotel, distMap[r.hotel.id]) });
    }
    return json(req, res, r && r.ok ? 200 : 400, r);
  }
  return json(req, res, 404, { ok: false, error: "Not found." });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log("Rapid Dine v" + VERSION + " listening on http://localhost:" + PORT));
