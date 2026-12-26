// TokenTable by WaitLess v4.3.0 — zero-dependency Node server.
// Serves index.html and a small JSON queue API that mirrors the exact same
// rules as the app: it extracts the QUEUE LOGIC block from index.html and
// runs that code, so the near-hotel gate, 5-minute hold, reschedule rule,
// owner-PIN hash check and check-in codes can never drift between the
// static app and this server.
//
// Run:  node server.js          (PORT env, default 3000)
// This is the path to real multi-phone sync: point every phone at this
// server and the queue is shared. State is in-memory (resets on restart);
// add a database and real owner authentication before a real restaurant.
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");

const INDEX = path.join(__dirname, "index.html");
const html = fs.readFileSync(INDEX, "utf8");
const start = html.indexOf("// === QUEUE LOGIC START ===");
const end = html.indexOf("// === QUEUE LOGIC END ===");
if (start < 0 || end < 0) throw new Error("Queue logic block not found in index.html");
const TT = new Function(html.slice(start, end) + "\nreturn TT;")();

let state = TT.seedState(Date.now());
const pinLocks = {}; // hotelId -> { fails, lockedUntil }

const SECURITY_HEADERS = {
  "Content-Security-Policy": "default-src 'self'; script-src 'unsafe-inline'; " +
    "style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; " +
    "base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), payment=()",
  "Cache-Control": "no-store"
};

