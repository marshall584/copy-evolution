// Copy Evolution API: stores drawings, selections and settings in Netlify Blobs.
import { getStore } from "@netlify/blobs";

const SEED = "442,174 441,178 438,184 431,190 423,194 412,199 400,202 386,205 371,207 355,209 339,209 321,209 306,207 291,205 277,203 264,198 253,194 244,189 238,184 235,179 233,173 234,167 238,162 244,156 254,151 264,147 276,144 290,141 305,139 321,137 338,137 355,137 371,139 386,141 400,144 412,148 423,152 432,156 438,162 442,167 443,173;513,158 512,162 511,165 509,169 506,172 501,176 496,179 492,181 486,182 480,182 472,183 466,182 461,181 455,180 450,178 445,175 440,173 437,169 434,166 434,162 432,158 433,155 435,150 437,146 440,143 444,141 450,138 455,135 460,135 466,134 473,132 480,134 486,135 491,136 496,138 502,140 505,143 509,147 511,150 513,154 513,158;488,150 488,153 485,154 483,153 481,152 480,150 481,148 483,146 485,146 487,148 488,150;493,168 497,168 499,170 502,170 505,169 508,168 509,166;238,163 230,162 221,161 212,162 203,163 194,163 185,164 177,166 169,169 160,171 152,175 144,179 136,183 128,188 119,193 111,198 104,205 95,212 88,218;243,190 234,189 226,189 218,188 210,187 201,188 192,188 184,189 175,191 167,192 158,194 150,196 141,198 132,200 123,203 115,207 106,210 97,214 88,219;393,204 397,209 399,212 402,217 405,222 409,226 411,230 409,235 407,240 405,245 403,250 401,255 399,260;399,260 402,261 404,261 406,262 409,263 410,264 413,264;399,260 400,262 401,263 403,264 405,267 405,268 407,270;400,260 397,261 396,262 394,264 393,265 390,267 389,268;419,204 421,209 424,213 427,217 429,221 433,226 436,230 434,235 432,240 430,244 428,250 426,255 424,260;424,260 427,261 429,261 431,262 434,263 436,263 438,264;424,260 425,262 427,263 427,265 430,267 431,268 432,270;424,259 422,261 420,262 419,264 417,265 415,267 414,268;278,204 275,208 272,213 269,218 266,222 263,226 260,230 261,235 264,240 266,245 268,250 269,254 272,260;272,260 269,261 267,261 264,262 263,262 261,263 258,264;272,260 271,261 270,263 268,265 266,266 266,269 264,270;272,260 274,261 275,262 277,264 279,266 280,267 282,268;303,204 300,209 297,212 294,217 291,221 288,226 285,230 287,235 288,240 291,244 293,250 295,255 297,260;297,260 294,261 292,261 290,262 288,263 285,263 283,264;297,260 295,261 294,263 294,265 291,267 290,268 289,270;297,260 298,261 300,263 302,264 304,265 305,266 307,268";
const DEFAULT_TRAITS = ["the longest neck","the longest legs","the longest tail","the biggest head","the roundest body","the spikiest back","the biggest eyes","the shortest legs","the tallest stance","the most toes"];
const ID = /^[A-Za-z0-9_-]{1,40}$/;
const store = () => getStore({ name: "copy-evolution", consistency: "strong" });
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const fail = (error, status = 400) => json({ error }, status);
const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

async function sha(text) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(b)].slice(0, 12).map(x => x.toString(16).padStart(2, "0")).join("");
}
// One action of each kind per visitor every few seconds (visitor = hashed IP, never stored raw).
async function cooldown(st, context, kind, ms) {
  const key = "rl/" + kind + "/" + await sha("ce:" + (context.ip || "unknown"));
  const last = Number(await st.get(key)) || 0, now = Date.now();
  if (now - last < ms) return false;
  await st.set(key, String(now));
  return true;
}
function cleanStrokes(s) {
  if (typeof s !== "string" || !s || s.length > 200000 || !/^[0-9, ;]+$/.test(s)) return null;
  const out = s.split(";").map(st => st.trim().split(/ +/).map(p => p.split(",").map(Number))
    .filter(p => p.length === 2 && p[0] >= 0 && p[0] <= 600 && p[1] >= 0 && p[1] <= 400).map(p => p.join(",")).join(" ")).filter(Boolean);
  return out.length ? out.join(";") : null;
}
function cleanCfg(v) {
  v = v && typeof v === "object" ? v : {};
  const tr = Array.isArray(v.traits) ? v.traits.filter(t => t && typeof t.n === "string" && t.n.trim()).slice(0, 60).map(t => ({ n: t.n.trim().slice(0, 60), on: t.on !== false })) : [];
  return {
    traits: tr.length ? tr : DEFAULT_TRAITS.map(n => ({ n, on: true })),
    min: Number.isFinite(+v.min) && v.min !== null && v.min !== "" ? Math.min(200, Math.max(2, Math.round(+v.min))) : 12,
    pins: cleanPins(v),
  };
}
// Per-island "use this trait today" overrides. An older single override counts as the Home island's.
function cleanPins(v) {
  const ok = p => p && typeof p.n === "string" && /^\d{4}-\d\d-\d\d$/.test(p.date || "");
  const out = {};
  if (v.pins && typeof v.pins === "object") for (const [k, p] of Object.entries(v.pins).slice(0, 12)) if (ISLE.test(k) && ok(p)) out[k] = { n: p.n.slice(0, 60), date: p.date };
  if (!out.home && ok(v.pin)) out.home = { n: v.pin.n.slice(0, 60), date: v.pin.date };
  return out;
}

