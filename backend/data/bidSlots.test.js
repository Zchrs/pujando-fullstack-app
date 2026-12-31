const test = require("node:test");
const assert = require("node:assert/strict");
const { makePlan, bidCost } = require("./bidPlan");
const { freePositions, quotePositions } = require("./bidSlots");

test("reutiliza posiciones liberadas sin cambiar las reservas posteriores", () => {
  const first = freePositions(10, [], 2);
  const second = freePositions(10, first, 2);
  assert.deepEqual(second, [2, 3]);
  assert.deepEqual(freePositions(10, second, 3), [0, 1, 4]);
  assert.deepEqual(second, [2, 3]);
});

test("cotiza las posiciones reales y respeta la disponibilidad", () => {
  const plan = makePlan({ articlePrice: 1000000 });
  const positions = freePositions(plan.totalBids, [2, 3], 3);
  const quote = quotePositions(plan, positions);
  assert.deepEqual(positions, [0, 1, 4]);
  assert.deepEqual(quote.costs, positions.map(position => bidCost(plan, position)));
  assert.equal(quote.total, quote.costs.reduce((sum, cost) => sum + cost, 0));
  assert.equal(freePositions(3, [0, 2], 2), null);
  assert.equal(freePositions(3, [], 1.5), null);
  assert.equal(freePositions(2000, [], 1001), null);
  assert.equal(quotePositions(plan, null), null);
});
