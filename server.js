// TokenTable by WaitLess v4.0.0 — zero-dependency Node server.
// Serves index.html and a small JSON queue API that mirrors the exact same
// rules as the app: it extracts the QUEUE LOGIC block from index.html and
// runs that code, so the 500 m gate, 5-minute hold and reschedule rule can
// never drift between the static app and this server.
//
// Run:  node server.js          (PORT env, default 3000)
// This is the path to real multi-phone sync: point every phone at this
// server and the queue is shared. State is in-memory (resets on restart);
// add a database before using it for a real restaurant.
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

function send(res, code, body, type) {
  res.writeHead(code, { "Content-Type": type || "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS" });
  res.end(body);
}
function json(res, code, obj) {
  // Never send owner PINs back over the API.
  send(res, code, JSON.stringify(obj, (k, v) => (k === "ownerPin" ? undefined : v)));
}
function readBody(req) {
  return new Promise((resolve) => {
    let data = "";
    req.on("data", (c) => { data += c; if (data.length > 1e6) req.destroy(); });
    req.on("end", () => { try { resolve(JSON.parse(data || "{}")); } catch { resolve({}); } });
  });
}
function publicHotel(hotel, distM) {
  // Live details pass through the same 500 m gate as the app.
  return { id: hotel.id, name: hotel.name, area: hotel.area, cuisine: hotel.cuisine,
    rating: hotel.rating, priceForTwo: hotel.priceForTwo, hours: hotel.hours,
    lat: hotel.lat, lon: hotel.lon, details: TT.visibleDetails(hotel, distM) };
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const now = Date.now();
  TT.expireCalled(state, now);
  if (req.method === "OPTIONS") return send(res, 204, "");
  if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/index.html"))
    return send(res, 200, html, "text/html; charset=utf-8");
  if (req.method === "GET" && url.pathname === "/api/health")
    return json(res, 200, { ok: true, app: "TokenTable by WaitLess", version: "4.0.0" });
  if (req.method === "GET" && url.pathname === "/api/hotels") {
    // ?lat=&lon= for real GPS distance, or ?dist= metres (demo).
    const lat = parseFloat(url.searchParams.get("lat")), lon = parseFloat(url.searchParams.get("lon"));
    const dist = parseFloat(url.searchParams.get("dist"));
    return json(res, 200, { hotels: state.hotels.map((h) => publicHotel(h,
      Number.isFinite(lat) && Number.isFinite(lon) ? TT.haversineM(lat, lon, h.lat, h.lon)
      : Number.isFinite(dist) ? dist : null)) });
  }
  if (req.method === "POST") {
    const body = await readBody(req);
    const customer = { id: body.customerId, name: body.name || "Guest" };
    const distMap = {};
    state.hotels.forEach((h) => {
      distMap[h.id] = Number.isFinite(body.lat) && Number.isFinite(body.lon)
        ? TT.haversineM(body.lat, body.lon, h.lat, h.lon)
        : Number.isFinite(body.distM) ? body.distM : null;
    });
    let r;
    switch (url.pathname) {
      case "/api/book": r = TT.bookToken(state, body.hotelId, customer, body.partySize, now); break;
      case "/api/cancel": r = TT.cancelToken(state, body.customerId); break;
      case "/api/check-in": r = TT.checkIn(state, body.customerId, distMap, now); break;
      case "/api/reactivate": r = TT.reactivateIfWithin(state, body.customerId, distMap); break;
      case "/api/my-token": {
        const found = TT.activeTokenFor(state, body.customerId);
        r = found ? { ok: true, hotelId: found.hotel.id, entry: found.entry,
          position: TT.positionOf(found.hotel, found.entry.id),
          details: TT.visibleDetails(found.hotel, distMap[found.hotel.id]) }
          : { ok: false, error: "No active token." };
        break;
      }
      // Owner actions (demo PIN check, same demo PINs as the app).
      case "/api/owner/call-next":
      case "/api/owner/seat":
      case "/api/owner/no-show":
      case "/api/owner/queue": {
        const hotel = TT.hotelById(state, body.hotelId);
        if (!hotel) return json(res, 404, { ok: false, error: "Hotel not found." });
        if (String(body.pin || "") !== hotel.ownerPin)
          return json(res, 401, { ok: false, error: "Wrong owner PIN." });
        if (url.pathname.endsWith("call-next")) r = TT.callNext(state, body.hotelId, now);
        else if (url.pathname.endsWith("seat")) r = TT.seatToken(state, body.hotelId, body.entryId);
        else if (url.pathname.endsWith("no-show")) r = TT.missToken(state, body.hotelId, body.entryId, now);
        else r = { ok: true, queue: TT.activeQueue(hotel), seatedToday: hotel.seatedToday,
                   noShowToday: hotel.noShowToday, rescheduledToday: hotel.rescheduledToday,
                   tablesFree: hotel.tablesFree };
        break;
      }
      case "/api/reset": state = TT.seedState(now); r = { ok: true, reset: true }; break;
      default: return json(res, 404, { ok: false, error: "Not found." });
    }
    return json(res, r && r.ok ? 200 : 400, r);
  }
  return json(res, 404, { ok: false, error: "Not found." });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log("TokenTable v4.0.0 listening on http://localhost:" + PORT));
