const { bidCost } = require("./bidPlan");

function freePositions(total, occupied, quantity) {
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 1000) return null;
  const used = new Set(occupied.map(Number));
  const positions = [];
  for (let position = 0; position < total && positions.length < quantity; position++) {
    if (!used.has(position)) positions.push(position);
  }
  return positions.length === quantity ? positions : null;
}
function quotePositions(plan, positions) {
  if (!positions?.length) return null;
  const costs = positions.map(position => bidCost(plan, position));
  const total = costs.reduce((sum, cost) => sum + cost, 0);
  return Number.isSafeInteger(total) ? { quantity: costs.length, costs, total, positions } : null;
}
async function occupiedPositions(connection, id) {
  const [rows] = await connection.query(
    "SELECT s.slot_index FROM auction_bid_slots s JOIN auction_bid_reservations r ON r.id = s.reservation_id WHERE s.auction_id = ? AND (r.status = 'confirmed' OR (r.status IN ('pending','review') AND r.expires_at > NOW())) ORDER BY s.slot_index",
    [id]
  );
  return rows.map(row => Number(row.slot_index));
}
async function releaseInactive(connection, id) {
  await connection.query(
    "DELETE s FROM auction_bid_slots s JOIN auction_bid_reservations r ON r.id = s.reservation_id WHERE s.auction_id = ? AND (r.status NOT IN ('pending','review','confirmed') OR (r.status IN ('pending','review') AND r.expires_at <= NOW()))",
    [id]
  );
}
module.exports = { freePositions, quotePositions, occupiedPositions, releaseInactive };