/* Islands. Every drawing lives on its parent's island; 5% of copies drift. While fewer than
   MAX_ISLANDS islands have living drawings, a drifting copy founds a new one; otherwise it migrates. */
const MAX_ISLANDS = 3, DRIFT = 0.05, ISLE = /^[a-z0-9]{1,12}$/;
const ISLE_NAMES = ["Fern Island","Basalt Island","Mango Island","Driftwood Island","Cinder Island","Moss Island","Tidepool Island","Pumice Island","Kelp Island","Thistle Island","Lagoon Island","Sandbar Island"];
function cleanIslands(v) {
  const out = { home: { name: "Home Island", t: 0, k: 0 } };
  if (v && typeof v === "object") for (const [id, x] of Object.entries(v).slice(0, 200)) {
    if (!ISLE.test(id) || !x || typeof x !== "object") continue;
    out[id] = { name: typeof x.name === "string" && x.name.trim() ? x.name.trim().slice(0, 40) : id === "home" ? "Home Island" : "Island", t: Number(x.t) || 0, k: Number(x.k) || 0 };
  }
  return out;
}
async function keys(st, prefix) {
  const { blobs } = await st.list({ prefix });
  return blobs.map(b => b.key.slice(prefix.length)).sort();
}

/* Populations. The original public population keeps its original keys, so nothing already drawn moves.
   Every classroom, and every fresh start, lives under p/<room>/<run>/. */
const ROOM = /^[a-z0-9-]{1,40}$/;
const prefix = (room, run) => (room === "main" && run === 0 ? "" : `p/${room}/${run}/`);
const cfgKey = room => (room === "main" ? "cfg" : "rcfg/" + room);
async function getRoom(st, id) {
  const m = await st.get("meta/" + id, { type: "json" });
  if (id === "main") return { id, name: null, run: 0, runs: [], ...(m || {}) };
  return m ? { id, run: 0, runs: [], ...m } : null;
}
const saveRoom = (st, r) => st.setJSON("meta/" + r.id, { name: r.name ?? null, keyHash: r.keyHash, created: r.created, run: r.run, runs: r.runs });
const publicRoom = r => ({ id: r.id, name: r.name, run: r.run, runs: r.runs });
function newKey() {
  const a = "abcdefghjkmnpqrstuvwxyz23456789", b = crypto.getRandomValues(new Uint8Array(12));
  const k = [...b].map(x => a[x % a.length]).join("");
  return k.slice(0, 4) + "-" + k.slice(4, 8) + "-" + k.slice(8);
}
const slug = name => (name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 28) || "class") + "-" + Math.random().toString(36).slice(2, 6);

