/**
 * Load test for requirement WN-04 (at least 150 concurrent users).
 *
 * Every virtual user behaves like a browser tab of the application:
 *  - opens a Socket.IO connection to the /games namespace (live stock updates),
 *  - repeatedly downloads the catalogue (GET /games) and searches it
 *    (GET /games?title=...), waiting THINK_MS between requests.
 * Every VU logs in once at the beginning (POST /auth/login, bcrypt check).
 *
 * Usage (backend must be running):
 *   BASE_URL=http://localhost:8080 ADMIN_EMAIL=... ADMIN_PASS=... \
 *   VUS=150 DURATION=60 THINK_MS=1000 npm run test:load
 *
 * Results are printed as a table and saved to load-test/results-<timestamp>.json.
 */
import { io } from "socket.io-client";
import { writeFileSync } from "node:fs";
import { performance } from "node:perf_hooks";

const BASE_URL = (process.env.BASE_URL ?? "http://localhost:8080").replace(/\/$/, "");
const WS_URL = (process.env.WS_URL ?? BASE_URL).replace(/\/$/, "");
const VUS = Number(process.env.VUS ?? 150);
const DURATION = Number(process.env.DURATION ?? 60) * 1000;
const THINK_MS = Number(process.env.THINK_MS ?? 1000);
const RAMP_UP = Number(process.env.RAMP_UP ?? 10) * 1000;
const SEED_GAMES = Number(process.env.SEED_GAMES ?? 50);
const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASS = process.env.ADMIN_PASS;

const samples = new Map(); // name -> { times: number[], errors: number }
const record = (name, ms, ok) => {
  if (!samples.has(name)) samples.set(name, { times: [], errors: 0 });
  const s = samples.get(name);
  if (ok) s.times.push(ms);
  else s.errors++;
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function timed(name, url, init) {
  const start = performance.now();
  try {
    const res = await fetch(url, init);
    await res.arrayBuffer();
    record(name, performance.now() - start, res.ok);
    return res;
  } catch {
    record(name, performance.now() - start, false);
    return null;
  }
}

const json = (body, token) => ({
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    ...(token ? { Authorization: token } : {}),
  },
  body: JSON.stringify(body),
});

/** Creates SEED_GAMES games when the catalogue is empty (requires admin) */
async function seed() {
  const games = await (await fetch(`${BASE_URL}/games`)).json();
  if (games.length > 0 || !ADMIN_EMAIL || !ADMIN_PASS) return games.length;
  const { token } = await (
    await fetch(`${BASE_URL}/auth/login`, json({ email: ADMIN_EMAIL, password: ADMIN_PASS }))
  ).json();
  for (let i = 1; i <= SEED_GAMES; i++) {
    await fetch(
      `${BASE_URL}/games`,
      json(
        {
          title: `Load test game ${i}`,
          description: "Game created by the load test. ".repeat(8).trim(),
          category: ["Strategy", "Party", "Family", "Cooperative"][i % 4],
          imageUrl: `https://example.com/game-${i}.png`,
          amount: 3,
          quantity: 3,
          players: "2-4",
          ages: "10+",
          time: "60",
        },
        token,
      ),
    );
  }
  return SEED_GAMES;
}

/** Registers the virtual users once, so later runs only log in */
async function ensureUsers() {
  for (let i = 0; i < VUS; i += 25) {
    await Promise.all(
      Array.from({ length: Math.min(25, VUS - i) }, (_, k) =>
        fetch(
          `${BASE_URL}/auth/register`,
          json({ email: `vu${i + k}@load.test`, password: "load-pass" }),
        ).catch(() => null),
      ),
    );
  }
}

let connectedSockets = 0;
let maxConnectedSockets = 0;

async function virtualUser(id, endAt) {
  await sleep((RAMP_UP / VUS) * id);

  const login = await timed(
    "POST /auth/login",
    `${BASE_URL}/auth/login`,
    json({ email: `vu${id}@load.test`, password: "load-pass" }),
  );
  if (!login?.ok) return;

  const socket = io(`${WS_URL}/games`, {
    transports: ["websocket"],
    reconnection: false,
  });
  const connectStart = performance.now();
  socket.once("connect", () => {
    record("WS connect /games", performance.now() - connectStart, true);
    connectedSockets++;
    maxConnectedSockets = Math.max(maxConnectedSockets, connectedSockets);
  });
  socket.once("connect_error", () => record("WS connect /games", 0, false));

  const queries = ["game", "1", "Strategy", "Party"];
  let n = 0;
  while (performance.now() < endAt) {
    if (n % 3 === 2) {
      const q = queries[n % queries.length];
      await timed("GET /games?title=", `${BASE_URL}/games?title=${encodeURIComponent(q)}`);
    } else {
      await timed("GET /games", `${BASE_URL}/games`);
    }
    n++;
    await sleep(THINK_MS * (0.5 + Math.random()));
  }

  if (socket.connected) connectedSockets--;
  socket.disconnect();
}

const percentile = (sorted, p) =>
  sorted.length ? sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)] : 0;

async function main() {
  console.log(`Target ${BASE_URL}, ${VUS} VUs, ${DURATION / 1000}s, think ${THINK_MS}ms`);
  const gameCount = await seed();
  await ensureUsers();
  console.log(`Catalogue: ${gameCount} games. Starting...`);

  const start = performance.now();
  const endAt = start + RAMP_UP + DURATION;
  await Promise.all(Array.from({ length: VUS }, (_, i) => virtualUser(i, endAt)));
  const elapsed = (performance.now() - start) / 1000;

  const rows = [];
  let total = 0;
  let errors = 0;
  for (const [name, s] of samples) {
    const t = [...s.times].sort((a, b) => a - b);
    total += t.length + s.errors;
    errors += s.errors;
    rows.push({
      request: name,
      count: t.length + s.errors,
      errors: s.errors,
      "avg ms": +(t.reduce((a, b) => a + b, 0) / (t.length || 1)).toFixed(1),
      "p50 ms": +percentile(t, 50).toFixed(1),
      "p95 ms": +percentile(t, 95).toFixed(1),
      "p99 ms": +percentile(t, 99).toFixed(1),
      "max ms": +(t[t.length - 1] ?? 0).toFixed(1),
    });
  }
  console.table(rows);
  const summary = {
    date: new Date().toISOString(),
    baseUrl: BASE_URL,
    vus: VUS,
    durationS: DURATION / 1000,
    rampUpS: RAMP_UP / 1000,
    thinkMs: THINK_MS,
    games: gameCount,
    elapsedS: +elapsed.toFixed(1),
    totalRequests: total,
    errorRate: total ? +(errors / total).toFixed(4) : 0,
    throughputRps: +(total / elapsed).toFixed(1),
    maxConcurrentSockets: maxConnectedSockets,
    node: process.version,
    rows,
  };
  console.log(
    `Requests: ${total}, errors: ${errors} (${(summary.errorRate * 100).toFixed(2)}%), ` +
      `throughput: ${summary.throughputRps} req/s, max concurrent sockets: ${maxConnectedSockets}`,
  );
  const file = new URL(`./results-${Date.now()}.json`, import.meta.url);
  writeFileSync(file, JSON.stringify(summary, null, 2));
  console.log(`Saved ${file.pathname}`);
  process.exit(errors > 0 && summary.errorRate > 0.01 ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