function send(res, code, body, type) {
  res.writeHead(code, Object.assign({}, SECURITY_HEADERS, {
    "Content-Type": type || "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS"
  }));
  res.end(body);
}
function json(res, code, obj) {
  // Owner PIN hashes/salts never leave the server.
  send(res, code, JSON.stringify(obj, (k, v) =>
    (k === "ownerPinHash" || k === "ownerPinSalt" || k === "ownerPin" ? undefined : v)));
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
  return { id: hotel.id, name: hotel.name, area: hotel.area, cuisine: hotel.cuisine,
    rating: hotel.rating, priceForTwo: hotel.priceForTwo, hours: hotel.hours,
    lat: hotel.lat, lon: hotel.lon, bookingStatus: TT.bookingStatusOf(hotel),
    details: TT.visibleDetails(hotel, distM, Date.now()) };
}
function ownerTable(t) {
  // Owner-only: includes the printed table code for the grid/print list.
  return { id: t.id, no: t.no, seats: t.seats, code: t.code, status: t.status,
    tokenNo: t.tokenNo, partySize: t.partySize, seatedAt: t.seatedAt };
}
function customerEntry(e) {
  // Customer's own entry: check-in code is theirs; table codes never sent.
  const out = Object.assign({}, e);
  delete out.reservedTableId;
  return out;
}
function ownerQueueEntry(e) {
  // The owner never sees check-in codes or full customer ids/mobiles.
  return { id: e.id, tokenNo: e.tokenNo, name: e.name, partySize: e.partySize,
    mobileMasked: e.mobileMasked || "•••••", status: e.status, misses: e.misses,
    holdUntil: e.holdUntil, arrivedAt: e.arrivedAt, walkIn: TT.isWalkIn(e) };
}
function ownerAuth(hotelId, pin, now) {
  const hotel = TT.hotelById(state, hotelId);
  if (!hotel) return { status: 404, error: "Hotel not found." };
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

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const now = Date.now();
  TT.expireCalled(state, now);
  if (req.method === "OPTIONS") return send(res, 204, "");
  if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/index.html"))
    return send(res, 200, html, "text/html; charset=utf-8");
  if (req.method === "GET" && url.pathname === "/api/health")
    return json(res, 200, { ok: true, app: "TokenTable by WaitLess", version: "4.3.0" });
  if (req.method === "GET" && url.pathname === "/api/hotels") {
    const lat = parseFloat(url.searchParams.get("lat")), lon = parseFloat(url.searchParams.get("lon"));
    const dist = parseFloat(url.searchParams.get("dist"));
    return json(res, 200, { hotels: state.hotels.map((h) => publicHotel(h,
      Number.isFinite(lat) && Number.isFinite(lon) ? TT.haversineM(lat, lon, h.lat, h.lon)
      : Number.isFinite(dist) ? dist : null)) });
  }
  if (req.method === "POST") {
    const body = await readBody(req);
    const customerId = str(body.customerId, 40);
    const customer = { id: customerId, name: str(body.name, 40) || "Customer",
      mobile: str(body.mobile, 15) };
    const distMap = {};
    state.hotels.forEach((h) => {
      distMap[h.id] = Number.isFinite(body.lat) && Number.isFinite(body.lon)
        ? TT.haversineM(body.lat, body.lon, h.lat, h.lon)
        : Number.isFinite(body.distM) ? body.distM : null;
    });
    let r;
    switch (url.pathname) {
      case "/api/book":
        if (!TT.validName(customer.name))
          return json(res, 400, { ok: false, error: "Please enter a valid name." });
        r = TT.bookToken(state, str(body.hotelId, 10), customer, body.partySize, now);
        break;
      case "/api/cancel": r = TT.cancelToken(state, customerId); break;
      case "/api/check-in": r = TT.checkIn(state, customerId, distMap, now); break;
      case "/api/scan-table":
        r = TT.scanTableCode(state, customerId, str(body.tableCode, 30), distMap, now);
        break;
      case "/api/finish-table":
        r = TT.finishTable(state, customerId,
          body.tableCode ? str(body.tableCode, 30) : null, now);
        break;
      case "/api/reactivate": r = TT.reactivateIfWithin(state, customerId, distMap); break;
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
      case "/api/owner/queue": {
        const auth = ownerAuth(str(body.hotelId, 10), body.pin, now);
        if (!auth.ok) return json(res, auth.status, { ok: false, error: auth.error });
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
          r = TT.updateOwnerDetails(state, hotel.id, patch, now);
        }
        else if (url.pathname.endsWith("walk-in"))
          r = TT.addWalkIn(state, hotel.id, body.partySize, now);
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
        else r = { ok: true, queue: TT.activeQueue(hotel).map(ownerQueueEntry),
                   tables: TT.normalizeTables(hotel).map(ownerTable),
                   crowd: TT.effectiveCrowd(hotel).label,
                   seatedToday: hotel.seatedToday, noShowToday: hotel.noShowToday,
                   rescheduledToday: hotel.rescheduledToday,
                   tablesFree: TT.tablesFreeCount(hotel), tablesTotal: TT.tablesTotal(hotel),
                   bookingStatus: TT.bookingStatusOf(hotel),
                   ownerUpdate: TT.ownerUpdateDetails(hotel, 0, now) };
        if (r && r.entry) r = Object.assign({}, r, { entry: ownerQueueEntry(r.entry) });
        if (r && r.hotel) { r = Object.assign({}, r); delete r.hotel; }
        break;
      }
      case "/api/reset":
        if (process.env.ALLOW_DEMO_RESET !== "1")
          return json(res, 403, { ok: false, error: "Reset is disabled on this server." });
        state = TT.seedState(now); r = { ok: true, reset: true }; break;
      default: return json(res, 404, { ok: false, error: "Not found." });
    }
    if (r && r.entry && !url.pathname.startsWith("/api/owner/"))
      r = Object.assign({}, r, { entry: customerEntry(r.entry) });
    if (r && r.hotel && url.pathname !== "/api/book" && url.pathname !== "/api/check-in" &&
        url.pathname !== "/api/scan-table" && url.pathname !== "/api/finish-table") {
      r = Object.assign({}, r); delete r.hotel;
    } else if (r && r.hotel) {
      r = Object.assign({}, r, { hotel: publicHotel(r.hotel, distMap[r.hotel.id]) });
    }
    return json(res, r && r.ok ? 200 : 400, r);
  }
  return json(res, 404, { ok: false, error: "Not found." });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log("TokenTable v4.3.0 listening on http://localhost:" + PORT));
