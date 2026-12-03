// TEST-PERF01 — docs/sprints/sprint-3/sts.md (AC-132, NFR-10)
// 100 sequential POST /api/orders (3 lines each) through supertest against the seeded test database.
// p50 and p95 are printed; the test fails if p95 reaches 500 ms.
// A dedicated customer is created and removed so the other suites' counts are not affected.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import bcrypt from "bcryptjs";
import { prisma } from "../../src/prisma.js";
import { sessionStore } from "../../src/http/session.js";
import { DEMO_PASSWORD, loginAs } from "../helpers/agents.js";

const PERF_EMAIL = "perf-test@cafe.test";
const RUNS = 100;
const WARM_UP = 3; // not timed: first requests open the database pool and load modules
const P95_TARGET_MS = 500;

export function percentile(sortedMs: number[], p: number): number {
  // nearest-rank method on an ascending list
  const rank = Math.ceil((p / 100) * sortedMs.length);
  return sortedMs[Math.min(sortedMs.length, Math.max(1, rank)) - 1];
}

async function removePerfCustomer() {
  const user = await prisma.user.findUnique({ where: { email: PERF_EMAIL } });
  if (!user) return;
  await prisma.order.deleteMany({ where: { customerId: user.id } }); // lines and history cascade
  await prisma.user.delete({ where: { id: user.id } });
}

beforeAll(async () => {
  await removePerfCustomer();
  await prisma.user.create({
    data: { email: PERF_EMAIL, name: "Perf Test", role: "CUSTOMER", isActive: true, passwordHash: await bcrypt.hash(DEMO_PASSWORD, 4) },
  });
});

afterAll(async () => {
  await removePerfCustomer();
  await prisma.$disconnect();
  sessionStore.close();
});

describe("NFR-10 order submission time", () => {
  it(`TEST-PERF01 ${RUNS} sequential order submissions have p95 < ${P95_TARGET_MS} ms (AC-132)`, async () => {
    const customer = await loginAs(PERF_EMAIL);
    const available = await prisma.menuItem.findMany({ where: { isAvailable: true }, orderBy: { id: "asc" }, take: 3 });
    expect(available).toHaveLength(3);
    const body = { lines: available.map((m, i) => ({ menuItemId: m.id, quantity: i + 1 })), note: "perf" };

    for (let i = 0; i < WARM_UP; i++) expect((await customer.post("/api/orders").send(body)).status).toBe(201);

    const durations: number[] = [];
    for (let i = 0; i < RUNS; i++) {
      const start = performance.now();
      const res = await customer.post("/api/orders").send(body);
      durations.push(performance.now() - start);
      expect(res.status).toBe(201);
      expect(res.body.order.lines).toHaveLength(3);
    }

    const sorted = [...durations].sort((a, b) => a - b);
    const p50 = percentile(sorted, 50);
    const p95 = percentile(sorted, 95);
    const max = sorted[sorted.length - 1];
    console.log(`TEST-PERF01 POST /api/orders x${RUNS}: p50 = ${p50.toFixed(1)} ms, p95 = ${p95.toFixed(1)} ms, max = ${max.toFixed(1)} ms (target p95 < ${P95_TARGET_MS} ms)`);

    // every timed order was stored with its 3 lines
    const user = await prisma.user.findUniqueOrThrow({ where: { email: PERF_EMAIL } });
    expect(await prisma.order.count({ where: { customerId: user.id } })).toBe(RUNS + WARM_UP);
    expect(p95).toBeLessThan(P95_TARGET_MS);
  });
});
