const test = require("node:test");
const assert = require("node:assert/strict");
const { makePlan, bidCost, quoteBids, highestFromTotal, newAuction, publicAuction } = require("./bidPlan");

test("interpola entre los precios configurados de primera y última puja", () => {
  const plan = makePlan({ articlePrice: 100000, minCost: 10000, maxCost: 15000 });
  assert.equal(plan.totalBids, 10);
  assert.equal(bidCost(plan, 0), 10000);
  assert.equal(bidCost(plan, 9), 15000);
  assert.equal(bidCost(plan, 1), 10556);
});

test("calcula cantidad y costos progresivos dentro de límites", () => {
  const plan = makePlan({ articlePrice: 1000000, minPercent: 0.2, maxPercent: 1, minCost: 2000, maxCost: 10000 });
  assert.equal(plan.totalBids, 500);
  assert.equal(bidCost(plan, 0), 2000);
  assert.equal(bidCost(plan, 499), 10000);
  for (let i = 0; i < plan.totalBids; i++) {
    assert.ok(bidCost(plan, i) >= 2000 && bidCost(plan, i) <= 10000);
    if (i) assert.ok(bidCost(plan, i) >= bidCost(plan, i - 1));
  }
});
test("redondea la cantidad y descuenta reservas sin contarlas como ventas", () => {
  const auction = newAuction({ title: "Artículo", category: "Hogar", articlePrice: 10001,
    minPercent: 10, maxPercent: 20, minCost: 1000, maxCost: 2000 });
  const view = publicAuction({ ...auction, soldBids: 2 }, 3);
  assert.equal(view.plan.totalBids, 11);
  assert.equal(view.remainingBids, 9);
  assert.equal(view.availableBids, 6);
  assert.equal(publicAuction({ ...auction, soldBids: 11 }).nextBidCost, null);
});
test("rechaza límites incoherentes", () => {
  assert.throws(() => makePlan({ articlePrice: 1000, minPercent: 2, maxPercent: 1 }));
  assert.throws(() => makePlan({ articlePrice: 1000, minCost: 0 }));
});

test("cotiza cada puja con su incremento y suma el total", () => {
  const plan = makePlan({ articlePrice: 1000000 });
  const quote = quoteBids(plan, 10, 5);
  assert.deepEqual(quote.costs, Array.from({ length: 5 }, (_, i) => bidCost(plan, 10 + i)));
  assert.equal(quote.total, quote.costs.reduce((a, b) => a + b, 0));
  assert.equal(quoteBids(plan, 499, 2), null);
  assert.equal(quoteBids(plan, 0, 1.5), null);
  assert.equal(quoteBids(plan, 0, 1001), null);
});

test("recupera la puja más alta de un lote histórico", () => {
  const plan = makePlan({ articlePrice: 1000000 });
  const quote = quoteBids(plan, 137, 12);
  assert.equal(highestFromTotal(plan, 12, quote.total), quote.costs[11]);
});
