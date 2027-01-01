const { pool } = require("../database/config");

// Socket messages contain only an invalidation signal. Notification content is
// retrieved through the corresponding account's existing API session.
async function publish(req, notices = []) {
  await publishToWorkspace(req.app.get("io"), notices);
}
async function publishToWorkspace(io, notices = []) {
  try {
    for (const notice of notices) {
      await pool.execute(
        "INSERT INTO workspace_notifications (audience, recipient_id, kind, title, message) VALUES (?, ?, ?, ?, ?)",
        [notice.audience, notice.recipientId || null, notice.kind, notice.title, notice.message]
      );
    }
  } catch (error) {
    console.error("No se pudo guardar la notificación:", error.message);
  } finally {
    io?.emit("workspace:changed");
  }
}
function startExpiryUpdates(io) {
  const timer = setInterval(async () => {
    try {
      const [result] = await pool.execute(
        "UPDATE auction_bid_reservations SET status = 'expired' WHERE status IN ('pending','review') AND expires_at <= NOW()"
      );
      if (result.affectedRows) {
        await pool.execute("DELETE s FROM auction_bid_slots s JOIN auction_bid_reservations r ON r.id = s.reservation_id WHERE r.status IN ('expired','cancelled','rejected')");
        io.emit("workspace:changed");
      }
    } catch (error) { console.error("No se pudieron actualizar las reservas vencidas:", error.message); }
  }, 10000);
  timer.unref();
  return timer;
}
module.exports = { publish, publishToWorkspace, startExpiryUpdates };
