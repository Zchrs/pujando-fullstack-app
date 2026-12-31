const { freePositions, releaseInactive } = require("../data/bidSlots");
const { withPlan, quoteBids, highestFromTotal } = require("../data/bidPlan");

function historicalCosts(plan, quantity, total) {
  let low = 0, high = plan.totalBids - quantity;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const quote = quoteBids(plan, mid, quantity);
    if (!quote) break;
    if (quote.total === total) return quote.costs;
    if (quote.total < total) low = mid + 1;
    else high = mid - 1;
  }
  const base = Math.floor(total / quantity), remainder = total % quantity;
  return Array.from({ length: quantity }, (_, i) => base + (i >= quantity - remainder ? 1 : 0));
}

async function migrateBidSlots(connection) {
  const [auctions] = await connection.query(
    "SELECT DISTINCT r.auction_id FROM auction_bid_reservations r LEFT JOIN auction_bid_slots s ON s.reservation_id = r.id WHERE s.reservation_id IS NULL AND (r.status = 'confirmed' OR (r.status IN ('pending','review') AND r.expires_at > NOW()))"
  );
  for (const { auction_id: id } of auctions) {
    await connection.beginTransaction();
    try {
      const [auctionRows] = await connection.query("SELECT payload FROM auctions WHERE id = ? FOR UPDATE", [id]);
      if (!auctionRows.length) throw new Error("Subasta inexistente: " + id);
      const payload = auctionRows[0].payload;
      const plan = withPlan(typeof payload === "string" ? JSON.parse(payload) : payload).plan;
      await releaseInactive(connection, id);
      const [slots] = await connection.query("SELECT slot_index FROM auction_bid_slots WHERE auction_id = ?", [id]);
      const occupied = slots.map(row => Number(row.slot_index));
      const [missing] = await connection.query(
        "SELECT r.id, r.quantity, r.cost, r.highest_bid FROM auction_bid_reservations r LEFT JOIN auction_bid_slots s ON s.reservation_id = r.id WHERE r.auction_id = ? AND (r.status = 'confirmed' OR (r.status IN ('pending','review') AND r.expires_at > NOW())) AND s.reservation_id IS NULL ORDER BY (r.status = 'confirmed') DESC, r.created_at, r.id",
        [id]
      );
      for (const row of missing) {
        const quantity = Number(row.quantity), total = Number(row.cost);
        const positions = freePositions(plan.totalBids, occupied, quantity);
        if (!positions) throw new Error("No hay posiciones suficientes para migrar la reserva " + row.id);
        const costs = historicalCosts(plan, quantity, total);
        await connection.query(
          "INSERT INTO auction_bid_slots (auction_id, slot_index, reservation_id, unit_cost) VALUES ?",
          [positions.map((position, i) => [id, position, row.id, costs[i]])]
        );
        occupied.push(...positions);
        if (row.highest_bid == null) {
          const highest = highestFromTotal(plan, quantity, total) || Math.max(...costs);
          await connection.query("UPDATE auction_bid_reservations SET highest_bid = ? WHERE id = ?", [highest, row.id]);
        }
      }
      await connection.commit();
    } catch (error) { await connection.rollback(); throw error; }
  }
}

if (require.main === module) {
  require("dotenv").config({ path: process.env.NODE_ENV === "production" ? ".env.production" : ".env.development" });
  const { pool } = require("../database/config");
  (async () => {
    const connection = await pool.getConnection();
    try { await migrateBidSlots(connection); console.log("Posiciones de pujas migradas."); }
    finally { connection.release(); await pool.end(); }
  })().catch(error => { console.error(error.message); process.exitCode = 1; });
}
module.exports = { migrateBidSlots };