async function state(st, url, room, role) {
  const r = url.searchParams.get("run");
  const run = r !== null && /^\d+$/.test(r) && +r < room.run ? +r : room.run;
  const pre = prefix(room.id, run);
  let [cs, vs, ds, gs] = await Promise.all(["c/", "v/", "d/", "g/"].map(x => keys(st, pre + x)));
  if (!cs.length && run === room.run) { await st.setJSON(pre + "c/seed", { p: null, s: SEED, t: 0 }); cs = ["seed"]; }
  const cfgRaw = await st.get(cfgKey(room.id), { type: "json" });
  const islands = cleanIslands(await st.get(pre + "islands", { type: "json" }));
  const ver = await sha([cs.join(), vs.join(), ds.join(), gs.join(), JSON.stringify(cfgRaw || {}), JSON.stringify(islands), JSON.stringify(publicRoom(room)), run, role || ""].join("|"));
  if (url.searchParams.get("ver") === ver) return json({ same: true, ver });
  // A cached copy of every drawing, so each request reads one blob instead of hundreds.
  const snap = (await st.get(pre + "snap", { type: "json" })) || { c: {} };
  const missing = cs.filter(id => !snap.c[id]);
  for (let i = 0; i < missing.length; i += 25) {
    await Promise.all(missing.slice(i, i + 25).map(async id => {
      const v = await st.get(pre + "c/" + id, { type: "json" });
      if (v) snap.c[id] = { p: typeof v.p === "string" ? v.p : null, s: v.s, t: Number(v.t) || 0, i: typeof v.i === "string" && ISLE.test(v.i) ? v.i : "home" };
    }));
  }
  if (missing.length) await st.setJSON(pre + "snap", snap);
  const votes = {};
  for (const v of vs) { const id = v.split("/")[0]; votes[id] = (votes[id] || 0) + 1; }
  const dead = new Set(ds), gone = new Set(gs);
  const creatures = cs.filter(id => snap.c[id]).map(id => {
    const c = snap.c[id], g = gone.has(id);
    return { id, p: c.p, t: c.t, i: c.i || "home", s: g && !role ? "" : c.s, dead: dead.has(id), gone: g, sel: votes[id] || 0 };
  });
  return json({ ver, creatures, islands, cfg: cleanCfg(cfgRaw), room: publicRoom(room), viewing: run, role });
}

export default async (req, context) => {
  const st = store();
  const url = new URL(req.url);
  const route = url.pathname.replace(/^\/api\/?/, "");
  const roomId = (url.searchParams.get("class") || "main").toLowerCase();
  if (!ROOM.test(roomId)) return fail("This classroom link isn't valid.", 404);
  let body = {};
  if (req.method === "POST") {
    const text = await req.text();
    if (text.length > 250000) return fail("That drawing is too big to save.", 413);
    try { body = JSON.parse(text || "{}"); } catch { return fail("Bad request."); }
  }
  try {
    const room = await getRoom(st, roomId);
    if (!room) return fail("This classroom link isn't valid. Ask your teacher for a new one.", 404);
    const master = process.env.ADMIN_KEY || "", given = req.headers.get("x-admin-key") || "";
    const role = master && given === master ? "master" : room.keyHash && given && (await sha(room.id + ":" + given)) === room.keyHash ? "teacher" : null;
    const pre = prefix(room.id, room.run);
    const target = typeof body.c === "string" && ID.test(body.c) ? body.c : null;
    const exists = async id => !!(await st.getMetadata(pre + "c/" + id));
    // Classrooms often share one internet address, so the spam limits only apply to the public population.
    const limit = (kind, ms) => (room.id === "main" ? cooldown(st, context, kind, ms) : true);

    if (req.method === "GET" && route === "state") return state(st, url, room, role);
    if (req.method === "GET" && route === "admin/rooms") {
      if (role !== "master") return fail("Only the site owner can manage classrooms.", 403);
      const ids = (await keys(st, "meta/")).filter(id => id !== "main");
      const rooms = (await Promise.all(ids.map(id => getRoom(st, id)))).filter(Boolean).map(r => ({ ...publicRoom(r), created: r.created || 0 }));
      return json({ rooms: rooms.sort((a, b) => b.created - a.created) });
    }
    if (req.method !== "POST") return fail("Not found.", 404);
    switch (route) {
      case "creature": {
        const s = cleanStrokes(body.s);
        if (!s) return fail("That drawing couldn't be read.");
        if (typeof body.p !== "string" || !ID.test(body.p) || !(await exists(body.p))) return fail("The drawing you copied is no longer in this run. Reload the page.");
        if (!(await limit("c", 10000))) return fail("Please wait a few seconds before submitting another copy.", 429);
        const id = rid();
        const parent = await st.get(pre + "c/" + body.p, { type: "json" });
        let island = parent && typeof parent.i === "string" && ISLE.test(parent.i) ? parent.i : "home", drift = null;
        if (Math.random() < DRIFT) {
          // ci/<island>/<drawing> keys record every drawing's island, so this count is always current.
          const [members, ds, gs, raw] = await Promise.all([keys(st, pre + "ci/"), keys(st, pre + "d/"), keys(st, pre + "g/"), st.get(pre + "islands", { type: "json" })]);
          const isl = cleanIslands(raw), off = new Set([...ds, ...gs]);
          const living = new Set(["home", island, ...members.map(m => m.split("/")).filter(([, x]) => !off.has(x)).map(([i]) => i)]);
          if (living.size < MAX_ISLANDS) {
            const used = new Set(Object.values(isl).map(x => x.name)), free = ISLE_NAMES.filter(n => !used.has(n));
            const k = Math.max(...Object.values(isl).map(x => x.k)) + 1;
            island = Math.random().toString(36).slice(2, 8);
            isl[island] = { name: free.length ? free[Math.floor(Math.random() * free.length)] : "Island " + (k + 1), t: Date.now(), k };
            await st.setJSON(pre + "islands", isl);
            drift = "new";
          } else {
            const others = [...living].filter(x => x !== island && isl[x]);
            if (others.length) { island = others[Math.floor(Math.random() * others.length)]; drift = "moved"; }
          }
        }
        await st.setJSON(pre + "c/" + id, { p: body.p, s, t: Date.now(), i: island });
        if (island !== "home") await st.set(pre + "ci/" + island + "/" + id, "1");
        return json({ id, island, drift });
      }
      case "vote":
      case "smite":
      case "report": {
        if (!target || !(await exists(target))) return fail("That drawing no longer exists.");
        if (target === "seed" && route !== "vote") return fail("The seed creature can't be removed.");
        if (!(await limit(route, route === "report" ? 10000 : 1500))) return fail("Slow down a little and try again in a few seconds.", 429);
        if (route === "vote") await st.set(pre + "v/" + target + "/" + rid(), "1");
        else await st.set(pre + (route === "smite" ? "d/" : "g/") + target, String(Date.now()));
        return json({ ok: true });
      }
    }
    if (!route.startsWith("admin/")) return fail("Not found.", 404);
    if (!master) return fail("Owner controls are off: set ADMIN_KEY in Netlify's environment variables.", 403);
    if (!role) return fail(room.id === "main" ? "That owner key isn't right." : "That teacher key isn't right.", 403);
    switch (route) {
      case "admin/check": return json({ ok: true, role });
      case "admin/cfg": await st.setJSON(cfgKey(room.id), cleanCfg(body)); return json({ ok: true });
      case "admin/island": {
        const isl = cleanIslands(await st.get(pre + "islands", { type: "json" }));
        const name = typeof body.name === "string" ? body.name.trim().slice(0, 40) : "";
        if (typeof body.id !== "string" || !isl[body.id] || !name) return fail("That island can't be renamed.");
        isl[body.id].name = name; await st.setJSON(pre + "islands", isl);
        return json({ ok: true });
      }
      case "admin/restore": if (!target) return fail("Missing drawing."); await Promise.all([st.delete(pre + "g/" + target), st.delete(pre + "d/" + target)]); return json({ ok: true });
      case "admin/erase":
      case "admin/smite":
        if (!target || target === "seed" || !(await exists(target))) return fail("That drawing can't be changed.");
        await st.set(pre + (route === "admin/erase" ? "g/" : "d/") + target, String(Date.now()));
        return json({ ok: true });
      case "admin/reset": {
        const count = (await keys(st, pre + "c/")).length;
        const started = room.runs.length ? room.runs[room.runs.length - 1].ended : room.created || 0;
        room.runs = [...room.runs, { run: room.run, started, ended: Date.now(), drawings: count }].slice(-50);
        room.run += 1;
        await saveRoom(st, room);
        return json({ ok: true, run: room.run });
      }
    }
    if (role !== "master" || room.id !== "main") return fail("Not found.", 404);
    switch (route) {
      case "admin/rooms/create": {
        const name = typeof body.name === "string" ? body.name.trim().slice(0, 60) : "";
        if (!name) return fail("Give the classroom a name.");
        const id = slug(name), key = newKey();
        await saveRoom(st, { id, name, keyHash: await sha(id + ":" + key), created: Date.now(), run: 0, runs: [] });
        return json({ id, name, key });
      }
      case "admin/rooms/rekey": {
        const r = typeof body.id === "string" && ROOM.test(body.id) && body.id !== "main" ? await getRoom(st, body.id) : null;
        if (!r) return fail("That classroom doesn't exist.");
        const key = newKey(); r.keyHash = await sha(r.id + ":" + key); await saveRoom(st, r);
        return json({ id: r.id, name: r.name, key });
      }
      case "admin/rooms/delete": {
        if (typeof body.id !== "string" || !ROOM.test(body.id) || body.id === "main") return fail("That classroom doesn't exist.");
        await Promise.all([st.delete("meta/" + body.id), st.delete("rcfg/" + body.id)]);
        return json({ ok: true });
      }
    }
    return fail("Not found.", 404);
  } catch (e) {
    console.error(e);
    return fail("Something went wrong on the server. Try again.", 500);
  }
};

export const config = { path: "/api/*" };
